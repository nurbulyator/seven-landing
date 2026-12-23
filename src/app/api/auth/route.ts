import { cookies } from "next/headers";
import { cmsDb } from "../../../site/cms-store";
import { allowedEditors, createSessionToken, readSessionToken, SESSION_COOKIE, sessionCookieOptions, sessionHash, verifyPassword } from "../../../site/lib/auth";
import { authenticator, decryptSeed, matchedStep } from "../../../site/lib/mfa";
import { readForm, rejectForeignWrite } from "../../../site/lib/request-security";
import { clearHits, clientKey, overLimit, recordHit } from "../../../site/lib/throttle";

export const dynamic = "force-dynamic";

const SCOPE = "signin";
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;
// Run scrypt even for unknown addresses. This value can never grant access.
const dummyHash = `scrypt:32768:8:3:${"A".repeat(22)}:${"A".repeat(86)}`;

const denied = () => Response.json({ error: "Проверьте почту, пароль и новый код из приложения." }, { status: 401 });
const unavailable = () => Response.json({ error: "Сервис входа временно недоступен" }, { status: 503 });

export async function POST(request: Request) {
  const rejected = rejectForeignWrite(request);
  if (rejected) return rejected;
  const key = clientKey(request);
  if (overLimit(SCOPE, key, MAX_ATTEMPTS)) {
    return Response.json({ error: "Слишком много попыток. Повторите позже." }, { status: 429 });
  }
  recordHit(SCOPE, key, WINDOW_MS);

  const form = await readForm(request, 8192);
  if (form instanceof Response) return form;
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const code = String(form.get("code") ?? "").trim();
  if (!email || !password || !/^\d{6}$/.test(code)) return denied();

  try {
    const db = await cmsDb();
    const editor = await db.prepare("SELECT password_hash, totp_encrypted FROM cms_editors WHERE email = ?")
      .bind(email).first<{ password_hash: string; totp_encrypted: string }>();
    const passwordOk = await verifyPassword(password, editor?.password_hash ?? dummyHash);
    if (!editor || !passwordOk || !allowedEditors().includes(email)) return denied();

    // A database-backed limit prevents guessing the second factor across workers
    // or addresses. Only a correct password can spend this account's attempts.
    const now = Math.floor(Date.now() / 1000);
    const cutoff = now - WINDOW_MS / 1000;
    const attempt = await db.prepare(`UPDATE cms_editors SET
        attempts = CASE WHEN window_start <= ? THEN 1 ELSE attempts + 1 END,
        window_start = CASE WHEN window_start <= ? THEN ? ELSE window_start END
      WHERE email = ? AND (window_start <= ? OR attempts < ?) RETURNING attempts`)
      .bind(cutoff, cutoff, now, email, cutoff, MAX_ATTEMPTS).first();
    if (!attempt) return denied();

    const otp = authenticator(email, decryptSeed(email, editor.totp_encrypted));
    const step = matchedStep(otp, code);
    if (step === null) return denied();

    // Exactly one concurrent request can consume a given code. Resetting the
    // account while a login is in flight also prevents issuing that session.
    const session = createSessionToken(email);
    const accepted = await db.prepare(`WITH accepted AS (UPDATE cms_editors
      SET last_step = ?, session_hash = ?, attempts = 0, window_start = 0
      WHERE email = ? AND last_step < ? AND totp_encrypted = ? AND password_hash = ? RETURNING email)
      INSERT INTO audit_events (actor_email, action, target)
      SELECT email, 'auth.login', 'cms' FROM accepted RETURNING id`)
      .bind(step, sessionHash(session.value), email, step, editor.totp_encrypted, editor.password_hash).first();
    if (!accepted) return denied();
    clearHits(SCOPE, key);
    const store = await cookies();
    store.set({ ...sessionCookieOptions(session.maxAge), value: session.value });
    return Response.json({ ok: true });
  } catch {
    return unavailable();
  }
}

export async function DELETE(request: Request) {
  const rejected = rejectForeignWrite(request);
  if (rejected) return rejected;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = readSessionToken(token);
  if (session && token) {
    try {
      const db = await cmsDb();
      await db.prepare(`WITH ended AS (
          UPDATE cms_editors SET session_hash = NULL WHERE email = ? AND session_hash = ? RETURNING email)
        INSERT INTO audit_events (actor_email, action, target)
        SELECT email, 'auth.logout', 'cms' FROM ended`)
        .bind(session.email, sessionHash(token)).run();
    } catch {
      return unavailable();
    }
  }
  store.set({ ...sessionCookieOptions(0), value: "" });
  return Response.json({ ok: true });
}
