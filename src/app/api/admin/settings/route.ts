import { readEditorJson } from "../../../../site/lib/request-security";
import { revalidatePath } from "next/cache";
import { getCmsAccess } from "../../../../site/cms-access";
import { cmsDb } from "../../../../site/cms-store";
import { contactSettingKeys, isEmailAddress, isPhoneNumber, isPrivacyUrl } from "../../../../site/lib/site-contacts";
import { configuredChannels, configurationProblems } from "../../../../site/lib/request-notifications";
import { mediaStorageConfigured } from "../../../../site/lib/storage";
import { sectionOrigins } from "../../../../site/site-origin";

export const dynamic = "force-dynamic";

/**
 * What the CMS settings change on the site: the contacts and the privacy link.
 * `site_name` used to be here too, but nothing ever read it; a stored value is
 * left alone and simply no longer offered.
 */
const editableKeys = Object.values(contactSettingKeys);

/**
 * The contacts go into links on every page, so a value that would make a
 * broken one is refused here, with a message the editor can act on. (The site
 * would fall back to the default anyway; this tells the editor why.)
 */
function contactError(key: string, value: string) {
  if ((key === contactSettingKeys.email || key === contactSettingKeys.supportEmail) && !isEmailAddress(value)) return `Неверный адрес почты: «${value}»`;
  if (key === contactSettingKeys.phone && !isPhoneNumber(value)) return `Неверный номер телефона: «${value}». Допустимы цифры, пробелы, скобки, дефисы и + в начале`;
  if (key === contactSettingKeys.address && !value) return "Адрес не может быть пустым";
  if (key === contactSettingKeys.privacyUrl && !isPrivacyUrl(value)) return `Неверная ссылка на политику: «${value}». Укажите страницу сайта, например /privacy, или адрес https://`;
  return "";
}

/**
 * Which outside services this deployment is connected to — yes or no, never a
 * value: the tokens and passwords stay in the environment.
 */
function integrationStatus() {
  const has = (name: string) => Boolean(String(process.env[name] ?? "").trim());
  const channels = configuredChannels().map((channel) => channel.name);
  return {
    metrika: { counter: has("YANDEX_METRIKA_COUNTER_ID"), token: has("YANDEX_METRIKA_TOKEN") },
    media: mediaStorageConfigured(),
    telegram: channels.includes("telegram"),
    email: channels.includes("email"),
    notificationProblems: configurationProblems().length,
    siteUrl: String(process.env.NEXT_PUBLIC_SITE_URL ?? "").trim(),
    sectionUrls: { ae: sectionOrigins.ae ?? "", cz: sectionOrigins.cz ?? "" },
  };
}

export async function GET() {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const db = await cmsDb();
  const { results } = await db.prepare(`SELECT key, value, updated_at AS "updatedAt" FROM site_settings ORDER BY key`).all<{ key: string; value: string }>();
  return Response.json({ settings: Object.fromEntries(results.map((row) => [row.key, row.value])), integrations: integrationStatus() });
}

export async function PUT(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const input = await readEditorJson(request);
  if (input instanceof Response) return input;
  const updates = editableKeys.flatMap((key) => typeof input[key] === "string" ? [[key, String(input[key]).trim().slice(0, 500)] as const] : []);
  if (!updates.length) return Response.json({ error: "Нет настроек для сохранения" }, { status: 400 });
  const db = await cmsDb();
  // The form sends every field. Only the ones the editor changed are checked:
  // a value stored before these rules existed must not block saving the rest.
  const { results: stored } = await db
    .prepare(`SELECT key, value FROM site_settings WHERE key IN (${editableKeys.map(() => "?").join(", ")})`)
    .bind(...editableKeys)
    .all<{ key: string; value: string }>();
  const before = new Map(stored.map((row) => [row.key, row.value]));
  const invalid = updates.filter(([key, value]) => before.get(key) !== value).map(([key, value]) => contactError(key, value)).find(Boolean);
  if (invalid) return Response.json({ error: invalid }, { status: 400 });
  await db.batch(updates.map(([key, value]) => db.prepare("INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')").bind(key, value, access.email)));
  await db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'settings.update', 'site', ?)").bind(access.email, JSON.stringify(Object.fromEntries(updates))).run();
  // The contacts are in the footer of every page: rebuild them all now rather
  // than waiting for the periodic refresh.
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
