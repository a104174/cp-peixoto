import Decimal from "decimal.js";

export type FormNumericValue = string | number | null | undefined;

function formValueToString(value: FormNumericValue): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  return String(value);
}

function normalizeFormValue(value: FormNumericValue): string {
  return formValueToString(value).trim();
}

function groupedInteger(value: string): string {
  const negative = value.startsWith("-");
  const absolute = negative ? value.slice(1) : value;
  return `${negative ? "-" : ""}${absolute.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  )}`;
}

/** Swiss-style date (dd.mm.yyyy), the same format used in the PDFs. */
export function formatDate(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  return match ? `${match[3]}.${match[2]}.${match[1]}` : "—";
}

/** dd.mm.yy, for lines where space is short. */
export function formatShortDate(value: string | null | undefined): string {
  return formatDate(value).replace(/\d{2}(\d{2})$/, "$1");
}

export function formatMoney(value: string | number | null | undefined): string {
  const decimal = new Decimal(String(value ?? "0").replace(",", "."));
  const fixed = decimal.toFixed(2);
  const [integer, fraction] = fixed.split(".");
  return `CHF ${groupedInteger(integer)},${fraction}`;
}

export function formatNumber(
  value: string | number | null | undefined,
  decimals = 2,
): string {
  const decimal = new Decimal(String(value ?? "0").replace(",", "."));
  const fixed = decimal.toFixed(decimals);
  const [integer, fraction] = fixed.split(".");
  return `${groupedInteger(integer)},${fraction}`;
}

export function formatPercent(value: string | number | null | undefined): string {
  const decimal = new Decimal(String(value ?? "0").replace(",", "."));
  return `${formatNumber(decimal.mul(100).toString(), 2)}%`;
}

export function decimalInputToRate(value: FormNumericValue): string {
  const normalized = normalizeFormValue(value).replace(",", ".");
  if (!normalized) {
    return "";
  }

  try {
    return new Decimal(normalized).div(100).toString();
  } catch {
    return `invalid:${String(value)}`;
  }
}

export function rateToDecimalInput(value: FormNumericValue): string {
  const rawValue = formValueToString(value);
  const normalized = rawValue.trim();
  if (!normalized) {
    return "";
  }
  if (rawValue.startsWith("invalid:")) {
    return rawValue.slice("invalid:".length);
  }

  try {
    return new Decimal(normalized).mul(100).toFixed(4).replace(/\.?0+$/, "");
  } catch {
    return "";
  }
}
