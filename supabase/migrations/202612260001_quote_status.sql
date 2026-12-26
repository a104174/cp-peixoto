-- Commercial status of a quote. Existing quotes start as active.
alter table public.quotes
  add column if not exists status text not null default 'active';

alter table public.quotes
  drop constraint if exists quotes_status_check;
alter table public.quotes
  add constraint quotes_status_check
  check (status in ('active', 'finalized', 'paid'));

comment on column public.quotes.status is
  'active, finalized or paid. Paid is final: the quote can no longer be changed.';

-- A paid quote is frozen whichever path the write comes from. Exceptions: the
-- client PDF description may be filled in once if it never existed, and the
-- client reference may be cleared by its own "on delete set null".
create or replace function public.guard_paid_quote()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  ignored text[] := array['updated_at'];
begin
  if old.status <> 'paid' then
    return new;
  end if;

  if old.client_pdf_work_description is null then
    ignored := ignored || 'client_pdf_work_description'::text;
  end if;
  if new.client_id is null then
    ignored := ignored || 'client_id'::text;
  end if;

  if (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored) then
    raise exception using errcode = 'CP001', message = 'quote is paid';
  end if;

  return new;
end;
$$;

drop trigger if exists quotes_guard_paid on public.quotes;
create trigger quotes_guard_paid
before update on public.quotes
for each row execute function public.guard_paid_quote();

-- Saving also rewrites the quote lines, so reject paid quotes up front. The row
-- lock serializes saves with status changes.
alter function public.save_quote(jsonb)
  rename to save_quote_before_paid_guard;

revoke all on function public.save_quote_before_paid_guard(jsonb)
  from public, anon, authenticated;

create function public.save_quote(payload jsonb)
returns public.quotes
language plpgsql
security definer
set search_path = public
as $$
declare
  quote_id_value uuid;
  current_status text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  quote_id_value := nullif(payload->>'id', '')::uuid;

  if quote_id_value is not null then
    select status into current_status
    from public.quotes
    where id = quote_id_value
    for update;

    if current_status = 'paid' then
      raise exception using errcode = 'CP001', message = 'quote is paid';
    end if;
  end if;

  return public.save_quote_before_paid_guard(payload);
end;
$$;

revoke all on function public.save_quote(jsonb) from public, anon;
grant execute on function public.save_quote(jsonb) to authenticated;

-- Returns the resulting status, or null when the quote does not exist.
create function public.set_quote_status(target_quote_id uuid, new_status text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  resulting_status text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update public.quotes
    set status = new_status
    where id = target_quote_id
      and deleted_at is null
    returning status into resulting_status;

  return resulting_status;
end;
$$;

revoke all on function public.set_quote_status(uuid, text) from public, anon;
grant execute on function public.set_quote_status(uuid, text) to authenticated;
