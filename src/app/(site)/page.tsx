import type { Metadata } from "next";

import { HomeContentProvider } from "@/components/home/HomeContent";
import { HomeView } from "@/components/home/HomeView";
import { JsonLd } from "@/site/components/json-ld";
import { getLiveHomeContent } from "@/site/content/live";
import { SITE_NAME } from "@/site/lib/page-metadata";
import { kazakhstanOrganization, website } from "@/site/lib/structured-data";
import { siteOrigin } from "@/site/site-origin";
import { readSiteContacts } from "@/site/site-settings";

/** Title and description come from the layout; the address is the site's own. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [contacts, content] = await Promise.all([readSiteContacts(), getLiveHomeContent()]);
  return (
    <>
      <JsonLd data={[kazakhstanOrganization(siteOrigin, contacts), website({ name: SITE_NAME, url: siteOrigin, inLanguage: "ru" })]} />
      <HomeContentProvider content={content}>
        <HomeView />
      </HomeContentProvider>
    </>
  );
}
