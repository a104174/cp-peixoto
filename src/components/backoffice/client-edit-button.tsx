"use client";

import { useState } from "react";

import type { ClientSummary } from "@/lib/backoffice/data";
import { BackofficeIcon } from "./backoffice-icon";
import { ClientPanel } from "./client-panel";
import { Toast, type Feedback } from "./toast";

/** Edits the client without leaving the client page. */
export function ClientEditButton({ client }: { client: ClientSummary }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  return (
    <>
      <button
        aria-label="Editar cliente"
        className="bo-circle-button"
        onClick={() => {
          setFeedback(null);
          setOpen(true);
        }}
        title="Editar cliente"
        type="button"
      >
        <BackofficeIcon name="edit" size={20} />
      </button>
      {open ? (
        <ClientPanel
          client={client}
          onClose={() => setOpen(false)}
          onSaved={(_, message) => {
            setOpen(false);
            setFeedback({ type: "success", message });
          }}
        />
      ) : null}
      <Toast feedback={feedback} onDismiss={() => setFeedback(null)} />
    </>
  );
}
