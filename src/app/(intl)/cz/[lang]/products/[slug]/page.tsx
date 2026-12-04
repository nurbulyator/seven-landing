import { notFound } from "next/navigation";
import { JsonLd } from "../../../../../../site/components/json-ld";
import { breadcrumbs, product as productData } from "../../../../../../site/lib/structured-data";
import { sectionOrigin } from "../../../../../../site/site-origin";
import { czPath, findProduct, locales, type Locale } from "../../../content";
import { getLiveContent, getLiveProductSlugs } from "../../../content/live";
import { czMetadata } from "../../../metadata";
import { CzProduct } from "../../../views";

/**
 * A product the editor adds after the build has no entry in `generateStaticParams`,
 * so this segment has to render unknown slugs on demand; `findProduct` is what
 * decides whether they exist.
 */
export const dynamicParams = true;

/** Every product in every language: the catalogue is small, so it is prebuilt. */
export async function generateStaticParams() {
  const slugs = await getLiveProductSlugs();
  return locales.flatMap((lang) => slugs.map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale; slug: string }> }) {
  const { lang, slug } = await params;
  return czMetadata(lang, { product: slug });
}

export default async function ProductPage({ params }: { params: Promise<{ lang: Locale; slug: string }> }) {
  const { lang, slug } = await params;
  const content = await getLiveContent(lang);
  const product = findProduct(content, slug);
  if (!product) notFound();
  const origin = sectionOrigin("cz");
  const url = `${origin}${czPath(lang, undefined, slug)}`;
  return <>
    <JsonLd data={[
      productData({ name: product.name, description: product.shortDescription, url, image: product.image ? (product.image.startsWith("/") ? `${origin}${product.image}` : product.image) : undefined, brand: content.company, category: product.shortTitle }),
      breadcrumbs([
        { name: content.company, url: `${origin}${czPath(lang)}` },
        { name: content.pages.products.eyebrow, url: `${origin}${czPath(lang, "products")}` },
        { name: product.name, url },
      ]),
    ]} />
    <CzProduct locale={lang} content={content} product={product} />
  </>;
}
