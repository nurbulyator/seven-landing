import { cookies } from "next/headers";
import { allowedEditors, createSessionToken, sessionCookieOptions, verifyPassword } from "../../../site/lib/auth";
import { clearHits, clientKey, overLimit, recordHit } from "../../../site/lib/throttle";

export const dynamic = "force-dynamic";

const SCOPE = "signin";
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: Request) {
  const key = clientKey(request);
  if (overLimit(SCOPE, key, MAX_ATTEMPTS)) {
    return Response.json({ error: "Слишком много попыток. Повторите позже." }, { status: 429 });
  }
  // Counted before the slow password check, not after it: otherwise requests
  // sent at the same moment all pass the limit while the first ones still verify.
  // A successful sign-in clears the count below.
  recordHit(SCOPE, key, WINDOW_MS);

  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Некорректный запрос" }, { status: 400 });
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  const hash = process.env.CMS_PASSWORD_HASH?.trim();
  const editors = allowedEditors();
  if (!hash || !editors.length) {
    return Response.json({ error: "Доступ редакторов не настроен" }, { status: 503 });
  }

  // Always verify so a wrong email costs the same time as a wrong password.
  const passwordOk = await verifyPassword(password, hash);
  if (!passwordOk || !editors.includes(email)) {
    return Response.json({ error: "Неверный адрес или пароль" }, { status: 401 });
  }

  clearHits(SCOPE, key);
  const session = createSessionToken(email);
  const store = await cookies();
  store.set({ ...sessionCookieOptions(session.maxAge), value: session.value });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const store = await cookies();
  store.set({ ...sessionCookieOptions(0), value: "" });
  return Response.json({ ok: true });
}
