/**
 * Shape of the Czech section's copy, one object per language.
 *
 * 7hills.cz is a different business from the UAE site — Seven Hills Prague
 * sells OSINT, forensics and field intelligence hardware — so it carries its
 * own catalogue rather than sharing the one in `app/ae`. What both sections do
 * share is the design system and the locale plumbing.
 */

import type { Block } from "../../../../site/components/section/blocks";
import { localeRegistry, type SiteLocale } from "../../../../site/components/section/locale";
import { sectionHref, sectionPrefix } from "../../../../site/site-origin";

export const locales = ["cs", "ru", "en"] as const satisfies readonly SiteLocale[];
export type Locale = (typeof locales)[number];

export const localeDir = (locale: Locale) => localeRegistry[locale].dir;
/** `lang` and `hreflang` values. */
export const localeTags: Record<Locale, string> = { cs: "cs-CZ", ru: "ru", en: "en" };

export const pageSlugs = ["about", "products", "contact"] as const;
export type PageSlug = (typeof pageSlugs)[number];

/** A page's path on the section's own site: `/cs/about` on its domain, `/cz/cs/about` under the main one. */
export function czPath(locale: Locale, slug?: PageSlug, product?: string) {
  const prefix = sectionPrefix("cz");
  if (product) return `${prefix}/${locale}/products/${product}`;
  return slug ? `${prefix}/${locale}/${slug}` : `${prefix}/${locale}`;
}

/** The same page linked from outside the section — the Kazakhstan site, the CMS. */
export function czHref(locale: Locale, slug?: PageSlug, product?: string) {
  return sectionHref("cz", czPath(locale, slug, product));
}

/** One catalogue entry. `slug` is the same in every language; the rest is not. */
export type Product = {
  slug: string;
  /**
   * Picture chosen in the editor, as `/api/media/<id>`. Absent for the products
   * that ship in the repository, which borrow the shared library instead.
   */
  image?: string;
  name: string;
  shortTitle: string;
  slogan: string;
  shortDescription: string;
  overview: string;
  keyFeatures: readonly string[];
  useCases: readonly string[];
};

export type Content = {
  /**
   * Pictures the editor put in place of the shipped ones, by the id the CMS
   * registry declares. Attached by the live content, never by a dictionary:
   * a picture is the same in every language.
   */
  pictures?: Readonly<Record<string, string>>;
  meta: { title: string; description: string };
  company: string;
  nav: readonly { slug: PageSlug; label: string }[];
  ui: {
    home: string;
    mainNav: string;
    keyFigures: string;
    switchTheme: string;
    lightTheme: string;
    darkTheme: string;
    openMenu: string;
    closeMenu: string;
    language: string;
    requestDemo: string;
    learnMore: string;
    allProducts: string;
    backAll: string;
    keyFeatures: string;
    useCases: string;
    overview: string;
    navigation: string;
    contacts: string;
    sending: string;
    close: string;
    closeForm: string;
    backToSite: string;
  };
  hero: {
    kicker: readonly [string, string];
    lines: readonly [string, string];
    lead: string;
    action: string;
    secondary: string;
    caption: string;
  };
  stats: {
    lead: readonly [string, string];
    metrics: readonly { value: string; text: readonly [string, string] }[];
    badge: { value: string; text: readonly [string, string] };
  };
  solutions: { scene: string; eyebrow: string; title: readonly [string, string]; lead: string };
  about: {
    scene: string;
    eyebrow: string;
    statement: readonly [string, string, string];
    badgeValue: string;
    badgeText: string;
    note: string;
    wordmark: string;
  };
  highlights: { scene: string; eyebrow: string; title: readonly [string, string]; lead: string };
  cta: { scene: string; eyebrow: string; title: readonly [string, string]; text: string };
  contact: {
    eyebrow: string;
    title: string;
    intro: string;
    nameLabel: string;
    namePlaceholder: string;
    contactLabel: string;
    contactPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    consent: string;
    error: string;
    successEyebrow: string;
    successTitle: readonly [string, string];
    successText: string;
  };
  footerTagline: readonly [string, string];
  pages: {
    about: { eyebrow: string; title: readonly [string, string]; lead: string; blocks: readonly Block[] };
    products: { eyebrow: string; title: readonly [string, string]; lead: string; listTitle: string };
    contact: { eyebrow: string; title: readonly [string, string]; lead: string; helpfulTitle: string; helpful: readonly string[] };
  };
  products: readonly Product[];
};
