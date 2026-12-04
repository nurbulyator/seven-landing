/**
 * The address of a CMS material, made from what the editor typed or from the
 * title. Free of imports, so the editor shows the address the server will
 * store, and the route and the panel cannot disagree about it.
 */
export function normaliseSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9а-яё]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 96) || "material";
}

/**
 * The slug of a page as the route receives it. Next hands a non-Latin segment
 * over percent-encoded (`%D0%BF…`), while the database keeps the slug as the
 * editor wrote it, so a Cyrillic address would never match. A malformed escape
 * is left as it is — it matches nothing and the page answers 404.
 */
export function routeSlug(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
