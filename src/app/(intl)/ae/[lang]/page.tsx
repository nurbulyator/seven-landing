import { JsonLd } from "../../../../site/components/json-ld";
import { organization, website } from "../../../../site/lib/structured-data";
import { sectionOrigin, sectionPrefix } from "../../../../site/site-origin";
import { contacts, localeTags, locales, type Locale } from "../content";
import { getLiveContent } from "../content/live";
import { aeMetadata } from "../metadata";
import { AeSiteExperience } from "../site-experience";

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  return aeMetadata(lang);
}

export default async function AeHome({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const content = await getLiveContent(lang);
  const home = `${sectionOrigin("ae")}${sectionPrefix("ae")}`;
  return <>
    <JsonLd data={[
      organization({ name: content.site.legalName, url: home, logo: `${sectionOrigin("ae")}/icon.png`, email: contacts.email, phone: contacts.phone, address: { street: content.site.address, locality: "Dubai", country: "AE" } }),
      website({ name: "7Hills Trading", url: home, inLanguage: locales.map((locale) => localeTags[locale]) }),
    ]} />
    <AeSiteExperience locale={lang} content={content} />
  </>;
}
