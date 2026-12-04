import { arrange, type Catalogue, type CatalogueEntry } from "../../../../site/sections/catalogue-layout";
import type { Content } from "./types";

/**
 * How the products grid of the UAE homepage answers to the editor.
 *
 * The three cards in `en.ts`, `ru.ts` and `ar.ts` stay the default: they follow
 * the repository, and hiding one is reversible. A card the editor adds exists
 * only in the CMS, so it starts as a name and a set of empty fields — one per
 * language — waiting to be written.
 */

type Offer = Content["products"]["offers"][number];

/** A card the CMS created: everything but the label is for the editor to fill. */
export function seedOffer(entry: CatalogueEntry): Offer {
  return {
    slug: entry.slug,
    label: entry.name,
    title: "",
    text: "",
    tags: Array.from({ length: entry.lines.tags ?? 3 }, () => ""),
  };
}

/** The dictionary with the editor's grid applied, before any text overrides. */
export function withOffers(content: Content, catalogue: Catalogue): Content {
  const offers = arrange(content.products.offers, catalogue, (offer) => offer.slug, seedOffer)
    // A picture belongs to the card, not to the language, so it is attached
    // here rather than carried in each dictionary.
    .map((offer) => (catalogue.images[offer.slug] ? { ...offer, image: catalogue.images[offer.slug] } : offer));
  return { ...content, products: { ...content.products, offers } };
}
