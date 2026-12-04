import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { czMetadata } from "../../metadata";
import { CzProducts } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return czMetadata(lang, { slug: "products" });
}

export default async function Products({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <CzProducts locale={lang} content={await getLiveContent(lang)} />;
}
