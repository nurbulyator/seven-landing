"use client";

import { useLayoutEffect } from "react";

/** What the root layout renders: the Kazakhstan site's language. */
const SITE_LANG = "ru";

/**
 * The page's language and direction on <html>, for a country section.
 *
 * The root layout is shared by all three sites and renders `lang="ru"`; it
 * cannot know the section's language without making every page dynamic. So
 * the section corrects it: an inline script while the page is still being
 * parsed — before screen readers, translators and crawlers that render read it
 * — and an effect that keeps it right across client navigation (a language
 * switch, or leaving for the Kazakhstan site, which gets its own back).
 */
export function DocumentLanguage({ lang, dir }: { lang: string; dir: "ltr" | "rtl" }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;
    return () => {
      root.lang = SITE_LANG;
      root.dir = "ltr";
    };
  }, [lang, dir]);
  const script = `document.documentElement.lang=${JSON.stringify(lang)};document.documentElement.dir=${JSON.stringify(dir)};`;
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />;
}
