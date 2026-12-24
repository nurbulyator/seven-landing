import { isInsightRubric, type InsightRubric } from "./insight-rubrics";
import { isMediaUrl } from "./sections/catalogue-layout";

/**
 * The body of a CMS material: its main text and, optionally, the picture its
 * catalogue card shows and the rubric of a publication. Stored as JSON in `content_entries.body`.
 *
 * Free of imports that reach the database, so the editor and the public pages
 * read a body the same way the API writes it.
 */
export type EntryBody = { content: string; image?: string; rubric?: InsightRubric };

const MAX_CONTENT = 50_000;

/** Reads a stored or submitted body; anything unexpected becomes plain text. */
export function parseBody(value: unknown): EntryBody {
  let raw: unknown = value;
  if (typeof value === "string") {
    try { raw = JSON.parse(value); } catch { return { content: value.slice(0, MAX_CONTENT) }; }
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { content: "" };
  const { content, image, rubric } = raw as Record<string, unknown>;
  const body: EntryBody = { content: typeof content === "string" ? content.slice(0, MAX_CONTENT) : "" };
  // The picture ends up in an `src`, so only media this site serves is kept.
  if (typeof image === "string" && isMediaUrl(image)) body.image = image;
  if (isInsightRubric(rubric)) body.rubric = rubric;
  return body;
}

/** The card picture of a material, if it has one. */
export function entryImage(body: unknown): string | null {
  return parseBody(body).image ?? null;
}
