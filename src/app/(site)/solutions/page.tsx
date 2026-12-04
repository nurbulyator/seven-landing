import { PageShell, Section } from "@/components/site/page-kit";
import { catalogSolutions } from "@/site/catalog-content.js";
import { publishedListing } from "@/site/cms-content";
import { pageMetadata } from "@/site/lib/page-metadata";
import { getLiveProducts } from "@/site/content/live";
import { productCardImage, productWithPictures } from "@/site/content/products";

import { SolutionsCatalog, type CatalogEntry } from "./solutions-catalog";

export const metadata = pageMetadata({
  path: "/solutions",
  title: "Каталог решений",
  description: "Каталог решений Seven Hills: программные продукты, оборудование и сервисы для организаций Казахстана — с внедрением и поддержкой.",
});

/**
 * The catalogue, CMS solutions included, rendered on the server: every card
 * and its link is in the HTML. Only the category filter runs in the browser.
 */
export default async function SolutionsPage() {
  const [cmsEntries, products] = await Promise.all([publishedListing("solution"), getLiveProducts()]);
  const entries: CatalogEntry[] = [
    // Name, lead and photo of a card as the editor left them in «Продукты и услуги».
    ...catalogSolutions.map(({ slug, title, category, lead }: CatalogEntry) => {
      const page = Object.hasOwn(products.pages, slug) ? productWithPictures(slug, products.pages[slug], products.pictures) : undefined;
      return { slug, title: page?.title || title, category, lead: page?.lead || lead, image: productCardImage(page) };
    }),
    ...cmsEntries.map((entry) => ({ slug: entry.slug, title: entry.title, category: "Новая разработка", lead: entry.summary })),
  ];
  return (
    <PageShell eyebrow="Каталог решений" title={<>Технологии, собранные <em>под задачу.</em></>} lead="Программные продукты, оборудование и сервисы Seven Hills.">
      <Section>
        <SolutionsCatalog entries={entries} />
      </Section>
    </PageShell>
  );
}
