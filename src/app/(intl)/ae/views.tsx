import Link from "next/link";
import type { ComponentType } from "react";
import { ArrowList, DetailArgument, DetailBlock, DetailList } from "../../../site/components/section/blocks";
import { StackedTitle } from "../../../site/components/section/headline";
import { SectionRequestForm } from "../../../site/components/section/request-form";
import { ArrowIcon, card, Eyebrow, ListCard, NoteGrid, Split, textLinkClass } from "../../../site/components/section/ui";
import { listedPartners, PartnerLinks } from "./components/partners";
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
    <Split>
      <ListCard eyebrow={page.blocks[0].listTitle}><ArrowList items={page.figures} /></ListCard>
      <DetailArgument block={page.blocks[0]} />
    </Split>

    <Split>
      <DetailList block={{ ...page.blocks[1], list: content.approach.pillars.map(([, title, text]) => `${title} — ${text}`) }} />
      <DetailArgument block={page.blocks[1]} />
    </Split>
  </AeSubpageShell>;
}

export function AeProducts({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.products;
  return <AeSubpageShell locale={locale} content={content} slug="products" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block) => <DetailBlock key={block.eyebrow} block={block} />)}
    <DetailBlock block={page.nextStep}>
      <Link className={textLinkClass} href={aePath(locale, "request")}>{page.nextStep.action}<ArrowIcon /></Link>
    </DetailBlock>
  </AeSubpageShell>;
}

export function AePlatforms({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.platforms;
  return <AeSubpageShell locale={locale} content={content} slug="platforms" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block, index) => (
      <div key={block.eyebrow}>
        <DetailBlock block={block}>
          {block.action && block.href && (
            <a className={textLinkClass} href={withBasePath(block.href)} target="_blank" rel="noopener noreferrer">{block.action}<ArrowIcon /></a>
          )}
        </DetailBlock>
        {/* The three benefit cards belong to ORCA, the first platform. */}
        {index === 0 && <NoteGrid items={page.benefits.map(([title, text]) => ({ label: page.benefitsLabel, title, text }))} />}
      </div>
    ))}
  </AeSubpageShell>;
}

export function AeServices({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.services;
  return <AeSubpageShell locale={locale} content={content} slug="services" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    {page.blocks.map((block) => <DetailBlock key={block.eyebrow} block={block} />)}
  </AeSubpageShell>;
}

export function AePartners({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.partners;
  return <AeSubpageShell locale={locale} content={content} slug="our-partners" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <Split>
      <ListCard eyebrow={page.block.listTitle}>
        <ul className="mt-6 flex flex-wrap gap-2">
          {listedPartners(page.vendors).map(({ name }) => <li key={name} className="rounded-full border border-line px-4 py-2 text-[0.98rem] font-medium text-fg/80">{name}</li>)}
        </ul>
      </ListCard>
      <DetailArgument block={page.block} />
    </Split>

    <NoteGrid items={listedPartners(page.vendors).map((partner) => ({ label: content.ui.vendor, title: partner.name, text: partner.text, footer: <PartnerLinks partner={partner} ui={content.ui} /> }))} />
  </AeSubpageShell>;
}

/**
 * The live site keeps these questions in an accordion beside its request form;
 * here they get a page of their own, the one place where a long answer can be
 * read whole.
 */
export function AeFaq({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.faq;
  return <AeSubpageShell locale={locale} content={content} slug="faq" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <Split>
      <ListCard eyebrow={page.questionsTitle}><ArrowList items={page.items.map((item) => item.question)} /></ListCard>
      <div className={`${card} grid gap-10 p-7 sm:p-10 lg:col-span-7`}>
        {page.items.map((item, index) => (
          <article key={item.question}>
            <Eyebrow>{String(index + 1).padStart(2, "0")}</Eyebrow>
            <h2 className="mt-3 text-[1.6rem] leading-[1.1] font-semibold tracking-[-0.03em]">{item.question}</h2>
            <div className="mt-4 grid gap-3 text-[1.05rem] leading-relaxed text-fg/75">{item.answer.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
          </article>
        ))}
      </div>
    </Split>

    <Split>
      <DetailList block={{ ...page.closing, list: content.approach.pillars.map(([, title, text]) => `${title} — ${text}`) }} />
      <DetailArgument block={page.closing} />
    </Split>
  </AeSubpageShell>;
}

export function AeRequest({ locale, content }: { locale: Locale; content: Content }) {
  const page = content.pages.request;
  return <AeSubpageShell locale={locale} content={content} slug="request" title={<StackedTitle text={page.title[0]} accent={page.title[1]} />}>
    <Split>
      <ListCard eyebrow={page.helpfulTitle}><ArrowList items={page.helpful} /></ListCard>
      <div className={`${card} p-7 sm:p-10 lg:col-span-7`}>
        <Eyebrow>{content.contact.eyebrow}</Eyebrow>
        <h2 className="mt-4 mb-7 text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.02] font-semibold tracking-[-0.04em]">{content.contact.title}</h2>
        <SectionRequestForm
          strings={content.contact}
          consent={<>{content.contact.consent[0]} <a href={withBasePath(content.legal[0].href)} target="_blank" rel="noopener noreferrer">{content.contact.consent[1]}</a>.</>}
          submit={content.ui.sendRequest}
          sending={content.ui.sending}
          source="ae-request-page"
          maxLength={500}
          fallbackEmail={contacts.email}
        />
      </div>
    </Split>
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
