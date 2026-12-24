/**
 * Where the menu items lead. Their words are in the CMS (`header.nav`, in the
 * same order); the addresses are structure and stay in code.
 */
export const menuHrefs = ["/directions", "/products", "/company", "/insights", "/contacts"] as const;

/** Категории каталога в пункте «Продукты»: оборудование SEVEN HILLS и собственное ПО — как на старом sevenhills.kz. */
export const productCategories = ["Оборудование", "Программный продукт"] as const;

/** The rest of the site, listed in the footer after the menu. */
export const moreLinks = [
  { href: "/partnership", label: "Партнёрство" },
  { href: "/careers", label: "Карьера" },
  { href: "/support", label: "Поддержка 24/7" },
] as const;

/** Страница запроса; со страницы продукта или услуги — с уже выбранным продуктом. */
export function requestHref(product?: string) {
  return product ? `/request?product=${encodeURIComponent(product)}` : "/request";
}

/** То же по адресу текущей страницы: `/products/smart-batyr` → запрос по Smart Batyr. */
export function requestHrefFrom(pathname: string | null) {
  return requestHref(pathname?.match(/^\/products\/([a-z0-9-]+)\/?$/)?.[1]);
}
