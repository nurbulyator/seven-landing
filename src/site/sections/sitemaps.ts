import type { MetadataRoute } from "next";
import { aePath, localeTags as aeTags, locales as aeLocales, pageSlugs as aePageSlugs, type PageSlug as AeSlug } from "../../app/(classic)/ae/content";
import { czPath, localeTags as czTags, locales as czLocales, pageSlugs as czPageSlugs, type PageSlug as CzSlug } from "../../app/(classic)/cz/content";
import { getLiveProductSlugs } from "../../app/(classic)/cz/content/live";
import { sectionOrigin, sectionOrigins, type CountrySection } from "../site-origin";

/**
 * The country sections' sitemap entries. While a section shares the main
 * domain they are part of its sitemap; once it has a domain of its own they
 * are that domain's `/sitemap.xml` (`app/ae/sitemap.ts`, `app/cz/sitemap.ts`).
 */

/** Each page lists its other languages, as its `hreflang` links do. */
const alternates = <L extends string>(locales: readonly L[], tags: Record<L, string>, url: (locale: L) => string) =>
  ({ languages: Object.fromEntries(locales.map((locale) => [tags[locale], url(locale)])) });

/** The UAE section in three languages. `/ae` itself only redirects, so it is left out. */
export function aeSitemap(): MetadataRoute.Sitemap {
  const base = sectionOrigin("ae");
  const page = (slug?: AeSlug) => ({ alternates: alternates(aeLocales, aeTags, (locale) => `${base}${aePath(locale, slug)}`) });
  return aeLocales.flatMap((locale) => [
    { url: `${base}${aePath(locale)}`, changeFrequency: "weekly" as const, priority: 1, ...page() },
    ...aePageSlugs.map((slug) => ({ url: `${base}${aePath(locale, slug)}`, changeFrequency: "monthly" as const, priority: .7, ...page(slug) })),
  ]);
}

/** The Czech section, same arrangement, plus one page per catalogue entry — the catalogue is editable. */
export async function czSitemap(): Promise<MetadataRoute.Sitemap> {
  const base = sectionOrigin("cz");
  const products = await getLiveProductSlugs();
  const page = (slug?: CzSlug, product?: string) => ({ alternates: alternates(czLocales, czTags, (locale) => `${base}${czPath(locale, slug, product)}`) });
  return czLocales.flatMap((locale) => [
    { url: `${base}${czPath(locale)}`, changeFrequency: "weekly" as const, priority: 1, ...page() },
    ...czPageSlugs.map((slug) => ({ url: `${base}${czPath(locale, slug)}`, changeFrequency: "monthly" as const, priority: .7, ...page(slug) })),
    ...products.map((slug) => ({ url: `${base}${czPath(locale, undefined, slug)}`, changeFrequency: "monthly" as const, priority: .65, ...page(undefined, slug) })),
  ]);
}

/**
 * robots.txt of a section's own domain. The CMS is not there — its paths only
 * redirect to the main domain — so only the API is kept from crawlers, as on
 * the main domain; media under /api/media stays open for image search.
 */
export function sectionRobots(section: CountrySection): Response {
  const lines = ["User-Agent: *", "Allow: /", "Disallow: /api/admin", "Disallow: /api/auth", "Disallow: /api/health"];
  // Under the main domain this file is not the one crawlers read; point at the
  // main sitemap rather than at a section sitemap nobody lists.
  const sitemap = sectionOrigins[section] ? `${sectionOrigin(section)}/sitemap.xml` : null;
  const body = `${lines.join("\n")}\n${sitemap ? `\nSitemap: ${sitemap}\n` : ""}`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
