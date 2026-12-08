import type { MetadataRoute } from "next";
import { catalogSolutions } from "../site/catalog-content.js";
import { entryPagePath, publishedListing } from "../site/cms-content";
import { parseCmsTimestamp } from "../site/lib/cms-dates";
import { sectionOrigins, siteOrigin } from "../site/site-origin";
import { aeSitemap, czSitemap } from "../site/sections/sitemaps";
import { solutions } from "../site/site-content";

/**
 * Built without a database at `next build`, like the pages; refreshed in the
 * background like them, and right after a deploy (see /api/revalidate). The
 * root layout's interval does not reach a metadata route.
 */
export const revalidate = 300;

/** Far above what the editors publish; the pages themselves list the newest 100. */
const SITEMAP_LIMIT = 1000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin;
  // What the editors published — directions and solutions the code does not
  // ship, and every publication — read in parallel with the Czech catalogue.
  // An outage leaves them out rather than failing the sitemap.
  //
  // A country section is listed here only while it shares this domain; on a
  // domain of its own it has its own sitemap.
  const [czPages, cmsDirections, cmsSolutions, cmsInsights] = await Promise.all([
    sectionOrigins.cz ? [] : czSitemap(),
    publishedListing("direction", SITEMAP_LIMIT),
    publishedListing("solution", SITEMAP_LIMIT),
    publishedListing("insight", SITEMAP_LIMIT),
  ]);
  const shipped = new Set([...solutions.map((entry) => `/directions/${entry.slug}`), ...catalogSolutions.map((entry: { slug: string }) => `/solutions/${entry.slug}`)]);
  const cmsPages = [...cmsDirections, ...cmsSolutions, ...cmsInsights].flatMap((entry) => {
    const path = entryPagePath(entry.collection, entry.slug);
    if (!path || shipped.has(path)) return [];
    const published = parseCmsTimestamp(entry.publishedAt);
    return [{
      // An editor may write a Cyrillic slug; a sitemap needs it percent-encoded.
      url: `${base}${encodeURI(path)}`,
      ...(published ? { lastModified: published } : {}),
      changeFrequency: "monthly" as const,
      priority: entry.collection === "insight" ? .6 : .65,
    }];
  });
  const pages = ["", "/directions", "/solutions", "/products", "/company", "/insights", "/partnership", "/careers", "/contacts", "/support", "/request", "/privacy"];
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, changeFrequency: path === "" ? "weekly" as const : "monthly" as const, priority: path === "" ? 1 : .7 })),
    ...solutions.map((entry) => ({ url: `${base}/directions/${entry.slug}`, changeFrequency: "monthly" as const, priority: .75 })),
    ...catalogSolutions.map((entry) => ({ url: `${base}/solutions/${entry.slug}`, changeFrequency: "monthly" as const, priority: .65 })),
    ...cmsPages,
    ...(sectionOrigins.ae ? [] : aeSitemap()),
    ...czPages,
  ];
}
