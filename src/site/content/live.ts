import { cache } from "react";
import { readCatalogue } from "../sections/catalogue";
import { readOverrides } from "../sections/overrides";
import { applyOverrides } from "../sections/paths";
import { homeContent, type HomeContent } from "./home";

/**
 * The homepage words as the CMS holds them: the dictionary in `home.ts` with
 * the editors' overrides on top, and the pictures they chose. Server-only — it
 * reads the database — and it fails soft: an outage shows the text and the
 * pictures that ship with the site. Deduplicated per request: the layout reads
 * it for the header and the footer, the homepage for everything else.
 */
export const getLiveHomeContent = cache(async (): Promise<HomeContent> => {
  const [overrides, layout] = await Promise.all([readOverrides("kz", "ru"), readCatalogue("kz")]);
  return { ...applyOverrides(homeContent, overrides), pictures: layout.pictures };
});
