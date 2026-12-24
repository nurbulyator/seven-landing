import { aeHref, aePlatformPicture, getContent as aeContent, locales as aeLocales, offerVisual } from "../../app/(intl)/ae/content";
import { withOffers } from "../../app/(intl)/ae/content/catalogue";
import { czHref, getContent as czContent, locales as czLocales, productVisual } from "../../app/(intl)/cz/content";
import { withCatalogue } from "../../app/(intl)/cz/content/catalogue";
import { homeContent, homePictureIds } from "../content/home";
import { productPictureSpots, productsContent } from "../content/products";
import { solutions, visuals } from "../site-content";
import { sectionOrigins } from "../site-origin";
import { readCatalogue } from "./catalogue";
import { aeCommonBlocks, czCommonBlocks, type PageBlock } from "./page-blocks";

/** The domain an editor recognises — `7hills.ae` — once the section has one. */
function hostOf(origin: string | null): string | null {
  return origin ? new URL(origin).host : null;
}

/**
 * A page of a country section as the editor sees it: a name, the address it
 * opens, and the branches of the dictionary it renders. An editor thinks in
 * pages — "the Products page" — not in the shape of the content tree, so the
 * mapping from one to the other lives here.
 */
export type SectionPage = {
  id: string;
  label: string;
  /** Path segments this page owns; `common` collects the site-wide chrome. */
  prefixes: readonly string[];
  /** Built per language when the editor asks for it. */
  href: (locale: string) => string;
  /**
   * Blocks gathered from several branches, by where the page shows them; see
   * `sections/page-blocks.ts`. Without it, each branch is a block of its own.
   */
  blocks?: readonly PageBlock[];
};

/**
 * A page whose entries the editor may add to, reorder and remove — not just
 * retype. The structure of such a list lives in its own row; see
 * `sections/catalogue.ts`.
 */
export type SectionCollection = {
  /** The page of this section that owns the list. */
  page: string;
  /** Where the list sits in the dictionary. */
  prefix: string;
  /** What one entry is called, for the buttons. */
  noun: string;
  /** Lists an editor may grow or shrink on entries the CMS created. */
  lists: readonly { id: string; label: string }[];
  /** Which fields of an entry the panel prints on its card, as the site does. */
  card: { eyebrow: string; title: string; text: string };
  /**
   * The picture an entry shows when the editor has not chosen one. The site has
   * always cycled a shared library here, and the panel has to show the same
   * thing rather than an empty frame.
   */
  fallbackImage: (index: number) => string;
};

/**
 * A place on a page that shows a picture outside the catalogue: the opening
 * screen, the photograph beside a block. The editor may put a picture of their
 * own there; until they do, the page shows the one that ships.
 */
export type SectionPicture = {
  /** Key of the picture in the section's layout row; slug-shaped. */
  id: string;
  /** The page and the block of the editor it is changed from. */
  page: string;
  block: string;
  /** The entry of the block it belongs to, where it is one entry's picture. */
  group?: string;
  /** What the editor calls it. */
  label: string;
  /** What the page shows until the editor picks one. */
  fallback: string;
};

const aePictures: readonly SectionPicture[] = [
  { id: "hero", page: "home", block: "hero", label: "Фото первого экрана", fallback: visuals.heroAe.src },
  { id: "approach-panel", page: "home", block: "approach", group: "approach.panel", label: "Картинка врезки", fallback: visuals.architecture.src },
  { id: "company", page: "home", block: "company", label: "Картинка блока", fallback: visuals.engineeringExpertise.src },
  // One per take, in the order the tabs show them.
  ...[visuals.automation, visuals.webProduct, visuals.architecture].map((visual, index) => ({
    id: aePlatformPicture(index),
    page: "home",
    block: "platforms",
    group: `platforms.takes.${index}`,
    label: "Картинка платформы",
    fallback: visual.src,
  })),
];

const czPictures: readonly SectionPicture[] = [
  { id: "hero", page: "home", block: "hero", label: "Фото первого экрана", fallback: visuals.heroCz.src },
  { id: "about", page: "home", block: "about", label: "Картинка блока", fallback: visuals.engineeringExpertise.src },
];

/** The Kazakhstan homepage, every branch of its dictionary, then a page for each direction. */
const kzPages: readonly SectionPage[] = [
  {
    id: "home",
    label: "Главная",
    prefixes: ["header", "hero", "reel", "about", "directions", "trust", "countries", "cta", "contact", "footer"],
    href: () => "/",
  },
  ...solutions.map(({ slug, label }) => ({
    id: slug,
    label: `Направление: ${label}`,
    prefixes: [`pages.${slug}`],
    href: () => `/directions/${slug}`,
  })),
];

/** The photographs of the direction cards, in the order of the gallery; see `DirectionsShowcase`. */
const directionPhotos = ["automation", "web-product", "ai-data", "security", "infrastructure", "supply"];

const kzPictures: readonly SectionPicture[] = directionPhotos.map((name, index) => ({
  id: homePictureIds.direction(index),
  page: "home",
  block: "directions",
  group: `directions.cards.${index}`,
  label: "Фото направления",
  fallback: `/v7/directions/${name}.webp`,
}));

/**
 * The product and service pages of the catalogue, one editor page each, in the
 * catalogue's order. Each page is one branch of the dictionary in `products.ts`.
 */
const productsPages: readonly SectionPage[] = Object.entries(productsContent.pages).map(([slug, page]) => ({
  id: slug,
  label: page.title,
  prefixes: [`pages.${slug}`],
  href: () => `/products/${slug}`,
}));

/** Every photograph, logo and screenshot of those pages. */
const productsPictures: readonly SectionPicture[] = productPictureSpots().map((spot) => ({
  id: spot.id,
  page: spot.slug,
  block: spot.block,
  group: spot.group,
  label: spot.label,
  fallback: spot.image.src,
}));

/**
 * In the order a visitor meets them: the homepage, the pages of the menu in
 * the menu's order, the request page its buttons lead to, and last the texts
 * every page shares.
 */
const aePages: readonly SectionPage[] = [
  {
    id: "home",
    label: "Главная",
    prefixes: ["hero", "indicators", "products", "approach", "company", "platforms", "partners", "cta"],
    href: (locale) => aeHref(locale as never),
  },
  { id: "products", label: "Продукты", prefixes: ["pages.products"], href: (locale) => aeHref(locale as never, "products") },
  { id: "platforms", label: "Платформы", prefixes: ["pages.platforms"], href: (locale) => aeHref(locale as never, "platforms") },
  { id: "services", label: "Услуги", prefixes: ["pages.services"], href: (locale) => aeHref(locale as never, "services") },
  { id: "our-partners", label: "Партнёры", prefixes: ["pages.partners"], href: (locale) => aeHref(locale as never, "our-partners") },
  { id: "about-us", label: "О компании", prefixes: ["pages.aboutUs"], href: (locale) => aeHref(locale as never, "about-us") },
  { id: "faq", label: "Вопросы и ответы", prefixes: ["pages.faq"], href: (locale) => aeHref(locale as never, "faq") },
  { id: "request", label: "Отправить запрос", prefixes: ["pages.request"], href: (locale) => aeHref(locale as never, "request") },
  {
    id: "common",
    label: "Общее для сайта",
    prefixes: ["meta", "site", "nav", "ui", "legal", "footerTagline", "contact"],
    href: (locale) => aeHref(locale as never),
    blocks: aeCommonBlocks,
  },
];

/** As the UAE pages: the homepage, the menu in its order, then the shared texts. */
const czPages: readonly SectionPage[] = [
  {
    id: "home",
    label: "Главная",
    prefixes: ["hero", "stats", "solutions", "about", "highlights", "cta"],
    href: (locale) => czHref(locale as never),
  },
  { id: "about", label: "О компании", prefixes: ["pages.about"], href: (locale) => czHref(locale as never, "about") },
  { id: "products", label: "Каталог: заголовок", prefixes: ["pages.products"], href: (locale) => czHref(locale as never, "products") },
  { id: "catalogue", label: "Карточки продуктов", prefixes: ["products"], href: (locale) => czHref(locale as never, "products") },
  { id: "contact", label: "Контакты", prefixes: ["pages.contact"], href: (locale) => czHref(locale as never, "contact") },
  {
    id: "common",
    label: "Общее для сайта",
    prefixes: ["meta", "company", "nav", "ui", "footerTagline", "contact"],
    href: (locale) => czHref(locale as never),
    blocks: czCommonBlocks,
  },
];

/**
 * The country sections the CMS can edit.
 *
 * Of the Kazakhstan site the homepage, the direction pages and the product and
 * service pages are here: its other pages are the CMS collections, or copy that was never built
 * around a dictionary.
 */
export const sectionRegistry = {
  kz: {
    label: "Главная Казахстана",
    admin: {
      brand: "Seven Hills of Kazakhstan",
      legalName: "Seven Hills of Kazakhstan",
      place: "Астана, Казахстан",
      domain: "7hills.kz",
      home: "/",
    },
    locales: ["ru"] as readonly string[],
    pages: kzPages,
    pictures: kzPictures,
    shipped: () => homeContent,
    defaults: async () => homeContent,
    /** No list to add to: the cards on this page are shared with other pages. */
    collection: null,
    /** The menu and the footer of every page read this dictionary too, so the whole site is regenerated. */
    revalidate: "/",
    revalidateType: "layout",
  },
  products: {
    label: "Продукты и услуги",
    admin: {
      brand: "Seven Hills of Kazakhstan",
      legalName: "Seven Hills of Kazakhstan",
      place: "Астана, Казахстан",
      domain: "7hills.kz",
      home: "/products",
    },
    locales: ["ru"] as readonly string[],
    pages: productsPages,
    pictures: productsPictures,
    shipped: () => productsContent,
    defaults: async () => productsContent,
    /** The catalogue's cards and pages are code; the editor changes their words and pictures. */
    collection: null,
    /** The catalogue, the product pages and the related cards of the direction pages all read it. */
    revalidate: "/",
    revalidateType: "layout",
  },
  ae: {
    label: "Сайт ОАЭ",
    /** How this section's own editor introduces itself. */
    admin: {
      brand: "7Hills Trading",
      legalName: "Seven Hills Trading LLC",
      place: "Дубай, Объединённые Арабские Эмираты",
      domain: hostOf(sectionOrigins.ae) ?? "7hills.ae",
      home: sectionOrigins.ae ?? "/ae",
    },
    locales: aeLocales as readonly string[],
    pages: aePages,
    pictures: aePictures,
    shipped: (locale: string) => aeContent(locale as (typeof aeLocales)[number]),
    /** The grid the editor arranged is part of the defaults; see the Czech one. */
    defaults: async (locale: string) => withOffers(aeContent(locale as (typeof aeLocales)[number]), await readCatalogue("ae")),
    collection: {
      page: "home",
      prefix: "products.offers",
      noun: "карточку",
      lists: [{ id: "tags", label: "Теги" }],
      card: { eyebrow: "label", title: "title", text: "text" },
      fallbackImage: (index) => offerVisual(index).src,
    } satisfies SectionCollection,
    /**
     * Everything under this route is regenerated when an editor saves — the route,
     * whichever domain serves it. Written with its route group: a layout is tagged
     * by its file path, and without the group a save waits for the five-minute rebuild.
     */
    revalidate: "/(intl)/ae",
    revalidateType: "layout",
  },
  cz: {
    label: "Сайт Чехии",
    admin: {
      brand: "7Hills Prague",
      legalName: "Seven Hills Prague",
      place: "Прага, Чешская Республика",
      domain: hostOf(sectionOrigins.cz) ?? "7hills.cz",
      home: sectionOrigins.cz ?? "/cz",
    },
    locales: czLocales as readonly string[],
    pages: czPages,
    pictures: czPictures,
    shipped: (locale: string) => czContent(locale as (typeof czLocales)[number]),
    /** The catalogue layout is part of the defaults: an added product has to be
     *  in the dictionary before its text can be written onto it. */
    defaults: async (locale: string) => withCatalogue(czContent(locale as (typeof czLocales)[number]), await readCatalogue("cz")),
    collection: {
      page: "catalogue",
      prefix: "products",
      noun: "продукт",
      lists: [{ id: "keyFeatures", label: "Ключевые возможности" }, { id: "useCases", label: "Сценарии применения" }],
      card: { eyebrow: "shortTitle", title: "name", text: "shortDescription" },
      fallbackImage: (index) => productVisual(index).src,
    } satisfies SectionCollection,
    revalidate: "/(intl)/cz",
    revalidateType: "layout",
  },
} as const;

export type SectionId = keyof typeof sectionRegistry;

export function isSectionId(value: string): value is SectionId {
  // Own keys only: `in` would also accept «constructor» and the rest of
  // Object.prototype, and the request handlers would then read its fields.
  return Object.hasOwn(sectionRegistry, value);
}

/**
 * The page a path belongs to, and the prefix that matched. The longest prefix
 * wins, so `pages.products` beats the homepage's own `products`.
 */
export function pageForPath(pages: readonly SectionPage[], path: string) {
  let best: { page: SectionPage; prefix: string } | undefined;
  for (const page of pages) {
    for (const prefix of page.prefixes) {
      if (path !== prefix && !path.startsWith(`${prefix}.`)) continue;
      if (!best || prefix.length > best.prefix.length) best = { page, prefix };
    }
  }
  return best;
}
