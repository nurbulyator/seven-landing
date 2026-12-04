import { cmsDb } from "../cms-store";

/** One settings row per section and language. */
export function overrideKey(section: string, locale: string) {
  return `section:${section}:${locale}`;
}

/**
 * Editor overrides for one section and language.
 *
 * Fails soft on purpose: a page whose database is unreachable should render the
 * text that shipped with it, not an error. This is the same choice the public
 * CMS reader in `cms-content.ts` makes.
 */
export async function readOverrides(section: string, locale: string): Promise<Record<string, string>> {
  try {
    const db = await cmsDb();
    const row = await db
      .prepare("SELECT value FROM site_settings WHERE key = ? LIMIT 1")
      .bind(overrideKey(section, locale))
      .first<{ value: string }>();
    if (!row?.value) return {};
    const parsed: unknown = JSON.parse(row.value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(([, value]) => typeof value === "string"),
    ) as Record<string, string>;
  } catch (error) {
    console.error(`sections: cannot read overrides for ${section}/${locale}`, error);
    return {};
  }
}

export async function writeOverrides(section: string, locale: string, values: Record<string, string>, editorEmail: string) {
  const db = await cmsDb();
  const key = overrideKey(section, locale);
  const payload = JSON.stringify(values);
  await db.batch([
    db
      .prepare(
        "INSERT INTO site_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')",
      )
      .bind(key, payload, editorEmail),
    db
      .prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'section.update', ?, ?)")
      .bind(editorEmail, key, JSON.stringify({ changed: Object.keys(values).length })),
  ]);
}
