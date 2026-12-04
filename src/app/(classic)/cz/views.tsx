import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowList, DetailArgument, DetailBlock } from "../../../site/components/section/blocks";
import { StackedTitle } from "../../../site/components/section/headline";
import { SectionRequestForm } from "../../../site/components/section/request-form";
import { CzSiteExperience } from "./components/experience";
import { CzSubpageShell } from "./components/subpage-shell";
import { contacts, czPath, type Content, type Locale, type Product } from "./content";
import { withBasePath } from "../../../site/site-origin";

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
    <section className="detail-content section-shell">
      <section>
        <p className="eyebrow">{page.blocks[0].listTitle}</p>
        <ArrowList items={content.products.map((product) => product.shortTitle)} />
      </section>
      <DetailArgument block={page.blocks[0]} />
    </section>

    <DetailBlock block={page.blocks[1]} secondary />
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
    <section className="catalog-section section-shell">
      <div className="catalog-grid">
        {content.products.map((product, index) => (
          <Link href={czPath(locale, undefined, product.slug)} key={product.slug} className="catalog-card">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <i>{product.shortTitle}</i>
            <h2>{product.name}</h2>
            <p>{product.shortDescription}</p>
            <b><ArrowUpRight size={18} strokeWidth={2} /></b>
          </Link>
        ))}
      </div>
    </section>
  </CzSubpageShell>;
}

export function CzProduct({ locale, content, product }: { locale: Locale; content: Content; product: Product }) {
  return <CzSubpageShell
    locale={locale}
    content={content}
    target={{ product: product.slug }}
    eyebrow={product.shortTitle}
    lead={product.shortDescription}
    title={<>{product.name}<br /><em>{product.slogan}</em></>}
    back={{ href: czPath(locale, "products"), label: content.ui.backAll }}
  >
    <article className="detail-content section-shell">
      <section>
        <p className="eyebrow">{content.ui.keyFeatures}</p>
        <ArrowList items={product.keyFeatures} />
      </section>
      <section>
        <p className="eyebrow">{content.ui.overview}</p>
        <h2>{product.slogan}</h2>
        <p>{product.overview}</p>
      </section>
    </article>

    <article className="detail-content detail-content--secondary section-shell">
      <section>
        <p className="eyebrow">{content.ui.useCases}</p>
        <ArrowList items={product.useCases} />
      </section>
      <section>
        <p className="eyebrow">{content.pages.contact.eyebrow}</p>
        <h2>{content.contact.title}</h2>
        <p>{content.contact.intro}</p>
        <a className="text-link" href={withBasePath(czPath(locale, "contact"))}>{content.ui.requestDemo} <span><ArrowUpRight size={16} strokeWidth={2} /></span></a>
      </section>
    </article>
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
    <section className="detail-content section-shell">
      <section><p className="eyebrow">{page.helpfulTitle}</p><ArrowList items={page.helpful} /></section>
      <section>
        <SectionRequestForm
          strings={content.contact}
          consent={content.contact.consent}
          submit={content.ui.requestDemo}
          sending={content.ui.sending}
          source="cz-contact-page"
          maxLength={2000}
          fallbackEmail={contacts.email}
        />
      </section>
    </section>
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
