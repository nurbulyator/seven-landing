import { after } from "next/server";
import { cmsDb } from "../../../site/cms-store";
import { notifyNewRequest, type DeliveryFailure } from "../../../site/lib/request-notifications";
import { clientKey, overLimit, recordHit } from "../../../site/lib/throttle";

export const dynamic = "force-dynamic";

// An unauthenticated endpoint that writes a row per call is the obvious thing
// to flood once the site is on a real domain. A visitor sends one form; six in
// ten minutes is already generous for retries and typos.
const SCOPE = "requests";
const MAX_REQUESTS = 6;
const WINDOW_MS = 10 * 60 * 1000;

/**
 * A delivery that failed after its retries goes to the audit log, so the
 * failure can be found later even when the server logs are gone. Recording it
 * must not throw: the visitor's request is long since answered.
 */
async function recordFailure(failure: DeliveryFailure) {
  try {
    const db = await cmsDb();
    await db
      .prepare("INSERT INTO audit_events (action, target, details) VALUES ('request.notify_failed', ?, ?)")
      .bind(`form_requests:${failure.requestId}`, JSON.stringify({ channel: failure.channel, attempts: failure.attempts, error: failure.error }))
      .run();
  } catch (error) {
    console.error("[requests] не удалось записать сбой уведомления в журнал", { requestId: failure.requestId, error: error instanceof Error ? error.message : String(error) });
  }
}

function clean(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function POST(request: Request) {
  // JSON only. A plain-text or form body is what another site can send from a
  // visitor's browser without asking first; requiring JSON makes the browser
  // check with this server, which other origins then fail. Every form here sends JSON.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return Response.json({ error: "Некорректный запрос" }, { status: 415 });
  }
  const key = clientKey(request);
  if (overLimit(SCOPE, key, MAX_REQUESTS)) {
    return Response.json({ error: "Слишком много заявок. Повторите позже." }, { status: 429 });
  }
  recordHit(SCOPE, key, WINDOW_MS);

  let input: Record<string, unknown>;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: "Некорректный запрос" }, { status: 400 });
    }
    input = body as Record<string, unknown>;
  } catch { return Response.json({ error: "Некорректный запрос" }, { status: 400 }); }
  const name = clean(input.name, 160);
  const contact = clean(input.contact, 240);
  const message = clean(input.message, 4000);
  const source = clean(input.source, 80) || "site";
  if (!name || !contact || !message) return Response.json({ error: "Заполните все поля формы" }, { status: 400 });
  try {
    const db = await cmsDb();
    const row = await db
      .prepare("INSERT INTO form_requests (name, contact, message, source) VALUES (?, ?, ?, ?) RETURNING id")
      .bind(name, contact, message, source)
      .first<{ id: number }>();
    // After the response: the visitor does not wait for Telegram or the mail
    // server, and a slow or failing channel cannot fail a stored request.
    if (row) after(() => notifyNewRequest({ id: Number(row.id), name, contact, message, source }, recordFailure));
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Сервис заявок временно недоступен" }, { status: 503 });
  }
}
