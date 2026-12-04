"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ContactButton, ThemeButton, type ChromeLabels, type LinkItem } from "./chrome";
import { LanguageSelect } from "./language-select";
import type { LanguageOption } from "./locale";
import { withBasePath } from "../../site-origin";

/**
 * Header navigation of a country section's subpages.
 *
 * The nav collapses below 800px, so the burger menu carries the contact and
 * the request link, which are hidden at that width.
 */
export function SubpageNav({ links, languages, locale, labels, contact, cta }: {
  links: readonly LinkItem[];
  languages: readonly LanguageOption[];
  locale: string;
  labels: ChromeLabels;
  contact: LinkItem;
  cta: LinkItem;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <nav className={open ? "nav-open" : ""} aria-label={labels.mainNav}>
        {links.map((item) => <Link key={item.href} href={item.href} onClick={close}>{item.label}</Link>)}
        <a className="nav-only-mobile" href={withBasePath(contact.href)} onClick={close}>{contact.label}</a>
        <Link className="nav-only-mobile" href={cta.href} onClick={close}>{cta.label} <ArrowUpRight size={13} strokeWidth={2} /></Link>
      </nav>
      <div className="header-actions">
        <LanguageSelect options={languages} current={locale} label={labels.language} />
        <ThemeButton labels={labels} />
        <ContactButton contact={contact} />
        <Link className="header-cta" href={cta.href}>{cta.label} <span><ArrowUpRight size={16} strokeWidth={2} /></span></Link>
        <button className="menu-toggle" aria-label={open ? labels.closeMenu : labels.openMenu} aria-expanded={open} onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
    </>
  );
}
