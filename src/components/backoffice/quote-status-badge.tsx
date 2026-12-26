import { QUOTE_STATUS_LABELS, type QuoteStatus } from "@/domain/quotes/status";

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span className={`bo-status is-quote-${status}`}>{QUOTE_STATUS_LABELS[status]}</span>
  );
}
