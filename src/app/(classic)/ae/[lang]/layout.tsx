import { notFound } from "next/navigation";
import { DocumentLanguage } from "../../../../site/components/section/document-language";
import { localeDir, localeTags, locales, type Locale } from "../content";
import "../../../../site/components/section/section.css";
import "../ae.css";

/**
 * Only the three published languages exist; the layout below turns anything
 * else into a 404.
 *
 * The parameters are deliberately not frozen. The editor calls `revalidatePath`
 * when it saves, which drops the prerendered pages; with `dynamicParams` off,
 * the next request for one of them has nothing to fall back on and answers 404
 * until the site is built again.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export default async function AeLangLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <><DocumentLanguage lang={localeTags[lang]} dir={localeDir(lang)} />{children}</>;
}
