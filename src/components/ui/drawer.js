"use client";

import { useEffect, useRef } from "react";

const placements = {
  bottom: "inset-x-0 top-auto bottom-0 max-h-[calc(var(--vvh,100dvh)*0.88)] rounded-t-3xl pb-[env(safe-area-inset-bottom,0px)]",
  dropdown: "inset-x-0 bottom-auto top-[var(--header-offset,4.5rem)] max-h-[min(70dvh,32rem)] rounded-b-3xl",
  fullscreen: "inset-0 h-vvh max-h-none",
  right: "inset-y-0 left-auto right-0 h-vvh max-h-none max-w-[min(100%,25rem)] rounded-l-3xl pt-[env(safe-area-inset-top,0px)]",
};

export function Drawer({ open, onClose, children, placement = "bottom", label = "Options", labelledBy, className = "", closeOnBack = false }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    const onPop = () => closeRef.current();
    if (closeOnBack) {
      // Reloading while the cart is open can leave its history entry in place.
      if (!history.state?.maranDrawer) {
        history.pushState({ ...history.state, maranDrawer: true }, "", location.href);
      }
      window.addEventListener("popstate", onPop);
    }
    return () => {
      if (closeOnBack) {
        window.removeEventListener("popstate", onPop);
        if (history.state?.maranDrawer) history.back();
      }
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open, closeOnBack]);

  return (
    <dialog
      ref={ref}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      className={`fixed m-0 w-full max-w-none overflow-hidden border-0 bg-farm-cream p-0 shadow-elevated backdrop:bg-black/50 ${placements[placement] || placements.bottom} ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && <div className="flex max-h-[inherit] min-h-0 h-full flex-col">{children}</div>}
    </dialog>
  );
}
