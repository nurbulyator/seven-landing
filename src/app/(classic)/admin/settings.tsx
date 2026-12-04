"use client";

import { AlertTriangle, CheckCircle2, Code2, ExternalLink, Globe, Languages, MinusCircle, Phone, PlugZap, Search, Settings2, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { localeRegistry } from "../../../site/components/section/locale";
import { defaultContacts, isEmailAddress, isPhoneNumber, isPrivacyUrl } from "../../../site/lib/site-contacts";
import { api, errorText } from "./api";
import { plural, type CmsSite, type Integrations } from "./types";
import { Card, EmptyState, Field, Skeleton, StatusBadge, useToast } from "./ui";
import { withBasePath } from "../../../site/site-origin";

/** The settings an editor changes here; everything else in the table is technical. */
export const editableSettings = { contact_email: defaultContacts.email, contact_phone: defaultContacts.phone, support_email: defaultContacts.supportEmail, address: defaultContacts.address, privacy_url: defaultContacts.privacyUrl };
type EditableKey = keyof typeof editableSettings;
type Values = Record<EditableKey, string>;

export type SettingsTab = "general" | "contacts" | "seo" | "integrations" | "localization" | "developer";
export const settingsTabs: readonly { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: "general", label: "Общие", icon: Settings2 },
  { id: "contacts", label: "Контакты", icon: Phone },
  { id: "seo", label: "SEO", icon: Search },
  { id: "integrations", label: "Интеграции", icon: PlugZap },
  { id: "localization", label: "Локализация", icon: Languages },
  { id: "developer", label: "Для разработчиков", icon: Code2 },
];
export const isSettingsTab = (value: string): value is SettingsTab => settingsTabs.some((tab) => tab.id === value);

/** The same rules the server applies, so a mistake shows at the field. */
function problems(values: Values): Partial<Record<EditableKey, string>> {
  const result: Partial<Record<EditableKey, string>> = {};
  if (!isEmailAddress(values.contact_email.trim())) result.contact_email = "Неверный адрес почты";
  if (!isEmailAddress(values.support_email.trim())) result.support_email = "Неверный адрес почты";
  if (!isPhoneNumber(values.contact_phone.trim())) result.contact_phone = "Цифры, пробелы, скобки, дефисы и + в начале; от 7 до 15 цифр";
  if (!values.address.trim()) result.address = "Адрес не может быть пустым";
  if (!isPrivacyUrl(values.privacy_url.trim())) result.privacy_url = "Страница сайта, например /privacy, или адрес https://";
  return result;
}

const valuesOf = (settings: Record<string, string>): Values => Object.fromEntries(Object.entries(editableSettings).map(([key, fallback]) => [key, settings[key] ?? fallback])) as Values;

function Status({ ok, partial = false, children }: { ok: boolean; partial?: boolean; children: string }) {
  const Icon = ok ? CheckCircle2 : partial ? AlertTriangle : MinusCircle;
  return <StatusBadge tone={ok ? "success" : partial ? "warning" : "neutral"}><Icon size={13} strokeWidth={2.25} aria-hidden="true" />{children}</StatusBadge>;
}

function Integration({ title, text, status, env }: { title: string; text: string; status: React.ReactNode; env: string }) {
  return (
    <article className="cms-integration">
      <div><b>{title}</b>{status}</div>
      <p>{text}</p>
      <small>Переменные окружения: <code>{env}</code></small>
    </article>
  );
}

/** A stored technical value, pretty-printed when it is JSON and flagged when it is not. */
function TechnicalValue({ name, value }: { name: string; value: string }) {
  // The page editors keep JSON; anything else is a plain value, such as an old `site_name`.
  const json = name.startsWith("section:");
  const parsed = useMemo(() => {
    if (!json) return { ok: true as const, text: value };
    try { return { ok: true as const, text: JSON.stringify(JSON.parse(value), null, 2) }; }
    catch (error) { return { ok: false as const, text: value, error: error instanceof Error ? error.message : "не читается" }; }
  }, [json, value]);
  const size = new Blob([value]).size;
  return (
    <details className="cms-json">
      <summary><code>{name}</code><span className="cms-muted">{size >= 1024 ? `${(size / 1024).toFixed(1).replace(".", ",")} КБ` : `${size} Б`}</span>{!json ? <StatusBadge tone="neutral">Текст · не используется сайтом</StatusBadge> : parsed.ok ? <StatusBadge tone="success">JSON корректен</StatusBadge> : <StatusBadge tone="danger">Ошибка JSON</StatusBadge>}</summary>
      {!parsed.ok && <p className="cms-field__error">Не разбирается как JSON: {parsed.error}</p>}
      <pre tabIndex={0}>{parsed.text}</pre>
    </details>
  );
}

export function SettingsView({ settings, integrations, state, onSaved, tab, onTab, sites, onRetry }: {
  settings: Record<string, string>;
  integrations: Integrations | null;
  state: "loading" | "ready" | "error";
  onSaved: (values: Record<string, string>) => void;
  tab: SettingsTab;
  onTab: (tab: SettingsTab) => void;
  sites: readonly CmsSite[];
  onRetry: () => void;
}) {
  const toast = useToast();
  const stored = useMemo(() => valuesOf(settings), [settings]);
  const [values, setValues] = useState(stored);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  // The form follows the stored values until the editor types; a reload after a save brings them in.
  useEffect(() => { setValues(stored); }, [stored]);
  const dirty = (Object.keys(stored) as EditableKey[]).some((key) => stored[key] !== values[key]);
  const errors = submitted ? problems(values) : {};
  const technical = Object.entries(settings).filter(([key]) => !(key in editableSettings)).sort(([a], [b]) => a.localeCompare(b));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (key: EditableKey, value: string) => { setValues((current) => ({ ...current, [key]: value })); setServerError(""); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const found = problems(values);
    // Only a changed contact has to pass: an old stored value must not block the rest, as on the server.
    const blocking = (Object.keys(found) as EditableKey[]).filter((key) => values[key] !== stored[key]);
    if (blocking.length) {
      // Show the first wrong field where it is.
      const where: SettingsTab = blocking[0] === "privacy_url" ? "general" : "contacts";
      if (tab !== where) onTab(where);
      return;
    }
    setSaving(true);
    try {
      const payload = Object.fromEntries((Object.keys(values) as EditableKey[]).map((key) => [key, values[key].trim()]));
      await api("/api/admin/settings", { method: "PUT", json: payload }, "Не удалось сохранить настройки");
      onSaved(payload);
      setSubmitted(false);
      toast("Настройки сохранены и уже на сайте");
    } catch (error) {
      setServerError(errorText(error, "Не удалось сохранить настройки"));
      toast(errorText(error, "Не удалось сохранить настройки"), "error");
    } finally { setSaving(false); }
  };
  const input = (key: EditableKey, label: string, hint: string, type = "text") => (
    <Field label={label} hint={hint} error={errors[key] && values[key] !== stored[key] ? errors[key] : undefined} htmlFor={`setting-${key}`}>
      <input id={`setting-${key}`} type={type} value={values[key]} onChange={(event) => set(key, event.target.value)} aria-invalid={Boolean(errors[key] && values[key] !== stored[key])} autoComplete="off" />
    </Field>
  );
  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = settingsTabs.findIndex((item) => item.id === tab);
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = settingsTabs[(index + step + settingsTabs.length) % settingsTabs.length];
    onTab(next.id);
    document.getElementById(`settings-tab-${next.id}`)?.focus();
  };
  const formTab = tab === "general" || tab === "contacts";
  const origin = integrations?.siteUrl || "";

  return (
    <div className="cms-settings">
      <div className="cms-tabs" role="tablist" aria-label="Разделы настроек" aria-orientation="vertical" onKeyDown={onTabKey}>
        {settingsTabs.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} id={`settings-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls="settings-panel" tabIndex={tab === item.id ? 0 : -1} className={tab === item.id ? "active" : ""} onClick={() => onTab(item.id)}>
              <Icon size={17} strokeWidth={1.9} aria-hidden="true" />{item.label}
              {item.id === "developer" && technical.length > 0 && <small>{technical.length}</small>}
            </button>
          );
        })}
      </div>

      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${tab}`} className="cms-settings__panel">
        {state === "loading" ? <Card><Skeleton height={44} radius={10} /><Skeleton height={44} radius={10} /><Skeleton height={44} radius={10} /></Card>
          : state === "error" ? <Card><EmptyState icon={AlertTriangle} title="Настройки недоступны" action={<button type="button" className="btn btn--small" onClick={onRetry}>Повторить</button>}>Не удалось прочитать настройки из базы. Форма не показывается, чтобы не записать значения по умолчанию поверх настоящих.</EmptyState></Card>
            : formTab ? (
              <form onSubmit={(event) => void save(event)} noValidate>
                <Card
                  title={tab === "general" ? "Общие параметры" : "Контакты компании"}
                  description={tab === "general" ? "Параметры, общие для страниц казахстанского сайта." : "Выводятся на всех страницах казахстанского сайта — в подвале, «Контактах», «Поддержке», «Карьере» — сразу после сохранения."}
                >
                  <div className="cms-form-grid">
                    {tab === "general" ? <>
                      <Field label="Ссылка на политику конфиденциальности" hint="Куда ведут ссылки в подвале главной и в формах заявки. Страница сайта (/privacy) или документ по адресу https://" error={errors.privacy_url && values.privacy_url !== stored.privacy_url ? errors.privacy_url : undefined} htmlFor="setting-privacy_url" wide>
                        <input id="setting-privacy_url" value={values.privacy_url} onChange={(event) => set("privacy_url", event.target.value)} aria-invalid={Boolean(errors.privacy_url && values.privacy_url !== stored.privacy_url)} autoComplete="off" spellCheck={false} />
                      </Field>
                    </> : <>
                      {input("contact_email", "Основной email", "Для заявок и связи", "email")}
                      {input("contact_phone", "Основной телефон", "Так, как он будет напечатан на сайте", "tel")}
                      {input("support_email", "Email поддержки", "Страница «Поддержка»", "email")}
                      <Field label="Адрес" hint="Офис, как его печатает сайт" error={errors.address && values.address !== stored.address ? errors.address : undefined} htmlFor="setting-address" wide>
                        <textarea id="setting-address" rows={2} value={values.address} onChange={(event) => set("address", event.target.value)} />
                      </Field>
                    </>}
                  </div>
                </Card>
                <div className="cms-sticky-actions">
                  {serverError ? <p className="cms-form-error" role="alert">{serverError}</p> : <span className="cms-muted">{dirty ? "Есть несохранённые изменения" : "Все изменения сохранены"}</span>}
                  <button type="button" className="btn" disabled={!dirty || saving} onClick={() => { setValues(stored); setSubmitted(false); setServerError(""); }}>Отменить</button>
                  <button type="submit" className="btn btn--lime" disabled={!dirty || saving}>{saving ? "Сохраняем…" : "Сохранить настройки"}</button>
                </div>
              </form>
            ) : tab === "seo" ? (
              <Card title="Поисковая оптимизация" description="Что CMS делает для поисковиков сама. Отдельных SEO-полей в модели данных нет.">
                <dl className="cms-meta-list cms-meta-list--rows">
                  <div><dt>Домен сайта</dt><dd>{origin ? <code>{origin}</code> : <StatusBadge tone="warning">NEXT_PUBLIC_SITE_URL не задан</StatusBadge>}</dd></div>
                  <div><dt>Сайт ОАЭ</dt><dd>{integrations?.sectionUrls.ae ? <code>{integrations.sectionUrls.ae}</code> : <>Свой домен не задан — открывается по <code>/ae</code> этого домена</>}</dd></div>
                  <div><dt>Сайт Чехии</dt><dd>{integrations?.sectionUrls.cz ? <code>{integrations.sectionUrls.cz}</code> : <>Свой домен не задан — открывается по <code>/cz</code> этого домена</>}</dd></div>
                  <div><dt>Карта сайта</dt><dd><a className="cms-link" href={withBasePath("/sitemap.xml")} target="_blank" rel="noopener noreferrer">/sitemap.xml <ExternalLink size={13} strokeWidth={2} /></a> — опубликованные материалы попадают сюда автоматически</dd></div>
                  <div><dt>robots.txt</dt><dd><a className="cms-link" href={withBasePath("/robots.txt")} target="_blank" rel="noopener noreferrer">/robots.txt <ExternalLink size={13} strokeWidth={2} /></a> — CMS, вход и API закрыты от индексации</dd></div>
                  <div><dt>Заголовок материала</dt><dd>Берётся из поля «Заголовок»</dd></div>
                  <div><dt>Описание материала</dt><dd>Берётся из «Краткого описания» — предпросмотр сниппета есть в редакторе материала</dd></div>
                  <div><dt>Тексты главной</dt><dd>Меняются в разделе «Главная страница»</dd></div>
                </dl>
              </Card>
            ) : tab === "integrations" ? (
              <Card title="Интеграции" description="Подключение задаётся переменными окружения на сервере. Здесь видно только, подключено ли — токены и пароли в CMS не попадают.">
                {integrations ? (
                  <div className="cms-integrations">
                    <Integration
                      title="Яндекс Метрика"
                      text="Счётчик на страницах сайта и отчёт о посещаемости в CMS. Для отчёта нужен OAuth-токен с правом metrika:read."
                      env="YANDEX_METRIKA_COUNTER_ID, YANDEX_METRIKA_TOKEN"
                      status={<Status ok={integrations.metrika.counter && integrations.metrika.token} partial={integrations.metrika.counter || integrations.metrika.token}>{integrations.metrika.counter && integrations.metrika.token ? "Подключена" : integrations.metrika.counter ? "Нет токена для отчёта" : integrations.metrika.token ? "Нет ID счётчика" : "Не подключена"}</Status>}
                    />
                    <Integration title="Хранилище медиа (S3)" text="Оригиналы загруженных изображений. Без него медиатека не принимает файлы." env="MEDIA_BUCKET, MEDIA_ENDPOINT, MEDIA_ACCESS_KEY_ID, MEDIA_SECRET_ACCESS_KEY" status={<Status ok={integrations.media}>{integrations.media ? "Подключено" : "Не настроено"}</Status>} />
                    <Integration title="Telegram" text="Уведомление о каждой новой заявке в чат." env="TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID" status={<Status ok={integrations.telegram}>{integrations.telegram ? "Подключён" : "Выключен"}</Status>} />
                    <Integration title="Почта (SMTP)" text="Копия каждой новой заявки на почту." env="SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, REQUEST_NOTIFY_EMAIL_TO" status={<Status ok={integrations.email}>{integrations.email ? "Подключена" : "Выключена"}</Status>} />
                    {integrations.notificationProblems > 0 && <p className="cms-form-error" role="alert">В настройках уведомлений {plural(integrations.notificationProblems, "ошибка", "ошибки", "ошибок")} — подробности в журнале сервера.</p>}
                  </div>
                ) : <p className="cms-muted">Статус интеграций недоступен.</p>}
              </Card>
            ) : tab === "localization" ? (
              <Card title="Языки сайтов" description="Языковые версии задаются в коде сайтов; тексты на каждом языке редактируются отдельно." bodyClassName="cms-card__body--flush">
                <div className="cms-table-wrap">
                  <table className="cms-table cms-table--compact">
                    <thead><tr><th scope="col">Сайт</th><th scope="col">Языки</th><th scope="col"><span className="sr-only">Редактор</span></th></tr></thead>
                    <tbody>
                      {sites.map((site) => (
                        <tr key={site.id} className="is-static">
                          <td><div className="cms-cell-title"><span className="cms-row-thumb"><Globe size={18} strokeWidth={1.8} aria-hidden="true" /></span><div><b>{site.label}</b><small>{site.domain}</small></div></div></td>
                          <td data-label="Языки"><div className="cms-chips">{site.locales.map((code) => <span key={code} className="cms-chip">{localeRegistry[code as keyof typeof localeRegistry]?.name ?? code} · {code.toUpperCase()}</span>)}</div></td>
                          <td className="cms-cell-actions">{site.id === "kz" ? <span className="cms-muted">Этот редактор</span> : <a className="btn btn--small" href={withBasePath(site.adminHref)} target="_blank" rel="noopener noreferrer">Редактор <ExternalLink size={14} strokeWidth={2} /></a>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <Card title="Технические параметры" description="Служебные записи настроек: тексты и карточки страниц, сохранённые редакторами сайтов. Только для чтения — их меняют сами редакторы страниц, а не ручная правка JSON.">
                {technical.length ? <div className="cms-json-list">{technical.map(([key, value]) => <TechnicalValue key={key} name={key} value={value} />)}</div> : <p className="cms-muted">Технических записей нет.</p>}
              </Card>
            )}
      </div>
    </div>
  );
}

