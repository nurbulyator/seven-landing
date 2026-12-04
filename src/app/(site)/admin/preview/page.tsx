import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsAccess } from "../../../../site/cms-access";
import { getLiveHomeContent } from "../../../../site/content/live";
import { HomePreview } from "./home-preview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр главной", robots: { index: false, follow: false } };

/**
 * The homepage as the editor is writing it: the saved texts first, then the
 * unsaved draft the editor sends from the CMS beside it. Only for editors —
 * a draft is not the published site.
 */
export default async function HomePreviewPage() {
  const access = await getCmsAccess();
  if (!access.allowed) notFound();
  return <HomePreview initial={await getLiveHomeContent()} />;
}
