/**
 * Shape of the UAE section's copy, one object per language.
 *
 * Everything a visitor reads lives here — including button labels and aria
 * strings — so adding a language means writing one file and nothing else. The
 * imagery and the routes stay outside: they are the same in every language.
 */

import { localeRegistry, type SiteLocale } from "../../../../site/components/section/locale";
import { sectionHref, sectionPrefix } from "../../../../site/site-origin";

export const locales = ["en", "ru", "ar"] as const satisfies readonly SiteLocale[];
export type Locale = (typeof locales)[number];

export const localeDir = (locale: Locale) => localeRegistry[locale].dir;

/** `lang` and `hreflang` values; the section is aimed at the UAE market. */
export const localeTags: Record<Locale, string> = { en: "en-AE", ru: "ru", ar: "ar-AE" };

/** Route slugs, shared by every language: only the labels are translated. */
export const pageSlugs = ["products", "platforms", "services", "our-partners", "about-us", "faq", "request"] as const;
export type PageSlug = (typeof pageSlugs)[number];

/** Route slug → the key its copy sits under in `Content["pages"]`. */
export const pageKeyBySlug = {
  products: "products",
  platforms: "platforms",
  services: "services",
  "our-partners": "partners",
  "about-us": "aboutUs",
  faq: "faq",
  request: "request",
} as const satisfies Record<PageSlug, string>;

/** A page's path on the section's own site: `/en/faq` on its domain, `/ae/en/faq` under the main one. */
export function aePath(locale: Locale, slug?: PageSlug) {
  const prefix = sectionPrefix("ae");
  return slug ? `${prefix}/${locale}/${slug}` : `${prefix}/${locale}`;
}

/** The same page linked from outside the section — the Kazakhstan site, the CMS. */
export function aeHref(locale: Locale, slug?: PageSlug) {
  return sectionHref("ae", aePath(locale, slug));
}

type Take = { sector: string; title: string; result: string; metric: string };
/**
 * One card of the products grid. `slug` is the same in every language and is
 * what the editor's catalogue holds on to; the number on the card comes from
 * the position, so removing a card does not leave a gap.
 */
type Offer = { slug: string; image?: string; label: string; title: string; text: string; tags: readonly string[] };
type Faq = { question: string; answer: readonly string[] };
/** A `detail-content` block: a labelled list on one side, an argument on the other. */
type Block = {
  listTitle: string;
  list?: readonly string[];
  listText?: readonly string[];
  eyebrow: string;
  /** The heading splits in two: the second half is the outlined accent. */
  title: readonly [string, string];
  text: readonly string[];
};

/**
 * A partner, on the homepage and on the partners page: the name, a line about
 * the company, its website and the page that confirms the partnership. The
 * last two may be empty; a partner with an empty name is left out.
 */
export type Vendor = readonly [name: string, text: string, site: string, proof: string];

export type Content = {
  /**
   * Pictures the editor put in place of the shipped ones, by the id the CMS
   * registry declares. Attached by the live content, never by a dictionary:
   * a picture is the same in every language.
   */
  pictures?: Readonly<Record<string, string>>;
  meta: { title: string; description: string };
  site: { legalName: string; address: string; copyright: string };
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
    sendRequest: string;
    readMore: string;
    openPlatform: string;
    close: string;
    closeForm: string;
    sending: string;
    backToSite: string;
    navigation: string;
    contacts: string;
    vendor: string;
    officialSite: string;
    partnerPage: string;
  };
  legal: readonly { label: string; href: string }[];
  hero: {
    kicker: readonly [string, string];
    lines: readonly [string, string];
    lead: string;
    action: string;
    secondary: string;
    caption: string;
  };
  indicators: {
    lead: readonly [string, string];
    metrics: readonly { value: string; text: readonly [string, string] }[];
    vendors: { value: string; text: readonly [string, string] };
  };
  products: { scene: string; eyebrow: string; title: readonly [string, string]; lead: string; offers: readonly Offer[] };
  approach: {
    scene: string;
    eyebrow: string;
    title: readonly [string, string];
    lead: string;
    pillars: readonly (readonly [string, string, string])[];
    panel: { eyebrow: string; title: string; text: string };
  };
  company: {
    scene: string;
    eyebrow: string;
    statement: readonly [string, string, string];
    yearValue: string;
    yearText: string;
    note: string;
    wordmark: string;
  };
  platforms: { scene: string; eyebrow: string; title: readonly [string, string]; lead: string; takes: readonly Take[] };
  partners: { scene: string; eyebrow: string; title: readonly [string, string] };
  cta: { scene: string; eyebrow: string; title: readonly [string, string]; text: string };
  footerTagline: readonly [string, string];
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
    consent: readonly [string, string];
    error: string;
    successEyebrow: string;
    successTitle: readonly [string, string];
    successText: string;
  };
  pages: {
    aboutUs: { eyebrow: string; title: readonly [string, string]; lead: string; figures: readonly string[]; blocks: readonly Block[] };
    products: { eyebrow: string; title: readonly [string, string]; lead: string; blocks: readonly Block[]; nextStep: Block & { action: string } };
    services: { eyebrow: string; title: readonly [string, string]; lead: string; blocks: readonly Block[] };
    platforms: { eyebrow: string; title: readonly [string, string]; lead: string; blocks: readonly (Block & { action?: string; href?: string })[]; benefitsLabel: string; benefits: readonly (readonly [string, string])[] };
    partners: { eyebrow: string; title: readonly [string, string]; lead: string; block: Block; vendors: readonly Vendor[] };
    faq: { eyebrow: string; title: readonly [string, string]; lead: string; questionsTitle: string; items: readonly Faq[]; closing: Block };
    request: { eyebrow: string; title: readonly [string, string]; lead: string; helpfulTitle: string; helpful: readonly string[] };
  };
};
