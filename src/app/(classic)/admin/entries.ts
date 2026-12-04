import type { SqlDatabase } from "../../../db/client";
import { parseBody } from "../../../site/cms-body";
import { pictureCollections, type CmsEntry } from "./types";

/**
 * Materials as the CMS lists them, and one material as its editor opens it.
 * Server-only — it reads the database. A list needs the title, the status and
 * the dates; the main text, which may run to tens of kilobytes, is read only
 * for the material being edited. Of the body a list keeps the card picture,
 * and only where the site shows one.
 */
const COLUMNS = `id, collection, slug, title, summary, status, created_at AS "createdAt", updated_at AS "updatedAt", published_at AS "publishedAt"`;
const withPicture = [...pictureCollections];

export async function readEntryList(db: SqlDatabase, { collection = "", limit = 100 }: { collection?: string; limit?: number } = {}): Promise<CmsEntry[]> {
  const bounded = Math.max(1, Math.min(Math.floor(limit), 500));
  const pictureBody = `CASE WHEN collection IN (${withPicture.map(() => "?").join(", ")}) THEN body ELSE NULL END AS body`;
  const { results } = collection
    ? await db.prepare(`SELECT ${COLUMNS}, ${pictureBody} FROM content_entries WHERE collection = ? ORDER BY updated_at DESC LIMIT ?`).bind(...withPicture, collection, bounded).all<CmsEntry & { body: string | null }>()
    : await db.prepare(`SELECT ${COLUMNS}, ${pictureBody} FROM content_entries ORDER BY updated_at DESC LIMIT ?`).bind(...withPicture, bounded).all<CmsEntry & { body: string | null }>();
  return results.map(({ body, ...entry }) => {
    const image = body ? parseBody(body).image : undefined;
    return image ? { ...entry, image } : entry;
  });
}

export async function readEntry(db: SqlDatabase, id: number): Promise<CmsEntry | null> {
  return db.prepare(`SELECT ${COLUMNS}, body FROM content_entries WHERE id = ? LIMIT 1`).bind(id).first<CmsEntry>();
}
