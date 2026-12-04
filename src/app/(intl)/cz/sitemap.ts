import { czSitemap } from "../../../site/sections/sitemaps";

/** The Czech domain's `/sitemap.xml` (the proxy maps it here). Refreshed like the main one: the catalogue is editable. */
export const revalidate = 300;

export default function sitemap() {
  return czSitemap();
}
