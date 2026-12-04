import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { czMetadata } from "../../metadata";
import { CzAbout } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return czMetadata(lang, { slug: "about" });
}

export default async function About({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <CzAbout locale={lang} content={await getLiveContent(lang)} />;
}
