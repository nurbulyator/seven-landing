import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsAccess } from "../../../../../site/cms-access";
import { readCatalogue } from "../../../../../site/sections/catalogue";
import { sectionRegistry } from "../../../../../site/sections/registry";
import { locales, type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeViews } from "../../views";
import { AePreview } from "./ae-preview";
import "../../../../../site/components/section/section.css";
import "../../ae.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр 7hills.ae", robots: { index: false, follow: false } };

/**
 * A page of the UAE site as the editor is writing it: the saved texts first,
 * then the unsaved draft the editor beside it sends. Only for editors.
 */
export default async function AePreviewPage({ searchParams }: { searchParams: Promise<{ page?: string; locale?: string }> }) {
  const access = await getCmsAccess();
  if (!access.allowed) notFound();
  const { page = "home", locale = "" } = await searchParams;
  if (!(locales as readonly string[]).includes(locale) || !Object.hasOwn(aeViews, page)) notFound();
  const lang = locale as Locale;
  // The draft is applied to the defaults the editor compares it with, catalogue included.
  const [base, initial, catalogue] = await Promise.all([sectionRegistry.ae.defaults(lang), getLiveContent(lang), readCatalogue("ae")]);
  return <AePreview page={page} locale={lang} base={base} initial={initial} pictures={catalogue.pictures} />;
}
