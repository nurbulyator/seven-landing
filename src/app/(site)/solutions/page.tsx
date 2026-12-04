import { PageShell, Section } from "@/components/site/page-kit";
import { catalogSolutions } from "@/site/catalog-content.js";
import { publishedListing } from "@/site/cms-content";
import { pageMetadata } from "@/site/lib/page-metadata";
import { productCover } from "@/site/product-pages";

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
  const cmsEntries = await publishedListing("solution");
  const entries: CatalogEntry[] = [
    ...catalogSolutions.map(({ slug, title, category, lead }: CatalogEntry) => ({ slug, title, category, lead, image: productCover(slug) })),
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
