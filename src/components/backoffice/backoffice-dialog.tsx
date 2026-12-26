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

/** Anything smaller is a browser toolbar moving, not a keyboard. */
const MIN_KEYBOARD_HEIGHT_PX = 120;
/** Below this there is no room for a fixed header and footer. */
const SHORT_HEIGHT_PX = 420;

/**
 * Keeps the backdrop on the part of the screen the on-screen keyboard leaves
 * free. Phones and tablets draw the keyboard over the page without resizing it.
 */
function followVisibleArea(backdrop: HTMLElement): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};

  function update() {
    if (!viewport) return;
    // While zoomed in, the visible area says nothing about the keyboard.
    const covered = document.documentElement.clientHeight - viewport.height;
    const keyboardOpen = viewport.scale < 1.05 && covered > MIN_KEYBOARD_HEIGHT_PX;
    backdrop.toggleAttribute("data-keyboard", keyboardOpen);
    backdrop.toggleAttribute("data-short", keyboardOpen && viewport.height < SHORT_HEIGHT_PX);
    if (keyboardOpen) {
      backdrop.style.setProperty("--bo-visible-top", `${viewport.offsetTop}px`);
      backdrop.style.setProperty("--bo-visible-height", `${viewport.height}px`);
    } else {
      backdrop.style.removeProperty("--bo-visible-top");
      backdrop.style.removeProperty("--bo-visible-height");
    }
  }

  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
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

    const stopFollowing = backdropRef.current ? followVisibleArea(backdropRef.current) : null;

    if (dialog) {
      // On touch screens, focusing a field would open the keyboard right away,
      // so the dialog itself takes the focus.
      const withMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      dialog.tabIndex = -1;
      const target = withMouse
        ? dialog.querySelector<HTMLElement>("[data-autofocus]") ?? getFocusableElements(dialog)[0]
        : null;
      (target ?? dialog).focus({ preventScroll: true });
    }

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

      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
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
      stopFollowing?.();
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
