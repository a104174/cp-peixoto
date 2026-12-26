"use client";

import { BackofficeDialog } from "./backoffice-dialog";
import { BackofficeIcon } from "./backoffice-icon";

type FormPanelProps = {
  open: boolean;
  title: string;
  submitLabel: string;
  pending: boolean;
  error?: string | null;
  /** Secondary action for the record being edited, such as archiving it. */
  secondaryAction?: { label: string; onClick: () => void } | null;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
};

/** Create/edit form: side panel on a computer, full screen on a phone. */
export function FormPanel({
  open,
  title,
  submitLabel,
  pending,
  error,
  secondaryAction,
  onClose,
  onSubmit,
  children,
}: FormPanelProps) {
  return (
    <BackofficeDialog dismissOnBackdrop={false} onClose={onClose} open={open} placement="side">
      <form
        aria-labelledby="bo-form-panel-title"
        aria-modal="true"
        className="bo-panel"
        data-bo-dialog
        noValidate
        onSubmit={onSubmit}
        role="dialog"
      >
        <header className="bo-panel-header">
          <h2 id="bo-form-panel-title">{title}</h2>
          <button aria-label="Fechar" className="bo-icon-button" onClick={onClose} type="button">
            <BackofficeIcon name="close" size={20} />
          </button>
        </header>
        <div className="bo-panel-body">
          {children}
          {error ? <p className="bo-form-error" role="alert">{error}</p> : null}
        </div>
        <footer className="bo-panel-footer">
          {secondaryAction ? (
            <button
              className="bo-button bo-button-remove"
              disabled={pending}
              onClick={secondaryAction.onClick}
              type="button"
            >
              {secondaryAction.label}
            </button>
          ) : null}
          <button className="bo-button bo-button-secondary" onClick={onClose} type="button">
            Cancelar
          </button>
          <button className="bo-button bo-button-primary" disabled={pending} type="submit">
            {pending ? "A guardar…" : submitLabel}
          </button>
        </footer>
      </form>
    </BackofficeDialog>
  );
}
