import { formatDate, formatDayMonth } from "@/domain/quotes/format";

/** Round badge with the day and month, so a list can be scanned by date. */
export function DateBadge({ date }: { date: string | null }) {
  const parts = formatDayMonth(date);
  return (
    <span className="bo-badge bo-date-badge">
      <span className="bo-sr-only">{formatDate(date)}</span>
      {parts ? (
        <>
          <strong aria-hidden="true">{parts.day}</strong>
          <small aria-hidden="true">{parts.month}</small>
        </>
      ) : null}
    </span>
  );
}
