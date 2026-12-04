import { getCmsAccess } from "../../../../site/cms-access";
import { cmsDb } from "../../../../site/cms-store";
import { isImageType } from "../../../../site/lib/media-types";
import { deleteMediaObject, mediaStorageConfigured, putMediaObject } from "../../../../site/lib/storage";

export const dynamic = "force-dynamic";


export async function GET() {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const db = await cmsDb();
  const { results } = await db.prepare(`SELECT id, filename, content_type AS "contentType", size_bytes AS "sizeBytes", alt_text AS "altText", created_by AS "createdBy", created_at AS "createdAt" FROM media_assets ORDER BY created_at DESC LIMIT 200`).all<Record<string, unknown>>();
  return Response.json({ assets: results.map((asset) => ({ ...asset, url: `/api/media/${asset.id}` })) });
}

export async function POST(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !isImageType(file.type) || file.size > 12 * 1024 * 1024) return Response.json({ error: "Загрузите изображение до 12 МБ в формате JPG, PNG, WebP или AVIF" }, { status: 400 });
  if (!mediaStorageConfigured()) return Response.json({ error: "Хранилище медиа временно недоступно" }, { status: 503 });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120) || "image";
  const objectKey = `cms/${crypto.randomUUID()}-${safeName}`;
  try {
    await putMediaObject(objectKey, new Uint8Array(await file.arrayBuffer()), file.type);
  } catch (error) {
    console.error(`media upload ${objectKey}: object storage unavailable`, error);
    return Response.json({ error: "Хранилище медиа временно недоступно" }, { status: 503 });
  }
  const db = await cmsDb();
  const altText = String(form.get("alt") ?? "").trim().slice(0, 300);
  const result = await db.prepare("INSERT INTO media_assets (object_key, filename, content_type, size_bytes, alt_text, created_by) VALUES (?, ?, ?, ?, ?, ?)").bind(objectKey, file.name.slice(0, 255), file.type, file.size, altText, access.email).run();
  const id = Number(result.meta.last_row_id);
  await db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'media.upload', ?, ?)").bind(access.email, objectKey, JSON.stringify({ filename: file.name, size: file.size })).run();
  return Response.json({ ok: true, id, objectKey, url: `/api/media/${id}` }, { status: 201 });
}

function idOf(value: unknown) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** The alternative text of a picture: what a screen reader says for it. */
export async function PATCH(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: "Некорректные данные" }, { status: 400 }); }
  const id = idOf(input.id);
  if (!id || typeof input.alt !== "string") return Response.json({ error: "Некорректные данные" }, { status: 400 });
  const altText = input.alt.trim().slice(0, 300);
  const db = await cmsDb();
  const existing = await db.prepare("SELECT filename FROM media_assets WHERE id = ? LIMIT 1").bind(id).first<{ filename: string }>();
  if (!existing) return Response.json({ error: "Файл не найден" }, { status: 404 });
  await db.batch([
    db.prepare("UPDATE media_assets SET alt_text = ? WHERE id = ?").bind(altText, id),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'media.alt', ?, ?)").bind(access.email, `media/${id}`, JSON.stringify({ filename: existing.filename })),
  ]);
  return Response.json({ ok: true, altText });
}

/**
 * Removes a picture, unless a page still shows it: a material's card picture
 * or a picture chosen in a section editor. Those are found by the address the
 * page uses, `/api/media/<id>`, not followed by another digit.
 */
export async function DELETE(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: "Некорректные данные" }, { status: 400 }); }
  const id = idOf(input.id);
  if (!id) return Response.json({ error: "Некорректные данные" }, { status: 400 });
  const db = await cmsDb();
  const asset = await db.prepare('SELECT object_key AS "objectKey", filename FROM media_assets WHERE id = ? LIMIT 1').bind(id).first<{ objectKey: string; filename: string }>();
  if (!asset) return Response.json({ error: "Файл не найден" }, { status: 404 });

  const reference = `/api/media/${id}([^0-9]|$)`;
  const [entries, settings] = await Promise.all([
    db.prepare("SELECT title FROM content_entries WHERE body ~ ? ORDER BY updated_at DESC LIMIT 5").bind(reference).all<{ title: string }>(),
    db.prepare("SELECT key FROM site_settings WHERE value ~ ? LIMIT 5").bind(reference).all<{ key: string }>(),
  ]);
  const usedBy = [...entries.results.map((row) => `«${row.title}»`), ...settings.results.map((row) => (row.key.startsWith("section:") ? "редактор страниц сайта" : row.key))];
  if (usedBy.length) {
    return Response.json({ error: `Файл используется: ${[...new Set(usedBy)].join(", ")}. Сначала замените его там.`, usedBy }, { status: 409 });
  }

  await db.batch([
    db.prepare("DELETE FROM media_assets WHERE id = ?").bind(id),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'media.delete', ?, ?)").bind(access.email, asset.objectKey, JSON.stringify({ filename: asset.filename })),
  ]);
  // The row goes first: an object left behind is only wasted space, while a row
  // pointing at a deleted object would be a broken picture in the library.
  try {
    await deleteMediaObject(asset.objectKey);
  } catch (error) {
    console.error(`media ${id}: object not deleted from storage`, { objectKey: asset.objectKey, error: error instanceof Error ? error.message : String(error) });
  }
  return Response.json({ ok: true });
}
