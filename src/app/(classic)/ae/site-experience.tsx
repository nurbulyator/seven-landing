"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { VisualArt } from "../../../site/components/visual-art";
import Link from "next/link";
import { useState } from "react";
import { BackgroundAtmosphere } from "../../../site/components/cinematic";
import { KineticInteractions } from "../../../site/components/kinetic-hero";
import { SectionContactPanel, SectionFooter, SectionHeader, SectionHero, useReveal, usePlate } from "../../../site/components/section/chrome";
import { Headline } from "../../../site/components/section/headline";
import { useTheme } from "../../../site/components/theme";
import { visuals } from "../../../site/site-content";
import { aeLanguageOptions, aePath, aePlatformPicture, contacts, localeDir, localeTags, offerVisual, takeMedia, type Content, type Locale } from "./content";
import { withBasePath } from "../../../site/site-origin";

/**
 * The UAE homepage.
 *
 * Built from the same design system as the Kazakhstan homepage — the classes in
 * `globals.css`, the cinematic parts and the theme switch — and sharing its
 * header, opening frame, footer and request dialog with the Czech section,
 * which is what `components/section/chrome.tsx` holds. What is left here is the
 * part that is genuinely this site's: the sections between them.
 *
 * The pointer and scroll motion comes from the same `KineticInteractions` the
 * Kazakhstan homepage mounts — cards tilt and catch the light, the hero photo
 * follows the pointer, the header ring tracks the scroll — rather than a copy
 * of it. Sections open on their own numbered eyebrows, as there, without the
 * extra scene slates.
 *
 * The dictionary arrives as a prop rather than being imported: this is a client
 * component, and importing all three languages would ship all three.
 */
export function AeSiteExperience({ locale, content }: { locale: Locale; content: Content }) {
  const { ui, hero, indicators, products, approach, company, platforms, partners, cta, nav, legal, site, footerTagline, contact, pictures = {} } = content;
  const [contactOpen, setContactOpen] = useState(false);
  const [activeTake, setActiveTake] = useState(0);
  const theme = useTheme();
  const plate = usePlate(theme);
  useReveal();

  const navLinks = nav.map((item) => ({ href: aePath(locale, item.slug), label: item.label }));
  const take = platforms.takes[activeTake];
  const takeArt = takeMedia[activeTake];

  return (
    <main id="top" data-theme={theme} lang={localeTags[locale]} dir={localeDir(locale)}>
      <KineticInteractions />
      <SectionHeader
        homeHref={aePath(locale)}
        brandLabel={`7Hills Trading — ${ui.home}`}
        links={navLinks}
        languages={aeLanguageOptions()}
        locale={locale}
        labels={ui}
        contact={{ href: `tel:${contacts.phoneHref}`, label: contacts.phone }}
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
        sceneLabel={hero.kicker[1]}
        lastScene="05"
      />

      <section className="trust-strip" aria-label={ui.keyFigures}>
        <p>{indicators.lead[0]}<br /><strong>{indicators.lead[1]}</strong></p>
        {indicators.metrics.map((metric) => (
          <div className="trust-metric" key={metric.value}>
            <b>{metric.value}</b>
            <span>{metric.text[0]}<br />{metric.text[1]}</span>
          </div>
        ))}
        <div className="trust-cert">
          <span>{indicators.vendors.value}</span>
          <small>{indicators.vendors.text[0]}<br />{indicators.vendors.text[1]}</small>
        </div>
      </section>

      <section className="ambient-section solutions section-shell" id="products" data-scene="02" data-scene-label={products.scene}><BackgroundAtmosphere variant="section" />
        <div className="section-heading" data-reveal><p className="eyebrow">{products.eyebrow}</p><h2><Headline text={products.title[0]} accent={products.title[1]} /></h2><p>{products.lead}</p></div>
        <div className="solutions-grid solutions-grid--aligned" data-focus-pull>
          {products.offers.map((offer, index) => {
            const visual = offerVisual(index);
            // A card the editor gave a photograph to shows it; the rest cycle
            // the shared library, which is what this grid always did.
            const picture = offer.image ?? plate(visual);
            const accent = (["cyan", "ink", "silver"] as const)[index % 3];
            return (
              <Link href={aePath(locale, "products")} className={`solution-card solution-card--${accent}`} key={offer.slug} data-reveal style={{ "--delay": `${index * 60}ms`, "--drift": `${index * -6.2}s` } as React.CSSProperties}>
                <div className="solution-plate"><VisualArt className="solution-image" visual={visual} src={picture} alt={offer.label} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" /></div>
                <div className="solution-shade" />
                <div className="card-top"><span>{String(index + 1).padStart(2, "0")}</span><span className="card-arrow"><ArrowUpRight size={18} strokeWidth={2.2} /></span></div>
                <div className="solution-copy"><p className="card-label">{offer.label}</p><h3>{offer.title}</h3><p>{offer.text}</p><div className="tag-row">{offer.tags.filter((tag) => tag.trim()).map((tag) => <span key={tag}>{tag}</span>)}</div></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="ambient-section approach" id="pillars" data-scene="03" data-scene-label={approach.scene}><BackgroundAtmosphere variant="section" />
        <div className="approach-intro section-shell" data-reveal><p className="eyebrow">{approach.eyebrow}</p><h2><Headline text={approach.title[0]} accent={approach.title[1]} /></h2><p>{approach.lead}</p></div>
        <div className="stages section-shell">{approach.pillars.map(([number, title, text]) => <div className="stage" key={number} data-reveal><span>{number}</span><h3>{title}</h3><p>{text}</p><i /></div>)}</div>
        <div className="signal-panel section-shell" data-reveal>
          <div><p className="eyebrow">{approach.panel.eyebrow}</p><h3>{approach.panel.title}</h3><p>{approach.panel.text}</p></div>
          <div className="signal-art" aria-hidden="true"><VisualArt className="signal-plate" visual={visuals.architecture} src={pictures["approach-panel"]} alt="" sizes="(max-width: 800px) 100vw, 50vw" /><div className="signal-plate-scrim" /></div>
        </div>
      </section>

      <section className="ambient-section company section-shell" id="about" data-scene="04" data-scene-label={company.scene}><BackgroundAtmosphere variant="section" />
        <div className="company-statement" data-reveal><p className="eyebrow">{company.eyebrow}</p><h2>{company.statement[0]}<br /><span>{company.statement[1]}</span><br />{company.statement[2]}</h2></div>
        <div className="company-grid">
          <div className="company-year" data-reveal><span>{company.yearValue}</span><p>{company.yearText}</p></div>
          <div className="company-note" data-reveal><p>{company.note}</p><Link className="text-link" href={aePath(locale, "about-us")}>{ui.readMore}<span className="sr-only">: {nav.find((item) => item.slug === "about-us")?.label}</span> <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link></div>
          <div className="company-portrait company-portrait--abstract" data-reveal aria-label={site.legalName}><VisualArt visual={visuals.engineeringExpertise} src={pictures.company} alt={site.legalName} sizes="(max-width: 800px) 100vw, 30vw" /></div>
        </div>
        <div className="wordmark-pattern" aria-hidden="true" data-reveal>{Array.from({ length: 6 }, (_, row) => <span key={row}>{Array.from({ length: 3 }, (_, copy) => <span key={copy}>{company.wordmark}&nbsp;</span>)}</span>)}</div>
      </section>

      <section className="cases" id="platforms" data-scene="05" data-scene-label={platforms.scene}>
        <div className="section-shell cases-header" data-reveal><div><p className="eyebrow">{platforms.eyebrow}</p><h2><Headline text={platforms.title[0]} accent={platforms.title[1]} /></h2></div><p>{platforms.lead}</p></div>
        <div className="case-stage section-shell" data-reveal>
          <div className="case-tabs">{platforms.takes.map((item, index) => <button key={item.sector} onClick={() => setActiveTake(index)} className={activeTake === index ? "active" : ""}><span>0{index + 1}</span>{item.sector}</button>)}</div>
          {/* Keyed by take so the swap animation replays on every switch, as on the Kazakhstan homepage. */}
          <article className="case-active" data-take={activeTake}>
            <div className="case-media" key={`case-media-${activeTake}`} aria-hidden="true"><VisualArt visual={[visuals.automation, visuals.webProduct, visuals.architecture][activeTake]} src={pictures[aePlatformPicture(activeTake)]} sizes="(max-width: 900px) 100vw, 66vw" alt="" /></div>
            <div className="case-shade" />
            <div className="case-content" key={`case-content-${activeTake}`}><Image className="platform-brand" src={withBasePath(takeArt.src)} alt={takeArt.alt} width={76} height={120} /><p className="eyebrow">{take.sector}</p><h3>{take.title}</h3><div className="case-result"><strong>{take.result}</strong><span>{take.metric}</span></div><a className="case-link" href={takeArt.href} target="_blank" rel="noopener noreferrer">{ui.openPlatform} <span><ArrowUpRight size={16} strokeWidth={2} /></span></a></div>
          </article>
        </div>
      </section>


      <section className="partners section-shell" data-reveal id="our-partners" data-scene="06" data-scene-label={partners.scene}><div className="partners-copy"><p className="eyebrow">{partners.eyebrow}</p><h2>{partners.title[0]}<br />{partners.title[1]}</h2></div><div className="partner-grid">{partners.names.map((partner) => <span key={partner} data-focus-lock>{partner}</span>)}</div></section>

      <section className="ambient-section cta-section" data-scene="06" data-scene-label={cta.scene}><BackgroundAtmosphere variant="cta" /><p className="eyebrow">{cta.eyebrow}</p><h2><Headline text={cta.title[0]} accent={cta.title[1]} /></h2><p>{cta.text}</p><button className="btn btn--dark btn--large magnetic-cta" onClick={() => setContactOpen(true)}>{ui.sendRequest} <span><ArrowUpRight size={16} strokeWidth={2} /></span></button><div className="cta-contacts"><a href={`tel:${contacts.phoneHref}`}>{contacts.phone}</a><a href={`mailto:${contacts.email}`}>{contacts.email}</a></div></section>

      <SectionFooter
        homeHref={aePath(locale)}
        tagline={footerTagline}
        navTitle={ui.navigation}
        navLinks={navLinks}
        contactsTitle={ui.contacts}
        contacts={[{ href: `tel:${contacts.phoneHref}`, label: contacts.phone }, { href: `mailto:${contacts.email}`, label: contacts.email }]}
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
