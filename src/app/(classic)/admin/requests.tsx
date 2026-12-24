"use client";

import { Archive, ArrowDown, ArrowUp, CheckCircle2, Copy, Inbox, Mail, Phone, PlayCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { isEmailAddress, isPhoneNumber, phoneHref } from "../../../site/lib/site-contacts";
import { sourceLabel } from "../../../site/lib/request-sources";
import { api } from "./api";
import { formatNumber, formatWhen, requestStatusLabels, type CmsRequest } from "./types";
import { CloseButton, Dialog, EmptyState, SearchField, Segmented, SkeletonRows, StatusBadge, useToast, type BadgeTone } from "./ui";

const statusTones: Record<string, BadgeTone> = { new: "accent", in_progress: "warning", done: "success", archived: "neutral" };
export function RequestStatus({ status }: { status: string }) {
  return <StatusBadge tone={statusTones[status] ?? "neutral"}>{requestStatusLabels[status] ?? status}</StatusBadge>;
}

/** The next steps of a request from where it is now; the select offers any. */
const nextSteps: Record<string, { status: string; label: string; icon: typeof PlayCircle }[]> = {
  new: [{ status: "in_progress", label: "Взять в работу", icon: PlayCircle }, { status: "archived", label: "В архив", icon: Archive }],
  in_progress: [{ status: "done", label: "Завершить", icon: CheckCircle2 }],
  done: [{ status: "archived", label: "В архив", icon: Archive }],
  archived: [{ status: "new", label: "Вернуть в новые", icon: RotateCcw }],
};

function RequestDrawer({ request, onClose, onStatus, busy }: { request: CmsRequest; onClose: () => void; onStatus: (status: string) => void; busy: boolean }) {
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(request.contact); toast("Контакт скопирован", "info"); }
    catch { toast("Браузер не дал скопировать — выделите контакт вручную", "error"); }
  };
  const email = isEmailAddress(request.contact);
  const href = email ? `mailto:${encodeURIComponent(request.contact).replace("%40", "@")}` : isPhoneNumber(request.contact) ? phoneHref(request.contact) : undefined;
  const ContactIcon = email ? Mail : Phone;
  return (
    <Dialog label={`Заявка №${request.id}`} onClose={onClose} variant="drawer" size="md">
      <header className="cms-drawer__head">
        <div><p className="cms-eyebrow">Заявка №{request.id} · {formatWhen(request.createdAt)}</p><h2>{request.name}</h2></div>
        <CloseButton onClick={onClose} />
      </header>
      <div className="cms-drawer__body">
        <div className="cms-contact-card">
          <ContactIcon size={18} strokeWidth={2} aria-hidden="true" />
          <a href={href}>{request.contact}</a>
          <button type="button" className="cms-icon-button cms-icon-button--ghost" onClick={() => void copy()} aria-label="Копировать контакт" title="Копировать контакт"><Copy size={15} strokeWidth={2} /></button>
        </div>
        <section className="cms-message">
          <h3>Сообщение</h3>
          <p>{request.message}</p>
        </section>
        <dl className="cms-meta-list">
          {request.product && <div><dt>Продукт</dt><dd>{request.product}</dd></div>}
          <div><dt>Источник</dt><dd>{sourceLabel(request.source || "site")}</dd></div>
          <div><dt>Получена</dt><dd>{formatWhen(request.createdAt)}</dd></div>
          <div><dt>Статус</dt><dd><RequestStatus status={request.status} /></dd></div>
        </dl>
        <div className="cms-field">
          <label htmlFor={`request-status-${request.id}`}>Изменить статус</label>
          <select id={`request-status-${request.id}`} value={request.status} disabled={busy} onChange={(event) => onStatus(event.target.value)}>
            {Object.entries(requestStatusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <footer className="cms-drawer__actions">
        {href && <a className="btn" href={href}><ContactIcon size={16} strokeWidth={2} />{email ? "Написать" : "Позвонить"}</a>}
        <span className="cms-dialog-actions__spacer" />
        {(nextSteps[request.status] ?? []).map((step, index) => {
          const Icon = step.icon;
          return <button key={step.status} type="button" className={`btn${index === 0 ? " btn--lime" : ""}`} disabled={busy} onClick={() => onStatus(step.status)}><Icon size={16} strokeWidth={2} />{step.label}</button>;
        })}
      </footer>
    </Dialog>
  );
}

type Filter = "all" | "new" | "in_progress" | "done" | "archived";
type Page = { requests: CmsRequest[]; counts: Record<string, number>; hasMore: boolean; nextCursor: number | null };
type Loaded = Page & { key: string; failed: boolean };

const PAGE_SIZE = 50;

function requestsUrl(params: { filter: Filter; query: string; newest: boolean; cursor?: number | null }) {
  const search = new URLSearchParams({ limit: String(PAGE_SIZE), order: params.newest ? "desc" : "asc" });
  if (params.filter !== "all") search.set("status", params.filter);
  if (params.query) search.set("q", params.query);
  if (params.cursor) search.set("cursor", String(params.cursor));
  return `/api/admin/requests?${search}`;
}

/**
 * The inbox of the site's forms: a request in a side panel, the list a page at
 * a time. The status, the search and the order are applied by the server, so
 * an old request is found however many came after it.
 */
export function RequestsView({ onStatus, initialFilter, initialOpen }: {
  onStatus: (id: number, status: string) => Promise<boolean>;
  initialFilter?: Filter;
  /** A request to open at once, chosen in the search. */
  initialOpen?: CmsRequest;
}) {
  const [filter, setFilter] = useState<Filter>(initialFilter ?? "all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [newest, setNewest] = useState(true);
  const [opened, setOpened] = useState<CmsRequest | null>(initialOpen ?? null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Loaded | null>(null);
  const [more, setMore] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify({ filter, search, newest, attempt });
  const loading = data?.key !== key;

  // Typing is sent a moment after it stops, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let current = true;
    api<Page>(requestsUrl({ filter, query: search, newest }), undefined, "Не удалось получить заявки").then(
      (page) => { if (current) setData({ ...page, key, failed: false }); },
      () => { if (current) setData({ requests: [], counts: {}, hasMore: false, nextCursor: null, key, failed: true }); },
    );
    return () => { current = false; };
  }, [filter, search, newest, key]);

  const loadMore = async () => {
    if (!data?.nextCursor) return;
    setMore(true);
    try {
      const page = await api<Page>(requestsUrl({ filter, query: search, newest, cursor: data.nextCursor }), undefined, "Не удалось получить заявки");
      setData((current) => (current && current.key === key ? { ...current, requests: [...current.requests, ...page.requests], hasMore: page.hasMore, nextCursor: page.nextCursor } : current));
    } catch { /* the button stays, and the next press tries again */ }
    finally { setMore(false); }
  };

  const change = async (request: CmsRequest, status: string) => {
    setBusy(true);
    const done = await onStatus(request.id, status);
    setBusy(false);
    if (!done) return;
    const updated = { ...request, status };
    setOpened((current) => (current?.id === request.id ? updated : current));
    setData((current) => {
      if (!current) return current;
      const counts = { ...current.counts };
      counts[request.status] = Math.max(0, (counts[request.status] ?? 1) - 1);
      counts[status] = (counts[status] ?? 0) + 1;
      return { ...current, counts, requests: current.requests.map((item) => (item.id === request.id ? updated : item)) };
    });
  };

  const counts = data?.counts ?? {};
  const requests = data?.requests ?? [];
  const option = (value: Filter, label: string) => ({ value, label: <>{label} <small>{data ? formatNumber(counts[value] ?? 0) : "…"}</small></> });
  const nothingAtAll = data && !data.failed && !search && filter === "all" && !requests.length;

  return (
    <section className="cms-card cms-card--fill">
      <div className="cms-toolbar">
        <SearchField value={query} onChange={setQuery} placeholder="Имя, контакт, продукт, текст или номер" label="Поиск заявок" />
        <Segmented label="Статус заявок" options={[option("all", "Все"), option("new", "Новые"), option("in_progress", "В работе"), option("done", "Завершены"), option("archived", "Архив")]} value={filter} onChange={setFilter} />
        <span className="cms-toolbar__spacer" />
        <button type="button" className="btn btn--small" onClick={() => setNewest((value) => !value)} aria-label={newest ? "Сначала новые; показать сначала старые" : "Сначала старые; показать сначала новые"}>
          {newest ? <ArrowDown size={15} strokeWidth={2} /> : <ArrowUp size={15} strokeWidth={2} />}{newest ? "Сначала новые" : "Сначала старые"}
        </button>
      </div>
      {!data ? <SkeletonRows rows={5} />
        : data.failed && !loading ? <EmptyState icon={Inbox} title="Заявки недоступны" action={<button type="button" className="btn btn--small" onClick={() => setAttempt((value) => value + 1)}>Повторить</button>}>Не удалось получить список. Проверьте соединение с базой.</EmptyState>
          : nothingAtAll ? <EmptyState icon={Inbox} title="Заявок пока нет">Обращения из форм сайтов Казахстана, ОАЭ и Чехии появятся здесь. Контакты посетителей не попадают в публичную часть.</EmptyState>
            : !requests.length && !loading ? <EmptyState icon={Inbox} title="Ничего не найдено" compact action={<button type="button" className="btn btn--small" onClick={() => { setFilter("all"); setQuery(""); }}>Сбросить фильтры</button>} />
              : (
                <div className={`cms-table-wrap${loading ? " is-loading" : ""}`} aria-busy={loading}>
                  <table className="cms-table cms-table--requests">
                    <thead><tr><th scope="col">Обращение</th><th scope="col">Контакт</th><th scope="col">Источник</th><th scope="col">Статус</th><th scope="col">Получена</th></tr></thead>
                    <tbody>
                      {requests.map((request) => (
                        <tr key={request.id} onClick={() => setOpened(request)} className={request.status === "new" ? "is-unread" : ""}>
                          <td>
                            <div className="cms-cell-title">
                              <div>
                                <button type="button" className="cms-row-link" onClick={(event) => { event.stopPropagation(); setOpened(request); }}>{request.name} <span className="cms-muted">#{request.id}</span></button>
                                <small>{request.product && <b>{request.product} · </b>}{request.message}</small>
                              </div>
                            </div>
                          </td>
                          <td data-label="Контакт" className="cms-cell-muted">{request.contact}</td>
                          <td data-label="Источник" className="cms-cell-muted">{sourceLabel(request.source || "site")}</td>
                          <td data-label="Статус"><RequestStatus status={request.status} /></td>
                          <td data-label="Получена" className="cms-cell-muted">{formatWhen(request.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
      {data && !loading && (data.hasMore || requests.length > PAGE_SIZE) && (
        <nav className="cms-pagination" aria-label="Подгрузка заявок">
          <span className="cms-muted">Показано {formatNumber(requests.length)} из {formatNumber(filter === "all" ? counts.all ?? 0 : counts[filter] ?? 0)}</span>
          {data.hasMore && <button type="button" className="btn btn--small" disabled={more} onClick={() => void loadMore()}>{more ? "Загружаем…" : "Показать ещё"}</button>}
        </nav>
      )}
      {opened && <RequestDrawer request={opened} busy={busy} onClose={() => setOpened(null)} onStatus={(status) => void change(opened, status)} />}
    </section>
  );
}
