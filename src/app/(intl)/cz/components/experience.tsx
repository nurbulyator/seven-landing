"use client";

import Link from "next/link";
import { useState } from "react";
import { SectionContactPanel, SectionCta, SectionFooter, SectionHeader, SectionHero } from "../../../../site/components/section/chrome";
import { Headline } from "../../../../site/components/section/headline";
import { ArrowIcon, card, container, Eyebrow, headingEm, Photo, Section, textLinkClass } from "../../../../site/components/section/ui";
import { visuals } from "../../../../site/site-content";
import { CzProductCard } from "./product-card";
import { contacts, czLanguageOptions, czPath, findProduct, highlightSlugs, localeDir, localeTags, productVisual, type Content, type Locale } from "../content";

/**
 * The Czech homepage, in the design of the Kazakhstan site.
 *
 * The header, the opening canvas, the call to action, the footer and the request
 * dialog are shared with the UAE section (`components/section/chrome.tsx`). What
 * is described here is what only this site shows: its figures, its product grid,
 * its About block and its platform stage.
 *
 * The dictionary arrives as a prop: this is a client component, and importing
 * all three languages here would ship all three.
 */
export function CzSiteExperience({ locale, content }: { locale: Locale; content: Content }) {
  const { ui, hero, stats, solutions, about, highlights, cta, contact, nav, company, footerTagline, products, pictures = {} } = content;
  const [contactOpen, setContactOpen] = useState(false);
  const [activeTake, setActiveTake] = useState(0);

  const navLinks = nav.map((item) => ({ href: czPath(locale, item.slug), label: item.label }));
  const featured = highlightSlugs.map((slug) => findProduct(content, slug)).filter((product) => product !== undefined);
  const take = featured[activeTake];
  const takeIndex = products.findIndex((product) => product.slug === take?.slug);
  const mail = { href: `mailto:${contacts.email}`, label: contacts.email };

  return (
    <main id="top" lang={localeTags[locale]} dir={localeDir(locale)}>
      <SectionHeader
        homeHref={czPath(locale)}
        brandLabel={`${company} — ${ui.home}`}
        links={navLinks}
        languages={czLanguageOptions()}
        locale={locale}
        labels={ui}
        contact={mail}
        cta={ui.requestDemo}
        onCta={() => setContactOpen(true)}
      />

      <SectionHero
        visual={visuals.heroCz}
        picture={pictures.hero}
        kicker={hero.kicker}
        lines={hero.lines}
        lead={hero.lead}
        action={hero.action}
        onAction={() => setContactOpen(true)}
        secondary={{ href: czPath(locale, "products"), label: hero.secondary }}
        caption={hero.caption}
      />

      {/* 7hills.cz publishes two figures and a badge. */}
      <section aria-label={ui.keyFigures} className={`${container} mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <div className={`${card} flex items-end p-7 sm:p-8 sm:col-span-2 lg:col-span-1`}>
          <p className="text-[1.15rem] leading-snug text-fg/70">{stats.lead[0]}<br /><strong className="font-semibold text-fg">{stats.lead[1]}</strong></p>
        </div>
        {stats.metrics.map((metric) => (
          <div key={metric.value} className={`${card} p-7 sm:p-8`}>
            <b className="text-brand block text-[clamp(2.8rem,5vw,4.4rem)] leading-none font-bold tracking-[-0.05em]">{metric.value}</b>
            <span className="mt-4 block leading-snug text-fg/65">{metric.text[0]}<br />{metric.text[1]}</span>
          </div>
        ))}
        <div className={`${card} p-7 sm:p-8`}>
          <span className="inline-flex rounded-full bg-accent/12 px-3.5 py-1.5 text-[0.95rem] font-semibold text-accent-ink dark:text-accent">{stats.badge.value}</span>
          <small className="mt-4 block text-[1rem] leading-snug text-fg/65">{stats.badge.text[0]}<br />{stats.badge.text[1]}</small>
        </div>
      </section>

      <Section id="products" eyebrow={solutions.eyebrow} title={<Headline text={solutions.title[0]} accent={solutions.title[1]} />} lead={solutions.lead}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, index) => <CzProductCard key={product.slug} locale={locale} product={product} index={index} />)}
        </div>
      </Section>

      <Section id="about" className="mt-24 lg:mt-32">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-7 lg:row-span-2`}>
            <Eyebrow>{about.eyebrow}</Eyebrow>
            <h2 className="mt-6 text-[clamp(2.1rem,4.4vw,4.2rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance">
              {about.statement[0]}<br /><span className="text-fg/45">{about.statement[1]}</span><br />{about.statement[2]}
            </h2>
            <p className="mt-auto max-w-[36rem] pt-10 text-[1.08rem] leading-relaxed text-fg/75">{about.note}</p>
            <Link className={`${textLinkClass} mt-6`} href={czPath(locale, "about")}>{ui.learnMore}<ArrowIcon /></Link>
          </div>
          <div className="relative min-h-[16rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-5">
            <Photo visual={visuals.engineeringExpertise} src={pictures.about} alt={company} sizes="(max-width: 1024px) 100vw, 40vw" />
          </div>
          <div className={`${card} p-7 sm:p-8 lg:col-span-5`}>
            <span className="text-brand block text-[clamp(2.8rem,5vw,4.4rem)] leading-none font-bold tracking-[-0.05em]">{about.badgeValue}</span>
            <p className="mt-4 leading-snug text-fg/65">{about.badgeText}</p>
          </div>
        </div>
      </Section>

      {take && (
        <Section id="platforms" eyebrow={highlights.eyebrow} title={<Headline text={highlights.title[0]} accent={highlights.title[1]} />} lead={highlights.lead}>
          <div role="tablist" aria-label={highlights.eyebrow} className="mb-4 flex flex-wrap gap-2">
            {featured.map((item, index) => (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={activeTake === index}
                onClick={() => setActiveTake(index)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-[0.95rem] text-fg/70 transition-colors hover:text-fg aria-selected:border-fg aria-selected:bg-fg aria-selected:text-bg"
              >
                <span className="text-[0.8rem] tabular-nums opacity-60">0{index + 1}</span>{item.name}
              </button>
            ))}
          </div>
          <article key={take.slug} className="grid gap-4 lg:grid-cols-12">
            <div className="relative min-h-[18rem] overflow-hidden rounded-[24px] bg-[#050708] lg:col-span-7 lg:min-h-[28rem]">
              <Photo visual={productVisual(takeIndex)} src={take.image} alt="" sizes="(max-width: 1024px) 100vw, 58vw" />
            </div>
            <div className={`${card} flex flex-col p-7 sm:p-10 lg:col-span-5`}>
              <Eyebrow>{take.shortTitle}</Eyebrow>
              <h3 className={`mt-5 text-[clamp(1.8rem,3vw,2.8rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance ${headingEm}`}>{take.slogan}</h3>
              <div className="mt-auto pt-10">
                <strong className="text-brand block text-[clamp(1.6rem,2.6vw,2.4rem)] leading-none font-bold tracking-[-0.035em]">{take.name}</strong>
                <p className="mt-3 leading-snug text-fg/70">{take.shortDescription}</p>
                <Link className={`${textLinkClass} mt-6`} href={czPath(locale, undefined, take.slug)}>{ui.learnMore}<ArrowIcon /></Link>
              </div>
            </div>
          </article>
        </Section>
      )}

      <SectionCta
        eyebrow={cta.eyebrow}
        title={<Headline text={cta.title[0]} accent={cta.title[1]} />}
        text={cta.text}
        action={ui.requestDemo}
        onAction={() => setContactOpen(true)}
        contacts={[mail]}
      />

      <SectionFooter
        homeHref={czPath(locale)}
        tagline={footerTagline}
        navTitle={ui.navigation}
        navLinks={navLinks}
        contactsTitle={ui.contacts}
        contacts={[mail]}
        note={company}
        bottom={[company, mail]}
      />

      <SectionContactPanel
        open={contactOpen}
        close={() => setContactOpen(false)}
        strings={contact}
        actions={{ close: ui.close, closeForm: ui.closeForm, sending: ui.sending, backToSite: ui.backToSite, submit: ui.requestDemo }}
        consent={contact.consent}
        source="cz"
        maxLength={2000}
        fallbackEmail={contacts.email}
      />
    </main>
  );
}
