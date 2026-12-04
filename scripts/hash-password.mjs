#!/usr/bin/env node
/**
 * Prints a CMS_PASSWORD_HASH value for the given password.
 *
 *   node scripts/hash-password.mjs 'пароль-редактора'
 *
 * The password is never stored anywhere; only the hash goes into the
 * environment. Fields are ":"-separated because dotenv expands $NAME inside
 * .env values and would corrupt a "$"-separated hash.
 */
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const password = process.argv[2];

if (!password) {
  console.error("Использование: node scripts/hash-password.mjs '<пароль>'");
  process.exit(1);
}
if (password.length < 12) {
  console.error("Пароль короче 12 символов. Возьмите длиннее.");
  process.exit(1);
}

const cost = { N: 16384, r: 8, p: 1 };
const salt = randomBytes(16);
const derived = await scrypt(password.normalize("NFKC"), salt, 64, cost);
const b64 = (buffer) => buffer.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

console.log(`CMS_PASSWORD_HASH=scrypt:${cost.N}:${cost.r}:${cost.p}:${b64(salt)}:${b64(derived)}`);
console.log(`SESSION_SECRET=${randomBytes(48).toString("base64url")}`);
