export const QUOTE_STATUSES = ["active", "finalized", "paid"] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  active: "Ativo",
  finalized: "Finalizado",
  paid: "Pago",
};

export const QUOTE_STATUS_PLURAL_LABELS: Record<QuoteStatus, string> = {
  active: "Ativos",
  finalized: "Finalizados",
  paid: "Pagos",
};

export function isQuoteStatus(value: unknown): value is QuoteStatus {
  return QUOTE_STATUSES.some((status) => status === value);
}

export function groupQuotesByStatus<T extends { status: QuoteStatus }>(
  quotes: readonly T[],
): Record<QuoteStatus, T[]> {
  const groups: Record<QuoteStatus, T[]> = { active: [], finalized: [], paid: [] };
  for (const quote of quotes) groups[quote.status].push(quote);
  return groups;
}
