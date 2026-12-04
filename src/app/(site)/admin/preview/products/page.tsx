import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalogSolutions } from "../../../../../site/catalog-content.js";
import { getCmsAccess } from "../../../../../site/cms-access";
import { getLiveProducts } from "../../../../../site/content/live";
import { ProductPreview } from "./product-preview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр страницы продукта", robots: { index: false, follow: false } };

type CatalogItem = { slug: string; category: string; direction: string };

/**
 * A product or service page as the editor is writing it in the section
 * «Продукты и услуги»: the saved texts first, then the unsaved draft the CMS
 * beside it posts. Only for editors — a draft is not the published site.
 */
export default async function ProductPreviewPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const access = await getCmsAccess();
  if (!access.allowed) notFound();
  const { page } = await searchParams;
  const entry = (catalogSolutions as CatalogItem[]).find((item) => item.slug === page);
  if (!entry) notFound();
  const content = await getLiveProducts();
  return <ProductPreview slug={entry.slug} category={entry.category} direction={entry.direction} initial={content} />;
}
