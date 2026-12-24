import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsAccess } from "../../../../site/cms-access";
import { getLiveHomeContent } from "../../../../site/content/live";
import { relatedProducts } from "../../../../site/content/related-products";
import { directionPhoto } from "../../../../site/direction-photos";
import { solutions } from "../../../../site/site-content";
import { DirectionPreview } from "./direction-preview";
import { HomePreview } from "./home-preview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр", robots: { index: false, follow: false } };

/**
 * The homepage, or the page of a direction, as the editor is writing it: the saved texts first, then the
 * unsaved draft the editor sends from the CMS beside it. Only for editors —
 * a draft is not the published site.
 */
export default async function HomePreviewPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const access = await getCmsAccess();
  if (!access.allowed) notFound();
  const [{ page }, initial] = await Promise.all([searchParams, getLiveHomeContent()]);
  const index = solutions.findIndex((entry) => entry.slug === page);
  if (index < 0) return <HomePreview initial={initial} />;
  const { id, slug, label, tags, visual } = solutions[index];
  const photo = directionPhoto(slug, index, initial.pictures);
  return <DirectionPreview slug={slug} number={id} tags={tags} photo={photo ? { src: photo, alt: visual.alt } : undefined} related={await relatedProducts(label)} initial={initial} />;
}
