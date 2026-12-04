/**
 * What a catalogue looks like after the editor has had a say, and nothing else.
 *
 * Deliberately free of imports: the storage next door reaches for the database,
 * and this is the part that has to be readable — and testable — on its own.
 */

export type CatalogueEntry = {
  slug: string;
  /** Default name, used until an editor writes one for a language. */
  name: string;
  /**
   * How many lines each of the entry's lists holds, by the list's id in the
   * section's descriptor — a catalogue of products counts its features, a grid
   * of offers counts its tags.
   */
  lines: Readonly<Record<string, number>>;
};

export type Catalogue = {
  /** Display order. An entry missing from it falls in after the ones listed. */
  order: readonly string[];
  /** Entries that ship in the repository but are switched off here. */
  hidden: readonly string[];
  /** Entries the CMS created; they exist nowhere else. */
  custom: readonly CatalogueEntry[];
  /**
   * Picture per entry, as `/api/media/<id>`. Language-neutral like the rest of
   * this row: the same photograph stands behind the Czech, Russian and English
   * card, only the words around it change.
   */
  images: Readonly<Record<string, string>>;
  /**
   * Picture per place on a page that shows one outside the catalogue — the
   * opening screen, the photograph beside the company block — by the id the
   * section declares for it. Language-neutral, like the card pictures.
   */
  pictures: Readonly<Record<string, string>>;
};

export const emptyCatalogue: Catalogue = { order: [], hidden: [], custom: [], images: {}, pictures: {} };

export const MAX_BULLETS = 12;

/**
 * Pictures are addressed by the CMS media route on this origin, never by an
 * arbitrary URL: the value ends up in an `src`, so it has to be something we
 * serve ourselves.
 */
export function isMediaUrl(value: string): boolean {
  return /^\/api\/media\/[1-9]\d{0,11}$/.test(value);
}

/**
 * The catalogue a page renders: the entries that ship in the repository, minus
 * the hidden ones, plus the ones the CMS added, in the editor's order.
 *
 * An entry the repository gains later is appended rather than dropped, so
 * shipping a new product still puts it on the site without an editor's help.
 */
export function arrange<T>(shipped: readonly T[], catalogue: Catalogue, slugOf: (item: T) => string, seed: (entry: CatalogueEntry) => T): T[] {
  if (!catalogue.order.length && !catalogue.hidden.length && !catalogue.custom.length) return [...shipped];

  const hidden = new Set(catalogue.hidden);
  const byShipped = new Map(shipped.map((item) => [slugOf(item), item] as const));
  const byCustom = new Map(catalogue.custom.map((entry) => [entry.slug, entry] as const));
  const result: T[] = [];
  const placed = new Set<string>();

  for (const slug of catalogue.order) {
    if (placed.has(slug) || hidden.has(slug)) continue;
    const item = byShipped.get(slug) ?? (byCustom.has(slug) ? seed(byCustom.get(slug)!) : undefined);
    if (!item) continue;
    result.push(item);
    placed.add(slug);
  }
  for (const item of shipped) {
    const slug = slugOf(item);
    if (placed.has(slug) || hidden.has(slug)) continue;
    result.push(item);
    placed.add(slug);
  }
  for (const entry of catalogue.custom) {
    if (placed.has(entry.slug) || hidden.has(entry.slug)) continue;
    result.push(seed(entry));
    placed.add(entry.slug);
  }
  return result;
}
