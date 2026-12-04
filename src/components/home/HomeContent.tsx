"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { homeContent, type HomeContent } from "@/site/content/home";

/**
 * The homepage words as the CMS holds them — or the editor's unsaved draft in
 * the preview — handed down to the sections of the page. Without a provider
 * the sections read the words that ship with the code. A provider may hand
 * down only some blocks (the layout gives every page the header, the call to
 * action, the form and the footer); the rest come from the provider above.
 */
const HomeContentContext = createContext<HomeContent>(homeContent);

export function HomeContentProvider({ content, children }: { content: Partial<HomeContent>; children: ReactNode }) {
  const parent = useContext(HomeContentContext);
  const value = useMemo(() => ({ ...parent, ...content }), [parent, content]);
  return <HomeContentContext.Provider value={value}>{children}</HomeContentContext.Provider>;
}

export function useHomeContent() {
  return useContext(HomeContentContext);
}

/** A heading line with `\n` from the editor printed as line breaks. */
export function Lines({ text }: { text: string }) {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {part}
        </span>
      ))}
    </>
  );
}
