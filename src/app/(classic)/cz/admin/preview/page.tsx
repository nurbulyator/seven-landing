import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCmsAccess } from "../../../../../site/cms-access";
import { readCatalogue } from "../../../../../site/sections/catalogue";
import { sectionRegistry } from "../../../../../site/sections/registry";
import { locales, type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { czViews } from "../../views";
import { CzPreview } from "./cz-preview";
import "../../../../../site/components/section/section.css";
import "../../cz.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр 7hills.cz", robots: { index: false, follow: false } };

/**
 * A page of the Czech site as the editor is writing it: the saved texts first,
 * then the unsaved draft the editor beside it sends. Only for editors.
 */
export default async function CzPreviewPage({ searchParams }: { searchParams: Promise<{ page?: string; locale?: string }> }) {
  const access = await getCmsAccess();
  if (!access.allowed) notFound();
  const { page = "home", locale = "" } = await searchParams;
  if (!(locales as readonly string[]).includes(locale) || !Object.hasOwn(czViews, page)) notFound();
  const lang = locale as Locale;
  // The draft is applied to the defaults the editor compares it with, catalogue included.
  const [base, initial, catalogue] = await Promise.all([sectionRegistry.cz.defaults(lang), getLiveContent(lang), readCatalogue("cz")]);
  return <CzPreview page={page} locale={lang} base={base} initial={initial} pictures={catalogue.pictures} />;
}
