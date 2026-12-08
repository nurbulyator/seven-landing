/**
 * Where the menu items lead. Their words are in the CMS (`header.nav`, in the
 * same order); the addresses are structure and stay in code.
 */
export const menuHrefs = ["/directions", "/solutions", "/products", "/company", "/insights", "/contacts"] as const;

/** Категории каталога в пункте «Продукты»: оборудование SEVEN HILLS и собственное ПО — как на старом sevenhills.kz. */
export const productCategories = ["Оборудование", "Программный продукт"] as const;

/** The rest of the site, listed in the footer after the menu. */
export const moreLinks = [
  { href: "/partnership", label: "Партнёрство" },
  { href: "/careers", label: "Карьера" },
  { href: "/support", label: "Поддержка 24/7" },
] as const;
