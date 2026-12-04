/**
 * Slugs for CMS-created entries.
 *
 * Kept apart from `catalogue.ts` because the editor needs them in the browser
 * to show the address it is about to create, and `catalogue.ts` reaches for the
 * database — importing it into a client component would drag the driver along.
 */

/** A slug has to survive being a URL and a path segment, and stay unambiguous. */
export function isValidSlug(value: string): boolean {
  return /^[a-z][a-z0-9-]{1,47}$/.test(value) && !value.endsWith("-") && !value.includes("--");
}

const cyrillic: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };

/** Turns a name into a usable slug; the editor can still type its own. */
export function slugify(name: string): string {
  const latin = [...name.toLowerCase()].map((char) => cyrillic[char] ?? char).join("");
  return latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");
}
