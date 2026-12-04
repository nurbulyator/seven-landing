import { arrange, type Catalogue, type CatalogueEntry } from "../../../../site/sections/catalogue-layout";
import type { Content, Product } from "./types";

/**
 * How the Czech catalogue answers to the editor.
 *
 * The twelve products in `cs.ts`, `ru.ts` and `en.ts` stay the default: they
 * follow the repository, and hiding one is reversible. A product the editor
 * adds exists only in the CMS, so it starts as a name and a set of empty
 * fields — one per language — waiting to be written.
 */

/** A product the CMS created: everything but the name is for the editor to fill. */
export function seedProduct(entry: CatalogueEntry): Product {
  const lines = (count: number) => Array.from({ length: count }, () => "");
  return {
    slug: entry.slug,
    name: entry.name,
    shortTitle: "",
    slogan: "",
    shortDescription: "",
    overview: "",
    keyFeatures: lines(entry.lines.keyFeatures ?? 3),
    useCases: lines(entry.lines.useCases ?? 3),
  };
}

/** The dictionary with the editor's catalogue layout applied, before any text overrides. */
export function withCatalogue(content: Content, catalogue: Catalogue): Content {
  const products = arrange(content.products, catalogue, (product) => product.slug, seedProduct)
    // A picture belongs to the entry, not to the language, so it is attached
    // here rather than carried in each dictionary.
    .map((product) => (catalogue.images[product.slug] ? { ...product, image: catalogue.images[product.slug] } : product));
  return { ...content, products };
}
