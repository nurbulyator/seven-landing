"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SectionContactPanel, SectionCta, SectionFooter, SectionHeader, SectionHero } from "../../../site/components/section/chrome";
import { Headline } from "../../../site/components/section/headline";
import { ArrowIcon, card, container, Eyebrow, headingEm, Photo, Section, textLinkClass } from "../../../site/components/section/ui";
import { visuals } from "../../../site/site-content";
import { aeLanguageOptions, aePath, aePlatformPicture, contacts, localeDir, localeTags, offerVisual, takeMedia, type Content, type Locale } from "./content";
import { withBasePath } from "../../../site/site-origin";

/**
 * The UAE homepage, in the design of the Kazakhstan site.
 *
 * The header, the opening canvas, the call to action, the footer and the request
 * dialog are shared with the Czech section (`components/section/chrome.tsx`).
 * What is left here is the part that is genuinely this site's: its figures,
 * offers, approach, company, platforms and partners.
 *
 * The dictionary arrives as a prop rather than being imported: this is a client
 * component, and importing all three languages would ship all three.
 */
export function AeSiteExperience({ locale, content }: { locale: Locale; content: Content }) {
  const { ui, hero, indicators, products, approach, company, platforms, partners, cta, nav, legal, site, footerTagline, contact, pictures = {} } = content;
  const [contactOpen, setContactOpen] = useState(false);
  const [activeTake, setActiveTake] = useState(0);

  const navLinks = nav.map((item) => ({ href: aePath(locale, item.slug), label: item.label }));
  const take = platforms.takes[activeTake];
  const takeArt = takeMedia[activeTake];
  const phone = { href: `tel:${contacts.phoneHref}`, label: contacts.phone };
  const mail = { href: `mailto:${contacts.email}`, label: contacts.email };

  return (
    <main id="top" lang={localeTags[locale]} dir={localeDir(locale)}>
      <SectionHeader
        homeHref={aePath(locale)}
        brandLabel={`7Hills Trading — ${ui.home}`}
        links={navLinks}
        languages={aeLanguageOptions()}
        locale={locale}
        labels={ui}
        contact={phone}
        cta={ui.sendRequest}
        onCta={() => setContactOpen(true)}
      />

      <SectionHero
        visual={visuals.heroAe}
        picture={pictures.hero}
        kicker={hero.kicker}
        lines={hero.lines}
        lead={hero.lead}
        action={hero.action}
        onAction={() => setContactOpen(true)}
        secondary={{ href: aePath(locale, "platforms"), label: hero.secondary }}
        caption={hero.caption}
      />

      <section aria-label={ui.keyFigures} className={`${container} mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5`}>
        <div className={`${card} flex items-end p-7 sm:p-8 sm:col-span-2 lg:col-span-1`}>
          <p className="text-[1.15rem] leading-snug text-fg/70">{indicators.lead[0]}<br /><strong className="font-semibold text-fg">{indicators.lead[1]}</strong></p>
        </div>
        {indicators.metrics.map((metric) => (
          <div key={metric.value} className={`${card} p-7 sm:p-8`}>
            <b className="text-brand block text-[clamp(2.6rem,4.4vw,4rem)] leading-none font-bold tracking-[-0.05em]">{metric.value}</b>
            <span className="mt-4 block leading-snug text-fg/65">{metric.text[0]}<br />{metric.text[1]}</span>
          </div>
        ))}
        <div className={`${card} p-7 sm:p-8`}>
          <span className="inline-flex rounded-full bg-accent/12 px-3.5 py-1.5 text-[0.95rem] font-semibold text-accent-ink dark:text-accent">{indicators.vendors.value}</span>
          <small className="mt-4 block text-[1rem] leading-snug text-fg/65">{indicators.vendors.text[0]}<br />{indicators.vendors.text[1]}</small>
        </div>
      </section>

      <Section id="products" eyebrow={products.eyebrow} title={<Headline text={products.title[0]} accent={products.title[1]} />} lead={products.lead}>
        <div className="grid gap-4 md:grid-cols-3">
          {products.offers.map((offer, index) => (
            <Link
              key={offer.slug}
              href={aePath(locale, "products")}
              className="group flex flex-col overflow-hidden rounded-[24px] bg-card shadow-[0_1px_0_var(--line)] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_var(--line),0_30px_60px_-36px_var(--shadow)]"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-[#050708]">
                <span className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]">
                  <Photo visual={offerVisual(index)} src={offer.image} alt={offer.label} sizes="(max-width: 768px) 100vw, 33vw" />
                </span>
                <span className="absolute inset-0 bg-gradient-to-t from-[#050708]/55 to-transparent" />
                <span className="absolute top-5 start-5 text-[0.9rem] font-semibold text-white/85 tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                <span className="absolute top-4 end-4 grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-md transition-[background-color,color,transform] duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#050708]">
                  <ArrowIcon />
                </span>
              </span>
              <span className="flex flex-1 flex-col p-7 sm:p-8">
                <span className="text-[0.88rem] font-medium text-accent-ink dark:text-accent">{offer.label}</span>
                <h3 className="mt-2 text-[1.55rem] leading-[1.1] font-semibold tracking-[-0.03em]">{offer.title}</h3>
                <p className="mt-3 leading-snug text-fg/65">{offer.text}</p>
                <span className="mt-auto flex flex-wrap gap-2 pt-6">
                  {offer.tags.filter((tag) => tag.trim()).map((tag) => <span key={tag} className="rounded-full border border-line px-3 py-1 text-[0.82rem] text-fg/65">{tag}</span>)}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section id="pillars" eyebrow={approach.eyebrow} title={<Headline text={approach.title[0]} accent={approach.title[1]} />} lead={approach.lead}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {approach.pillars.map(([number, title, text]) => (
            <div key={number} className={`${card} p-7 sm:p-8`}>
              <span className="text-[0.85rem] font-semibold text-fg/40 tabular-nums">{number}</span>
              <h3 className="mt-8 text-[1.4rem] leading-[1.12] font-semibold tracking-[-0.03em]">{title}</h3>
              <p className="mt-3 leading-snug text-fg/65">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className={`${card} flex flex-col justify-end p-7 sm:p-10 lg:col-span-5`}>
            <Eyebrow>{approach.panel.eyebrow}</Eyebrow>
            <h3 className="mt-5 text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance">{approach.panel.title}</h3>
            <p className="mt-4 leading-relaxed text-fg/70">{approach.panel.text}</p>
          </div>
          <div className="relative min-h-[16rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-7">
            <Photo visual={visuals.architecture} src={pictures["approach-panel"]} alt="" sizes="(max-width: 1024px) 100vw, 58vw" />
          </div>
        </div>
      </Section>

      <Section id="about" className="mt-24 lg:mt-32">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-7 lg:row-span-2`}>
            <Eyebrow>{company.eyebrow}</Eyebrow>
            <h2 className="mt-6 text-[clamp(2.1rem,4.4vw,4.2rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance">
              {company.statement[0]}<br /><span className="text-fg/45">{company.statement[1]}</span><br />{company.statement[2]}
            </h2>
            <p className="mt-auto max-w-[36rem] pt-10 text-[1.08rem] leading-relaxed text-fg/75">{company.note}</p>
            <Link className={`${textLinkClass} mt-6`} href={aePath(locale, "about-us")}>
              {ui.readMore}<span className="sr-only">: {nav.find((item) => item.slug === "about-us")?.label}</span><ArrowIcon />
            </Link>
          </div>
          <div className="relative min-h-[16rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-5">
            <Photo visual={visuals.engineeringExpertise} src={pictures.company} alt={site.legalName} sizes="(max-width: 1024px) 100vw, 40vw" />
          </div>
          <div className={`${card} p-7 sm:p-8 lg:col-span-5`}>
            <span className="text-brand block text-[clamp(2.8rem,5vw,4.4rem)] leading-none font-bold tracking-[-0.05em]">{company.yearValue}</span>
            <p className="mt-4 leading-snug text-fg/65">{company.yearText}</p>
          </div>
        </div>
      </Section>

      <Section id="platforms" eyebrow={platforms.eyebrow} title={<Headline text={platforms.title[0]} accent={platforms.title[1]} />} lead={platforms.lead}>
        <div role="tablist" aria-label={platforms.eyebrow} className="mb-4 flex flex-wrap gap-2">
          {platforms.takes.map((item, index) => (
            <button
              key={item.sector}
              type="button"
              role="tab"
              aria-selected={activeTake === index}
              onClick={() => setActiveTake(index)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-[0.95rem] text-fg/70 transition-colors hover:text-fg aria-selected:border-fg aria-selected:bg-fg aria-selected:text-bg"
            >
              <span className="text-[0.8rem] tabular-nums opacity-60">0{index + 1}</span>{item.sector}
            </button>
          ))}
        </div>
        <article key={activeTake} className="grid gap-4 lg:grid-cols-12">
          <div className="relative min-h-[18rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-7 lg:min-h-[28rem]">
            <Photo visual={[visuals.automation, visuals.webProduct, visuals.architecture][activeTake]} src={pictures[aePlatformPicture(activeTake)]} alt="" sizes="(max-width: 1024px) 100vw, 58vw" />
          </div>
          <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-5`}>
            <Image className="h-16 w-auto self-start" src={withBasePath(takeArt.src)} alt={takeArt.alt} width={76} height={120} />
            <Eyebrow className="mt-6">{take.sector}</Eyebrow>
            <h3 className={`mt-4 text-[clamp(1.8rem,3vw,2.8rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance ${headingEm}`}>{take.title}</h3>
            <div className="mt-auto pt-10">
              <strong className="text-brand block text-[clamp(1.6rem,2.6vw,2.4rem)] leading-none font-bold tracking-[-0.035em]">{take.result}</strong>
              <p className="mt-3 leading-snug text-fg/70">{take.metric}</p>
              <a className={`${textLinkClass} mt-6`} href={takeArt.href} target="_blank" rel="noopener noreferrer">{ui.openPlatform}<ArrowIcon /></a>
            </div>
          </div>
        </article>
      </Section>

      <Section id="our-partners" className="mt-24 lg:mt-32">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow>{partners.eyebrow}</Eyebrow>
            <h2 className="mt-4 text-[clamp(2.1rem,4vw,3.6rem)] leading-[1] font-semibold tracking-[-0.045em]">{partners.title[0]}<br /><span className="text-fg/45">{partners.title[1]}</span></h2>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:col-span-8 lg:grid-cols-4">
            {partners.names.map((partner) => (
              <li key={partner} className={`${card} grid min-h-20 place-items-center px-4 py-5 text-center text-[1.05rem] font-semibold tracking-[-0.02em] text-fg/80`}>{partner}</li>
            ))}
          </ul>
        </div>
      </Section>

      <SectionCta
        eyebrow={cta.eyebrow}
        title={<Headline text={cta.title[0]} accent={cta.title[1]} />}
        text={cta.text}
        action={ui.sendRequest}
        onAction={() => setContactOpen(true)}
        contacts={[phone, mail]}
      />

      <SectionFooter
        homeHref={aePath(locale)}
        tagline={footerTagline}
        navTitle={ui.navigation}
        navLinks={navLinks}
        contactsTitle={ui.contacts}
        contacts={[phone, mail]}
        note={site.address}
        bottom={[site.copyright, ...legal]}
      />

      <SectionContactPanel
        open={contactOpen}
        close={() => setContactOpen(false)}
        strings={contact}
        actions={{ close: ui.close, closeForm: ui.closeForm, sending: ui.sending, backToSite: ui.backToSite, submit: ui.sendRequest }}
        consent={<>{contact.consent[0]} <a href={withBasePath(legal[0].href)} target="_blank" rel="noopener noreferrer">{contact.consent[1]}</a>.</>}
        source="ae"
        maxLength={500}
        fallbackEmail={contacts.email}
      />
    </main>
  );
}
