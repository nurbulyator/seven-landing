import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AeServices } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "services");
}

export default async function Services({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AeServices locale={lang} content={await getLiveContent(lang)} />;
}
