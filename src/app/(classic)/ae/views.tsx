import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowList, DetailArgument, DetailBlock, DetailList } from "../../../site/components/section/blocks";
import { StackedTitle } from "../../../site/components/section/headline";
import { SectionRequestForm } from "../../../site/components/section/request-form";
import { AeSubpageShell } from "./components/subpage-shell";
import { aePath, contacts, type Content, type Locale } from "./content";
import { AeSiteExperience } from "./site-experience";
import { withBasePath } from "../../../site/site-origin";

/**
 * What each page of the UAE site renders, from its dictionary. The pages read
 * the live content and hand it here; the editor's preview hands over a draft
 * instead — one markup for both, so the preview is the page. Nothing here
 * reaches the server, which is what lets the preview run in the browser.
 */
export type AeView = ComponentType<{ locale: Locale; content: Content }>;

export function AeAboutUs({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.aboutUs;
  return <AeSubpageShell locale={locale} content={content} slug="about-us" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <section className="detail-content section-shell">
      <section><p className="eyebrow">{page.blocks[0].listTitle}</p><ArrowList items={page.figures} /></section>
      <DetailArgument block={page.blocks[0]} />
    </section>

    <section className="detail-content detail-content--secondary section-shell">
      <DetailList block={{ ...page.blocks[1], list: content.approach.pillars.map(([, title, text]) => `${title} — ${text}`) }} />
      <DetailArgument block={page.blocks[1]} />
    </section>
  </AeSubpageShell>;
}

export function AeProducts({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.products;
  return <AeSubpageShell locale={locale} content={content} slug="products" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block, index) => <DetailBlock key={block.eyebrow} block={block} secondary={index > 0} />)}
    <DetailBlock block={page.nextStep} secondary>
      <Link className="text-link" href={aePath(locale, "request")}>{page.nextStep.action} <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link>
    </DetailBlock>
  </AeSubpageShell>;
}

export function AePlatforms({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.platforms;
  return <AeSubpageShell locale={locale} content={content} slug="platforms" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block, index) => (
      <div key={block.eyebrow}>
        <DetailBlock block={block} secondary={index > 0}>
          {block.action && block.href && (
            <a className="text-link" href={withBasePath(block.href)} target="_blank" rel="noopener noreferrer">{block.action} <span><ArrowUpRight size={16} strokeWidth={2} /></span></a>
          )}
        </DetailBlock>
        {/* The three benefit cards belong to ORCA, the first platform. */}
        {index === 0 && (
          <div className="solution-detail-sections section-shell">
            {page.benefits.map(([title, text]) => <article key={title}><span>{page.benefitsLabel}</span><h2>{title}</h2><p>{text}</p></article>)}
          </div>
        )}
      </div>
    ))}
  </AeSubpageShell>;
}

export function AeServices({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.services;
  return <AeSubpageShell locale={locale} content={content} slug="services" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block, index) => <DetailBlock key={block.eyebrow} block={block} secondary={index > 0} />)}
  </AeSubpageShell>;
}

export function AePartners({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.partners;
  return <AeSubpageShell locale={locale} content={content} slug="our-partners" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <section className="detail-content section-shell">
      <section>
        <p className="eyebrow">{page.block.listTitle}</p>
        <div className="partner-cloud">{content.partners.names.map((partner) => <span key={partner}>{partner}</span>)}</div>
      </section>
      <DetailArgument block={page.block} />
    </section>

    <div className="solution-detail-sections section-shell">
      {page.vendors.map(([name, text]) => <article key={name}><span>{content.ui.vendor}</span><h2>{name}</h2><p>{text}</p></article>)}
    </div>
  </AeSubpageShell>;
}

/**
 * The live site keeps these questions in an accordion beside its request form.
 * This design system has no accordion, so they get a page of their own — the
 * one place where a long answer can be read whole.
 */
export function AeFaq({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.faq;
  return <AeSubpageShell locale={locale} content={content} slug="faq" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <section className="detail-content section-shell">
      <section><p className="eyebrow">{page.questionsTitle}</p><ArrowList items={page.items.map((item) => item.question)} /></section>
      <section>
        {page.items.map((item, index) => (
          <article className="insight-row" key={item.question}>
            <p className="eyebrow">{String(index + 1).padStart(2, "0")}</p>
            <h2>{item.question}</h2>
            {item.answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </article>
        ))}
      </section>
    </section>

    <section className="detail-content detail-content--secondary section-shell">
      <DetailList block={{ ...page.closing, list: content.approach.pillars.map(([, title, text]) => `${title} — ${text}`) }} />
      <DetailArgument block={page.closing} />
    </section>
  </AeSubpageShell>;
}

export function AeRequest({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.request;
  return <AeSubpageShell locale={locale} content={content} slug="request" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <section className="detail-content section-shell">
      <section><p className="eyebrow">{page.helpfulTitle}</p><ArrowList items={page.helpful} /></section>
      <section>
        <SectionRequestForm
          strings={content.contact}
          consent={<>{content.contact.consent[0]} <a href={withBasePath(content.legal[0].href)} target="_blank" rel="noopener noreferrer">{content.contact.consent[1]}</a>.</>}
          submit={content.ui.sendRequest}
          sending={content.ui.sending}
          source="ae-request-page"
          maxLength={500}
          fallbackEmail={contacts.email}
        />
      </section>
    </section>
  </AeSubpageShell>;
}

/** The view of each page of the section editor, by its id in the registry. */
export const aeViews: Record<string, AeView> = {
  // The site-wide texts are seen best on the homepage: menu, footer, form.
  common: AeSiteExperience,
  home: AeSiteExperience,
  "about-us": AeAboutUs,
  products: AeProducts,
  platforms: AePlatforms,
  services: AeServices,
  "our-partners": AePartners,
  faq: AeFaq,
  request: AeRequest,
};
