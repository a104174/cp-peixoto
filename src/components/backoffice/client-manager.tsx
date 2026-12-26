"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  createClientAction,
  toggleClientActiveAction,
  updateClientAction,
} from "@/lib/backoffice/actions";
import type { ClientSummary } from "@/lib/backoffice/data";
import type { FormNumericValue } from "@/domain/quotes/format";
import type { FieldErrors } from "@/lib/backoffice/validation";
import { ConfirmDialog } from "./confirm-dialog";
import { FormFieldError } from "./form-field-error";
import { BackofficeIcon } from "./backoffice-icon";
import { FormPanel } from "./form-panel";
import { SearchField } from "./search-field";
import { Toast, type Feedback } from "./toast";

type ClientForm = {
  name: string;
  email: string;
  phone: string;
  address: string;
  postalCode: string;
  locality: string;
  notes: string;
};

const emptyForm: ClientForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  postalCode: "",
  locality: "",
  notes: "",
};

function formFromClient(client: ClientSummary): ClientForm {
  const formText = (value: FormNumericValue): string =>
    value === null || value === undefined || value === "" ? "" : String(value);

  return {
    name: formText(client.name),
    email: formText(client.email),
    phone: formText(client.phone),
    address: formText(client.address),
    postalCode: formText(client.postal_code),
    locality: formText(client.locality),
    notes: formText(client.notes),
  };
}

function clientFromForm(formData: FormData, id: string, active = true): ClientSummary {
  const value = (key: string) => String(formData.get(key) ?? "").trim() || null;
  return {
    id,
    name: String(formData.get("name") ?? "").trim(),
    email: value("email"),
    phone: value("phone"),
    address: value("address"),
    postal_code: value("postalCode"),
    locality: value("locality"),
    notes: value("notes"),
    is_active: active,
  };
}

export function ClientManager({
  initialClients,
  initialEditId,
  startCreating = false,
}: {
  initialClients: ClientSummary[];
  initialEditId?: string;
  startCreating?: boolean;
}) {
  const router = useRouter();
  const initialEditClient = initialClients.find((client) => client.id === initialEditId);
  const [clients, setClients] = useState(initialClients);
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(initialEditClient?.id ?? null);
  const [form, setForm] = useState<ClientForm>(() => initialEditClient ? formFromClient(initialEditClient) : emptyForm);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [panelOpen, setPanelOpen] = useState(startCreating || Boolean(initialEditClient));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [clientToArchive, setClientToArchive] = useState<ClientSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  // The menu can ask for a new record while this page is already open.
  const [createRequested, setCreateRequested] = useState(startCreating);
  if (createRequested !== startCreating) {
    setCreateRequested(startCreating);
    if (startCreating) startCreate();
  }

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pt-PT");
    if (!normalized) {
      return clients.filter((client) => showInactive || client.is_active);
    }

    return clients.filter(
      (client) =>
        (showInactive || client.is_active) &&
        [client.name, client.email, client.phone, client.locality]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase("pt-PT").includes(normalized)),
    );
  }, [clients, query, showInactive]);

  function hidePanel() {
    setPanelOpen(false);
    // Forget the request, so that the menu can ask for it again.
    if (startCreating) router.replace("/backoffice/clientes", { scroll: false });
  }

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFeedback(null);
    setFieldErrors({});
    setPanelOpen(true);
  }

  function closePanel() {
    hidePanel();
    setFeedback(null);
    // Opened from the client page: go back there.
    if (initialEditClient && editingId === initialEditClient.id) {
      router.push(`/backoffice/clientes/${initialEditClient.id}`);
    }
  }

  function startEdit(client: ClientSummary) {
    setEditingId(client.id);
    setForm(formFromClient(client));
    setFeedback(null);
    setFieldErrors({});
    setPanelOpen(true);
  }

  function updateField(field: keyof ClientForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    if (editingId) formData.set("id", editingId);

    startTransition(async () => {
      const result = editingId
        ? await updateClientAction(formData)
        : await createClientAction(formData);

      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFieldErrors(result.fieldErrors ?? {});
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message ?? (editingId ? "Cliente atualizado." : "Cliente criado com sucesso.") });
      if (result.id) {
        const nextClient = clientFromForm(formData, result.id, true);
        setClients((current) => {
          if (editingId) {
            return current.map((client) =>
              client.id === editingId
                ? { ...nextClient, is_active: client.is_active }
                : client,
            );
          }
          return [...current, nextClient].sort((left, right) =>
            left.name.localeCompare(right.name, "pt-PT"),
          );
        });
      }
      hidePanel();
      if (initialEditClient && editingId === initialEditClient.id) {
        router.push(`/backoffice/clientes/${initialEditClient.id}`);
        return;
      }
      router.refresh();
    });
  }

  function toggle(client: ClientSummary) {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleClientActiveAction(client.id);
      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFeedback({ type: "error", message: result.message });
        return;
      }
      setFeedback({ type: "success", message: client.is_active ? "Cliente arquivado." : "Cliente reativado." });
      setClients((current) =>
        current.map((item) =>
          item.id === client.id ? { ...item, is_active: !item.is_active } : item,
        ),
      );
      router.refresh();
      setClientToArchive(null);
    });
  }

  function handleClientRowClick(
    event: React.MouseEvent<HTMLTableRowElement>,
    clientId: string,
  ) {
    const target = event.target as HTMLElement;
    if (target.closest("a,button,input,select,textarea")) return;
    router.push(`/backoffice/clientes/${clientId}`);
  }

  const editingClient = clients.find((client) => client.id === editingId) ?? null;

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <h1>Clientes</h1>
        <button className="bo-button bo-button-primary" onClick={startCreate} type="button">
          <BackofficeIcon name="plus" size={18} /> Novo cliente
        </button>
      </div>

      <div className="bo-toolbar">
        <SearchField
          id="client-search"
          label="Pesquisar clientes"
          onChange={setQuery}
          placeholder="Nome, contacto ou localidade"
          value={query}
        />
        <label className="bo-check-label">
          <input checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} type="checkbox" />
          Mostrar arquivados
        </label>
      </div>

      <section className="bo-card bo-list-card">
        {filtered.length === 0 ? (
          <div className="bo-empty-state">
            <h2>{query ? "Nenhum cliente encontrado" : "Ainda não existem clientes"}</h2>
            <p>{query ? "Tente outro termo de pesquisa." : "Os clientes criados aparecem aqui."}</p>
          </div>
        ) : (
          <>
            <p className="bo-list-head">{filtered.length} {filtered.length === 1 ? "cliente" : "clientes"}</p>
            <table className="bo-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Email</th>
                  <th>Telefone</th>
                  <th>Localidade</th>
                  <th><span className="bo-sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => (
                  <tr
                    className={`is-clickable${client.is_active ? "" : " is-inactive"}`}
                    key={client.id}
                    onClick={(event) => handleClientRowClick(event, client.id)}
                  >
                    <td className="is-main">
                      <Link className="bo-table-primary-link" href={`/backoffice/clientes/${client.id}`}>{client.name}</Link>
                      {!client.is_active ? <span className="bo-tag">Arquivado</span> : null}
                      <small className="bo-table-meta">
                        {client.phone || client.email ? <BackofficeIcon name={client.phone ? "phone" : "mail"} size={14} /> : null}
                        {[client.phone ?? client.email, client.locality].filter(Boolean).join(" · ") || "Sem contacto"}
                      </small>
                    </td>
                    <td>{client.email ? <a className="bo-table-link is-contact" href={`mailto:${client.email}`}>{client.email}</a> : "—"}</td>
                    <td>{client.phone ? <a className="bo-table-link is-contact" href={`tel:${client.phone.replace(/[^+\d]/g, "")}`}>{client.phone}</a> : "—"}</td>
                    <td>{client.locality ?? "—"}</td>
                    <td className="is-actions">
                      <button aria-label={`Editar ${client.name}`} className="bo-link-button" onClick={() => startEdit(client)} type="button">
                        Editar
                      </button>
                    </td>
                    <td aria-hidden="true" className="is-arrow"><BackofficeIcon name="arrow" size={16} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <FormPanel
        error={feedback?.type === "error" ? feedback.message : null}
        onClose={closePanel}
        onSubmit={submit}
        open={panelOpen}
        pending={isPending}
        secondaryAction={editingClient ? {
          label: editingClient.is_active ? "Arquivar" : "Reativar",
          onClick: () => {
            hidePanel();
            if (editingClient.is_active) setClientToArchive(editingClient);
            else toggle(editingClient);
          },
        } : null}
        submitLabel={editingId ? "Guardar" : "Criar cliente"}
        title={editingId ? "Editar cliente" : "Novo cliente"}
      >
        <div className="bo-form-grid">
          <label className="bo-field-wide">
            Nome
            <input
              aria-describedby={fieldErrors.name ? "client-name-error" : undefined}
              aria-invalid={Boolean(fieldErrors.name)}
              autoComplete="off"
              className="bo-input"
              data-autofocus
              name="name"
              onChange={(event) => updateField("name", event.target.value)}
              required
              value={form.name}
            />
            <FormFieldError id="client-name-error" message={fieldErrors.name} />
          </label>
          <label className="bo-field-wide">
            Telefone
            <input
              className="bo-input"
              name="phone"
              onChange={(event) => updateField("phone", event.target.value)}
              type="tel"
              value={form.phone}
            />
          </label>
          <label className="bo-field-wide">
            Email
            <input
              aria-describedby={fieldErrors.email ? "client-email-error" : undefined}
              aria-invalid={Boolean(fieldErrors.email)}
              className="bo-input"
              name="email"
              onChange={(event) => updateField("email", event.target.value)}
              type="email"
              value={form.email}
            />
            <FormFieldError id="client-email-error" message={fieldErrors.email} />
          </label>
          <label className="bo-field-wide">
            Morada
            <input
              className="bo-input"
              name="address"
              onChange={(event) => updateField("address", event.target.value)}
              value={form.address}
            />
          </label>
          <label>
            Código postal
            <input
              className="bo-input"
              name="postalCode"
              onChange={(event) => updateField("postalCode", event.target.value)}
              value={form.postalCode}
            />
          </label>
          <label>
            Localidade
            <input
              className="bo-input"
              name="locality"
              onChange={(event) => updateField("locality", event.target.value)}
              value={form.locality}
            />
          </label>
          <label className="bo-field-wide">
            Notas
            <textarea
              className="bo-input bo-textarea"
              name="notes"
              onChange={(event) => updateField("notes", event.target.value)}
              rows={3}
              value={form.notes}
            />
          </label>
        </div>
      </FormPanel>
      <ConfirmDialog
        confirmLabel="Arquivar cliente"
        description="O cliente deixará de aparecer por defeito nas pesquisas. Os orçamentos existentes não serão alterados."
        onCancel={() => setClientToArchive(null)}
        onConfirm={() => clientToArchive && toggle(clientToArchive)}
        open={Boolean(clientToArchive)}
        pending={isPending}
        title="Arquivar este cliente?"
      />
      <Toast feedback={panelOpen ? null : feedback} onDismiss={() => setFeedback(null)} />
    </div>
  );
}
