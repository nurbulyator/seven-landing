import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AeRequest } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "request");
}

export default async function Request({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AeRequest locale={lang} content={await getLiveContent(lang)} />;
}
