import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAuthenticatedSupabase: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  getAuthenticatedSupabase: mocks.getAuthenticatedSupabase,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { groupQuotesByStatus, isQuoteStatus } from "../src/domain/quotes/status";
import { deleteQuoteAction, setQuoteStatusAction } from "../src/lib/backoffice/actions";

const quoteId = "00000000-0000-4000-8000-000000000101";
const paidError = { data: null, error: { code: "CP001", message: "quote is paid" } };

describe("estado dos orçamentos", () => {
  const rpc = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthenticatedSupabase.mockResolvedValue({ client: { rpc } });
  });

  it("agrupa os orçamentos por estado", () => {
    const groups = groupQuotesByStatus([
      { id: 1, status: "active" as const },
      { id: 2, status: "paid" as const },
      { id: 3, status: "active" as const },
    ]);
    expect(groups.active.map((quote) => quote.id)).toEqual([1, 3]);
    expect(groups.finalized).toEqual([]);
    expect(groups.paid).toHaveLength(1);
    expect(isQuoteStatus("toString")).toBe(false);
  });

  it("altera o estado e revalida a ficha do cliente", async () => {
    rpc.mockResolvedValue({ data: "finalized", error: null });

    expect(await setQuoteStatusAction(quoteId, "finalized")).toMatchObject({
      success: true,
      message: "Estado alterado para Finalizado.",
    });
    expect(rpc).toHaveBeenCalledWith("set_quote_status", {
      target_quote_id: quoteId,
      new_status: "finalized",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/backoffice/clientes/[id]", "page");
  });

  it("rejeita sessão, ID e estado inválidos sem chamar a base de dados", async () => {
    mocks.getAuthenticatedSupabase.mockResolvedValueOnce(null);
    expect(await setQuoteStatusAction(quoteId, "paid")).toMatchObject({ code: "AUTH_REQUIRED" });
    expect(await setQuoteStatusAction("invalid", "paid")).toMatchObject({ code: "NOT_FOUND" });
    expect(await setQuoteStatusAction(quoteId, "cancelled")).toMatchObject({ code: "VALIDATION_ERROR" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("explica que um orçamento pago não pode ser alterado nem eliminado", async () => {
    rpc.mockResolvedValue(paidError);
    expect(await setQuoteStatusAction(quoteId, "active")).toMatchObject({ code: "QUOTE_LOCKED" });
    expect(await deleteQuoteAction(quoteId)).toMatchObject({ code: "QUOTE_LOCKED" });
  });
});
