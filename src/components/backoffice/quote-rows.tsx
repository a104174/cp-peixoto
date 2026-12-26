import Link from "next/link";

import { formatDate, formatMoney, formatShortDate } from "@/domain/quotes/format";
import type { QuoteStatus } from "@/domain/quotes/status";
import { BackofficeIcon } from "./backoffice-icon";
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

/** Read-only list of quotes: two lines on a phone, columns on wider screens. */
export function QuoteRows({ quotes }: { quotes: QuoteRowItem[] }) {
  return (
    <ul className="bo-rows">
      {quotes.map((quote) => (
        <li key={quote.id}>
          <Link className="bo-row" href={`/backoffice/orcamentos/${quote.id}`}>
            <span className="bo-row-main">
              <strong>{quote.title}</strong>
              <small>
                {quote.number ? `${quote.number} · ` : null}
                <span className="bo-row-inline-date">{formatShortDate(quote.date)} · </span>
                {quote.place?.trim() || "Sem local"}
              </small>
            </span>
            <span className="bo-row-date">{formatDate(quote.date)}</span>
            <span className="bo-row-status"><QuoteStatusBadge status={quote.status} /></span>
            <span className="bo-row-value">
              <strong>{formatMoney(quote.netValue)}</strong>
              {quote.note ? <small>{quote.note}</small> : null}
            </span>
            <BackofficeIcon className="bo-row-arrow" name="arrow" size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
