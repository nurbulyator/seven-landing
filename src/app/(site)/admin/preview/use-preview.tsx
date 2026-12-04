"use client";

import { useEffect, useState } from "react";
import { PREVIEW_DRAFT, PREVIEW_FOCUS, PREVIEW_READY } from "./messages";

type Draft = { values: Record<string, string>; pictures?: Record<string, string> };

/** The first element whose own text holds the given words: where a block is on the page. */
function findText(text: string): HTMLElement | null {
  const needle = text.replace(/\s+/g, " ").trim().slice(0, 60).toLowerCase();
  if (needle.length < 3) return null;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || parent.closest("script, style, [hidden]")) continue;
    // A heading can be split across lines and spans; its block reads it whole.
    const block = parent.closest("h1, h2, h3, h4, p, li, a, button, span, div") as HTMLElement | null;
    const value = (block?.textContent ?? "").replace(/\s+/g, " ").toLowerCase();
    if (value.includes(needle) && block && block.getClientRects().length) return block;
  }
  return null;
}

/**
 * A page rendered from the texts the CMS beside it posts. Only messages from
 * the window that framed it, on this origin, are taken. It is for reading:
 * links do not navigate and forms do not send — a draft must never become a
 * real request.
 *
 * `render` builds the page's content from the draft; `selectors` names where a
 * block stands, and a block without one is found by its heading's text.
 */
/** Shared, so a page without selectors does not hand the effect a new object on every render. */
const noSelectors: Readonly<Record<string, string>> = {};

/** Where the shared blocks of the UAE and Czech pages stand; see `sections/page-blocks.ts`. */
export const sectionChromeSelectors: Readonly<Record<string, string>> = { header: ".site-header", footer: "footer" };

export function usePreviewDraft<T>(initial: T, render: (draft: Draft) => T, selectors: Readonly<Record<string, string>> = noSelectors): T {
  const [content, setContent] = useState(initial);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { type?: string; values?: Record<string, string>; pictures?: Record<string, string>; block?: string; text?: string } | null;
      if (data?.type === PREVIEW_DRAFT && data.values) {
        setContent(render({ values: data.values, pictures: data.pictures }));
      } else if (data?.type === PREVIEW_FOCUS && data.block) {
        const selector = selectors[data.block];
        const target = (selector ? document.querySelector<HTMLElement>(selector) : null) ?? (data.text ? findText(data.text) : null);
        if (!target) return;
        target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        target.classList.remove("cms-preview-focus");
        void target.offsetWidth;
        target.classList.add("cms-preview-focus");
      }
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest("a[href]");
      if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
    };
    const onSubmit = (event: SubmitEvent) => { event.preventDefault(); event.stopPropagation(); };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    if (window.parent !== window) window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [render, selectors]);

  return content;
}

/** The outline that marks the block the editor just opened. */
export function PreviewFocusStyle() {
  return <style>{"@keyframes cms-preview-focus{0%,55%{outline-color:#11c5d5}to{outline-color:transparent}}.cms-preview-focus{outline:3px solid transparent;outline-offset:-3px;animation:cms-preview-focus 2.4s ease}@media (prefers-reduced-motion:reduce){.cms-preview-focus{animation-duration:.01s}}"}</style>;
}
