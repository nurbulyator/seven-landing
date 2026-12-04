import type { Metadata } from "next";

/** Open Graph wants language_TERRITORY; a bare language gets its usual territory. */
const OG_TERRITORY: Record<string, string> = { ru: "ru_RU", en: "en_US", cs: "cs_CZ", ar: "ar_AE" };
const ogLocale = (tag: string) => (tag.includes("-") ? tag.replace("-", "_") : OG_TERRITORY[tag] ?? tag);

/**
 * Metadata for one page of a country section, with the `hreflang` set every
 * page needs: the same page in each of the section's languages, and
 * `x-default` for a visitor whose language is none of them.
 *
 * The social cards are restated whole: Next replaces the root layout's
 * `openGraph` object instead of merging into it, and would otherwise leave the
 * Kazakhstan site's Russian `twitter` card on every page of the section.
 */
export function sectionMetadata({ title, description, url, localeTag, languages, defaultUrl, siteName, image }: {
  title: string;
  description: string;
  url: string;
  localeTag: string;
  /** `hreflang` → absolute URL of this page in that language. */
  languages: Record<string, string>;
  /** This page in the section's source language: the `x-default`. */
  defaultUrl: string;
  /** The company the section speaks for, e.g. «7Hills Trading». */
  siteName: string;
  /** Absolute URL of the section's 1200×630 card. */
  image: string;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: siteName }];
  return {
    title,
    description,
    alternates: { canonical: url, languages: { ...languages, "x-default": defaultUrl } },
    openGraph: {
      title,
      description,
      type: "website",
      siteName,
      locale: ogLocale(localeTag),
      alternateLocale: Object.keys(languages).filter((tag) => tag !== localeTag).map(ogLocale),
      url,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
