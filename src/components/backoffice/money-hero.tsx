import { formatMoney } from "@/domain/quotes/format";

/** The most important amount of the page, large and light. */
export function MoneyHero({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  const [currency, ...amount] = formatMoney(value).split(/\s+/);
  return (
    <div className="bo-hero">
      <p>{label}</p>
      <p className="bo-hero-value">
        <small>{currency}</small> {amount.join(" ")}
      </p>
      {detail ? <p>{detail}</p> : null}
    </div>
  );
}
