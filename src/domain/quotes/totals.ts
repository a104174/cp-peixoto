import Decimal from "decimal.js";

/** Adds the stored net values without losing cents to floating point. */
export function sumNetValue(quotes: readonly { net_value: string | number }[]): string {
  return quotes
    .reduce((total, quote) => total.plus(quote.net_value), new Decimal(0))
    .toString();
}
