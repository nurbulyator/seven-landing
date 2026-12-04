import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AeProducts } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "products");
}

export default async function Products({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <AeProducts locale={lang} content={await getLiveContent(lang)} />;
}
