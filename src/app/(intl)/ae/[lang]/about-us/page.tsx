import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AeAboutUs } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "about-us");
}

export default async function AboutUs({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AeAboutUs locale={lang} content={await getLiveContent(lang)} />;
}
