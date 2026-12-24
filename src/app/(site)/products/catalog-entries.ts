import { catalogSolutions } from "@/site/catalog-content.js";
import { getLiveProducts } from "@/site/content/live";
import { productCardImage, productWithPictures } from "@/site/content/products";

import type { CatalogEntry } from "./products-catalog";

/**
 * Карточки каталога из кода: название, описание и фото — как их оставил редактор
 * в разделе CMS «Продукты и услуги». Для страницы «Продукты» и подсказок в меню.
 */
export async function shippedCatalogEntries(): Promise<CatalogEntry[]> {
  const products = await getLiveProducts();
  return catalogSolutions.map(({ slug, title, category, direction, lead }: CatalogEntry) => {
    const page = Object.hasOwn(products.pages, slug) ? productWithPictures(slug, products.pages[slug], products.pictures) : undefined;
    return { slug, title: page?.title || title, category, direction, lead: page?.lead || lead, image: productCardImage(page) };
  });
}
