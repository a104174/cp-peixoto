"use client";

import { useEffect, useId, useRef, useState } from "react";

import { BackofficeIcon, type BackofficeIconName } from "./backoffice-icon";

type PopoverMenuProps = {
  label: string;
  icon: BackofficeIconName;
  /** Write the label next to the icon. */
  showLabel?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Icon button that opens a small panel. Closes on outside tap, Escape or choice. */
export function PopoverMenu({
  label,
  icon,
  showLabel = false,
  className = "",
  children,
}: PopoverMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className={`bo-popover ${className}`} ref={rootRef}>
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label={label}
        className="bo-popover-trigger"
        onClick={() => setOpen((current) => !current)}
        ref={triggerRef}
        title={showLabel ? undefined : label}
        type="button"
      >
        <BackofficeIcon name={icon} size={20} />
        {showLabel ? <span>{label}</span> : null}
      </button>
      {open ? (
        <div
          className="bo-popover-panel"
          id={panelId}
          onClick={(event) => {
            // Submit buttons must stay mounted until their form is sent.
            if ((event.target as HTMLElement).closest("a, button[type='button']")) setOpen(false);
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
