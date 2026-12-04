"use client";

import { ArrowDown, ArrowUpRight, Check, Mail, Moon, Phone, Sun, X } from "lucide-react";
import { VisualArt } from "../visual-art";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandMark, setTheme, useTheme, type Theme } from "../theme";
import { visuals, type VisualContent } from "../../site-content";
import { BackgroundAtmosphere } from "../cinematic";
import { LanguageSelect } from "./language-select";
import type { LanguageOption } from "./locale";
import { useModalFocus } from "../use-modal-focus";
import { withBasePath } from "../../site-origin";

/**
 * Chrome shared by the country sections.
 *
 * `/ae` and `/cz` are two different sites that happen to run on the same design
 * system: same header, same opening frame, same footer, same request dialog.
 * Only what sits between the hero and the footer differs, so that is all their
 * own experience components describe.
 */

export type LinkItem = { href: string; label: string };

/** Reveals `[data-reveal]` blocks as they scroll in. */
export function useReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && entry.target.classList.add("is-visible")),
      { threshold: 0.12 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

/**
 * Picks the cut of a photograph that fits the theme. Every plate ships in a
 * night and a daylight version; the light theme must not fall back to the dark
 * one or the card goes muddy.
 */
export function usePlate(theme: Theme) {
  return (visual: { src: string; light?: string }) => (theme === "light" ? visual.light ?? visual.src : visual.src);
}

/**
 * The theme switch, in the section's own language. `ThemeToggle` in
 * `components/theme.tsx` carries Russian labels for the Kazakhstan site, which
 * would reach a screen reader on an English or Arabic page.
 */
export function ThemeButton({ labels }: { labels: Pick<ChromeLabels, "switchTheme" | "lightTheme" | "darkTheme"> }) {
  const theme = useTheme();
  return (
    <button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={labels.switchTheme} aria-pressed={theme === "light"}>
      <span className="theme-toggle__glyph" aria-hidden="true">{theme === "dark" ? <Moon size={15} strokeWidth={2} /> : <Sun size={15} strokeWidth={2} />}</span>
      <span>{theme === "dark" ? labels.lightTheme : labels.darkTheme}</span>
      <span className="sr-only">{labels.lightTheme} {labels.darkTheme}</span>
    </button>
  );
}

/**
 * The phone or address beside the theme switch, as a round icon button like the
 * Kazakhstan site's support link: the header styles `.support-link` as a 44px
 * circle, which a phone number or an address written out would overflow.
 */
export function ContactButton({ contact }: { contact: LinkItem }) {
  const Icon = contact.href.startsWith("tel:") ? Phone : Mail;
  return <a className="support-link" href={withBasePath(contact.href)} aria-label={contact.label} title={contact.label}><Icon size={18} strokeWidth={2} aria-hidden="true" /></a>;
}

export type ChromeLabels = {
  home: string;
  mainNav: string;
  language: string;
  switchTheme: string;
  lightTheme: string;
  darkTheme: string;
  openMenu: string;
  closeMenu: string;
};

export function SectionHeader({ homeHref, brandLabel, links, languages, locale, labels, contact, cta, onCta }: {
  homeHref: string;
  brandLabel: string;
  links: readonly LinkItem[];
  languages: readonly LanguageOption[];
  locale: string;
  labels: ChromeLabels;
  /** The phone or address behind the round contact button beside the theme switch. */
  contact: LinkItem;
  cta: string;
  onCta: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <Link className="brand" href={homeHref} aria-label={brandLabel}><BrandMark variant="group" /></Link>
      <nav className={menuOpen ? "nav-open" : ""} aria-label={labels.mainNav}>
        {links.map((item) => <Link key={item.href} href={item.href} onClick={closeMenu}>{item.label}</Link>)}
      </nav>
      <div className="header-actions">
        <LanguageSelect options={languages} current={locale} label={labels.language} />
        <ThemeButton labels={labels} />
        <ContactButton contact={contact} />
        <button className="header-cta magnetic-cta" onClick={() => { closeMenu(); onCta(); }}>{cta} <span><ArrowUpRight size={16} strokeWidth={2} /></span></button>
        <button className="menu-toggle" aria-label={menuOpen ? labels.closeMenu : labels.openMenu} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><i /><i /></button>
      </div>
    </header>
  );
}

export function SectionHero({ kicker, lines, lead, action, onAction, secondary, caption, sceneLabel, lastScene, visual, picture }: {
  visual?: VisualContent;
  /** A photograph the editor put in place of `visual`, from the CMS media store. */
  picture?: string;
  kicker: readonly [string, string];
  /** Two display lines; the second one carries the accent colour. */
  lines: readonly [string, string];
  lead: string;
  action: string;
  onAction: () => void;
  secondary: LinkItem;
  caption: string;
  sceneLabel: string;
  /** Number of the last scene, printed beside `01` in the corner. */
  lastScene: string;
}) {
  const theme = useTheme();
  const heroVisual: VisualContent = visual ?? (theme === "light" ? visuals.heroLight : visuals.hero);

  return (
    <section className="hero" data-titles="roll" data-scene="01" data-scene-label={sceneLabel}>
      <BackgroundAtmosphere variant="hero" />
      <div className="hero-plate" aria-hidden="true">
        <VisualArt className="hero-image" visual={heroVisual} src={picture} alt="" priority sizes="100vw" />

      </div>
      <div className="hero-scrim" aria-hidden="true" />


      <div className="hero-copy">
        <p className="eyebrow hero-kicker">{kicker.map((part) => <span key={part}>{part}</span>)}</p>
        <h1 className="hero-title">
          <span className="hero-line"><span>{lines[0]}</span></span>
          <span className="hero-line hero-line--accent"><span>{lines[1]}</span></span>
        </h1>
        <p className="hero-lead">{lead}</p>
        <div className="hero-actions">
          <button className="btn btn--lime magnetic-cta" onClick={onAction}>{action} <span><ArrowUpRight size={16} strokeWidth={2} /></span></button>
          <Link className="text-link" href={secondary.href}>{secondary.label} <span><ArrowDown size={16} strokeWidth={2} /></span></Link>
        </div>
      </div>
      <div className="hero-caption"><span className="live-dot" />{caption}</div>
      <div className="hero-index"><span>01</span><div /><span>{lastScene}</span></div>

    </section>
  );
}

export function SectionFooter({ homeHref, tagline, navTitle, navLinks, contactsTitle, contacts, note, bottom }: {
  homeHref: string;
  tagline: readonly [string, string];
  navTitle: string;
  navLinks: readonly LinkItem[];
  contactsTitle: string;
  contacts: readonly LinkItem[];
  /** Address or legal name, printed under the contacts. */
  note: string;
  /** Copyright and any document links, on the closing line. */
  bottom: readonly (LinkItem | string)[];
}) {
  return (
    <footer>
      <div className="footer-main section-shell">
        <Link className="brand brand--inverse" href={homeHref}><BrandMark variant="group" preload={false} /></Link>
        <p>{tagline[0]}<br />{tagline[1]}</p>
        <div className="footer-links">
          <div><span>{navTitle}</span>{navLinks.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</div>
          <div><span>{contactsTitle}</span>{contacts.map((item) => <a key={item.href} href={withBasePath(item.href)}>{item.label}</a>)}<p>{note}</p></div>
        </div>
      </div>
      <div className="footer-bottom section-shell">
        {bottom.map((item) => typeof item === "string"
          ? <span key={item}>{item}</span>
          : <a key={item.href} href={withBasePath(item.href)} target="_blank" rel="noopener noreferrer">{item.label}</a>)}
      </div>
    </footer>
  );
}

export type ContactStrings = {
  eyebrow: string;
  title: string;
  intro: string;
  nameLabel: string;
  namePlaceholder: string;
  contactLabel: string;
  contactPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  error: string;
  successEyebrow: string;
  successTitle: readonly [string, string];
  successText: string;
};

export type ContactActions = { close: string; closeForm: string; sending: string; backToSite: string; submit: string };

/**
 * The request dialog.
 *
 * It posts to the same `/api/requests` endpoint the Kazakhstan site uses — one
 * table of incoming requests, one rate limit — with a `source` that tells the
 * sections apart. The endpoint answers in Russian, so the visitor sees the
 * message from the section's own dictionary instead of the one it returns.
 */
export function SectionContactPanel({ open, close, strings, actions, consent, source, maxLength, fallbackEmail }: {
  open: boolean;
  close: () => void;
  strings: ContactStrings;
  actions: ContactActions;
  consent: React.ReactNode;
  source: string;
  maxLength: number;
  fallbackEmail: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useModalFocus(open, close, panelRef);
  // After sending, the focus goes to the button that leads back to the site.
  useEffect(() => {
    if (open && sent) panelRef.current?.querySelector<HTMLButtonElement>(".success-state button")?.focus();
  }, [open, sent]);

  if (!open) return null;

  const submitRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true); setFormError("");
    try {
      const response = await fetch(withBasePath("/api/requests"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), contact: form.get("contact"), message: form.get("task"), source }) });
      if (!response.ok) throw new Error();
      setSent(true);
    } catch { setFormError(`${strings.error} ${fallbackEmail}.`); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="contact-overlay" role="dialog" aria-modal="true" aria-label={strings.eyebrow}>
      <button className="contact-backdrop" onClick={close} aria-label={actions.closeForm} tabIndex={-1} />
      <div className="contact-panel" ref={panelRef}>
        <button className="panel-close" onClick={close} aria-label={actions.close}><X size={18} strokeWidth={2} /></button>
        {sent ? (
          <div className="success-state">
            <span><Check size={24} strokeWidth={2.5} /></span><p className="eyebrow">{strings.successEyebrow}</p>
            <h2>{strings.successTitle[0]} {strings.successTitle[1]}</h2>
            <p>{strings.successText}</p>
            <button className="btn btn--dark" onClick={close}>{actions.backToSite}</button>
          </div>
        ) : (
          <>
            <p className="eyebrow">{strings.eyebrow}</p>
            <h2>{strings.title}</h2>
            <p className="panel-intro">{strings.intro}</p>
            <form onSubmit={submitRequest}>
              <label><span>{strings.nameLabel}</span><input required name="name" placeholder={strings.namePlaceholder} /></label>
              <label><span>{strings.contactLabel}</span><input required name="contact" placeholder={strings.contactPlaceholder} /></label>
              <label><span>{strings.messageLabel}</span><textarea required name="task" maxLength={maxLength} placeholder={strings.messagePlaceholder} /></label>
              <div className="form-footer"><p>{consent}</p><button className="btn btn--lime" type="submit" disabled={submitting}>{submitting ? actions.sending : <>{actions.submit} <span><ArrowUpRight size={16} strokeWidth={2} /></span></>}</button></div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
