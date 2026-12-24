import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { configurationProblems, configuredChannels, deliver, emailMessage, emailRecipients, notifyNewRequest, sourceLabel, telegramText } from "../src/site/lib/request-notifications.ts";
import { hasContact } from "../src/site/lib/site-contacts.ts";

const request = { id: 42, name: "Айгерим <b>", contact: "client@example.kz", message: "Нужна интеграция 1С & CRM", source: "ae" };
const noWait = async () => {};

test("a channel is on only when its variables are set, each on its own", () => {
  assert.deepEqual(configuredChannels({}).map((channel) => channel.name), []);
  assert.deepEqual(configuredChannels({ TELEGRAM_BOT_TOKEN: "t" }).map((channel) => channel.name), [], "a token without a chat goes nowhere");
  assert.deepEqual(configuredChannels({ TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "-100" }).map((channel) => channel.name), ["telegram"]);
  assert.deepEqual(configuredChannels({ SMTP_HOST: "smtp.example.kz", SMTP_USER: "robot@example.kz", REQUEST_NOTIFY_EMAIL_TO: "sales@example.kz" }).map((channel) => channel.name), ["email"]);
  assert.deepEqual(configuredChannels({ SMTP_HOST: "smtp.example.kz", REQUEST_NOTIFY_EMAIL_TO: "sales@example.kz" }).map((channel) => channel.name), [], "email needs a sender");
  assert.deepEqual(
    configuredChannels({ TELEGRAM_BOT_TOKEN: "t", TELEGRAM_CHAT_ID: "1", SMTP_HOST: "h", REQUEST_NOTIFY_EMAIL_FROM: "a@b.kz", REQUEST_NOTIFY_EMAIL_TO: "c@d.kz" }).map((channel) => channel.name),
    ["telegram", "email"],
  );
});

test("the Telegram message escapes what the visitor typed", () => {
  const text = telegramText(request, { NEXT_PUBLIC_SITE_URL: "https://sevenhills.kz/" });
  assert.match(text, /<b>Новая заявка #42<\/b>/);
  assert.match(text, /ОАЭ — форма на главной/);
  assert.match(text, /Айгерим &lt;b&gt;/);
  assert.match(text, /1С &amp; CRM/);
  assert.match(text, /<a href="https:\/\/sevenhills\.kz\/admin">Открыть в CMS<\/a>/);
  // Telegram refuses anything over 4096 characters.
  assert.ok(telegramText({ ...request, message: "я".repeat(5000) }).length < 4096);
});

test("the email answers the visitor directly, and only a plain address", () => {
  const message = emailMessage(request);
  assert.equal(message.subject, "Новая заявка #42 — ОАЭ — форма на главной");
  assert.equal(message.replyTo, "client@example.kz");
  assert.match(message.text, /Контакт: client@example\.kz/);
  assert.equal(emailMessage({ ...request, contact: "+7 701 000 00 00" }).replyTo, undefined);
  assert.equal(emailMessage({ ...request, contact: "a@b.kz\nBcc: x@y.kz" }).replyTo, undefined);
  assert.equal(sourceLabel("unknown-form"), "unknown-form");
});

test("a channel is retried, and a lasting failure is reported without personal data", async () => {
  let calls = 0;
  const flaky = { name: "telegram", send: async () => { calls += 1; if (calls < 3) throw new Error("timeout"); } };
  assert.deepEqual(await deliver(flaky, request, noWait), { ok: true, attempts: 3 });

  const down = { name: "email", send: async () => { throw new Error("ECONNREFUSED"); } };
  assert.deepEqual(await deliver(down, request, noWait), { ok: false, attempts: 3, error: "ECONNREFUSED" });

  // One channel failing does not stop the other.
  const sent = [];
  const failures = [];
  const working = { name: "telegram", send: async (item) => { sent.push(item.id); } };
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);
  try {
    const down = { name: "email", send: async () => { throw new Error("535 auth failed"); } };
    await notifyNewRequest(request, async (failure) => { failures.push(failure); }, { channels: [working, down], wait: noWait });
  } finally {
    console.error = originalError;
  }
  assert.deepEqual(sent, [42]);
  assert.deepEqual(failures, [{ requestId: 42, channel: "email", attempts: 3, error: "535 auth failed" }]);
  assert.ok(!JSON.stringify(logged).includes("client@example.kz"), "the log must not carry the visitor's contact");
  assert.ok(!JSON.stringify(logged).includes("Айгерим"), "the log must not carry the visitor's name");
});

test("the chosen product reaches both channels, and its absence leaves no empty line", () => {
  const withProduct = { ...request, source: "home", product: "Smart Batyr <Endpoint>" };
  assert.match(telegramText(withProduct), /Smart Batyr &lt;Endpoint&gt;/);
  assert.match(telegramText(withProduct), /Казахстан — форма на главной/);
  const env = { SMTP_HOST: "h", REQUEST_NOTIFY_EMAIL_FROM: "a@b.kz", REQUEST_NOTIFY_EMAIL_TO: "c@d.kz" };
  const mail = emailMessage(withProduct, env);
  assert.match(mail.subject, /Smart Batyr/);
  assert.match(mail.text, /Smart Batyr <Endpoint>/);
  assert.doesNotMatch(telegramText(request), /Продукт/);
  assert.equal(sourceLabel("home"), "Казахстан — форма на главной");
});

test("a contact is a phone or an email, whatever is written around it", () => {
  for (const value of ["+7 700 000 00 00", "8(7172)573573", "name@company.kz", "Айгерим, name@company.kz"]) assert.ok(hasContact(value), value);
  for (const value of ["", "позвоните мне", "12345", "name@company"]) assert.equal(hasContact(value), false, value);
});

test("the server names the product itself: the address is the visitor's text", async () => {
  const route = await readFile(new URL("../src/app/api/requests/route.ts", import.meta.url), "utf8");
  assert.match(route, /productTitle\(/);
  assert.match(route, /kzSources\.includes/);
});

test("the request endpoint notifies after answering, from the stored id", async () => {
  const route = await readFile(new URL("../src/app/api/requests/route.ts", import.meta.url), "utf8");
  assert.match(route, /import \{ after \} from "next\/server"/);
  assert.match(route, /RETURNING id/);
  assert.match(route, /after\(\(\) => notifyNewRequest\(/);
  assert.match(route, /'request\.notify_failed'/);
  const env = await readFile(new URL("../.env.example", import.meta.url), "utf8");
  for (const name of ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "REQUEST_NOTIFY_EMAIL_FROM", "REQUEST_NOTIFY_EMAIL_TO"]) {
    assert.match(env, new RegExp(`^${name}=`, "m"), `.env.example does not document ${name}`);
  }
});

test("a wrongly configured email channel stays off and says why", () => {
  const base = { SMTP_HOST: "smtp.example.kz", REQUEST_NOTIFY_EMAIL_FROM: "Seven Hills <robot@example.kz>", REQUEST_NOTIFY_EMAIL_TO: "sales@example.kz, ceo@example.kz" };
  assert.deepEqual(configuredChannels(base).map((channel) => channel.name), ["email"], "a display name around the sender is fine");
  assert.deepEqual(configurationProblems(base), []);
  // Case and stray spaces in SMTP_SECURE are fine; nonsense is not.
  assert.deepEqual(configurationProblems({ ...base, SMTP_SECURE: " TRUE " }), []);
  for (const broken of [{ SMTP_SECURE: "yes" }, { SMTP_PORT: "smtp" }, { SMTP_PORT: "70000" }, { REQUEST_NOTIFY_EMAIL_FROM: "", SMTP_USER: "apikey" }, { REQUEST_NOTIFY_EMAIL_TO: "sales@example.kz, кому-то" }]) {
    const env = { ...base, ...broken };
    assert.deepEqual(configuredChannels(env), [], `${JSON.stringify(broken)} must keep email off`);
    assert.equal(configurationProblems(env).length, 1, `${JSON.stringify(broken)} must be reported`);
  }
  assert.deepEqual(configurationProblems({ TELEGRAM_BOT_TOKEN: "t" }), ["telegram: нужны оба значения — TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID"]);
  // A relay without a sender is set up wrongly, not «not set up».
  const noSender = configurationProblems({ SMTP_HOST: "relay", REQUEST_NOTIFY_EMAIL_TO: "team@example.kz" });
  assert.equal(noSender.length, 1);
  assert.match(noSender[0], /нет отправителя/);
});

test("a source the visitor sends cannot reach the object prototype", () => {
  for (const source of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
    assert.equal(sourceLabel(source), source);
    assert.match(telegramText({ ...request, source }), new RegExp(source));
  }
});

test("a country site's requests go to its own address, or to the main one", () => {
  const env = { SMTP_HOST: "h", REQUEST_NOTIFY_EMAIL_FROM: "a@b.kz", REQUEST_NOTIFY_EMAIL_TO: "main@example.kz", REQUEST_NOTIFY_EMAIL_TO_CZ: "cz@example.cz" };
  for (const source of ["cz", "cz-contact-page"]) assert.deepEqual(emailRecipients(source, env), ["cz@example.cz"], source);
  for (const source of ["ae", "ae-request-page", "home", "request-page", "czech", "constructor"]) assert.deepEqual(emailRecipients(source, env), ["main@example.kz"], source);
  assert.equal(configurationProblems({ ...env, REQUEST_NOTIFY_EMAIL_TO_CZ: "кому-то" }).length, 1);
});
