import { languageOptions } from "../../../../site/components/section/locale";
import { visuals } from "../../../../site/site-content";
import { cs } from "./cs";
import { en } from "./en";
import { ru } from "./ru";
import { czPath, localeTags, locales, type Content, type Locale, type PageSlug, type Product } from "./types";

export * from "./types";

const dictionaries: Record<Locale, Content> = { cs, ru, en };

export function getContent(locale: Locale): Content {
  return dictionaries[locale];
}

export function findProduct(content: Content, slug: string): Product | undefined {
  return content.products.find((product) => product.slug === slug);
}

/** The three language links for a given page, in header order. */
export function czLanguageOptions(target: { slug?: PageSlug; product?: string } = {}) {
  return languageOptions(locales, localeTags, (locale) => czPath(locale, target.slug, target.product));
}

/** Written the same way in every language, so kept out of the dictionaries. */
export const contacts = { email: "info@7hills.cz" } as const;

/**
 * The catalogue has no photography of its own — 7hills.cz ships none — so the
 * cards borrow the shared library in `site-content.ts` and cycle through it.
 */
const plates = [
  visuals.fieldEquipment, visuals.security, visuals.fieldEquipment, visuals.fieldEquipment,
  visuals.infrastructure, visuals.fieldEquipment, visuals.aiData, visuals.fieldEquipment,
  visuals.security, visuals.aiData, visuals.security, visuals.security,
] as const;

export function productVisual(index: number) {
  return plates[Math.max(0, index) % plates.length];
}

export const accents = ["cyan", "ink", "silver"] as const;

/** The three platforms the homepage puts on its stage. */
export const highlightSlugs = ["altair-analytics", "shadow-finder", "osiris"] as const;
