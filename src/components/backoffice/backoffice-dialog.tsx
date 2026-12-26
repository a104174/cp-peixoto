"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE_SELECTOR =
  "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

type BackofficeDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Turn off for forms, where a stray tap would lose what was typed. */
  dismissOnBackdrop?: boolean;
  placement?: "center" | "side";
  children: React.ReactNode;
};

function getFocusableElements(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true",
  );
}

const subscribeToNothing = () => () => {};

export function BackofficeDialog({
  open,
  onClose,
  dismissOnBackdrop = true,
  placement = "center",
  children,
}: BackofficeDialogProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  // A dialog can already be open when the page loads. The server cannot render
  // it, so it only appears once the browser has taken over the page.
  const inBrowser = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const visible = open && inBrowser;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!visible) return;

    const dialog = backdropRef.current?.querySelector<HTMLElement>("[data-bo-dialog]");
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;

    const focusable = dialog ? getFocusableElements(dialog) : [];
    // On touch screens, focusing a field would open the keyboard right away.
    const preferred = window.matchMedia("(pointer: fine)").matches
      ? dialog?.querySelector<HTMLElement>("[data-autofocus]")
      : null;
    (preferred ?? focusable[0])?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab" || !dialog) return;

      const controls = getFocusableElements(dialog);
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      previouslyFocused?.focus();
    };
  }, [visible]);

  if (!visible) return null;

  return createPortal(
    <div
      className={`bo-dialog-backdrop is-${placement}`}
      onMouseDown={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) onCloseRef.current();
      }}
      ref={backdropRef}
    >
      {children}
    </div>,
    document.body,
  );
}
