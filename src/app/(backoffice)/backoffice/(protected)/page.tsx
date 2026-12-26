import Link from "next/link";

import { BackofficeIcon } from "@/components/backoffice/backoffice-icon";
import { PageTitle } from "@/components/backoffice/page-title";
import { QuoteRows } from "@/components/backoffice/quote-rows";
import { StatusFigures } from "@/components/backoffice/status-figures";
import { getGreeting } from "@/domain/greeting";
import { getDashboardStats, listQuotes } from "@/lib/backoffice/data";

export const dynamic = "force-dynamic";

const RECENT_QUOTES = 6;

export default async function BackofficeDashboardPage() {
  const [stats, quotes] = await Promise.all([getDashboardStats(), listQuotes()]);

  const greeting = getGreeting();

  return (
    <div className="bo-page">
      <div className="bo-page-heading">
        <PageTitle detail={greeting[1]} title={greeting[0]} />
        <Link className="bo-button bo-button-primary" href="/backoffice/orcamentos/novo">
          <BackofficeIcon name="plus" size={20} /> Novo orçamento
        </Link>
      </div>

      <div className="bo-sheet">
        <section aria-labelledby="quotes-by-status">
          <h2 className="bo-block-title" id="quotes-by-status">Orçamentos</h2>
          <StatusFigures linked quotes={quotes} />
        </section>

        <section aria-labelledby="recent-quotes">
          <div className="bo-block-heading">
            <h2 className="bo-block-title" id="recent-quotes">Recentes</h2>
            <Link className="bo-link-button" href="/backoffice/orcamentos">Ver todos</Link>
          </div>
          <div>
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
          <ul className="bo-rows">
            <li className="bo-record">
              <Link className="bo-record-link" href="/backoffice/clientes">
                <span className="bo-badge"><BackofficeIcon name="clients" size={20} /></span>
                <span>
                  <strong>Clientes</strong>
                  <small>{stats.clients} registados</small>
                </span>
              </Link>
              <Link aria-label="Novo cliente" className="bo-circle-button" href="/backoffice/clientes?novo=1" title="Novo cliente">
                <BackofficeIcon name="plus" size={20} />
              </Link>
            </li>
            <li className="bo-record">
              <Link className="bo-record-link" href="/backoffice/materiais">
                <span className="bo-badge"><BackofficeIcon name="materials" size={20} /></span>
                <span>
                  <strong>Materiais</strong>
                  <small>{stats.materials} registados</small>
                </span>
              </Link>
              <Link aria-label="Novo material" className="bo-circle-button" href="/backoffice/materiais?novo=1" title="Novo material">
                <BackofficeIcon name="plus" size={20} />
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
