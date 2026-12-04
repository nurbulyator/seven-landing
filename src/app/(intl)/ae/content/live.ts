import { notFound } from "next/navigation";
import { readCatalogue } from "../../../../site/sections/catalogue";
import { readOverrides } from "../../../../site/sections/overrides";
import { applyOverrides } from "../../../../site/sections/paths";
import { withOffers } from "./catalogue";
import { getContent } from "./index";
import { locales, type Content, type Locale } from "./types";

/**
 * A language this section does not publish. The `[lang]` segment renders on
 * demand, so an unknown one reaches this far, and the layout's own `notFound()`
 * loses the race: the page renders beside it and throws on a missing dictionary
 * first, which Next answers with a 500 instead of a 404.
 */
function requireLocale(locale: Locale) {
  if (!(locales as readonly string[]).includes(locale)) notFound();
}

/**
 * The dictionary a page should render: the one in the repository, with the
 * editor's products grid and the CMS overrides for this language applied on
 * top. Server-only — it reads the database — and it fails soft, so an outage
 * shows the grid and the text that shipped.
 */
export async function getLiveContent(locale: Locale): Promise<Content> {
  requireLocale(locale);
  const [overrides, catalogue] = await Promise.all([readOverrides("ae", locale), readCatalogue("ae")]);
  return { ...applyOverrides(withOffers(getContent(locale), catalogue), overrides), pictures: catalogue.pictures };
}
