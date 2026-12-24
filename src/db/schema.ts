import { sql } from "drizzle-orm";
import { index, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * Timestamps stay `text` in the SQLite wall-clock format the CMS already
 * renders and sorts by (`ORDER BY created_at DESC` relies on the columns being
 * lexicographically ordered). `CURRENT_TIMESTAMP` cannot default a text column
 * in Postgres, so the same value is produced with to_char.
 */
const nowText = sql`to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')`;

export const contentEntries = pgTable("content_entries", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  collection: text("collection").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull().default("{}"),
  status: text("status").notNull().default("draft"),
  authorEmail: text("author_email").notNull().default(""),
  publishedAt: text("published_at"),
  createdAt: text("created_at").notNull().default(nowText),
  updatedAt: text("updated_at").notNull().default(nowText),
}, (table) => [
  uniqueIndex("content_entries_collection_slug").on(table.collection, table.slug),
  index("idx_content_entries_collection_status").on(table.collection, table.status),
  index("idx_content_entries_updated_at").on(table.updatedAt),
]);

export const contentRevisions = pgTable("content_revisions", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  entryId: integer("entry_id").notNull(),
  snapshot: text("snapshot").notNull(),
  authorEmail: text("author_email").notNull().default(""),
  createdAt: text("created_at").notNull().default(nowText),
}, (table) => [index("idx_content_revisions_entry_id").on(table.entryId)]);

export const formRequests = pgTable("form_requests", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  message: text("message").notNull(),
  source: text("source").notNull().default("site"),
  /** The product or service the request is about, by its name on the site; empty when none was chosen. */
  product: text("product").notNull().default(""),
  status: text("status").notNull().default("new"),
  createdAt: text("created_at").notNull().default(nowText),
}, (table) => [
  index("idx_form_requests_status_created_at").on(table.status, table.createdAt),
]);

export const mediaAssets = pgTable("media_assets", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  objectKey: text("object_key").notNull(),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  altText: text("alt_text").notNull().default(""),
  createdBy: text("created_by").notNull().default(""),
  createdAt: text("created_at").notNull().default(nowText),
}, (table) => [uniqueIndex("media_assets_object_key").on(table.objectKey)]);

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedBy: text("updated_by").notNull().default(""),
  updatedAt: text("updated_at").notNull().default(nowText),
});

export const auditEvents = pgTable("audit_events", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  actorEmail: text("actor_email").notNull().default(""),
  action: text("action").notNull(),
  target: text("target").notNull().default(""),
  details: text("details").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(nowText),
}, (table) => [index("idx_audit_events_created_at").on(table.createdAt)]);

// Provisioned by the operator. Web workers can only update login state.
export const cmsEditors = pgTable("cms_editors", {
  email: text("email").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  totpEncrypted: text("totp_encrypted").notNull(),
  lastStep: integer("last_step").notNull(),
  sessionHash: text("session_hash"),
  attempts: integer("attempts").notNull().default(0),
  windowStart: integer("window_start").notNull().default(0),
});
