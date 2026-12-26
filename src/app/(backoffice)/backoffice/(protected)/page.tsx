import Link from "next/link";

import { BackofficeIcon } from "@/components/backoffice/backoffice-icon";
import { QuoteRows } from "@/components/backoffice/quote-rows";
import { StatusFigures } from "@/components/backoffice/status-figures";
import { getDashboardStats, listQuotes } from "@/lib/backoffice/data";

export const dynamic = "force-dynamic";

const RECENT_QUOTES = 6;

export default async function BackofficeDashboardPage() {
  const [stats, quotes] = await Promise.all([getDashboardStats(), listQuotes()]);

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <h1>Início</h1>
        <Link className="bo-button bo-button-primary" href="/backoffice/orcamentos/novo">
          <BackofficeIcon name="plus" size={18} /> Novo orçamento
        </Link>
      </div>

      <section aria-labelledby="quotes-by-status">
        <h2 className="bo-block-title" id="quotes-by-status">Orçamentos</h2>
        <StatusFigures linked quotes={quotes} />
      </section>

      <section aria-labelledby="recent-quotes">
        <div className="bo-block-heading">
          <h2 className="bo-block-title" id="recent-quotes">Recentes</h2>
          <Link className="bo-link-button" href="/backoffice/orcamentos">Ver todos</Link>
        </div>
        <div className="bo-card bo-list-card">
          {quotes.length === 0 ? (
            <div className="bo-empty-state">
              <h2>Ainda não existem orçamentos</h2>
              <p>O primeiro orçamento que criar aparece aqui.</p>
            </div>
          ) : (
            <QuoteRows
              quotes={quotes.slice(0, RECENT_QUOTES).map((quote) => ({
                id: quote.id,
                title: quote.client_name_snapshot ?? "Sem cliente",
                number: quote.quote_number,
                place: quote.project_location,
                date: quote.quote_date,
                status: quote.status,
                netValue: quote.net_value,
              }))}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="records">
        <h2 className="bo-block-title" id="records">Registos</h2>
        <ul className="bo-card bo-list-card bo-rows">
          <li className="bo-record">
            <Link href="/backoffice/clientes"><BackofficeIcon name="clients" size={20} /> Clientes <span>{stats.clients}</span></Link>
            <Link className="bo-link-button" href="/backoffice/clientes?novo=1"><BackofficeIcon name="plus" size={16} /> Novo cliente</Link>
          </li>
          <li className="bo-record">
            <Link href="/backoffice/materiais"><BackofficeIcon name="materials" size={20} /> Materiais <span>{stats.materials}</span></Link>
            <Link className="bo-link-button" href="/backoffice/materiais?novo=1"><BackofficeIcon name="plus" size={16} /> Novo material</Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
