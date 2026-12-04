/**
 * Dates as the CMS stores them: text, `YYYY-MM-DD HH:MM:SS`, in UTC (see
 * NOW_TEXT in cms-store). One reader for every page and the sitemap. Free of
 * imports, so it can be tested on its own.
 */

/** The stored timestamp as a Date, or null when it does not read as one. */
export function parseCmsTimestamp(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(`${value.trim().replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** «6 ноября 2026», in Kazakhstan time; an unreadable value gives "". */
export function formatPublished(value: string | null | undefined) {
  const date = parseCmsTimestamp(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Almaty" }).format(date).replace(/\s*г\.$/, "");
}
