#!/usr/bin/env node
// One-off operator tool, never shipped in the web image. QR generation is offline.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { Client } from "pg";
import QRCode from "qrcode";
import { allowedEditors, hashPassword } from "../src/site/lib/auth.ts";
import { authenticator, decryptSeed, encryptSeed, matchedStep } from "../src/site/lib/mfa.ts";

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

async function hidden(prompt) {
  const sink = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const rl = createInterface({ input: process.stdin, output: sink, terminal: true, historySize: 0 });
  process.stdout.write(prompt);
  try {
    return await rl.question("");
  } finally {
    rl.close();
    process.stdout.write("\n");
  }
}

async function check(db) {
  // Run using the same role as Next. A different connection string alone
  // doesn't prove that this is a restricted role.
  const { rows: [role] } = await db.query(`SELECT
    has_schema_privilege('public', 'CREATE') OR
    has_table_privilege('cms_editors','INSERT,DELETE') OR
    has_column_privilege('cms_editors','password_hash','UPDATE') OR
    has_column_privilege('cms_editors','totp_encrypted','UPDATE') OR
    has_table_privilege('audit_events','UPDATE,DELETE') AS dangerous`);
  if (role.dangerous) return fail("Веб-роль имеет избыточные права. Проверьте deploy/web-role.sql.");
  await db.query("UPDATE cms_editors SET last_step = 0, attempts = 0, session_hash = NULL, window_start = 0 WHERE false");
  const emails = allowedEditors();
  if (!emails.length) return console.log("CMS отключена. Список редакторов пуст.");
  if ((process.env.SESSION_SECRET?.trim().length ?? 0) < 32) return fail("Задайте SESSION_SECRET.");
  const { rows } = await db.query("SELECT email, totp_encrypted FROM cms_editors WHERE email = ANY($1::text[])", [emails]);
  if (rows.length !== new Set(emails).size) return fail("Не у всех редакторов подключена двухфакторная аутентификация. Выполните команду editor.");
  for (const row of rows) decryptSeed(row.email, row.totp_encrypted);
  console.log("Права веб-роли и ключи 2FA проверены.");
}

async function manage(db) {
  const [arg, flag, extra] = process.argv.slice(2);
  if (arg === "--check" && !flag) return check(db);
  const email = arg?.trim().toLowerCase();
  if (!email || !/^[^\s@:]+@[^\s@:]+$/.test(email) || extra || (flag && !["--reset", "--revoke"].includes(flag))) {
    return fail("Укажите email редактора и при необходимости --reset или --revoke.");
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY) return fail("Используйте доверенный интерактивный терминал без записи вывода.");
  if (flag === "--revoke") {
    const { rowCount } = await db.query("DELETE FROM cms_editors WHERE email = $1", [email]);
    if (!rowCount) return fail("Редактор не найден.");
    return console.log("Доступ отозван. Уберите адрес из CMS_ADMIN_EMAILS.");
  }
  if (!allowedEditors().includes(email)) return fail("Сначала добавьте адрес в CMS_ADMIN_EMAILS.");
  const { rows: [existing] } = await db.query("SELECT totp_encrypted FROM cms_editors WHERE email = $1", [email]);
  if (existing && !flag) return fail("Редактор уже подключён. Для замены пароля и устройства используйте --reset.");
  if (!existing && flag) return fail("Редактор не найден. Для регистрации запустите команду без --reset.");

  const otp = authenticator(email);
  const encrypted = encryptSeed(email, otp.secret);
  const password = await hidden("Новый личный пароль (минимум 16 символов) ");
  if (password.trim().length < 16 || password.length > 256) return fail("Допустимая длина пароля от 16 до 256 символов.");
  if (password !== await hidden("Повторите пароль ")) return fail("Пароли не совпадают.");
  const passwordHash = await hashPassword(password);
  console.log("Отсканируйте QR-код в приложении-аутентификаторе. Не сохраняйте снимок экрана.");
  console.log(await QRCode.toString(otp.toString(), { type: "terminal", small: true }));
  const step = matchedStep(otp, (await hidden("Код из приложения ")).trim());
  if (step === null) return fail("Код не принят. Учётная запись не изменена.");

  const result = existing
    ? await db.query(`UPDATE cms_editors SET password_hash=$2, totp_encrypted=$3, last_step=$4,
        session_hash=NULL, attempts=0, window_start=0 WHERE email=$1 AND totp_encrypted=$5`,
      [email, passwordHash, encrypted, step, existing.totp_encrypted])
    : await db.query(`INSERT INTO cms_editors (email, password_hash, totp_encrypted, last_step)
        VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [email, passwordHash, encrypted, step]);
  if (!result.rowCount) return fail("Запись изменилась параллельно. Повторите настройку.");
  console.log("Двухфакторный вход включён. Для входа дождитесь следующего кода.");
}

async function main() {
  if (!process.env.DATABASE_URL) return fail("Не задан DATABASE_URL.");
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
  try {
    await db.connect();
    await manage(db);
  } finally {
    await db.end();
  }
}

main().catch(() => fail("Не удалось выполнить операцию. Проверьте подключение, миграции, права БД и CMS_TOTP_KEY."));
