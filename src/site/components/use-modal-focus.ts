"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * What a modal request dialog owes keyboard and screen-reader users, in one
 * place for the Kazakhstan site and the UAE and Czech ones: the focus moves
 * into the dialog when it opens, Tab stays inside it, Escape closes it, and
 * the focus goes back to the button that opened it. The page under it stops
 * scrolling while it is open.
 */
export function useModalFocus(open: boolean, close: () => void, panelRef: RefObject<HTMLElement | null>, initialSelector = 'input[name="name"]') {
  // The latest `close`, so a parent that passes a new function each render does
  // not re-run the effect — which would pull the focus back to the first field.
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    document.body.classList.add("modal-open");
    (panel?.querySelector<HTMLElement>(initialSelector) ?? panel?.querySelector<HTMLElement>("button"))?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeRef.current(); return; }
      if (event.key !== "Tab" || !panel) return;
      const controls = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input, textarea, [tabindex="0"]'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      else if (!panel.contains(document.activeElement)) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [open, panelRef, initialSelector]);
}
