import Link from "next/link";

import { formatMoney } from "@/domain/quotes/format";
import type { QuoteStatus } from "@/domain/quotes/status";
import { DateBadge } from "./date-badge";
import { QuoteStatusBadge } from "./quote-status-badge";

export type QuoteRowItem = {
  id: string;
  title: string;
  /** Quote number, when it is not already the title. */
  number?: string;
  place: string | null;
  /** Stored date (yyyy-mm-dd). */
  date: string;
  status: QuoteStatus;
  netValue: string;
  /** Extra figure, only shown where there is room for it. */
  note?: string;
};

/** Read-only list of quotes, one card each. */
export function QuoteRows({ quotes }: { quotes: QuoteRowItem[] }) {
  return (
    <ul className="bo-rows">
      {quotes.map((quote) => (
        <li key={quote.id}>
          <Link className="bo-row" href={`/backoffice/orcamentos/${quote.id}`}>
            <DateBadge date={quote.date} />
            <span className="bo-row-main">
              <strong>{quote.title}</strong>
              <small>
                {quote.number ? `${quote.number} · ` : null}
                {quote.place?.trim() || "Sem local"}
                {quote.note ? <span className="bo-row-note"> · {quote.note}</span> : null}
              </small>
            </span>
            <span className="bo-row-value">
              <strong>{formatMoney(quote.netValue)}</strong>
              <QuoteStatusBadge status={quote.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
