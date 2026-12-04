"use client";

import { useCallback } from "react";

import { HomeContentProvider } from "@/components/home/HomeContent";
import { HomeView } from "@/components/home/HomeView";
import { homeContent, type HomeContent } from "@/site/content/home";
import { applyOverrides } from "@/site/sections/paths";

import { PreviewFocusStyle, usePreviewDraft } from "./use-preview";

/** Where each block of the editor stands on the page. */
const blockSelectors: Record<string, string> = {
  header: "header",
  hero: "#top",
  reel: '[data-ribbon="reel"]',
  about: "#about",
  directions: "#directions",
  trust: "#trust",
  countries: "#world",
  cta: "#contact",
  contact: "#contact",
  footer: "footer",
};

/** The Kazakhstan homepage from the draft the CMS beside it posts; see `usePreviewDraft`. */
export function HomePreview({ initial }: { initial: HomeContent }) {
  const render = useCallback(
    ({ values, pictures }: { values: Record<string, string>; pictures?: Record<string, string> }): HomeContent => ({ ...applyOverrides(homeContent, values), pictures: pictures ?? initial.pictures }),
    [initial.pictures],
  );
  const content = usePreviewDraft(initial, render, blockSelectors);
  return (
    <HomeContentProvider content={content}>
      <PreviewFocusStyle />
      <HomeView />
    </HomeContentProvider>
  );
}
