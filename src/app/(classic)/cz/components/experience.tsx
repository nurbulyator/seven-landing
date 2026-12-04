"use client";

import { ArrowUpRight } from "lucide-react";
import { VisualArt } from "../../../../site/components/visual-art";
import Link from "next/link";
import { useState } from "react";
import { BackgroundAtmosphere } from "../../../../site/components/cinematic";
import { KineticInteractions } from "../../../../site/components/kinetic-hero";
import { SectionContactPanel, SectionFooter, SectionHeader, SectionHero, useReveal, usePlate } from "../../../../site/components/section/chrome";
import { Headline } from "../../../../site/components/section/headline";
import { useTheme } from "../../../../site/components/theme";
import { visuals } from "../../../../site/site-content";
import { accents, contacts, czLanguageOptions, czPath, findProduct, highlightSlugs, localeDir, localeTags, productVisual, type Content, type Locale } from "../content";

/**
 * The Czech homepage.
 *
 * Same design system as the Kazakhstan and UAE homepages, and the same header,
 * opening frame, footer and request dialog as the UAE section — those live in
 * `components/section/chrome.tsx`. What is described here is what only this
 * site shows: its twelve-product grid, its About block and its platform stage.
 *
 * The cards and the hero move the way the Kazakhstan homepage's do — tilt and
 * light under the pointer, the scroll ring round the header — so this page
 * mounts the same `KineticInteractions`. Its sections open on their own
 * numbered eyebrows, as there, without the extra scene slates.
 *
 * The dictionary arrives as a prop: this is a client component, and importing
 * all three languages here would ship all three.
 */
export function CzSiteExperience({ locale, content }: { locale: Locale; content: Content }) {
  const { ui, hero, stats, solutions, about, highlights, cta, contact, nav, company, footerTagline, products, pictures = {} } = content;
  const [contactOpen, setContactOpen] = useState(false);
  const [activeTake, setActiveTake] = useState(0);
  const theme = useTheme();
  const plate = usePlate(theme);
  useReveal();

  const navLinks = nav.map((item) => ({ href: czPath(locale, item.slug), label: item.label }));
  const featured = highlightSlugs.map((slug) => findProduct(content, slug)).filter((product) => product !== undefined);
  const take = featured[activeTake];
  const takeVisual = productVisual(products.findIndex(product => product.slug === take?.slug));
  const mail = { href: `mailto:${contacts.email}`, label: contacts.email };

  return (
    <main id="top" data-theme={theme} lang={localeTags[locale]} dir={localeDir(locale)}>
      <KineticInteractions />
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
        sceneLabel={hero.kicker[1]}
        lastScene="04"
      />

      {/* 7hills.cz publishes two figures, not three, so the band drops a column. */}
      <section className="trust-strip trust-strip--pair" aria-label={ui.keyFigures}>
        <p>{stats.lead[0]}<br /><strong>{stats.lead[1]}</strong></p>
        {stats.metrics.map((metric) => (
          <div className="trust-metric" key={metric.value}>
            <b>{metric.value}</b>
            <span>{metric.text[0]}<br />{metric.text[1]}</span>
          </div>
        ))}
        <div className="trust-cert">
          <span>{stats.badge.value}</span>
          <small>{stats.badge.text[0]}<br />{stats.badge.text[1]}</small>
        </div>
      </section>

      <section className="ambient-section solutions section-shell" id="products" data-scene="02" data-scene-label={solutions.scene}><BackgroundAtmosphere variant="section" />
        <div className="section-heading" data-reveal><p className="eyebrow">{solutions.eyebrow}</p><h2><Headline text={solutions.title[0]} accent={solutions.title[1]} /></h2><p>{solutions.lead}</p></div>
        <div className="solutions-grid solutions-grid--aligned" data-focus-pull>
          {products.map((product, index) => {
            const visual = productVisual(index);
            // A product the editor gave a photograph to shows it; the rest keep
            // cycling the shared library, which is what this site always did.
            const picture = product.image ?? plate(visual);
            return (
              <Link href={czPath(locale, undefined, product.slug)} className={`solution-card solution-card--${accents[index % accents.length]}`} key={product.slug} data-reveal style={{ "--delay": `${(index % 3) * 60}ms`, "--drift": `${index * -6.2}s` } as React.CSSProperties}>
                <div className="solution-plate"><VisualArt className="solution-image" visual={visual} src={picture} alt={product.name} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" /></div>
                <div className="solution-shade" />
                <div className="card-top"><span>{String(index + 1).padStart(2, "0")}</span><span className="card-arrow"><ArrowUpRight size={18} strokeWidth={2.2} /></span></div>
                <div className="solution-copy"><p className="card-label">{product.shortTitle}</p><h3>{product.name}</h3><p>{product.shortDescription}</p><div className="tag-row">{product.keyFeatures.filter((tag) => tag.trim()).slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}</div></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="ambient-section company section-shell" id="about" data-scene="03" data-scene-label={about.scene}><BackgroundAtmosphere variant="section" />
        <div className="company-statement" data-reveal><p className="eyebrow">{about.eyebrow}</p><h2>{about.statement[0]}<br /><span>{about.statement[1]}</span><br />{about.statement[2]}</h2></div>
        <div className="company-grid">
          <div className="company-year" data-reveal><span>{about.badgeValue}</span><p>{about.badgeText}</p></div>
          <div className="company-note" data-reveal><p>{about.note}</p><Link className="text-link" href={czPath(locale, "about")}>{ui.learnMore} <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link></div>
          <div className="company-portrait company-portrait--abstract" data-reveal aria-label={company}><VisualArt visual={visuals.engineeringExpertise} src={pictures.about} alt={company} sizes="(max-width: 800px) 100vw, 30vw" /></div>
        </div>
        <div className="wordmark-pattern" aria-hidden="true" data-reveal>{Array.from({ length: 6 }, (_, row) => <span key={row}>{Array.from({ length: 3 }, (_, copy) => <span key={copy}>{about.wordmark}&nbsp;</span>)}</span>)}</div>
      </section>

      {take && (
        <section className="cases" id="platforms" data-scene="04" data-scene-label={highlights.scene}>
          <div className="section-shell cases-header" data-reveal><div><p className="eyebrow">{highlights.eyebrow}</p><h2><Headline text={highlights.title[0]} accent={highlights.title[1]} /></h2></div><p>{highlights.lead}</p></div>
          <div className="case-stage section-shell" data-reveal>
            <div className="case-tabs">{featured.map((item, index) => <button key={item.slug} onClick={() => setActiveTake(index)} className={activeTake === index ? "active" : ""}><span>0{index + 1}</span>{item.name}</button>)}</div>
            {/* Keyed by take so the swap animation replays on every switch, as on the Kazakhstan homepage. */}
            <article className="case-active" data-take={activeTake}>
              <div className="case-media" key={`case-media-${activeTake}`} aria-hidden="true"><VisualArt visual={takeVisual} src={take?.image ?? plate(takeVisual)} alt="" sizes="(max-width: 900px) 100vw, 66vw" /></div>
              <div className="case-shade" />
              <div className="case-content" key={`case-content-${activeTake}`}><p className="eyebrow">{take.shortTitle}</p><h3>{take.slogan}</h3><div className="case-result case-result--stacked"><strong>{take.name}</strong><span>{take.shortDescription}</span></div><Link className="case-link" href={czPath(locale, undefined, take.slug)}>{ui.learnMore} <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link></div>
            </article>
          </div>
        </section>
      )}

      <section className="ambient-section cta-section" data-scene="05" data-scene-label={cta.scene}><BackgroundAtmosphere variant="cta" /><p className="eyebrow">{cta.eyebrow}</p><h2><Headline text={cta.title[0]} accent={cta.title[1]} /></h2><p>{cta.text}</p><button className="btn btn--dark btn--large magnetic-cta" onClick={() => setContactOpen(true)}>{ui.requestDemo} <span><ArrowUpRight size={16} strokeWidth={2} /></span></button><div className="cta-contacts"><a href={mail.href}>{mail.label}</a></div></section>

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
