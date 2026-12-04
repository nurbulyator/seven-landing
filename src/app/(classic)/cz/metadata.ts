import { sectionMetadata } from "../../../site/components/section/metadata";
import { sectionOrigin } from "../../../site/site-origin";
import { czPath, findProduct, localeTags, locales, type Locale, type PageSlug } from "./content";
import { getLiveContent } from "./content/live";

/** Metadata for one page of the Czech section — a section page or a product. */
export async function czMetadata(locale: Locale, target: { slug?: PageSlug; product?: string } = {}) {
  const content = await getLiveContent(locale);
  const product = target.product ? findProduct(content, target.product) : undefined;
  const page = target.slug ? content.pages[target.slug] : null;

  return sectionMetadata({
    title: product ? `${product.name} — ${content.company}` : page ? `${page.eyebrow} — ${content.company}` : content.meta.title,
    description: product?.shortDescription ?? page?.lead ?? content.meta.description,
    url: `${sectionOrigin("cz")}${czPath(locale, target.slug, target.product)}`,
    localeTag: localeTags[locale],
    languages: Object.fromEntries(locales.map((option) => [localeTags[option], `${sectionOrigin("cz")}${czPath(option, target.slug, target.product)}`])),
    defaultUrl: `${sectionOrigin("cz")}${czPath("cs", target.slug, target.product)}`,
    siteName: content.company,
    image: `${sectionOrigin("cz")}/og-cz.jpg`,
  });
}
