"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  type QuoteStatus,
} from "@/domain/quotes/status";
import { setQuoteStatusAction } from "@/lib/backoffice/actions";
import { ConfirmDialog } from "./confirm-dialog";
import { QuoteStatusBadge } from "./quote-status-badge";

type QuoteStatusControlProps = {
  quoteId: string;
  quoteNumber: string;
  status: QuoteStatus;
  hasUnsavedChanges: boolean;
  disabled: boolean;
  onChanged: (status: QuoteStatus) => void;
  onFeedback: (feedback: { type: "success" | "error"; message: string }) => void;
};

export function QuoteStatusControl({
  quoteId,
  quoteNumber,
  status,
  hasUnsavedChanges,
  disabled,
  onChanged,
  onFeedback,
}: QuoteStatusControlProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirmingPaid, setConfirmingPaid] = useState(false);

  async function changeStatus(next: QuoteStatus) {
    if (pending) return;
    setPending(true);
    try {
      const result = await setQuoteStatusAction(quoteId, next);
      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        onFeedback({ type: "error", message: result.message });
        return;
      }
      onChanged(next);
      onFeedback({ type: "success", message: result.message ?? "Estado alterado." });
      router.refresh();
    } catch {
      onFeedback({
        type: "error",
        message: "Não foi possível alterar o estado. Tente novamente.",
      });
    } finally {
      setPending(false);
      setConfirmingPaid(false);
    }
  }

  if (status === "paid") {
    return (
      <section aria-label="Estado do orçamento" className="bo-quote-status is-locked">
        <QuoteStatusBadge status="paid" />
        <p>Orçamento pago e bloqueado. Pode consultar e gerar os PDFs, mas já não pode ser alterado.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="quote-status-label" className="bo-quote-status">
      <strong id="quote-status-label">Estado</strong>
      <div aria-labelledby="quote-status-label" className="bo-quote-status-options" role="group">
        {QUOTE_STATUSES.map((option) => (
          <button
            aria-pressed={option === status}
            className={`bo-quote-status-option is-quote-${option}`}
            disabled={disabled || pending || (option === "paid" && hasUnsavedChanges)}
            key={option}
            onClick={() => {
              if (option === status) return;
              if (option === "paid") setConfirmingPaid(true);
              else void changeStatus(option);
            }}
            type="button"
          >
            {QUOTE_STATUS_LABELS[option]}
          </button>
        ))}
      </div>
      <p>
        {hasUnsavedChanges
          ? "Guarde as alterações antes de marcar como pago."
          : "Depois de pago, o orçamento fica bloqueado."}
      </p>
      <ConfirmDialog
        confirmLabel="Marcar como pago"
        confirmTone="primary"
        confirmingLabel="A guardar…"
        description={`O orçamento ${quoteNumber} ficará bloqueado: não poderá ser editado, eliminado nem voltar a outro estado.`}
        onCancel={() => {
          if (!pending) setConfirmingPaid(false);
        }}
        onConfirm={() => void changeStatus("paid")}
        open={confirmingPaid}
        pending={pending}
        title="Marcar como pago?"
      />
    </section>
  );
}
