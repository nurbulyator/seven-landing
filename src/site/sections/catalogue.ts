import { cmsDb } from "../cms-store";
import { emptyCatalogue, isMediaUrl, MAX_BULLETS, type Catalogue, type CatalogueEntry } from "./catalogue-layout";
import { isValidSlug } from "./slug";

/**
 * The editable shape of a catalogue: which entries a section shows, in what
 * order, and which of them the CMS created.
 *
 * Copy lives in the per-language override rows, the same as every other string
 * on the site. What cannot live there is structure — an override addresses a
 * string that already exists, so adding or removing a card has to be recorded
 * somewhere of its own. That is this row, and it is deliberately
 * language-neutral: a product exists on the Czech, Russian and English sites or
 * on none of them, otherwise the language switcher would lead to a 404.
 */

/** The layout and the slug rules travel with the storage, for one import. */
export { arrange, emptyCatalogue, isMediaUrl, MAX_BULLETS, type Catalogue, type CatalogueEntry } from "./catalogue-layout";
export { isValidSlug, slugify } from "./slug";

export function catalogueKey(section: string) {
  return `section:${section}:catalogue`;
}

function normalise(parsed: unknown): Catalogue {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyCatalogue;
  const raw = parsed as Record<string, unknown>;
  const strings = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && isValidSlug(item)) : []);
  const custom = Array.isArray(raw.custom)
    ? raw.custom.flatMap((item): CatalogueEntry[] => {
      if (!item || typeof item !== "object") return [];
      const entry = item as Record<string, unknown>;
      if (typeof entry.slug !== "string" || !isValidSlug(entry.slug)) return [];
      const lines = entry.lines && typeof entry.lines === "object" && !Array.isArray(entry.lines)
        ? Object.fromEntries(
          Object.entries(entry.lines as Record<string, unknown>)
            .filter(([, value]) => typeof value === "number" && value >= 0)
            .map(([list, value]) => [list, Math.min(Math.floor(value as number), MAX_BULLETS)]),
        )
        : {};
      return [{ slug: entry.slug, name: typeof entry.name === "string" ? entry.name.slice(0, 200) : entry.slug, lines }];
    })
    : [];
  // Both maps end up in an `src`, so only media this site serves is kept.
  const mediaMap = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key, url]) => isValidSlug(key) && typeof url === "string" && isMediaUrl(url)),
    ) as Record<string, string>
    : {});
  return { order: strings(raw.order), hidden: strings(raw.hidden), custom, images: mediaMap(raw.images), pictures: mediaMap(raw.pictures) };
}

/**
 * The catalogue layout for a section, for a change that writes it back.
 *
 * Strict: only a section that has no row yet reads as empty. A database that
 * cannot be reached, or a row that no longer parses, throws — writing back what
 * a failed read returned would replace the editor's cards, order and pictures
 * with nothing.
 */
export async function readCatalogueForUpdate(section: string): Promise<Catalogue> {
  const db = await cmsDb();
  const row = await db
    .prepare("SELECT value FROM site_settings WHERE key = ? LIMIT 1")
    .bind(catalogueKey(section))
    .first<{ value: string }>();
  if (!row?.value) {
    // A copy of its own: the version below is remembered per object read.
    const empty = { ...emptyCatalogue };
    readVersions.set(empty, row ? row.value : null);
    return empty;
  }
  const parsed: unknown = JSON.parse(row.value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`the catalogue row of ${section} is not an object`);
  const catalogue = normalise(parsed);
  readVersions.set(catalogue, row.value);
  return catalogue;
}

/**
 * The stored text each layout was read from (null: there was no row yet). A
 * write names the layout it started from, and lands only if the row still
 * holds that text — two editors changing one section at once must not quietly
 * undo each other's change.
 */
const readVersions = new WeakMap<Catalogue, string | null>();

/** Another change reached the layout between this change's read and its write. */
export class CatalogueConflict extends Error {
  constructor(section: string) {
    super(`the catalogue of ${section} changed since it was read`);
  }
}

/**
 * The catalogue layout for a section, for a page to render. Fails soft: a page
 * whose database is unreachable shows the catalogue that shipped with it, not
 * an error. Never write back what this returns — see `readCatalogueForUpdate`.
 */
export async function readCatalogue(section: string): Promise<Catalogue> {
  try {
    return await readCatalogueForUpdate(section);
  } catch (error) {
    console.error(`sections: cannot read the catalogue for ${section}`, error);
    return emptyCatalogue;
  }
}

/**
 * Writes the layout back, if it is still the one `basis` was read from;
 * otherwise throws `CatalogueConflict` and writes nothing. `basis` is what
 * `readCatalogueForUpdate` returned for this change.
 */
export async function writeCatalogue(section: string, catalogue: Catalogue, editorEmail: string, basis: Catalogue) {
  if (!readVersions.has(basis)) throw new Error("writeCatalogue needs the layout the change was read from");
  const version = readVersions.get(basis) ?? null;
  const db = await cmsDb();
  const key = catalogueKey(section);
  const value = JSON.stringify(catalogue);
  const now = "to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')";
  const written = version === null
    // No row was there: create it, unless another change just did.
    // `RETURNING key` by hand: the adapter would add `RETURNING id`, and this table has no id.
    ? await db.prepare(`INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ${now}) ON CONFLICT(key) DO NOTHING RETURNING key`).bind(key, value, editorEmail).run()
    : await db.prepare(`UPDATE site_settings SET value = ?, updated_by = ?, updated_at = ${now} WHERE key = ? AND value = ?`).bind(value, editorEmail, key, version).run();
  if (written.meta.changes !== 1) throw new CatalogueConflict(section);
  await db
    .prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'section.catalogue', ?, ?)")
    .bind(editorEmail, key, JSON.stringify({ shown: catalogue.order.length, hidden: catalogue.hidden.length, custom: catalogue.custom.length, images: Object.keys(catalogue.images).length, pictures: Object.keys(catalogue.pictures).length }))
    .run();
}
