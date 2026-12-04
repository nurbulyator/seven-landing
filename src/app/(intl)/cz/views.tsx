import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowList, DetailArgument, DetailBlock } from "../../../site/components/section/blocks";
import { StackedTitle } from "../../../site/components/section/headline";
import { SectionRequestForm } from "../../../site/components/section/request-form";
import { ArrowIcon, card, container, Eyebrow, ListCard, Photo, Split, textLinkClass, TextCard } from "../../../site/components/section/ui";
import { CzSiteExperience } from "./components/experience";
import { CzProductCard } from "./components/product-card";
import { CzSubpageShell } from "./components/subpage-shell";
import { contacts, czPath, productVisual, type Content, type Locale, type Product } from "./content";

/**
 * What each page of the Czech site renders, from its dictionary. The pages read
 * the live content and hand it here; the editor's preview hands over a draft
 * instead — one markup for both, so the preview is the page. Nothing here
 * reaches the server, which is what lets the preview run in the browser.
 */
export type CzView = ComponentType<{ locale: Locale; content: Content }>;

export function CzAbout({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.about;
  return <CzSubpageShell
    locale={locale}
    content={content}
    target={{ slug: "about" }}
    eyebrow={page.eyebrow}
    lead={page.lead}
    title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}
  >
    {/* The first block lists what the catalogue actually covers, in the
        products' own words, so the page stays factual. */}
    <Split>
      <ListCard eyebrow={page.blocks[0].listTitle}><ArrowList items={content.products.map((product) => product.shortTitle)} /></ListCard>
      <DetailArgument block={page.blocks[0]} />
    </Split>

    <DetailBlock block={page.blocks[1]} />
  </CzSubpageShell>;
}

export function CzProducts({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.products;
  return <CzSubpageShell
    locale={locale}
    content={content}
    target={{ slug: "products" }}
    eyebrow={page.eyebrow}
    lead={page.lead}
    title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}
  >
    <section className={`${container} mt-4`} aria-label={page.listTitle}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {content.products.map((product, index) => <CzProductCard key={product.slug} locale={locale} product={product} index={index} />)}
      </div>
    </section>
  </CzSubpageShell>;
}

export function CzProduct({ locale, content, product }: { locale: Locale; content: Content; product: Product }) {
  const index = content.products.findIndex((item) => item.slug === product.slug);
  return <CzSubpageShell
    locale={locale}
    content={content}
    target={{ product: product.slug }}
    eyebrow={product.shortTitle}
    lead={product.shortDescription}
    title={<>{product.name}<br /><em>{product.slogan}</em></>}
    back={{ href: czPath(locale, "products"), label: content.ui.backAll }}
  >
    <div className={`${container} mt-4 grid gap-4 lg:grid-cols-12`}>
      <div className="relative min-h-[18rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-7">
        <Photo visual={productVisual(index)} src={product.image} alt={product.name} sizes="(max-width: 1024px) 100vw, 58vw" />
      </div>
      <div className={`${card} p-7 sm:p-10 lg:col-span-5`}>
        <Eyebrow>{content.ui.keyFeatures}</Eyebrow>
        <ArrowList items={product.keyFeatures} />
      </div>
    </div>

    <Split>
      <ListCard eyebrow={content.ui.useCases}><ArrowList items={product.useCases} /></ListCard>
      <TextCard eyebrow={content.ui.overview} title={product.slogan}>
        <p>{product.overview}</p>
        <div className="pt-4"><Link className={textLinkClass} href={czPath(locale, "contact")}>{content.ui.requestDemo}<ArrowIcon /></Link></div>
      </TextCard>
    </Split>
  </CzSubpageShell>;
}

export function CzContact({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.contact;
  return <CzSubpageShell
    locale={locale}
    content={content}
    target={{ slug: "contact" }}
    eyebrow={page.eyebrow}
    lead={page.lead}
    title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}
  >
    <Split>
      <ListCard eyebrow={page.helpfulTitle}><ArrowList items={page.helpful} /></ListCard>
      <div className={`${card} p-7 sm:p-10 lg:col-span-7`}>
        <Eyebrow>{content.contact.eyebrow}</Eyebrow>
        <h2 className="mt-4 mb-7 text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.02] font-semibold tracking-[-0.04em]">{content.contact.title}</h2>
        <SectionRequestForm
          strings={content.contact}
          consent={content.contact.consent}
          submit={content.ui.requestDemo}
          sending={content.ui.sending}
          source="cz-contact-page"
          maxLength={2000}
          fallbackEmail={contacts.email}
        />
      </div>
    </Split>
  </CzSubpageShell>;
}

/** The view of each page of the section editor, by its id in the registry. */
export const czViews: Record<string, CzView> = {
  // The site-wide texts are seen best on the homepage: menu, footer, form.
  common: CzSiteExperience,
  home: CzSiteExperience,
  about: CzAbout,
  products: CzProducts,
  // The cards themselves: the catalogue page shows every one of them.
  catalogue: CzProducts,
  contact: CzContact,
};
