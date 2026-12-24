"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { defaultContacts, mailtoHref, phoneHref, type SiteContacts } from "../lib/site-contacts";

/**
 * The public contacts, handed down from the root layout, which reads them from
 * the CMS settings. Small client components rather than props: the same links
 * sit in server pages (contacts, support) and in client ones (the homepage,
 * careers, the request form), and this reaches both without threading the
 * values through every page.
 */
const ContactsContext = createContext<SiteContacts>(defaultContacts);

export function SiteContactsProvider({ contacts, children }: { contacts: SiteContacts; children: ReactNode }) {
  return <ContactsContext.Provider value={contacts}>{children}</ContactsContext.Provider>;
}

export function useSiteContacts() {
  return useContext(ContactsContext);
}

/**
 * The main or the support address. `children` replace the address as the link
 * text (a button label); `after` follows it (an arrow icon). Both are plain
 * elements, so a server page can pass them.
 */
export function EmailLink({ support = false, subject, className, children, after }: {
  support?: boolean;
  subject?: string;
  className?: string;
  children?: ReactNode;
  after?: ReactNode;
}) {
  const contacts = useSiteContacts();
  const email = support ? contacts.supportEmail : contacts.email;
  return <a className={className} href={mailtoHref(email, subject)}>{children ?? email}{after}</a>;
}

export function PhoneLink({ className, label }: { className?: string; label?: string }) {
  const { phone } = useSiteContacts();
  return <a className={className} href={phoneHref(phone)}>{label ? `${label}: ${phone}` : phone}</a>;
}

export function AddressText() {
  return <>{useSiteContacts().address}</>;
}

/**
 * The privacy policy the CMS points to: a page of the site, or an outside document in a new tab.
 * `newTab` — from a form: reading the policy must not take the visitor away from what they typed.
 */
export function PrivacyLink({ className, children, newTab = false }: { className?: string; children: ReactNode; newTab?: boolean }) {
  const { privacyUrl } = useSiteContacts();
  if (privacyUrl.startsWith("https://")) {
    return <a className={className} href={privacyUrl} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  return <Link className={className} href={privacyUrl} {...(newTab ? { target: "_blank", rel: "noopener" } : {})}>{children}</Link>;
}
