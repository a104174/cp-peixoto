"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BackofficeIcon } from "@/components/backoffice/backoffice-icon";
import { ConfirmDialog } from "@/components/backoffice/confirm-dialog";
import { QuoteStatusBadge } from "@/components/backoffice/quote-status-badge";
import { formatDate, formatMoney, formatNumber, formatShortDate } from "@/domain/quotes/format";
import { sumNetValue } from "@/domain/quotes/totals";
import { deleteQuoteAction } from "@/lib/backoffice/actions";
import type { QuoteListItem } from "@/lib/backoffice/data";

type QuoteListProps = {
  quotes: QuoteListItem[];
  hasQuery: boolean;
  successFeedbackAlreadyVisible: boolean;
};

type ListFeedback = {
  type: "success" | "error";
  message: string;
};

export function QuoteList({
  quotes,
  hasQuery,
  successFeedbackAlreadyVisible,
}: QuoteListProps) {
  const router = useRouter();
  const [deletedQuoteIds, setDeletedQuoteIds] = useState<Set<string>>(() => new Set());
  const [quoteToDelete, setQuoteToDelete] = useState<QuoteListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<ListFeedback | null>(null);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const visibleQuotes = quotes.filter((quote) => !deletedQuoteIds.has(quote.id));

  useEffect(() => {
    if (feedback?.type !== "success") return;

    if (successFeedbackAlreadyVisible) {
      document.getElementById("quote-list-deleted-feedback")?.focus();
    } else {
      feedbackRef.current?.focus();
    }
  }, [feedback, successFeedbackAlreadyVisible]);

  function openRow(event: React.MouseEvent<HTMLTableRowElement>, quoteId: string) {
    if ((event.target as HTMLElement).closest("a, button")) return;
    router.push(`/backoffice/orcamentos/${quoteId}`);
  }

  async function confirmDeleteQuote() {
    if (!quoteToDelete || isDeleting) return;

    setIsDeleting(true);
    setFeedback(null);
    try {
      const result = await deleteQuoteAction(quoteToDelete.id);
      if (!result.success) {
        if (result.code === "AUTH_REQUIRED") {
          setQuoteToDelete(null);
          router.push("/backoffice/login?reason=session-expired");
          return;
        }
        setFeedback({ type: "error", message: result.message });
        setQuoteToDelete(null);
        return;
      }

      setDeletedQuoteIds((current) => new Set(current).add(quoteToDelete.id));
      setFeedback({ type: "success", message: "Orçamento eliminado." });
      setQuoteToDelete(null);
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível eliminar o orçamento. Tente novamente.",
      });
      setQuoteToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      {feedback && (feedback.type === "error" || !successFeedbackAlreadyVisible) ? (
        <p
          aria-live="polite"
          className={`bo-form-feedback bo-global-feedback bo-quote-delete-feedback${feedback.type === "error" ? " is-error" : ""} bo-quote-list-feedback`}
          ref={feedbackRef}
          role={feedback.type === "error" ? "alert" : "status"}
          tabIndex={feedback.type === "success" ? -1 : undefined}
        >
          {feedback.message}
        </p>
      ) : null}

      {visibleQuotes.length === 0 ? (
        <div className="bo-empty-state">
          <h2>{hasQuery ? "Nenhum orçamento encontrado" : "Ainda não existem orçamentos"}</h2>
          <p>{hasQuery ? "Tente outra pesquisa ou outro estado." : "Crie o primeiro orçamento para começar o histórico."}</p>
        </div>
      ) : (
        <>
          <p className="bo-list-head">
            <span>{visibleQuotes.length} {visibleQuotes.length === 1 ? "orçamento" : "orçamentos"}</span>
            <strong>{formatMoney(sumNetValue(visibleQuotes))}</strong>
          </p>
          <table className="bo-table bo-quote-table">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Cliente</th>
                <th>Local da obra</th>
                <th>Data</th>
                <th>Estado</th>
                <th className="is-number is-optional">Área</th>
                <th className="is-number">Valor líquido</th>
                <th><span className="bo-sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleQuotes.map((quote) => (
                <tr className="is-clickable" key={quote.id} onClick={(event) => openRow(event, quote.id)}>
                  <td className="is-main">
                    <span className="bo-table-mobile-title">{quote.client_name_snapshot ?? "Sem cliente"}</span>
                    <Link className="bo-table-primary-link" href={`/backoffice/orcamentos/${quote.id}`}>
                      {quote.quote_number}
                    </Link>
                    <small className="bo-table-meta">
                      {[formatShortDate(quote.quote_date), quote.project_location].filter(Boolean).join(" · ")}
                    </small>
                  </td>
                  <td>
                    {quote.client_id ? (
                      <Link className="bo-table-link" href={`/backoffice/clientes/${quote.client_id}`}>
                        {quote.client_name_snapshot ?? "Ver cliente"}
                      </Link>
                    ) : quote.client_name_snapshot ?? "Sem cliente"}
                  </td>
                  <td>{quote.project_location ?? "—"}</td>
                  <td>{formatDate(quote.quote_date)}</td>
                  <td className="is-status"><QuoteStatusBadge status={quote.status} /></td>
                  <td className="is-number is-optional">{quote.area ? `${formatNumber(quote.area)} ${quote.area_unit}` : "—"}</td>
                  <td className="is-number is-value"><strong>{formatMoney(quote.net_value)}</strong></td>
                  <td className="is-actions">
                    <div className="bo-quote-list-actions">
                      <Link className="bo-link-button" href={`/backoffice/orcamentos/${quote.id}`}>
                        Abrir
                      </Link>
                      {quote.status !== "paid" ? (
                        <button
                          aria-label={`Eliminar orçamento ${quote.quote_number}`}
                          className="bo-icon-button is-danger"
                          onClick={() => {
                            setFeedback(null);
                            setQuoteToDelete(quote);
                          }}
                          title="Eliminar orçamento"
                          type="button"
                        >
                          <BackofficeIcon name="trash" size={18} />
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td aria-hidden="true" className="is-arrow"><BackofficeIcon name="arrow" size={16} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <ConfirmDialog
        confirmLabel="Eliminar orçamento"
        confirmingLabel="A eliminar…"
        description={`O orçamento ${quoteToDelete?.quote_number ?? ""} será removido do backoffice e deixará de aparecer no histórico do cliente.`}
        onCancel={() => {
          if (!isDeleting) setQuoteToDelete(null);
        }}
        onConfirm={confirmDeleteQuote}
        open={Boolean(quoteToDelete)}
        pending={isDeleting}
        title="Eliminar orçamento?"
      />
    </>
  );
}
