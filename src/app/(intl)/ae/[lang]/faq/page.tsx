import { JsonLd } from "../../../../../site/components/json-ld";
import { faqPage } from "../../../../../site/lib/structured-data";
import { type Locale } from "../../content";
import { getLiveContent } from "../../content/live";
import { aeMetadata } from "../../metadata";
import { AeFaq } from "../../views";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang, "faq");
}

export default async function Faq({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const content = await getLiveContent(lang);
  return <>
    <JsonLd data={faqPage(content.pages.faq.items.map((item) => ({ question: item.question, answer: item.answer.join("\n\n") })))} />
    <AeFaq locale={lang} content={content} />
  </>;
}
