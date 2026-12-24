import { catalogSolutions } from "../catalog-content.js";
import { getLiveProducts } from "./live";

type CatalogItem = { slug: string; direction: string; category: string; title: string; lead: string };

/** The catalogue's products of one direction, named as the editor left them in the CMS. Server-only. */
export async function relatedProducts(direction: string) {
  const { pages } = await getLiveProducts();
  return (catalogSolutions as CatalogItem[])
    .filter((entry) => entry.direction === direction)
    .map(({ slug, category, title, lead }) => ({ slug, category, title: pages[slug]?.title || title, lead: pages[slug]?.lead || lead }));
}
