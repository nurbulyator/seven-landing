import { readEditorJson } from "../../../../site/lib/request-security";
import { getCmsAccess } from "../../../../site/cms-access";
import { cmsDb } from "../../../../site/cms-store";

export const dynamic = "force-dynamic";


const STATUSES = ["new", "in_progress", "done", "archived"] as const;
const PAGE_MAX = 200;

/**
 * The inbox, a page at a time, newest or oldest first, optionally narrowed by
 * status and by a search over the name, contact, message, source and product (or the
 * number). The cursor is the last id of the page before, so a request that
 * arrives meanwhile does not shift the next page. Without parameters it is the
 * latest 100, as it always was.
 */
export async function GET(request?: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const params = request ? new URL(request.url).searchParams : new URLSearchParams();
  const requested = Number(params.get("limit"));
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, PAGE_MAX) : 100;
  const oldest = params.get("order") === "asc";
  const cursor = Number(params.get("cursor"));
  const status = (STATUSES as readonly string[]).includes(params.get("status") ?? "") ? params.get("status") : null;
  const query = (params.get("q") ?? "").trim().slice(0, 120);

  // The search narrows both the page and the counts; the status and the cursor only the page.
  const search: string[] = [];
  const searchValues: unknown[] = [];
  if (query) {
    // The text is matched literally: % and _ are not wildcards here.
    const pattern = `%${query.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
    const number = /^#?\d{1,9}$/.test(query) ? Number(query.replace("#", "")) : null;
    search.push(`(name ILIKE ? OR contact ILIKE ? OR message ILIKE ? OR source ILIKE ? OR product ILIKE ?${number ? " OR id = ?" : ""})`);
    searchValues.push(pattern, pattern, pattern, pattern, pattern, ...(number ? [number] : []));
  }
  const where = [...search];
  const values = [...searchValues];
  if (status) { where.push("status = ?"); values.push(status); }
  if (Number.isInteger(cursor) && cursor > 0) { where.push(oldest ? "id > ?" : "id < ?"); values.push(cursor); }
  const clause = (parts: string[]) => (parts.length ? ` WHERE ${parts.join(" AND ")}` : "");

  const db = await cmsDb();
  const [page, totals] = await Promise.all([
    // One more than the page, to know whether another page follows.
    db.prepare(`SELECT id, name, contact, message, source, product, status, created_at AS "createdAt" FROM form_requests${clause(where)} ORDER BY id ${oldest ? "ASC" : "DESC"} LIMIT ?`).bind(...values, limit + 1).all<{ id: number }>(),
    db.prepare(`SELECT status, COUNT(*)::int AS count FROM form_requests${clause(search)} GROUP BY status`).bind(...searchValues).all<{ status: string; count: number }>(),
  ]);
  const requests = page.results.slice(0, limit);
  const counts: Record<string, number> = { all: 0 };
  for (const row of totals.results) { counts[row.status] = row.count; counts.all += row.count; }
  return Response.json({ requests, counts, hasMore: page.results.length > limit, nextCursor: requests.at(-1)?.id ?? null });
}

export async function PATCH(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const input = await readEditorJson(request);
  if (input instanceof Response) return input;
  const id = Number(input.id);
  const status = typeof input.status === "string" ? input.status : "";
  if (!Number.isInteger(id) || id < 1 || !["new", "in_progress", "done", "archived"].includes(status)) return Response.json({ error: "Некорректный статус" }, { status: 400 });
  const db = await cmsDb();
  const existing = await db.prepare("SELECT id FROM form_requests WHERE id = ? LIMIT 1").bind(id).first();
  if (!existing) return Response.json({ error: "Заявка не найдена" }, { status: 404 });
  await db.batch([
    db.prepare("UPDATE form_requests SET status = ? WHERE id = ?").bind(status, id),
    db.prepare("INSERT INTO audit_events (actor_email, action, target, details) VALUES (?, 'request.status', ?, ?)").bind(access.email, `request/${id}`, JSON.stringify({ status })),
  ]);
  return Response.json({ ok: true });
}
