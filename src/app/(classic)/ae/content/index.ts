import { languageOptions } from "../../../../site/components/section/locale";
import { visuals } from "../../../../site/site-content";
import { ar } from "./ar";
import { en } from "./en";
import { ru } from "./ru";
import { aePath, localeTags, locales, type Content, type Locale, type PageSlug } from "./types";

export * from "./types";

const dictionaries: Record<Locale, Content> = { en, ru, ar };

export function getContent(locale: Locale): Content {
  return dictionaries[locale];
}

/** The three language links for a given page, in header order. */
export function aeLanguageOptions(slug?: PageSlug) {
  return languageOptions(locales, localeTags, (locale) => aePath(locale, slug));
}

/** Written the same way in every language, so kept out of the dictionaries. */
export const contacts = {
  phone: "+971 52 391 2492",
  /** Digits only: `tel:` must not carry spaces. */
  phoneHref: "+971523912492",
  email: "info@7hills.ae",
} as const;

/**
 * Imagery for the three product cards, in the order the dictionaries list them.
 * The photographs come from the shared library in `site-content.ts`, so both
 * sections of the site keep one set of night and daylight cuts.
 */
const offerVisuals = [visuals.infrastructure, visuals.security, visuals.supply] as const;

/**
 * Artwork for a card of the products grid. Cycled rather than indexed: the
 * editor may add a fourth card, and the library holds three.
 */
export function offerVisual(index: number) {
  return offerVisuals[index % offerVisuals.length];
}

/** The id of a take's picture in the CMS (`pictures` in the layout row), by its position. */
export const aePlatformPicture = (index: number) => `platform-${index + 1}`;

/** Artwork and destination of the three platform takes, in dictionary order. */
export const takeMedia = [
  { src: "/ae/platforms/orca.png", alt: "ORCA Assistant accounting platform", href: "https://orca-assist.com" },
  { src: "/ae/platforms/everyca.png", alt: "EveryCa innovation platform", href: "https://everyca.io/" },
  { src: "/ae/platforms/idea.png", alt: "7Hills Idea Platform", href: "https://idea.7hills.cz/" },
] as const;
