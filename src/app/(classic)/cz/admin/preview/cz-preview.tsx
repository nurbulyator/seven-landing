"use client";

import { useCallback } from "react";
import { PreviewFocusStyle, sectionChromeSelectors, usePreviewDraft } from "../../../../(site)/admin/preview/use-preview";
import { applyOverrides } from "../../../../../site/sections/paths";
import type { Content, Locale } from "../../content";
import { czViews } from "../../views";

/** A page of the Czech site from the draft the CMS beside it posts; see `usePreviewDraft`. */
export function CzPreview({ page, locale, base, initial, pictures }: { page: string; locale: Locale; base: Content; initial: Content; pictures: Readonly<Record<string, string>> }) {
  const render = useCallback(
    (draft: { values: Record<string, string>; pictures?: Record<string, string> }): Content => ({ ...applyOverrides(base, draft.values), pictures: draft.pictures ?? pictures }),
    [base, pictures],
  );
  const content = usePreviewDraft(initial, render, sectionChromeSelectors);
  const View = czViews[page];
  return (
    <>
      <PreviewFocusStyle />
      <View locale={locale} content={content} />
    </>
  );
}
