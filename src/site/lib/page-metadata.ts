import type { Metadata } from "next";
import { siteOrigin } from "../site-origin";

/** How the Kazakhstan site names itself in social cards and structured data. */
export const SITE_NAME = "Seven Hills of Kazakhstan";

/**
 * Title, description, canonical address and social cards of one page of the
 * Kazakhstan site.
 *
 * Without it every page inherited the homepage's title and description from
 * the root layout, so search results showed the same snippet for all of them.
 * The title is absolute rather than a layout template: the UAE and Czech
 * sections set titles of their own and must not get «— Seven Hills» appended.
 * The path is the decoded one, as the page and the database know it.
 * Open Graph is restated whole, because Next replaces the parent's object
 * rather than merging into it — the image would otherwise be lost.
 */
export function pageMetadata({ path, title, description, type = "website" }: {
  path: string;
  title: string;
  description: string;
  type?: "website" | "article";
}): Metadata {
  // The full brand: it names the country, which is what people search with.
  const fullTitle = `${title} — ${SITE_NAME}`;
  // A Cyrillic slug percent-encoded, as the sitemap lists it.
  const href = encodeURI(path);
  const image = { url: `${siteOrigin}/og.jpg`, width: 1200, height: 630 };
  return {
    title: fullTitle,
    description,
    alternates: { canonical: href },
    openGraph: { title: fullTitle, description, url: `${siteOrigin}${href}`, type, locale: "ru_KZ", siteName: SITE_NAME, images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}
