/**
 * The CMS client's data shapes, labels and formatters — one place for the words
 * and the number and date formats every view of the panel shares. Free of
 * imports that reach the server.
 */
import { parseCmsTimestamp } from "../../../site/lib/cms-dates";
import type { ActivityItem, Period } from "./overview";

/**
 * A material. In a list `body` is absent and `image` carries the card picture;
 * the editor reads the whole material, body included, when it opens one.
 */
export type CmsEntry = { id: number; collection: string; slug: string; title: string; summary: string; body?: string; image?: string; status: string; createdAt?: string; updatedAt: string; publishedAt?: string | null };
export type CmsRequest = { id: number; name: string; contact: string; message: string; source: string; product: string; status: string; createdAt: string };
export type MediaAsset = { id: number; filename: string; contentType: string; sizeBytes: number; altText: string; createdBy?: string; createdAt: string; url: string };

// The overview's shapes are declared once, beside the queries that fill them.
// A type-only export is erased from the bundle, so nothing of the server comes along.
export type { ActivityItem, CollectionCounts, Overview, OverviewStats, Period, RequestTrend } from "./overview";

export type AnalyticsReport = {
  configured: true;
  days: Period;
  visits: number;
  /** Visits in the period just before, for the trend; null when Metrika had none. */
  previousVisits: number | null;
  series: Array<{ date: string; visits: number }>;
  pages: Array<{ url: string; visits: number }>;
  sources: Array<{ name: string; visits: number }>;
};
/** Metrika: not set up, set up but not answering, or a report. */
export type Analytics = { configured: false } | { configured: true; error: string } | AnalyticsReport;
export const reportOf = (analytics: Analytics | null): AnalyticsReport | null => (analytics?.configured && "series" in analytics ? analytics : null);

export type Integrations = {
  metrika: { counter: boolean; token: boolean };
  media: boolean;
  telegram: boolean;
  email: boolean;
  notificationProblems: number;
  siteUrl: string;
  /** The UAE and Czech sites' own domains; blank while one is served under /ae or /cz. */
  sectionUrls: { ae: string; cz: string };
};

/** A site the CMS edits, for the localisation settings. */
export type CmsSite = { id: string; label: string; domain: string; locales: readonly string[]; adminHref: string; home: string };

/** What the homepage editor needs from the server; see the section registry. */
export type SectionBrand = { brand: string; legalName: string; place: string; domain: string; home: string };
export type HomeEditor = { site: SectionBrand; locales: readonly string[]; pages: readonly { id: string; label: string; href: string }[] };

/* --- sections of the panel ---------------------------------------- */

export type SectionId = "overview" | "home" | "products" | "direction" | "solution" | "insight" | "career" | "requests" | "media" | "analytics" | "settings";
export type MaterialCollection = "direction" | "solution" | "insight" | "career";

export const materialCollections: readonly MaterialCollection[] = ["direction", "solution", "insight", "career"];
export const isMaterialCollection = (value: string): value is MaterialCollection => (materialCollections as readonly string[]).includes(value);

/** One material of a collection, as the buttons and messages call it. */
export const collectionLabels: Record<string, string> = { direction: "Направление", solution: "Решение", insight: "Инсайт", career: "Вакансия", page: "Страница" };

/** The collection page that lists a material on the site; see cms-content. */
// «Решения» на сайте не выводятся — каталог ведётся в разделе «Продукты и услуги».
export const collectionPaths: Record<string, string> = { direction: "/directions", insight: "/insights", career: "/careers" };
/** Collections whose materials have a page of their own. */
const detailCollections = new Set(["direction", "insight"]);

/** Where a published material can be opened on the site, if anywhere. */
export function publicHref(entry: Pick<CmsEntry, "collection" | "slug" | "status">): string | null {
  if (entry.status !== "published") return null;
  const list = collectionPaths[entry.collection];
  if (!list) return null;
  return detailCollections.has(entry.collection) ? `${list}/${encodeURIComponent(entry.slug)}` : list;
}

/** Collections whose catalogue card on the site shows a picture. */
export const pictureCollections = new Set(["direction"]);

export const requestStatusLabels: Record<string, string> = { new: "Новая", in_progress: "В работе", done: "Завершена", archived: "Архив" };

/* --- formatting --------------------------------------------------- */

const numberFormat = new Intl.NumberFormat("ru-RU");
export const formatNumber = (value: number) => numberFormat.format(value);

/** «+33%», «−8%», «0%»; null when there is nothing to compare with. */
export function changePercent(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** «1 текст», «3 текста», «12 текстов». */
export function plural(count: number, one: string, few: string, many: string) {
  const tens = count % 100;
  const units = count % 10;
  if (tens >= 11 && tens <= 14) return `${formatNumber(count)} ${many}`;
  if (units === 1) return `${formatNumber(count)} ${one}`;
  if (units >= 2 && units <= 4) return `${formatNumber(count)} ${few}`;
  return `${formatNumber(count)} ${many}`;
}

const TIME_ZONE = "Asia/Almaty";
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
const timeFormat = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const shortDateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });

/** «Сегодня в 14:32», «Вчера в 18:03», «3 нояб. 2026 г.» — in Kazakhstan time. */
export function formatWhen(value: string | null | undefined, withTime = true): string {
  const date = parseCmsTimestamp(value);
  if (!date) return "Нет данных";
  const now = new Date();
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  const key = dayKey(date);
  const time = timeFormat.format(date);
  if (key === today) return withTime ? `Сегодня в ${time}` : "Сегодня";
  if (key === yesterday) return withTime ? `Вчера в ${time}` : "Вчера";
  return dateFormat.format(date).replace(/\s*г\.$/, "");
}

/** A chart's day label: «5 нояб.». The value is a `YYYY-MM-DD` day. */
export const formatDay = (day: string) => shortDateFormat.format(new Date(`${day}T00:00:00Z`));

export function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} МБ`;
  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

/** «PNG», «SVG» — what an editor calls the format. */
export const formatType = (contentType: string) => (contentType.split("/")[1] ?? contentType).replace("+xml", "").replace("jpeg", "jpg").toUpperCase();

export const initials = (email: string) => (email.split("@")[0] ?? email).replace(/[^a-zA-Zа-яА-Я0-9]/g, "").slice(0, 2).toUpperCase() || "CM";

/** An audit event as a sentence. */
export function describeActivity(item: ActivityItem): string {
  const subject = item.subject ? ` «${item.subject.replace(/^«|»$/g, "")}»` : "";
  switch (item.action) {
    case "auth.login": return "Вход по паролю и одноразовому коду";
    case "auth.logout": return "Выход из CMS";
    case "content.create": return `Создан материал${subject}`;
    case "content.update": return `Обновлён материал${subject}`;
    case "content.delete": return `Удалён материал${subject}`;
    // Written by db/seed/content.sql, not by the panel.
    case "content.seed": return "Сайт наполнен материалами и контактами";
    case "media.upload": return `Загружен файл${subject}`;
    case "media.alt": return `Изменено описание файла${subject}`;
    case "media.delete": return `Удалён файл${subject}`;
    case "request.status": return `Изменён статус заявки ${item.subject}`;
    case "request.notify_failed": return `Не доставлено уведомление о заявке ${item.subject}`;
    case "section.update": return `Сохранены тексты страницы ${sectionName(item.subject)}`;
    case "section.catalogue": return `Изменены карточки или картинки ${sectionName(item.subject)}`;
    case "settings.update": return "Обновлены настройки сайта";
    default: return item.action;
  }
}

/** `section:kz:ru` → «главной (RU)». */
function sectionName(key: string) {
  const [, section = "", locale = ""] = key.split(":");
  const site = section === "kz" ? "главной" : section === "ae" ? "сайта ОАЭ" : section === "cz" ? "сайта Чехии" : section;
  return locale && locale !== "catalogue" ? `${site} (${locale.toUpperCase()})` : site;
}

/** Problems in the activity log are shown with a warning mark. */
export const isProblem = (action: string) => action.endsWith("_failed");
