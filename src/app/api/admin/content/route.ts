import { revalidatePath } from "next/cache";
import type { SqlDatabase, SqlStatement } from "../../../../db/client";
import { getCmsAccess } from "../../../../site/cms-access";
import { parseBody } from "../../../../site/cms-body";
import { entryListPath, entryPagePath } from "../../../../site/cms-content";
import { cmsDb, normaliseSlug } from "../../../../site/cms-store";
import { readEntry, readEntryList } from "../../../(classic)/admin/entries";

export const dynamic = "force-dynamic";


function badAccess(reason: string) { return Response.json({ error: reason }, { status: 403 }); }
/** The address is taken: Postgres reports a unique violation with this code. */
const isTakenAddress = (error: unknown) => (error as { code?: unknown } | null)?.code === "23505";

/**
 * A write that failed: a taken address is the editor's to fix, anything else is
 * the database's. The two used to share «already exists», which sent an editor
 * looking for a duplicate that did not exist.
 */
function writeFailure(error: unknown, operation: string) {
  if (isTakenAddress(error)) return Response.json({ error: "Материал с таким адресом уже существует" }, { status: 409 });
  console.error(`[cms] материал не сохранён: ${operation}`, error instanceof Error ? error.message : error);
  return Response.json({ error: "База недоступна, материал не сохранён. Повторите попытку" }, { status: 503 });
}

/**
 * The revision and the audit entry of a change already made. Recording them
 * must not undo or misreport the change itself, so a failure is logged.
 */
async function recordChange(db: SqlDatabase, statements: SqlStatement[], what: string) {
  try {
    await db.batch(statements);
  } catch (error) {
    console.error(`[cms] ревизия не записана: ${what}`, error instanceof Error ? error.message : error);
  }
}

function text(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }

/**
 * Drops the cached public page of every address an entry had or now has, and
 * the page that lists its collection — a new, renamed or unpublished entry
 * changes the list too. The sitemap lists published entries as well.
 */
function revalidateEntries(...entries: Array<{ collection?: unknown; slug?: unknown }>) {
  for (const entry of entries) {
    const collection = String(entry.collection ?? "");
    const path = entryPagePath(collection, String(entry.slug ?? ""));
    // A Cyrillic slug reaches the server percent-encoded; drop both spellings
    // so the cached page goes whichever one Next keyed it by.
    if (path) for (const spelling of new Set([path, encodeURI(path)])) revalidatePath(spelling);
    const list = entryListPath(collection);
    if (list) revalidatePath(list);
  }
  revalidatePath("/sitemap.xml");
}

export async function GET(request?: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return badAccess("Нет доступа к CMS");
  const db = await cmsDb();
  const params = request ? new URL(request.url).searchParams : new URLSearchParams();
  // One material, whole, for its editor.
  if (params.has("id")) {
    const id = Number(params.get("id"));
    if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Некорректный материал" }, { status: 400 });
    const entry = await readEntry(db, id);
    return entry ? Response.json({ entry }) : Response.json({ error: "Материал не найден" }, { status: 404 });
  }
  const collection = params.get("collection")?.slice(0, 48) ?? "";
  // 100 by default, as before; the panel asks for the whole of a small site.
  const requested = Number(params.get("limit"));
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 500) : 100;
  // `fields=list` leaves the main text out; without it the answer is what it always was.
  if (params.get("fields") === "list") return Response.json({ entries: await readEntryList(db, { collection, limit }) });
  const { results } = collection
    ? await db.prepare(`SELECT id, collection, slug, title, summary, body, status, created_at AS "createdAt", updated_at AS "updatedAt", published_at AS "publishedAt" FROM content_entries WHERE collection = ? ORDER BY updated_at DESC LIMIT ?`).bind(collection, limit).all()
    : await db.prepare(`SELECT id, collection, slug, title, summary, body, status, created_at AS "createdAt", updated_at AS "updatedAt", published_at AS "publishedAt" FROM content_entries ORDER BY updated_at DESC LIMIT ?`).bind(limit).all();
  return Response.json({ entries: results });
}

export async function POST(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return badAccess("Нет доступа к CMS");
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: "Некорректные данные" }, { status: 400 }); }
  const collection = text(input.collection, 48);
  const title = text(input.title, 180);
  const summary = text(input.summary, 700);
  const status = input.status === "published" ? "published" : "draft";
  const slug = normaliseSlug(text(input.slug, 100) || title);
  if (!collection || !title) return Response.json({ error: "Укажите коллекцию и заголовок" }, { status: 400 });
  // Only the known fields of a body are kept: its text and a picture from the media library.
  const body = JSON.stringify(parseBody(input.body));
  const db = await cmsDb();
  let id: number;
  try {
    const result = await db.prepare("INSERT INTO content_entries (collection, slug, title, summary, body, status, author_email, published_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'published' THEN to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') ELSE NULL END, to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))").bind(collection, slug, title, summary, body, status, access.email, status).run();
    id = Number(result.meta.last_row_id);
  } catch (error) {
    return writeFailure(error, `${collection}/${slug}`);
  }
  const snapshot = JSON.stringify({ collection, slug, title, summary, body, status });
  await recordChange(db, [
    db.prepare("INSERT INTO content_revisions (entry_id, snapshot, author_email) VALUES (?, ?, ?)").bind(id, snapshot, access.email),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'content.create', ?, ?)").bind(access.email, `${collection}/${slug}`, snapshot),
  ], `${collection}/${slug}`);
  // The address may have been visited before it existed, and cached as a 404.
  revalidateEntries({ collection, slug });
  return Response.json({ id, slug }, { status: 201 });
}

export async function PATCH(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return badAccess("Нет доступа к CMS");
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: "Некорректные данные" }, { status: 400 }); }
  const id = Number(input.id);
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Некорректный материал" }, { status: 400 });
  const db = await cmsDb();
  const existing = await db.prepare(`SELECT id, collection, slug, title, summary, body, status, published_at AS "publishedAt" FROM content_entries WHERE id = ? LIMIT 1`).bind(id).first<Record<string, unknown>>();
  if (!existing) return Response.json({ error: "Материал не найден" }, { status: 404 });
  const collection = text(input.collection, 48) || String(existing.collection);
  const title = text(input.title, 180) || String(existing.title);
  const summary = typeof input.summary === "string" ? text(input.summary, 700) : String(existing.summary ?? "");
  const slug = normaliseSlug(text(input.slug, 100) || String(existing.slug) || title);
  const status = input.status === "published" ? "published" : input.status === "draft" ? "draft" : String(existing.status);
  const body = JSON.stringify(parseBody(input.body === undefined ? existing.body : input.body));
  if (!collection || !title) return Response.json({ error: "Укажите коллекцию и заголовок" }, { status: 400 });
  const snapshot = JSON.stringify({ collection, slug, title, summary, body, status });
  try {
    await db.prepare("UPDATE content_entries SET collection = ?, slug = ?, title = ?, summary = ?, body = ?, status = ?, author_email = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')) ELSE NULL END, updated_at = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') WHERE id = ?").bind(collection, slug, title, summary, body, status, access.email, status, id).run();
  } catch (error) {
    return writeFailure(error, `${collection}/${slug}`);
  }
  await recordChange(db, [
    db.prepare("INSERT INTO content_revisions (entry_id, snapshot, author_email) VALUES (?, ?, ?)").bind(id, snapshot, access.email),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'content.update', ?, ?)").bind(access.email, `${collection}/${slug}`, snapshot),
  ], `${collection}/${slug}`);
  // The old address too: a moved or renamed entry must not linger there.
  revalidateEntries(existing, { collection, slug });
  return Response.json({ ok: true, id, slug });
}

export async function DELETE(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return badAccess("Нет доступа к CMS");
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: "Некорректные данные" }, { status: 400 }); }
  const id = Number(input.id);
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Некорректный материал" }, { status: 400 });
  const db = await cmsDb();
  const existing = await db.prepare("SELECT id, collection, slug, title FROM content_entries WHERE id = ? LIMIT 1").bind(id).first<Record<string, unknown>>();
  if (!existing) return Response.json({ error: "Материал не найден" }, { status: 404 });
  await db.batch([
    db.prepare("DELETE FROM content_entries WHERE id = ?").bind(id),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'content.delete', ?, ?)").bind(access.email, `${existing.collection}/${existing.slug}`, JSON.stringify({ title: existing.title })),
  ]);
  revalidateEntries(existing);
  return Response.json({ ok: true });
}
