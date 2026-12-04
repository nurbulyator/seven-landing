import { sectionMetadata } from "../../../site/components/section/metadata";
import { sectionOrigin } from "../../../site/site-origin";
import { aePath, localeTags, locales, pageKeyBySlug, type Locale, type PageSlug } from "./content";
import { getLiveContent } from "./content/live";

/** Metadata for one page of the UAE section, in one language. */
export async function aeMetadata(locale: Locale, slug?: PageSlug) {
  const content = await getLiveContent(locale);
  const page = slug ? content.pages[pageKeyBySlug[slug]] : null;

  return sectionMetadata({
    title: page ? `${page.eyebrow} — 7Hills Trading` : content.meta.title,
    description: page ? page.lead : content.meta.description,
    url: `${sectionOrigin("ae")}${aePath(locale, slug)}`,
    localeTag: localeTags[locale],
    languages: Object.fromEntries(locales.map((option) => [localeTags[option], `${sectionOrigin("ae")}${aePath(option, slug)}`])),
    defaultUrl: `${sectionOrigin("ae")}${aePath("en", slug)}`,
    siteName: "7Hills Trading",
    image: `${sectionOrigin("ae")}/og-ae.jpg`,
  });
}
