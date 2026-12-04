import { cache } from "react";
import { readCatalogue } from "../sections/catalogue";
import { readOverrides } from "../sections/overrides";
import { applyOverrides } from "../sections/paths";
import { homeContent, type HomeContent } from "./home";
import { productsContent, productWithPictures, type ProductContent, type ProductsContent } from "./products";

/**
 * The homepage words as the CMS holds them: the dictionary in `home.ts` with
 * the editors' overrides on top, and the pictures they chose. Server-only — it
 * reads the database — and it fails soft: an outage shows the text and the
 * pictures that ship with the site. Deduplicated per request: the layout reads
 * it for the header and the footer, the homepage for everything else.
 */
export const getLiveHomeContent = cache(async (): Promise<HomeContent> => {
  const [overrides, layout] = await Promise.all([readOverrides("kz", "ru"), readCatalogue("kz")]);
  return { ...applyOverrides(homeContent, overrides), pictures: layout.pictures };
});

/**
 * The product and service pages as the CMS holds them (section `products`):
 * the dictionary in `products.ts` with the editors' overrides, and their
 * pictures. Fails soft the same way as the homepage.
 */
export const getLiveProducts = cache(async (): Promise<ProductsContent> => {
  const [overrides, layout] = await Promise.all([readOverrides("products", "ru"), readCatalogue("products")]);
  return { ...applyOverrides(productsContent, overrides), pictures: layout.pictures };
});

/** One product page, with the editor's pictures in place of the shipped ones. */
export async function getLiveProduct(slug: string): Promise<ProductContent | undefined> {
  const content = await getLiveProducts();
  const page = Object.hasOwn(content.pages, slug) ? content.pages[slug] : undefined;
  return page && productWithPictures(slug, page, content.pictures);
}
