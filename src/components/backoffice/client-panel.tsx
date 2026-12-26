"use client";

import { useState, useTransition } from "react";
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
import { FormPanel } from "./form-panel";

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

/**
 * Panel to create or edit a client, on top of whatever page opened it.
 * Mount it to open it; it starts from the client it receives.
 */
export function ClientPanel({
  client,
  onClose,
  onSaved,
}: {
  /** Client to edit, or null to create one. */
  client: ClientSummary | null;
  onClose: () => void;
  onSaved: (client: ClientSummary, message: string) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ClientForm>(() => client ? formFromClient(client) : emptyForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmingArchive, setConfirmingArchive] = useState(false);
  const [isPending, startTransition] = useTransition();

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
    setError(null);
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    if (client) formData.set("id", client.id);

    startTransition(async () => {
      const result = client
        ? await updateClientAction(formData)
        : await createClientAction(formData);

      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.message);
        return;
      }

      onSaved(
        clientFromForm(formData, result.id ?? client?.id ?? "", client?.is_active ?? true),
        result.message ?? (client ? "Cliente atualizado." : "Cliente criado com sucesso."),
      );
      router.refresh();
    });
  }

  function toggleActive() {
    if (!client) return;
    setError(null);
    startTransition(async () => {
      const result = await toggleClientActiveAction(client.id);
      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setConfirmingArchive(false);
        setError(result.message);
        return;
      }
      onSaved(
        { ...client, is_active: !client.is_active },
        client.is_active ? "Cliente arquivado." : "Cliente reativado.",
      );
      router.refresh();
    });
  }

  return (
    <>
      <FormPanel
        error={error}
        onClose={onClose}
        onSubmit={submit}
        open={!confirmingArchive}
        pending={isPending}
        secondaryAction={client ? {
          label: client.is_active ? "Arquivar" : "Reativar",
          onClick: () => {
            if (client.is_active) setConfirmingArchive(true);
            else toggleActive();
          },
        } : null}
        submitLabel={client ? "Guardar" : "Criar cliente"}
        title={client ? "Editar cliente" : "Novo cliente"}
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
        onCancel={() => setConfirmingArchive(false)}
        onConfirm={toggleActive}
        open={confirmingArchive}
        pending={isPending}
        title="Arquivar este cliente?"
      />
    </>
  );
}
