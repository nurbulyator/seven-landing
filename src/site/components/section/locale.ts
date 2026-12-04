/**
 * Languages used by the country sections of this site.
 *
 * Each section publishes its own subset — the UAE site runs en/ru/ar, the
 * Czech one cs/ru/en — but the label, the native name and the writing
 * direction of a language do not change between them, so they live here.
 */
export const localeRegistry = {
  en: { label: "EN", name: "English", dir: "ltr" },
  ru: { label: "RU", name: "Русский", dir: "ltr" },
  cs: { label: "CS", name: "Čeština", dir: "ltr" },
  ar: { label: "AR", name: "العربية", dir: "rtl" },
} as const satisfies Record<string, { label: string; name: string; dir: "ltr" | "rtl" }>;

export type SiteLocale = keyof typeof localeRegistry;

export function localeDir(locale: SiteLocale) {
  return localeRegistry[locale].dir;
}

/** One entry of the header's language select, ready to serialise to the client. */
export type LanguageOption = { value: string; label: string; name: string; tag: string; href: string };

export function languageOptions<T extends SiteLocale>(
  locales: readonly T[],
  tags: Record<T, string>,
  hrefFor: (locale: T) => string,
): LanguageOption[] {
  return locales.map((locale) => ({
    value: locale,
    label: localeRegistry[locale].label,
    name: localeRegistry[locale].name,
    tag: tags[locale],
    href: hrefFor(locale),
  }));
}
