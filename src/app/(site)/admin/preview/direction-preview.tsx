"use client";

import { useCallback, type ComponentProps } from "react";

import { DirectionView } from "@/components/site/direction-page";
import { homeContent, type HomeContent } from "@/site/content/home";
import { applyOverrides } from "@/site/sections/paths";

import { PreviewFocusStyle, usePreviewDraft } from "./use-preview";

type Props = Pick<ComponentProps<typeof DirectionView>, "number" | "photo" | "tags" | "related"> & { slug: string; initial: HomeContent };

/** The page of a direction from the draft the CMS beside it posts; see `usePreviewDraft`. */
export function DirectionPreview({ slug, initial, ...view }: Props) {
  const render = useCallback(({ values }: { values: Record<string, string> }): HomeContent => applyOverrides(homeContent, values), []);
  const content = usePreviewDraft(initial, render);
  return (
    <>
      <PreviewFocusStyle />
      <DirectionView content={content.pages[slug]} {...view} />
    </>
  );
}
