import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AePartners } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "our-partners");
}

export default async function OurPartners({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AePartners locale={lang} content={await getLiveContent(lang)} />;
}
