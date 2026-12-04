import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AePlatforms } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "platforms");
}

export default async function Platforms({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AePlatforms locale={lang} content={await getLiveContent(lang)} />;
}
