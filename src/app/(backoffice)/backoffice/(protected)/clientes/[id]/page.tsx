import Link from "next/link";
import { notFound } from "next/navigation";

import { BackofficeIcon, type BackofficeIconName } from "@/components/backoffice/backoffice-icon";
import { QuoteRows } from "@/components/backoffice/quote-rows";
import { StatusFigures } from "@/components/backoffice/status-figures";
import { formatDate, formatMoney, formatPercent } from "@/domain/quotes/format";
import { sumNetValue } from "@/domain/quotes/totals";
import { getClientWithQuotes } from "@/lib/backoffice/data";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ClientContact = {
  icon: BackofficeIconName;
  label: string;
  value: string | null;
  href: string | null;
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const data = await getClientWithQuotes(id);
  if (!data) notFound();

  const { client, quotes } = data;
  const lastQuoteDate = quotes.map((quote) => quote.quote_date).sort().at(-1);
  const newQuoteHref = `/backoffice/orcamentos/novo?client=${encodeURIComponent(client.id)}`;

  const contacts: ClientContact[] = [
    { icon: "phone", label: "Telefone", value: client.phone, href: client.phone ? `tel:${client.phone.replace(/[^+\d]/g, "")}` : null },
    { icon: "mail", label: "Email", value: client.email, href: client.email ? `mailto:${client.email}` : null },
    {
      icon: "pin",
      label: "Morada",
      value: [client.address, [client.postal_code, client.locality].filter(Boolean).join(" ")]
        .filter(Boolean)
        .join(", "),
      href: null,
    },
    { icon: "note", label: "Notas", value: client.notes, href: null },
  ];
  const knownContacts = contacts.filter((contact) => contact.value?.trim());

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <div>
          <Link className="bo-back-link" href="/backoffice/clientes">
            <BackofficeIcon name="arrow" size={16} /> Clientes
          </Link>
          <h1>{client.name}</h1>
          {!client.is_active ? <span className="bo-tag">Arquivado</span> : null}
        </div>
        <div className="bo-heading-actions">
          <Link className="bo-button bo-button-secondary" href={`/backoffice/clientes?edit=${encodeURIComponent(client.id)}`}>
            <BackofficeIcon name="edit" size={18} /> Editar
          </Link>
          <Link className="bo-button bo-button-primary" href={newQuoteHref}>
            <BackofficeIcon name="plus" size={18} /> Novo orçamento
          </Link>
        </div>
      </div>

      <div className="bo-client-top">
        <section aria-labelledby="client-total" className="bo-total-panel">
          <h2 id="client-total">Valor total dos orçamentos</h2>
          <strong>{formatMoney(sumNetValue(quotes))}</strong>
          <p>
            {quotes.length} {quotes.length === 1 ? "orçamento" : "orçamentos"}
            {lastQuoteDate ? ` · último a ${formatDate(lastQuoteDate)}` : null}
          </p>
        </section>
        <section aria-label="Contactos" className="bo-card">
          {knownContacts.length > 0 ? (
            <dl className="bo-client-fields">
              {knownContacts.map(({ icon, label, value, href }) => (
                <div key={label}>
                  <dt><BackofficeIcon name={icon} size={20} /> {label}</dt>
                  <dd>{href ? <a href={href}>{value}</a> : value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="bo-muted">Sem contactos registados.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="client-quotes">
        <h2 className="bo-block-title" id="client-quotes">Orçamentos</h2>
        <StatusFigures quotes={quotes} />
        <div className="bo-card bo-list-card">
          {quotes.length === 0 ? (
            <div className="bo-empty-state">
              <h2>Sem orçamentos</h2>
              <p>Os orçamentos deste cliente aparecem aqui.</p>
            </div>
          ) : (
            <QuoteRows
              quotes={quotes.map((quote) => ({
                id: quote.id,
                title: quote.quote_number,
                place: quote.project_location,
                date: quote.quote_date,
                status: quote.status,
                netValue: quote.net_value,
                note: `Margem ${formatPercent(quote.real_margin)}`,
              }))}
            />
          )}
        </div>
      </section>
    </div>
  );
}
