import { cache } from "react";
import { cmsDb } from "./cms-store";
import { contactSettingKeys, contactsFromSettings, defaultContacts, type SiteContacts } from "./lib/site-contacts";

/**
 * The public contacts as the CMS settings hold them. Server-only — it reads
 * the database — and it fails soft: an unreachable database shows the contacts
 * the site has always shown. Deduplicated per request, so the layout and a page
 * that both ask hit the database once.
 */
export const readSiteContacts = cache(async (): Promise<SiteContacts> => {
  try {
    const db = await cmsDb();
    const keys = Object.values(contactSettingKeys);
    const { results } = await db
      .prepare(`SELECT key, value FROM site_settings WHERE key IN (${keys.map(() => "?").join(", ")})`)
      .bind(...keys)
      .all<{ key: string; value: string }>();
    return contactsFromSettings(Object.fromEntries(results.map((row) => [row.key, row.value])));
  } catch (error) {
    console.error("settings: cannot read the public contacts", error instanceof Error ? error.message : error);
    return defaultContacts;
  }
});
