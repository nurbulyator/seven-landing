/**
 * Telling the team about a new request from any of the sites — Kazakhstan, the
 * UAE, Czechia — so that nobody has to keep the CMS open to notice one.
 *
 * Two channels, each switched on by its own environment variables and
 * independent of the other: a Telegram chat through a bot, and email through
 * SMTP. A channel without its variables is simply off.
 *
 * The request is already stored when this runs, so a failed delivery loses
 * nothing: the request is still in the CMS. Each channel is tried a few times;
 * what still fails is reported to the caller, which records it.
 *
 * Its only static import is the shared address rule, so the formatting and the
 * retry rules can be tested on their own; `nodemailer` is loaded only when an
 * email is actually sent.
 */

// With the extension: the tests load this file directly, without a bundler.
import { isEmailAddress } from "./site-contacts.ts";

export type NewRequest = { id: number; name: string; contact: string; message: string; source: string };

export type Channel = { name: "telegram" | "email"; send: (request: NewRequest) => Promise<void> };

export type DeliveryFailure = { requestId: number; channel: Channel["name"]; attempts: number; error: string };

type Env = Readonly<Record<string, string | undefined>>;

const ATTEMPTS = 3;
/** Pause before the second and the third attempt. */
const RETRY_DELAYS_MS = [2_000, 8_000];
/** Per attempt: a channel that hangs must not hold the server's work forever. */
const TIMEOUT_MS = 10_000;
/** Telegram caps a message at 4096 characters; the header needs the rest. */
const TELEGRAM_MESSAGE_LIMIT = 3_000;

/** Where a request came from, by the `source` each form sends. */
const sourceLabels: Record<string, string> = {
  hero: "Казахстан — форма на сайте",
  "request-page": "Казахстан — страница «Направить запрос»",
  ae: "ОАЭ — форма на главной",
  "ae-request-page": "ОАЭ — страница Send a request",
  cz: "Чехия — форма на главной",
  "cz-contact-page": "Чехия — страница контактов",
  site: "Сайт",
};

export function sourceLabel(source: string) {
  // `source` comes from the visitor: «constructor» must not reach Object.prototype.
  return Object.hasOwn(sourceLabels, source) ? sourceLabels[source] : source;
}

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clip = (value: string, limit: number) => (value.length > limit ? `${value.slice(0, limit - 1)}…` : value);
const trimmed = (value: string | undefined) => value?.trim() || "";

/** A link to the CMS, where the request can be answered and its status changed. */
function cmsLink(env: Env) {
  const origin = trimmed(env.NEXT_PUBLIC_SITE_URL).replace(/\/+$/, "");
  return origin ? `${origin}/admin` : "";
}

/** The Telegram message: HTML mode, so everything the visitor typed is escaped. */
export function telegramText(request: NewRequest, env: Env = {}) {
  const link = cmsLink(env);
  return [
    `<b>Новая заявка #${request.id}</b>`,
    escapeHtml(sourceLabel(request.source)),
    "",
    `<b>Имя:</b> ${escapeHtml(request.name)}`,
    `<b>Контакт:</b> ${escapeHtml(request.contact)}`,
    "",
    escapeHtml(clip(request.message, TELEGRAM_MESSAGE_LIMIT)),
    ...(link ? ["", `<a href="${escapeHtml(link)}">Открыть в CMS</a>`] : []),
  ].join("\n");
}

/** `robot@7hills.kz` or `Seven Hills <robot@7hills.kz>` → the address itself. */
const addressOf = (value: string) => value.match(/<([^<>]+)>\s*$/)?.[1]?.trim() ?? value;

/** The email: plain text, and a reply goes straight to the visitor when they left an address. */
export function emailMessage(request: NewRequest, env: Env = {}) {
  const link = cmsLink(env);
  return {
    subject: `Новая заявка #${request.id} — ${sourceLabel(request.source)}`,
    text: [
      `Источник: ${sourceLabel(request.source)}`,
      `Имя: ${request.name}`,
      `Контакт: ${request.contact}`,
      "",
      request.message,
      ...(link ? ["", `Открыть в CMS: ${link}`] : []),
    ].join("\n"),
    replyTo: isEmailAddress(request.contact) ? request.contact : undefined,
  };
}

function telegramChannel(env: Env): Channel | null {
  const token = trimmed(env.TELEGRAM_BOT_TOKEN);
  const chatId = trimmed(env.TELEGRAM_CHAT_ID);
  if (!token || !chatId) return null;
  return {
    name: "telegram",
    async send(request) {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: telegramText(request, env), parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        // The URL carries the token, so the error names the status, never the address.
        const body = (await response.json().catch(() => ({}))) as { description?: string };
        throw new Error(`Telegram ответил ${response.status}${body.description ? `: ${body.description}` : ""}`);
      }
    },
  };
}

type Section = "ae" | "cz";

type EmailConfig = { host: string; port: number; secure: boolean; user: string; from: string; to: string[]; sectionTo: Record<Section, string[]> };

/**
 * The SMTP settings, checked. `null` when email is simply not set up; a list of
 * problems when it is set up wrongly — a channel that cannot work would spend
 * every request's retries failing, so it stays off and the problems are logged.
 */
function emailConfig(env: Env): EmailConfig | string[] | null {
  const host = trimmed(env.SMTP_HOST);
  const to = trimmed(env.REQUEST_NOTIFY_EMAIL_TO);
  const user = trimmed(env.SMTP_USER);
  const from = trimmed(env.REQUEST_NOTIFY_EMAIL_FROM) || user;
  // Neither the server nor the recipients: email is simply not set up.
  if (!host || !to) return null;

  const problems: string[] = [];
  if (!from) problems.push("нет отправителя — задайте REQUEST_NOTIFY_EMAIL_FROM (или SMTP_USER, если логин — адрес почты)");
  const rawPort = trimmed(env.SMTP_PORT);
  const port = rawPort ? Number(rawPort) : 587;
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push(`SMTP_PORT «${rawPort}» — не номер порта`);
  const rawSecure = trimmed(env.SMTP_SECURE).toLowerCase();
  if (rawSecure && rawSecure !== "true" && rawSecure !== "false") problems.push(`SMTP_SECURE «${env.SMTP_SECURE}» — ожидается true или false`);
  // Without REQUEST_NOTIFY_EMAIL_FROM the login is the sender, which only works
  // when the login is an address (it is not for API-key logins).
  if (from && !isEmailAddress(addressOf(from))) problems.push(`отправитель «${from}» — не адрес почты; задайте REQUEST_NOTIFY_EMAIL_FROM`);
  const recipients = (name: string) => {
    const list = trimmed(env[name]).split(",").map((item) => item.trim()).filter(Boolean);
    const bad = list.filter((item) => !isEmailAddress(addressOf(item)));
    if (bad.length) problems.push(`${name}: неверные адреса ${bad.join(", ")}`);
    return list;
  };
  const main = recipients("REQUEST_NOTIFY_EMAIL_TO");
  if (!main.length) problems.push("REQUEST_NOTIFY_EMAIL_TO: неверные адреса (пусто)");
  const sectionTo = { ae: recipients("REQUEST_NOTIFY_EMAIL_TO_AE"), cz: recipients("REQUEST_NOTIFY_EMAIL_TO_CZ") };
  if (problems.length) return problems;

  return {
    host,
    port,
    // Port 465 speaks TLS from the first byte; 587 upgrades with STARTTLS.
    secure: rawSecure ? rawSecure === "true" : port === 465,
    user,
    from,
    to: main,
    sectionTo,
  };
}

/** Who gets a request: the country site's own addresses when it has them, the main ones otherwise. */
export function emailRecipients(source: string, env: Env = process.env): string[] {
  const config = emailConfig(env);
  if (!config || Array.isArray(config)) return [];
  const section = source.match(/^(ae|cz)(?:-|$)/)?.[1] as Section | undefined;
  return section && config.sectionTo[section].length ? config.sectionTo[section] : config.to;
}

/** What is wrong with the notification settings, for the server log; empty when nothing is. */
export function configurationProblems(env: Env = process.env): string[] {
  const email = emailConfig(env);
  const problems = Array.isArray(email) ? email.map((problem) => `почта: ${problem}`) : [];
  if (Boolean(trimmed(env.TELEGRAM_BOT_TOKEN)) !== Boolean(trimmed(env.TELEGRAM_CHAT_ID))) {
    problems.push("telegram: нужны оба значения — TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID");
  }
  return problems;
}

function emailChannel(env: Env): Channel | null {
  const config = emailConfig(env);
  if (!config || Array.isArray(config)) return null;
  return {
    name: "email",
    async send(request) {
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: config.user ? { user: config.user, pass: env.SMTP_PASSWORD ?? "" } : undefined,
        connectionTimeout: TIMEOUT_MS,
        greetingTimeout: TIMEOUT_MS,
        socketTimeout: TIMEOUT_MS,
      });
      const message = emailMessage(request, env);
      await transport.sendMail({ from: config.from, to: emailRecipients(request.source, env), subject: message.subject, text: message.text, replyTo: message.replyTo });
    },
  };
}

/** The channels this deployment has configured; none is a valid setup. */
export function configuredChannels(env: Env = process.env): Channel[] {
  return [telegramChannel(env), emailChannel(env)].filter((channel): channel is Channel => channel !== null);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** One channel, a few attempts; the result says how it ended. */
export async function deliver(channel: Channel, request: NewRequest, wait: (ms: number) => Promise<void> = sleep) {
  let lastError = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      await channel.send(request);
      return { ok: true as const, attempts: attempt };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < ATTEMPTS) await wait(RETRY_DELAYS_MS[attempt - 1] ?? 0);
    }
  }
  return { ok: false as const, attempts: ATTEMPTS, error: lastError };
}

/** Misconfiguration is reported once per server process, not on every request. */
let configurationReported = false;

/**
 * Sends the request to every configured channel at once. A channel that still
 * fails after its attempts is logged — by id and channel, never with the
 * visitor's name or contact — and handed to `onFailure` to be recorded.
 */
export async function notifyNewRequest(
  request: NewRequest,
  onFailure: (failure: DeliveryFailure) => Promise<void>,
  { channels = configuredChannels(), wait = sleep }: { channels?: Channel[]; wait?: (ms: number) => Promise<void> } = {},
) {
  if (!configurationReported) {
    configurationReported = true;
    const problems = configurationProblems();
    if (problems.length) console.error("[requests] уведомления настроены с ошибками, канал выключен", problems);
  }
  await Promise.all(channels.map(async (channel) => {
    const result = await deliver(channel, request, wait);
    if (result.ok) return;
    const failure: DeliveryFailure = { requestId: request.id, channel: channel.name, attempts: result.attempts, error: result.error };
    console.error("[requests] уведомление о заявке не доставлено", failure);
    await onFailure(failure);
  }));
}
