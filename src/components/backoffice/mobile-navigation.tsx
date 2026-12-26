"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { BackofficeIcon } from "./backoffice-icon";

// Keep in sync with the breakpoint that hides the sidebar in backoffice.css.
const DESKTOP_QUERY = "(min-width: 901px)";

export function MobileNavigation({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab" || !panelRef.current) return;
      const controls = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          "a, button, input, [tabindex]:not([tabindex='-1'])",
        ),
      );
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    // Rotating a tablet can bring the sidebar back while the menu is open.
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onViewportChange = () => {
      if (desktop.matches) setOpen(false);
    };

    desktop.addEventListener("change", onViewportChange);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", onViewportChange);
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [open]);

  return (
    <div className="bo-mobile-navigation">
      <button
        aria-controls={open ? "bo-mobile-drawer" : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Abrir menu"
        className="bo-mobile-menu-button"
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
      >
        <BackofficeIcon name="menu" />
      </button>
      {/* Rendered in <body>: the sticky header would otherwise clip the panel. */}
      {open ? createPortal(
        <div className="bo-mobile-drawer-layer">
          <button
            aria-label="Fechar menu"
            className="bo-mobile-drawer-backdrop"
            onClick={() => setOpen(false)}
            tabIndex={-1}
            type="button"
          />
          <div
            aria-label="Menu do backoffice"
            aria-modal="true"
            className="bo-mobile-drawer"
            id="bo-mobile-drawer"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setOpen(false);
            }}
            ref={panelRef}
            role="dialog"
          >
            <button
              aria-label="Fechar menu"
              className="bo-mobile-drawer-close"
              onClick={() => setOpen(false)}
              type="button"
            >
              <BackofficeIcon name="close" />
            </button>
            {children}
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
