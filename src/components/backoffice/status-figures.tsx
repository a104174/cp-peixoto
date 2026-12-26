import Link from "next/link";

import { formatMoney } from "@/domain/quotes/format";
import {
  groupQuotesByStatus,
  QUOTE_STATUSES,
  QUOTE_STATUS_PLURAL_LABELS,
  type QuoteStatus,
} from "@/domain/quotes/status";
import { sumNetValue } from "@/domain/quotes/totals";

/** How many quotes, and how much, in each status. Each one keeps its colour. */
export function StatusFigures({
  quotes,
  linked = false,
}: {
  quotes: readonly { status: QuoteStatus; net_value: string }[];
  /** Open the quote list filtered by that status. */
  linked?: boolean;
}) {
  const byStatus = groupQuotesByStatus(quotes);

  return (
    <div className="bo-figures">
      {QUOTE_STATUSES.map((status) => {
        const content = (
          <>
            <span>{QUOTE_STATUS_PLURAL_LABELS[status]}</span>
            <strong>{byStatus[status].length}</strong>
            <small>{formatMoney(sumNetValue(byStatus[status]))}</small>
          </>
        );
        const className = `bo-figure is-${status}`;
        return linked ? (
          <Link className={className} href={`/backoffice/orcamentos?estado=${status}`} key={status}>
            {content}
          </Link>
        ) : (
          <div className={className} key={status}>{content}</div>
        );
      })}
    </div>
  );
}
