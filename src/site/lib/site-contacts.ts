/**
 * The company's public contacts on the Kazakhstan site: what the CMS settings
 * hold, checked, with the values the site has always shown as the fallback.
 *
 * One source for the defaults — the pages and the CMS settings form both read
 * them from here. Free of imports, so the client, the server and the tests can
 * all use it.
 */

export type SiteContacts = {
  /** Main address for requests. */
  email: string;
  /** Main phone, written the way the page prints it. */
  phone: string;
  supportEmail: string;
  address: string;
  /** Where «политика конфиденциальности» leads: a page of the site or an https address. */
  privacyUrl: string;
};

export const defaultContacts: SiteContacts = {
  email: "info@7hills.kz",
  phone: "+7 (7172) 573-573",
  supportEmail: "support@7hills.kz",
  address: "Астана, проспект Мәнгілік Ел, 20/1, 3\u00a0этаж",
  privacyUrl: "/privacy",
};

/** Where each contact is kept in `site_settings`. */
export const contactSettingKeys = {
  email: "contact_email",
  phone: "contact_phone",
  supportEmail: "support_email",
  address: "address",
  privacyUrl: "privacy_url",
} as const satisfies Record<keyof SiteContacts, string>;

/** One plain address: it ends up in a `mailto:`. */
export function isEmailAddress(value: string) {
  return /^[^\s@<>,;"?&]+@[^\s@<>,;"?&]+\.[^\s@<>,;"?&]+$/.test(value);
}

/** Digits with the usual separators, long enough to be a real number. */
export function isPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return /^\+?[\d\s()\-.]+$/.test(value) && digits >= 7 && digits <= 15;
}

/**
 * Whether a visitor's contact can be answered: an email address or a phone
 * number somewhere in it. Looser than the two rules above on purpose —
 * «+7 701 000 00 00, доб. 12» is a contact, and a request must not be lost over it.
 */
export function hasContact(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(value) || digits >= 7;
}

/** An https address, safe to put in an `href`. */
export function isWebAddress(value: string) {
  return /^https:\/\/[^\s<>"'`\\]+$/.test(value);
}

/**
 * A page of this site (`/privacy`, not `//host`) or an https address. It ends
 * up in an `href`, so nothing else — no `javascript:`, no plain http.
 */
export function isPrivacyUrl(value: string) {
  return /^\/(?!\/)[\w\-./~%#?=&]*$/.test(value) || isWebAddress(value);
}

/** `+7 (7172) 573-573` → `tel:+77172573573`: `tel:` must not carry spaces. */
export function phoneHref(phone: string) {
  return `tel:${phone.startsWith("+") ? "+" : ""}${phone.replace(/\D/g, "")}`;
}

export function mailtoHref(email: string, subject?: string) {
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
}

/**
 * The contacts from stored settings. A value that is missing or does not look
 * like what it should be falls back to the default, so a typo in the CMS can
 * never put a broken link on every page.
 */
export function contactsFromSettings(settings: Readonly<Record<string, string | undefined>>): SiteContacts {
  const value = (key: keyof SiteContacts) => settings[contactSettingKeys[key]]?.trim() ?? "";
  const email = value("email");
  const phone = value("phone");
  const supportEmail = value("supportEmail");
  const address = value("address");
  const privacyUrl = value("privacyUrl");
  return {
    email: isEmailAddress(email) ? email : defaultContacts.email,
    phone: isPhoneNumber(phone) ? phone : defaultContacts.phone,
    supportEmail: isEmailAddress(supportEmail) ? supportEmail : defaultContacts.supportEmail,
    address: address || defaultContacts.address,
    privacyUrl: isPrivacyUrl(privacyUrl) ? privacyUrl : defaultContacts.privacyUrl,
  };
}
