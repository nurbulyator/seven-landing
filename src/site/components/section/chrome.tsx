"use client";

import { Check, Mail, Moon, Phone, Sun, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setTheme, useTheme, type Theme } from "../theme";
import type { VisualContent } from "../../site-content";
import { LanguageSelect } from "./language-select";
import type { LanguageOption } from "./locale";
import { useModalFocus } from "../use-modal-focus";
import { withBasePath } from "../../site-origin";
import { ArrowIcon, buttonClass, canvasClass, card, Dot, Eyebrow, headingEm, Photo, SevenBackdrop, textLinkClass } from "./ui";

/**
 * Chrome shared by the country sections.
 *
 * `/ae` and `/cz` are two different sites on the design of the Kazakhstan site:
 * the same header of glass pills, the same opening canvas with the «7», the same
 * footer card and request dialog. Only what sits between the hero and the footer
 * differs, so that is all their own experience components describe.
 */

export type LinkItem = { href: string; label: string };

/**
 * Picks the cut of a photograph that fits the theme. Every plate ships in a
 * night and a daylight version; the light theme must not fall back to the dark
 * one or the card goes muddy.
 */
export function usePlate(theme: Theme) {
  return (visual: { src: string; light?: string }) => (theme === "light" ? visual.light ?? visual.src : visual.src);
}

const roundButton = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-fg/80 transition-colors hover:bg-fg/8 hover:text-fg";

/**
 * The theme switch, in the section's own language. The Kazakhstan site's switch
 * carries Russian labels, which would reach a screen reader on an English or
 * Arabic page.
 */
export function ThemeButton({ labels }: { labels: Pick<ChromeLabels, "switchTheme" | "lightTheme" | "darkTheme"> }) {
  const theme = useTheme();
  return (
    <button
      type="button"
      className={roundButton}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label={`${labels.switchTheme}: ${theme === "dark" ? labels.lightTheme : labels.darkTheme}`}
      aria-pressed={theme === "light"}
    >
      {theme === "dark" ? <Sun size={17} strokeWidth={1.8} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.8} aria-hidden="true" />}
    </button>
  );
}

/** The phone or e-mail beside the theme switch, as a round icon button. */
export function ContactButton({ contact }: { contact: LinkItem }) {
  const Icon = contact.href.startsWith("tel:") ? Phone : Mail;
  return (
    <a className={`${roundButton} hidden xl:grid`} href={withBasePath(contact.href)} aria-label={contact.label} title={contact.label}>
      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
    </a>
  );
}

/** The group's logo, in the cut for the current theme. */
export function Brand({ className = "h-7 w-auto sm:h-8", preload = true }: { className?: string; preload?: boolean }) {
  return (
    <>
      <Image className={`${className} dark:hidden`} src={withBasePath("/seven-hills-logo-light.png")} alt="Seven Hills" width={736} height={350} preload={preload} />
      <Image className={`${className} hidden dark:block`} src={withBasePath("/seven-hills-logo.png")} alt="Seven Hills" width={736} height={350} preload={preload} />
    </>
  );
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

/**
 * The header: the logo on a glass pill, and a second pill with the menu, the
 * language, the theme, the contact and the request button. On a phone the menu
 * opens as a card under the header.
 *
 * The request is either a dialog (`onCta`, on the homepage) or a page (`ctaHref`).
 */
export function SectionHeader({ homeHref, brandLabel, links, languages, locale, labels, contact, cta, onCta, ctaHref, current }: {
  homeHref: string;
  brandLabel: string;
  links: readonly LinkItem[];
  languages: readonly LanguageOption[];
  locale: string;
  labels: ChromeLabels;
  /** The phone or address behind the round contact button beside the theme switch. */
  contact: LinkItem;
  cta: string;
  onCta?: () => void;
  ctaHref?: string;
  /** The page the visitor is on, marked in the menu. */
  current?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const ctaClass = "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-fg px-4 py-2 text-[0.86rem] font-medium whitespace-nowrap text-bg transition-opacity hover:opacity-90";
  const ctaButton = ctaHref
    ? <Link href={ctaHref} className={`${ctaClass} max-sm:hidden`} onClick={closeMenu}>{cta}<Dot /></Link>
    : <button type="button" className={`${ctaClass} max-sm:hidden`} onClick={() => { closeMenu(); onCta?.(); }}>{cta}<Dot /></button>;

  return (
    <header className="site-header pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="flex h-[4.25rem] items-center justify-between gap-3 px-3 sm:px-8">
        <Link href={homeHref} aria-label={brandLabel} className="pointer-events-auto shrink-0 rounded-full bg-(--glass) px-3.5 py-1.5 backdrop-blur-xl">
          <Brand />
        </Link>
        <div className="pointer-events-auto flex min-w-0 items-center gap-1 rounded-full bg-(--glass) p-1 backdrop-blur-xl">
          <nav aria-label={labels.mainNav} className="hidden items-center lg:flex">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current === item.href ? "page" : undefined}
                className="rounded-full px-3 py-1.5 text-[0.84rem] whitespace-nowrap text-fg/75 transition-colors hover:bg-fg/8 hover:text-fg aria-[current=page]:bg-fg/8 aria-[current=page]:text-fg"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <LanguageSelect options={languages} current={locale} label={labels.language} />
          <ThemeButton labels={labels} />
          <ContactButton contact={contact} />
          <button
            type="button"
            className={`${roundButton} lg:hidden`}
            aria-label={menuOpen ? labels.closeMenu : labels.openMenu}
            aria-expanded={menuOpen}
            aria-controls="section-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
          {ctaButton}
        </div>
      </div>

      {menuOpen && (
        <nav
          id="section-menu"
          aria-label={labels.mainNav}
          className="pointer-events-auto mx-2.5 rounded-[1.75rem] border border-line bg-card/95 p-3 text-fg shadow-[0_30px_80px_-30px_var(--shadow)] backdrop-blur-xl sm:mx-4 lg:hidden"
        >
          <ul className="grid">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeMenu}
                  aria-current={current === item.href ? "page" : undefined}
                  className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-[1.15rem] font-medium tracking-[-0.02em] transition-colors hover:bg-fg/5 aria-[current=page]:text-accent-ink"
                >
                  {item.label}
                  <span aria-hidden className="text-fg/30 rtl:-scale-x-100">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 pt-4 pb-2">
            <a href={withBasePath(contact.href)} className="text-[1.05rem] text-accent-ink dark:text-accent" dir="ltr">{contact.label}</a>
            {ctaHref
              ? <Link href={ctaHref} onClick={closeMenu} className={ctaClass}>{cta}<Dot /></Link>
              : <button type="button" onClick={() => { closeMenu(); onCta?.(); }} className={ctaClass}>{cta}<Dot /></button>}
          </div>
        </nav>
      )}
    </header>
  );
}

/**
 * The opening canvas of a homepage: the «7» canvas of the Kazakhstan pages with
 * the copy on one side and the section's photograph, as a rounded card, on the
 * other.
 */
export function SectionHero({ kicker, lines, lead, action, onAction, secondary, caption, visual, picture }: {
  visual?: VisualContent;
  /** A photograph the editor put in place of `visual`, from the CMS media store. */
  picture?: string;
  kicker: readonly [string, string];
  /** Two display lines; the second one is set in the muted ink. */
  lines: readonly [string, string];
  lead: string;
  action: string;
  onAction: () => void;
  secondary: LinkItem;
  caption: string;
  /** Kept for the dictionaries' scene labels; the canvas has no scene counter. */
  sceneLabel?: string;
  lastScene?: string;
}) {
  return (
    <section className="hero px-2.5 pt-[4.25rem] sm:px-4">
      <div className={canvasClass}>
        <SevenBackdrop />
        <div className="grid min-h-[min(46rem,calc(100svh-5.5rem))] gap-8 p-6 pt-16 sm:p-10 sm:pt-20 lg:grid-cols-12 lg:items-end lg:gap-10 lg:p-14">
          <div className="lg:col-span-7">
            <Eyebrow>{kicker[0]} · {kicker[1]}</Eyebrow>
            <h1 className={`mt-5 max-w-[14ch] text-[clamp(2.6rem,7vw,6.6rem)] leading-[0.95] font-semibold tracking-[-0.05em] text-balance ${headingEm}`}>
              <bdi>{lines[0]}</bdi>
              <br />
              <em><bdi>{lines[1]}</bdi></em>
            </h1>
            <p className="mt-6 max-w-[38rem] text-[1.08rem] leading-snug text-fg/75 sm:text-[1.25rem]">{lead}</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="button" className={buttonClass} onClick={onAction}>{action}<Dot /></button>
              <Link className={textLinkClass} href={secondary.href}>{secondary.label}<ArrowIcon /></Link>
            </div>
          </div>
          {(picture || visual) && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-[#050708] lg:col-span-5 lg:aspect-[4/5]">
              <Photo visual={visual} src={picture} alt="" sizes="(max-width: 1024px) 100vw, 40vw" priority />
              <span className="absolute bottom-4 start-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-[0.82rem] text-white/90 backdrop-blur-md">
                <span aria-hidden className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent" />
                {caption}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The closing call to action of a page: heading, text, the request button and the contacts. */
export function SectionCta({ eyebrow, title, text, action, onAction, actionHref, contacts }: {
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  action: string;
  onAction?: () => void;
  actionHref?: string;
  contacts: readonly LinkItem[];
}) {
  return (
    <section aria-label={eyebrow} className="mt-24 bg-bg-2 px-5 pt-20 pb-16 text-center sm:px-8 lg:mt-32 lg:pt-28 lg:pb-24">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className={`mx-auto mt-5 max-w-[16ch] text-[clamp(2.4rem,6vw,5.6rem)] leading-[0.95] font-semibold tracking-[-0.05em] text-balance ${headingEm}`}>{title}</h2>
      <p className="mx-auto mt-6 max-w-[34rem] text-[1.15rem] leading-snug text-fg/70 sm:text-[1.3rem]">{text}</p>
      <div className="mt-10 flex flex-col items-center gap-6">
        {actionHref
          ? <Link href={actionHref} className={`${buttonClass} px-6 py-3.5 text-[1.05rem]`}>{action}<Dot /></Link>
          : <button type="button" onClick={onAction} className={`${buttonClass} px-6 py-3.5 text-[1.05rem]`}>{action}<Dot /></button>}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-2">
          {contacts.map((item) => (
            <a key={item.href} href={withBasePath(item.href)} dir="ltr" className="text-brand text-[clamp(1.4rem,3vw,2.4rem)] leading-none font-bold tracking-[-0.035em]">
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

const footerLink = "text-fg/80 transition-colors hover:text-accent-ink dark:hover:text-accent";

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
    <footer className="bg-bg-2 px-2.5 pb-2.5 sm:px-4 sm:pb-4">
      <div className="rounded-[32px] bg-card px-6 shadow-[0_1px_0_var(--line),0_20px_50px_-30px_var(--shadow)] sm:px-10 lg:px-14">
        <div className="grid gap-12 pt-12 pb-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:pt-16">
          <div className="sm:col-span-2 lg:col-span-5">
            <Link href={homeHref} className="inline-block"><Brand className="h-10 w-auto" preload={false} /></Link>
            <p className="mt-8 text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
              {tagline[0]}
              <br />
              <span className="text-fg/45">{tagline[1]}</span>
            </p>
          </div>
          <nav aria-label={navTitle} className="lg:col-span-3 lg:col-start-7">
            <p className="text-[0.85rem] text-muted">{navTitle}</p>
            <ul className="mt-4 grid gap-2.5">
              {navLinks.map((item) => <li key={item.href}><Link href={item.href} className={footerLink}>{item.label}</Link></li>)}
            </ul>
          </nav>
          <div className="lg:col-span-3">
            <p className="text-[0.85rem] text-muted">{contactsTitle}</p>
            <ul className="mt-4 grid gap-2.5">
              {contacts.map((item) => <li key={item.href}><a href={withBasePath(item.href)} dir="ltr" className={footerLink}>{item.label}</a></li>)}
              <li className="text-fg/60">{note}</li>
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line py-6 text-[0.85rem] text-muted">
          {bottom.map((item) => typeof item === "string"
            ? <span key={item}>{item}</span>
            : <a key={item.href} href={withBasePath(item.href)} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">{item.label}</a>)}
        </div>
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

export const fieldClass =
  "scroll-mt-36 mt-2 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-[1rem] text-fg outline-none transition-colors placeholder:text-fg/35 focus:border-accent";

/** The three fields of a request, shared by the dialog and the request page. */
export function RequestFields({ strings, maxLength }: { strings: ContactStrings; maxLength: number }) {
  return (
    <>
      <label className="block text-[0.9rem] text-fg/70"><span>{strings.nameLabel}</span><input required name="name" placeholder={strings.namePlaceholder} className={fieldClass} /></label>
      <label className="block text-[0.9rem] text-fg/70"><span>{strings.contactLabel}</span><input required name="contact" placeholder={strings.contactPlaceholder} className={fieldClass} /></label>
      <label className="block text-[0.9rem] text-fg/70"><span>{strings.messageLabel}</span><textarea required name="task" rows={4} maxLength={maxLength} placeholder={strings.messagePlaceholder} className={`${fieldClass} resize-y`} /></label>
    </>
  );
}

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
    if (open && sent) panelRef.current?.querySelector<HTMLButtonElement>("[data-back]")?.focus();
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
    <div className="fixed inset-0 z-[60] grid place-items-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={strings.eyebrow}>
      <button className="contact-backdrop" onClick={close} aria-label={actions.closeForm} tabIndex={-1} style={{ position: "absolute", inset: 0, background: "rgb(5 7 8 / 0.55)", backdropFilter: "blur(6px)", border: 0, cursor: "pointer" }} />
      <div ref={panelRef} className={`${card} relative max-h-[calc(100svh-1.5rem)] w-full max-w-[36rem] overflow-y-auto p-7 sm:p-10`}>
        <button type="button" className="absolute top-5 end-5 grid size-9 cursor-pointer place-items-center rounded-full border border-line text-fg/70 transition-colors hover:text-fg" onClick={close} aria-label={actions.close}><X size={17} strokeWidth={2} /></button>
        {sent ? (
          <div>
            <span className="grid size-12 place-items-center rounded-full bg-accent/15 text-accent-ink dark:text-accent"><Check size={24} strokeWidth={2.5} /></span>
            <Eyebrow className="mt-6">{strings.successEyebrow}</Eyebrow>
            <h2 className={`mt-3 text-[2rem] leading-[1.05] font-semibold tracking-[-0.04em] ${headingEm}`}>{strings.successTitle[0]} <em>{strings.successTitle[1]}</em></h2>
            <p className="mt-4 text-fg/70">{strings.successText}</p>
            <button type="button" data-back className={`${buttonClass} mt-8`} onClick={close}>{actions.backToSite}</button>
          </div>
        ) : (
          <>
            <Eyebrow>{strings.eyebrow}</Eyebrow>
            <h2 className="mt-3 pe-10 text-[2rem] leading-[1.05] font-semibold tracking-[-0.04em]">{strings.title}</h2>
            <p className="mt-3 text-fg/70">{strings.intro}</p>
            <form method="post" onSubmit={submitRequest} className="ym-disable-keys mt-7 grid gap-4">
              <RequestFields strings={strings} maxLength={maxLength} />
              <p className="text-[0.85rem] leading-snug text-muted [&_a]:underline">{consent}</p>
              <button className={buttonClass} type="submit" disabled={submitting}>{submitting ? actions.sending : <>{actions.submit}<Dot /></>}</button>
              {formError && <p className="text-[0.95rem] text-red-600 dark:text-red-400" role="alert">{formError}</p>}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
