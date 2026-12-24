import { cache } from "react";
import { cmsDb } from "./cms-store";
import { insightRubrics, isInsightRubric, type InsightRubric } from "./insight-rubrics";

export type PublishedEntry = {
  collection: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  publishedAt: string | null;
};

const COLUMNS = `collection, slug, title, summary, body, published_at AS "publishedAt"`;

/** Collections that have a page of their own on the site, by URL prefix. */
// «Решения» (solution) страниц на сайте не имеют: продукты и услуги ведутся в разделе «Продукты и услуги».
const detailPrefixes: Record<string, string> = { direction: "/directions", insight: "/insights" };

/** The public page that lists a collection, where it has one. */
const listPaths: Record<string, string> = { direction: "/directions", insight: "/insights", career: "/careers" };

export function entryListPath(collection: string): string | null {
  return listPaths[collection] ?? null;
}

/**
 * The public page an entry renders on, if its collection has one. Those pages
 * are rendered once and cached, so whoever changes an entry must revalidate
 * this path — otherwise a renamed, unpublished or deleted entry keeps being
 * served as it was, and an address visited before publication stays a 404.
 */
export function entryPagePath(collection: string, slug: string): string | null {
  const prefix = detailPrefixes[collection];
  return prefix && slug ? `${prefix}/${slug}` : null;
}

/**
 * Published CMS content, read straight from the database.
 *
 * Server components call this rather than fetching /api/content over HTTP: a
 * page asking its own API needs an absolute origin, pays a second round trip,
 * and turns a database outage into an unhandled fetch failure.
 *
 * `publishedEntry` does not fail soft: a database error throws. A page that
 * answered «no such entry» instead would cache that 404 and serve it after the
 * database is back; an error is not cached, and the last good version stays.
 * It is deduplicated per request: a page and its metadata ask for the same
 * entry. The list readers fail soft — a list rendered without its CMS entries
 * is a lesser page, not a wrong one, and the build has no database at all.
 */
export const publishedEntry = cache(async (collection: string, slug: string): Promise<PublishedEntry | null> => {
  try {
    const db = await cmsDb();
    return await db
      .prepare(`SELECT ${COLUMNS} FROM content_entries WHERE collection = ? AND slug = ? AND status = 'published' LIMIT 1`)
      .bind(collection, slug)
      .first<PublishedEntry>();
  } catch (error) {
    console.error(`cms: cannot read ${collection}/${slug}`, error);
    throw error;
  }
});

/** What a list or the sitemap needs of an entry: everything but its text. */
export type PublishedListing = Omit<PublishedEntry, "body"> & { rubric?: InsightRubric };

/**
 * The rubric out of the stored body without reading its text: a pattern, not a
 * JSON cast, because an old body may be plain text. Quotes inside a text are
 * escaped in JSON, so words in an article never match.
 */
const RUBRIC = `substring(body from '"rubric":"(${Object.keys(insightRubrics).join("|")})"')`;

/** Published entries without their text, newest first; fails soft like `publishedEntries`. */
export async function publishedListing(collection: string, limit = 100): Promise<PublishedListing[]> {
  try {
    const db = await cmsDb();
    const { results } = await db
      .prepare(`SELECT collection, slug, title, summary, published_at AS "publishedAt", ${RUBRIC} AS rubric FROM content_entries WHERE collection = ? AND status = 'published' ORDER BY published_at DESC LIMIT ?`)
      .bind(collection, Math.max(1, Math.min(Math.floor(limit), 5000)))
      .all<PublishedListing>();
    return results.map(({ rubric, ...entry }) => (isInsightRubric(rubric) ? { ...entry, rubric } : entry));
  } catch (error) {
    console.error(`cms: cannot list ${collection}`, error);
    return [];
  }
}

export async function publishedEntries(collection: string): Promise<PublishedEntry[]> {
  try {
    const db = await cmsDb();
    const { results } = await db
      .prepare(`SELECT ${COLUMNS} FROM content_entries WHERE collection = ? AND status = 'published' ORDER BY published_at DESC LIMIT 100`)
      .bind(collection)
      .all<PublishedEntry>();
    return results;
  } catch (error) {
    console.error(`cms: cannot list ${collection}`, error);
    return [];
  }
}
