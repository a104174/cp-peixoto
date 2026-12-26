"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { calculateQuote } from "@/domain/quotes/calculations";
import { clientInputSchema, materialInputSchema, quoteDraftSchema } from "./schemas";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { withPerf, type PerfTimer } from "@/lib/backoffice/perf";
import type { MaterialInsert } from "@/lib/supabase/database.types";
import { isQuoteStatus, QUOTE_STATUS_LABELS } from "@/domain/quotes/status";
import type { QuoteDraft } from "@/domain/quotes/types";
import { quotePersistPayload } from "./quote-payload";
import {
  normalizeLocaleDecimal,
  validateQuoteDraft,
  zodFieldErrors,
  type ActionResult,
} from "./validation";

export type { ActionResult } from "./validation";

function stringValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function normalizeDecimal(value: string | null | undefined, fallback = "0"): string {
  const text = String(value ?? "").trim();
  if (!text) {
    return fallback;
  }
  return normalizeLocaleDecimal(text) ?? fallback;
}

function authRequired(): ActionResult {
  return {
    success: false,
    code: "AUTH_REQUIRED",
    message: "A sua sessão expirou. Inicie sessão novamente.",
  };
}

// Raised by the database when something tries to change a paid quote.
const PAID_QUOTE_ERROR_CODE = "CP001";

function quoteLocked(): ActionResult & { success: false } {
  return {
    success: false,
    code: "QUOTE_LOCKED",
    message: "Este orçamento já foi pago e não pode ser alterado.",
  };
}

function revalidateQuotePages() {
  revalidatePath("/backoffice", "page");
  revalidatePath("/backoffice/orcamentos", "page");
  revalidatePath("/backoffice/orcamentos/[id]", "page");
  revalidatePath("/backoffice/clientes/[id]", "page");
}

function logDatabaseError(operation: string, error: { code?: string; message: string }) {
  console.error(`[backoffice] ${operation}`, {
    code: error.code,
    message: error.message,
  });
}

function materialIdsFromDraft(draft: QuoteDraft): string[] {
  return [
    ...new Set(
      draft.materials
        .map((line) => line.materialId)
        .filter((value): value is string => Boolean(value)),
    ),
  ];
}

async function verifyMaterialReferences(
  authenticated: Awaited<ReturnType<typeof getAuthenticatedSupabase>>,
  draft: QuoteDraft,
  perf: PerfTimer,
): Promise<ActionResult | null> {
  const ids = materialIdsFromDraft(draft);
  if (ids.length === 0) return null;
  if (!authenticated) {
    return authRequired();
  }

  const { data, error } = await authenticated.client
    .from("materials")
    .select("id")
    .in("id", ids);
  perf.mark("material-reference-query", { rows: data?.length ?? 0, ok: !error });

  if (error) {
    logDatabaseError("validate material references", error);
    return { success: false, code: "SAVE_FAILED", message: "Não foi possível validar os materiais. Tente novamente." };
  }

  if ((data ?? []).length !== ids.length) {
    return { success: false, code: "NOT_FOUND", message: "Um dos materiais selecionados já não existe." };
  }

  return null;
}

export async function createClientAction(formData: FormData): Promise<ActionResult> {
  return withPerf("client.create", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsed = clientInputSchema.safeParse({
      name: stringValue(formData, "name"),
      email: stringValue(formData, "email"),
      phone: stringValue(formData, "phone"),
      address: stringValue(formData, "address"),
      postalCode: stringValue(formData, "postalCode"),
      locality: stringValue(formData, "locality"),
      notes: stringValue(formData, "notes"),
    });
    if (!parsed.success) return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados.", fieldErrors: zodFieldErrors(parsed.error) };

    const data = {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
      postal_code: parsed.data.postalCode || null,
      locality: parsed.data.locality || null,
      notes: parsed.data.notes || null,
    };

    const { data: created, error } = await authenticated.client
      .from("clients")
      .insert(data)
      .select("id")
      .single();
    perf.mark("query", { rows: created ? 1 : 0, ok: !error });
    if (error) {
      logDatabaseError("create client", error);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível guardar o cliente." };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/clientes");
    revalidatePath("/backoffice/orcamentos/novo");
    return { success: true, id: created.id, message: "Cliente criado com sucesso." };
  });
}

export async function updateClientAction(formData: FormData): Promise<ActionResult> {
  return withPerf("client.update", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const id = stringValue(formData, "id");
    const parsedId = z.string().uuid().safeParse(id);
    const parsed = clientInputSchema.safeParse({
      name: stringValue(formData, "name"),
      email: stringValue(formData, "email"),
      phone: stringValue(formData, "phone"),
      address: stringValue(formData, "address"),
      postalCode: stringValue(formData, "postalCode"),
      locality: stringValue(formData, "locality"),
      notes: stringValue(formData, "notes"),
    });
    if (!parsedId.success || !parsed.success) {
      return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados.", fieldErrors: parsed.success ? { id: "Cliente inválido." } : zodFieldErrors(parsed.error) };
    }

    const { error } = await authenticated.client
      .from("clients")
      .update({
        name: parsed.data.name,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        address: parsed.data.address || null,
        postal_code: parsed.data.postalCode || null,
        locality: parsed.data.locality || null,
        notes: parsed.data.notes || null,
      })
      .eq("id", id);
    perf.mark("query", { ok: !error });

    if (error) {
      logDatabaseError("update client", error);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível guardar o cliente." };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/clientes");
    revalidatePath("/backoffice/orcamentos/novo");
    revalidatePath("/backoffice/orcamentos", "page");
    return { success: true, id, message: "Cliente atualizado." };
  });
}

async function toggleActive(
  table: "clients" | "materials",
  id: string,
): Promise<ActionResult> {
  return withPerf(`${table === "clients" ? "client" : "material"}.toggle`, async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) return { success: false, code: "NOT_FOUND", message: "Registo não encontrado." };

    const { data, error } = await authenticated.client
      .from(table)
      .select("is_active")
      .eq("id", id)
      .maybeSingle();
    perf.mark("state-query", { rows: data ? 1 : 0, ok: !error });

    if (error) {
      logDatabaseError("load record state", error);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível alterar o estado." };
    }
    if (!data) return { success: false, code: "NOT_FOUND", message: "Registo não encontrado." };

    const { error: updateError } = await authenticated.client
      .from(table)
      .update({ is_active: !data.is_active })
      .eq("id", id);
    perf.mark("update", { ok: !updateError });

    if (updateError) {
      logDatabaseError("toggle record state", updateError);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível alterar o estado." };
    }

    revalidatePath("/backoffice");
    revalidatePath(`/backoffice/${table === "clients" ? "clientes" : "materiais"}`);
    revalidatePath("/backoffice/orcamentos/novo");
    return { success: true };
  });
}

export async function toggleClientActiveAction(id: string): Promise<ActionResult> {
  return toggleActive("clients", id);
}

export async function toggleMaterialActiveAction(id: string): Promise<ActionResult> {
  return toggleActive("materials", id);
}

function readMaterialInput(formData: FormData) {
  return {
    name: stringValue(formData, "name"),
    consumptionPerM2: stringValue(formData, "consumptionPerM2"),
    pricePerKg: stringValue(formData, "pricePerKg"),
    pricePerContainer: stringValue(formData, "pricePerContainer"),
  };
}

function toMaterialRow(input: z.infer<typeof materialInputSchema>): MaterialInsert {
  const consumptionPerM2 = input.consumptionPerM2
    ? normalizeDecimal(input.consumptionPerM2)
    : null;
  const pricePerKg = input.pricePerKg ? normalizeDecimal(input.pricePerKg) : null;
  const pricePerContainer = input.pricePerContainer
    ? normalizeDecimal(input.pricePerContainer)
    : null;
  const calculationType: MaterialInsert["calculation_type"] = consumptionPerM2
    ? "per_m2"
    : "fixed";

  return {
    name: input.name,
    consumption_per_m2: consumptionPerM2,
    price_per_kg: pricePerKg,
    price_per_container: pricePerContainer,
    // These two legacy constraints remain NOT NULL in the original table.
    // They are derived technical values; the active catalogue uses the fields above.
    calculation_type: calculationType,
    unit: "kg",
  };
}

export async function createMaterialAction(formData: FormData): Promise<ActionResult> {
  return withPerf("material.create", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsed = materialInputSchema.safeParse(readMaterialInput(formData));
    if (!parsed.success) return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados.", fieldErrors: zodFieldErrors(parsed.error) };

    const { data: created, error } = await authenticated.client
      .from("materials")
      .insert(toMaterialRow(parsed.data))
      .select("id")
      .single();
    perf.mark("query", { rows: created ? 1 : 0, ok: !error });
    if (error) {
      logDatabaseError("create material", error);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível guardar o material." };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/materiais");
    revalidatePath("/backoffice/orcamentos/novo");
    return { success: true, id: created.id, message: "Material criado com sucesso." };
  });
}

export async function createMaterialFromQuoteAction(formData: FormData): Promise<ActionResult> {
  return withPerf("material.create-from-quote", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsed = materialInputSchema.safeParse(readMaterialInput(formData));
    if (!parsed.success) {
      return {
        success: false,
        code: "VALIDATION_ERROR",
        message: "Verifique os campos assinalados.",
        fieldErrors: zodFieldErrors(parsed.error),
      };
    }

    const { data: candidates, error: lookupError } = await authenticated.client
      .from("materials")
      .select("id,name");
    perf.mark("duplicate-check", { rows: candidates?.length ?? 0, ok: !lookupError });

    if (lookupError) {
      logDatabaseError("check existing material", lookupError);
      return {
        success: false,
        code: "SAVE_FAILED",
        message: "Não foi possível verificar o catálogo.",
      };
    }

    const normalizedName = parsed.data.name.trim().toLocaleLowerCase("pt-PT");
    const equivalent = (candidates ?? []).find(
      (candidate) => candidate.name.trim().toLocaleLowerCase("pt-PT") === normalizedName,
    );

    if (equivalent) {
      revalidatePath("/backoffice");
      revalidatePath("/backoffice/materiais");
      revalidatePath("/backoffice/orcamentos/novo");
      return {
        success: true,
        id: equivalent.id,
        message: "Este material já existe no catálogo e foi associado.",
      };
    }

    const { data: created, error } = await authenticated.client
      .from("materials")
      .insert(toMaterialRow(parsed.data))
      .select("id")
      .single();
    perf.mark("query", { rows: created ? 1 : 0, ok: !error });
    if (error) {
      logDatabaseError("create material from quote", error);
      return {
        success: false,
        code: "SAVE_FAILED",
        message: "Não foi possível guardar o material no catálogo.",
      };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/materiais");
    revalidatePath("/backoffice/orcamentos/novo");
    return {
      success: true,
      id: created.id,
      message: "Material adicionado ao catálogo.",
    };
  });
}

export async function updateMaterialAction(formData: FormData): Promise<ActionResult> {
  return withPerf("material.update", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const id = stringValue(formData, "id");
    const parsedId = z.string().uuid().safeParse(id);
    const parsed = materialInputSchema.safeParse(readMaterialInput(formData));
    if (!parsedId.success || !parsed.success) return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados.", fieldErrors: parsed.success ? { id: "Material inválido." } : zodFieldErrors(parsed.error) };

    const { error } = await authenticated.client
      .from("materials")
      .update(toMaterialRow(parsed.data))
      .eq("id", id);
    perf.mark("query", { ok: !error });

    if (error) {
      logDatabaseError("update material", error);
      return { success: false, code: "SAVE_FAILED", message: "Não foi possível guardar o material." };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/materiais");
    revalidatePath("/backoffice/orcamentos/novo");
    revalidatePath("/backoffice/orcamentos", "layout");
    return { success: true, id, message: "Material atualizado." };
  });
}

export type SaveQuoteResult = ActionResult & {
  quoteId?: string;
  quoteNumber?: string;
};

export async function saveQuoteAction(input: unknown): Promise<SaveQuoteResult> {
  return withPerf("quote.save", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsed = quoteDraftSchema.safeParse(input);
    if (!parsed.success) return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados e tente novamente.", fieldErrors: zodFieldErrors(parsed.error) };

    const draft = parsed.data as QuoteDraft;
    const fieldErrors = validateQuoteDraft(draft);
    perf.mark("validation", { ok: Object.keys(fieldErrors).length === 0 });
    if (Object.keys(fieldErrors).length > 0) {
      return { success: false, code: "VALIDATION_ERROR", message: "Verifique os campos assinalados e tente novamente.", fieldErrors };
    }

    const referenceError = await verifyMaterialReferences(authenticated, draft, perf);
    if (referenceError) return referenceError;

    const result = calculateQuote(draft);
    const { data, error } = await authenticated.client.rpc("save_quote", {
      payload: quotePersistPayload(draft, result),
    });
    perf.mark("rpc", { rows: data ? 1 : 0, ok: !error && Boolean(data) });

    if (error?.code === PAID_QUOTE_ERROR_CODE) return quoteLocked();
    if (error || !data) {
      if (error) logDatabaseError("save quote", error);
      return {
        success: false,
        code: "SAVE_FAILED",
        message: "Não foi possível guardar o orçamento. Tente novamente.",
      };
    }

    revalidatePath("/backoffice");
    revalidatePath("/backoffice/orcamentos");
    revalidatePath(`/backoffice/orcamentos/${data.id}`);
    return { success: true, quoteId: data.id, quoteNumber: data.quote_number, message: draft.id ? "Alterações guardadas." : `Orçamento ${data.quote_number} criado com sucesso.` };
  });
}

export async function deleteQuoteAction(id: string): Promise<ActionResult> {
  return withPerf("quote.delete", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) {
      return {
        success: false,
        code: "NOT_FOUND",
        message: "Orçamento não encontrado.",
      };
    }

    const { data, error } = await authenticated.client.rpc("soft_delete_quote", {
      target_quote_id: parsedId.data,
    });
    perf.mark("rpc", { rows: data ? 1 : 0, ok: !error });

    if (error?.code === PAID_QUOTE_ERROR_CODE) return quoteLocked();
    if (error) {
      logDatabaseError("delete quote", error);
      return {
        success: false,
        code: "SAVE_FAILED",
        message: "Não foi possível eliminar o orçamento. Tente novamente.",
      };
    }
    if (!data) {
      return {
        success: false,
        code: "NOT_FOUND",
        message: "Orçamento não encontrado.",
      };
    }

    revalidateQuotePages();

    return {
      success: true,
      id: parsedId.data,
      message: "Orçamento eliminado.",
    };
  });
}

export async function setQuoteStatusAction(
  id: string,
  status: unknown,
): Promise<ActionResult> {
  return withPerf("quote.status", async (perf) => {
    const authenticated = await getAuthenticatedSupabase();
    perf.mark("auth", { authenticated: Boolean(authenticated) });
    if (!authenticated) return authRequired();

    if (!isQuoteStatus(status)) {
      return { success: false, code: "VALIDATION_ERROR", message: "Estado inválido." };
    }

    const notFound: ActionResult = {
      success: false,
      code: "NOT_FOUND",
      message: "Orçamento não encontrado.",
    };
    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) return notFound;

    const { data, error } = await authenticated.client.rpc("set_quote_status", {
      target_quote_id: parsedId.data,
      new_status: status,
    });
    perf.mark("rpc", { rows: data ? 1 : 0, ok: !error });

    if (error?.code === PAID_QUOTE_ERROR_CODE) return quoteLocked();
    if (error) {
      logDatabaseError("set quote status", error);
      return {
        success: false,
        code: "SAVE_FAILED",
        message: "Não foi possível alterar o estado. Tente novamente.",
      };
    }
    if (!data) return notFound;

    revalidateQuotePages();
    return {
      success: true,
      id: parsedId.data,
      message: `Estado alterado para ${QUOTE_STATUS_LABELS[status]}.`,
    };
  });
}
