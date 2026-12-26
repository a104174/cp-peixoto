"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { ClientSummary } from "@/lib/backoffice/data";
import { BackofficeIcon } from "./backoffice-icon";
import { ClientPanel } from "./client-panel";
import { SearchField } from "./search-field";
import { PageTitle } from "./page-title";
import { Toast, type Feedback } from "./toast";

/** First letters of the first and last names. */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return chosen.map((word) => word.charAt(0).toLocaleUpperCase("pt-PT")).join("");
}

export function ClientManager({
  initialClients,
  startCreating = false,
}: {
  initialClients: ClientSummary[];
  startCreating?: boolean;
}) {
  const router = useRouter();
  const [clients, setClients] = useState(initialClients);
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [panel, setPanel] = useState<{ client: ClientSummary | null } | null>(
    startCreating ? { client: null } : null,
  );

  // The menu can ask for a new record while this page is already open.
  const [createRequested, setCreateRequested] = useState(startCreating);
  if (createRequested !== startCreating) {
    setCreateRequested(startCreating);
    if (startCreating) openPanel(null);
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
    setPanel(null);
    // Forget the request, so that the menu can ask for it again.
    if (startCreating) router.replace("/backoffice/clientes", { scroll: false });
  }

  function openPanel(client: ClientSummary | null) {
    setFeedback(null);
    setPanel({ client });
  }

  function handleSaved(saved: ClientSummary, message: string) {
    setClients((current) =>
      current.some((client) => client.id === saved.id)
        ? current.map((client) => (client.id === saved.id ? saved : client))
        : [...current, saved].sort((left, right) => left.name.localeCompare(right.name, "pt-PT")),
    );
    setFeedback({ type: "success", message });
    hidePanel();
  }

  function handleClientRowClick(
    event: React.MouseEvent<HTMLTableRowElement>,
    clientId: string,
  ) {
    const target = event.target as HTMLElement;
    if (target.closest("a,button,input,select,textarea")) return;
    router.push(`/backoffice/clientes/${clientId}`);
  }

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <PageTitle
          detail={query.trim() ? `${filtered.length} ${filtered.length === 1 ? "encontrado" : "encontrados"}` : `${filtered.length} ${filtered.length === 1 ? "registado" : "registados"}`}
          title="Clientes"
        />
        <button className="bo-button bo-button-primary" onClick={() => openPanel(null)} type="button">
          <BackofficeIcon name="plus" size={20} /> <span>Novo<span className="bo-phone-hidden"> cliente</span></span>
        </button>
      </div>

      <div className="bo-sheet">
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

        <section aria-label="Lista de clientes">
          {filtered.length === 0 ? (
            <div className="bo-empty-state">
              <h2>{query ? "Nenhum cliente encontrado" : "Ainda não existem clientes"}</h2>
              <p>{query ? "Tente outro termo de pesquisa." : "Os clientes criados aparecem aqui."}</p>
            </div>
          ) : (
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
                      <button aria-label={`Editar ${client.name}`} className="bo-link-button" onClick={() => openPanel(client)} type="button">
                        Editar
                      </button>
                    </td>
                    <td aria-hidden="true" className="is-badge"><span className="bo-badge">{initials(client.name)}</span></td>
                    <td aria-hidden="true" className="is-arrow"><BackofficeIcon name="arrow" size={16} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {panel ? (
        <ClientPanel
          client={panel.client}
          key={panel.client?.id ?? "new"}
          onClose={hidePanel}
          onSaved={handleSaved}
        />
      ) : null}
      <Toast feedback={panel ? null : feedback} onDismiss={() => setFeedback(null)} />
    </div>
  );
}
