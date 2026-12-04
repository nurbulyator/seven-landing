import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { czMetadata } from "../../metadata";
import { CzContact } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return czMetadata(lang, { slug: "contact" });
}

export default async function Contact({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return <CzContact locale={lang} content={await getLiveContent(lang)} />;
}
