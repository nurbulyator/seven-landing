import { CzSiteExperience } from "../components/experience";
import { JsonLd } from "../../../../site/components/json-ld";
import { organization, website } from "../../../../site/lib/structured-data";
import { sectionOrigin, sectionPrefix } from "../../../../site/site-origin";
import { contacts, localeTags, locales, type Locale } from "../content";
import { getLiveContent } from "../content/live";
import { czMetadata } from "../metadata";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return czMetadata(lang);
}

export default async function CzHome({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const content = await getLiveContent(lang);
  const home = `${sectionOrigin("cz")}${sectionPrefix("cz")}`;
  return <>
    <JsonLd data={[
      organization({ name: content.company, url: home, logo: `${sectionOrigin("cz")}/icon.png`, email: contacts.email }),
      website({ name: content.company, url: home, inLanguage: locales.map((locale) => localeTags[locale]) }),
    ]} />
    <CzSiteExperience locale={lang} content={content} />
  </>;
}
