"use client";

import { useEffect, useRef } from "react";

import { BackofficeIcon } from "./backoffice-icon";

export type Feedback = { type: "success" | "error"; message: string };

const SUCCESS_DURATION_MS = 4_000;

/** Always visible wherever the user is on the page. Errors stay until closed. */
export function Toast({
  feedback,
  onDismiss,
}: {
  feedback: Feedback | null;
  onDismiss: () => void;
}) {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (feedback?.type !== "success") return;
    const timer = window.setTimeout(() => onDismissRef.current(), SUCCESS_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (!feedback) return null;

  return (
    <div
      className={`bo-toast is-${feedback.type}`}
      role={feedback.type === "error" ? "alert" : "status"}
    >
      <p>{feedback.message}</p>
      <button aria-label="Fechar aviso" onClick={onDismiss} type="button">
        <BackofficeIcon name="close" size={16} />
      </button>
    </div>
  );
}
