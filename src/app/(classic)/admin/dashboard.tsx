"use client";

import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Clock3, FilePen, FilePlus2, Files, House, ImageUp, Inbox, Minus, PlugZap, RefreshCw, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { AreaChart, Donut } from "./charts";
import { ContentTable, type EntryActions } from "./materials";
import {
  changePercent, describeActivity, formatDay, formatNumber, formatWhen, isProblem, plural, reportOf,
  type Analytics, type CmsEntry, type Overview, type Period,
} from "./types";
import { Card, EmptyState, Segmented, Skeleton } from "./ui";

export type LoadState = "loading" | "ready" | "error";

/** A figure's trend against the period before: arrow, sign and colour. */
function Trend({ value, suffix = "%" }: { value: number | null; suffix?: string }) {
  if (value === null) return null;
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  const tone = value > 0 ? "up" : value < 0 ? "down" : "flat";
  return <span className={`cms-trend cms-trend--${tone}`}><Icon size={14} strokeWidth={2.25} aria-hidden="true" />{value > 0 ? "+" : value < 0 ? "−" : ""}{formatNumber(Math.abs(value))}{suffix}</span>;
}

function StatCard({ icon: Icon, label, value, trend, caption, loading, action }: {
  icon: typeof Inbox;
  label: string;
  /** `null` while there is no figure: the card says «Нет данных» rather than a dash. */
  value: ReactNode;
  trend?: ReactNode;
  caption: ReactNode;
  loading?: boolean;
  action?: ReactNode;
}) {
  return (
    <article className="cms-stat">
      <span className="cms-stat__icon" aria-hidden="true"><Icon size={20} strokeWidth={1.9} /></span>
      <div>
        <p>{label}</p>
        {loading ? <Skeleton width={88} height={30} /> : value === null ? <strong className="is-empty">Нет данных</strong> : <strong>{value}{trend}</strong>}
        <small>{caption}</small>
        {action}
      </div>
    </article>
  );
}

const visitsWord = (value: number) => plural(value, "визит", "визита", "визитов").replace(/^[\d\s ]+/, "");
const periodOptions = [{ value: 7 as Period, label: "7 дней" }, { value: 30 as Period, label: "30 дней" }, { value: 90 as Period, label: "90 дней" }];

export function TrafficCard({ analytics, state, period, onPeriod, onRetry, onConnect, title = "Посещаемость сайта" }: {
  analytics: Analytics | null;
  state: LoadState;
  period: Period;
  onPeriod: (period: Period) => void;
  onRetry: () => void;
  onConnect: () => void;
  title?: string;
}) {
  const ready = reportOf(analytics);
  const total = ready?.visits ?? 0;
  const empty = ready && !ready.series.some((point) => point.visits > 0);
  return (
    <Card
      className="cms-traffic"
      title={title}
      actions={<Segmented label="Период" options={periodOptions} value={period} onChange={onPeriod} disabled={state === "loading" && !analytics} />}
    >
      {state === "loading" && !analytics ? (
        <div className="cms-traffic__loading"><Skeleton width={140} height={34} /><Skeleton height={220} radius={12} /></div>
      ) : state === "error" || (analytics?.configured && !ready) ? (
        <EmptyState icon={AlertTriangle} title="Метрика не ответила" compact action={<button type="button" className="btn btn--small" onClick={onRetry}><RefreshCw size={15} strokeWidth={2} />Повторить</button>}>
          Данные о посещаемости сейчас недоступны. Сайт и счётчик продолжают работать.
        </EmptyState>
      ) : !analytics?.configured ? (
        <EmptyState icon={PlugZap} title="Яндекс Метрика не подключена" action={<button type="button" className="btn btn--small" onClick={onConnect}>Как подключить</button>}>
          Посещаемость появится здесь после того, как в переменных окружения будут заданы ID счётчика и OAuth-токен.
        </EmptyState>
      ) : ready ? (
        <>
          <div className="cms-traffic__total">
            <strong>{formatNumber(total)}</strong>
            <Trend value={changePercent(total, ready.previousVisits)} />
            <small>{visitsWord(total)} за {ready.days} дней{state === "loading" ? " · обновляем…" : ""}</small>
          </div>
          {empty
            ? <EmptyState icon={BarChart3} title="Визитов за период нет" compact>Метрика подключена, но за выбранные дни посещений не записано.</EmptyState>
            : <AreaChart label={`Визиты по дням за ${ready.days} дней`} unit={visitsWord} points={ready.series.map((point) => ({ key: point.date, label: formatDay(point.date), value: point.visits }))} />}
        </>
      ) : null}
    </Card>
  );
}

export function Dashboard({ overview, overviewState, analytics, analyticsState, period, onPeriod, onRetryAnalytics, entries, entriesReady, actions, go, onCreate, onUpload, drafts, onOpenDrafts }: {
  overview: Overview | null;
  overviewState: LoadState;
  analytics: Analytics | null;
  analyticsState: LoadState;
  period: Period;
  onPeriod: (period: Period) => void;
  onRetryAnalytics: () => void;
  entries: readonly CmsEntry[];
  entriesReady: boolean;
  actions: EntryActions;
  go: (section: string, options?: { filter?: string }) => void;
  onCreate: () => void;
  /** Opens the file picker; the chosen pictures go to the library. */
  onUpload: () => void;
  /** Drafts in the sections of the menu — the ones «Открыть» can lead to. */
  drafts: number;
  onOpenDrafts: () => void;
}) {
  const stats = overview?.stats;
  const loading = overviewState === "loading" && !stats;
  const metrika = reportOf(analytics);
  const failures = (overview?.activity ?? []).filter((item) => isProblem(item.action)).length;
  const attention = [
    stats && stats.requests.open > 0 && { id: "requests", label: plural(stats.requests.open, "заявка ждёт ответа", "заявки ждут ответа", "заявок ждут ответа"), onClick: () => go("requests", { filter: "new" }) },
    drafts > 0 && { id: "drafts", label: plural(drafts, "черновик не опубликован", "черновика не опубликованы", "черновиков не опубликовано"), onClick: onOpenDrafts },
    failures > 0 && { id: "notify", label: plural(failures, "уведомление о заявке не доставлено", "уведомления о заявках не доставлены", "уведомлений о заявках не доставлено"), onClick: () => go("settings", { filter: "integrations" }) },
    analytics && !analytics.configured && { id: "metrika", label: "Метрика не подключена — посещаемость не видна", onClick: () => go("settings", { filter: "integrations" }) },
  ].filter((item): item is { id: string; label: string; onClick: () => void } => Boolean(item));

  return (
    <div className="cms-dashboard">
      <div className="cms-dashboard__main">
        <section className="cms-stats" aria-label="Ключевые показатели">
          <StatCard
            icon={Inbox}
            label="Новые заявки"
            loading={loading}
            value={formatNumber(stats?.requests.period ?? 0)}
            trend={stats && <Trend value={changePercent(stats.requests.period, stats.requests.previous)} />}
            caption={stats ? `за ${period} дней · ждут ответа: ${formatNumber(stats.requests.open)}` : `за ${period} дней`}
          />
          <StatCard
            icon={Files}
            label="Материалы"
            loading={loading}
            value={formatNumber(stats?.materials.total ?? 0)}
            trend={stats && stats.materials.created > 0 ? <Trend value={stats.materials.created} suffix="" /> : null}
            caption={stats && stats.materials.created > 0 ? `новых за ${period} дней` : "опубликованные и черновики"}
          />
          <StatCard
            icon={BarChart3}
            label="Посещаемость"
            loading={analyticsState === "loading" && !analytics}
            value={metrika ? formatNumber(metrika.visits) : null}
            trend={metrika && <Trend value={changePercent(metrika.visits, metrika.previousVisits)} />}
            caption={metrika ? `визитов за ${metrika.days} дней` : analytics?.configured ? "Метрика не ответила" : "Метрика не подключена"}
            action={analytics && !analytics.configured ? <button type="button" className="cms-link" onClick={() => go("settings", { filter: "integrations" })}>Настроить</button> : null}
          />
          <StatCard
            icon={FilePen}
            label="Черновики"
            loading={loading}
            value={formatNumber(drafts)}
            caption={drafts ? "ещё не на сайте" : "всё опубликовано"}
            action={drafts ? <button type="button" className="cms-link" onClick={onOpenDrafts}>Открыть</button> : null}
          />
        </section>

        <div className="cms-dashboard__charts">
          <TrafficCard analytics={analytics} state={analyticsState} period={period} onPeriod={onPeriod} onRetry={onRetryAnalytics} onConnect={() => go("settings", { filter: "integrations" })} />
          <Card title="Эффективность контента" className="cms-content-mix">
            {loading ? <Skeleton height={160} radius={12} /> : stats && stats.materials.total > 0 ? (
              <Donut
                label="Материалы по статусу"
                total={stats.materials.total}
                caption={plural(stats.materials.total, "материал", "материала", "материалов").replace(/^[\d\s ]+/, "")}
                segments={[
                  { key: "published", label: "Опубликовано", value: stats.materials.published, color: "var(--cms-chart-1)" },
                  { key: "draft", label: "Черновики", value: stats.materials.draft, color: "var(--cms-chart-2)" },
                ]}
              />
            ) : <EmptyState icon={Files} title="Материалов пока нет" compact action={<button type="button" className="btn btn--small" onClick={onCreate}>Создать материал</button>} />}
          </Card>
        </div>

        <Card title="Последние изменения" bodyClassName="cms-card__body--flush">
          <ContentTable entries={entries.slice(0, 6)} loading={!entriesReady} actions={actions} showSection compact emptyText="Материалов пока нет — создайте первый." />
        </Card>
      </div>

      <aside className="cms-dashboard__side" aria-label="Действия и события">
        <Card title={<><Zap size={18} strokeWidth={2} aria-hidden="true" />Быстрые действия</>} className="cms-quick">
          <button type="button" onClick={onCreate}><FilePlus2 size={17} strokeWidth={1.9} />Создать материал<ArrowRight size={16} strokeWidth={2} /></button>
          <button type="button" onClick={() => go("home")}><House size={17} strokeWidth={1.9} />Редактировать главную<ArrowRight size={16} strokeWidth={2} /></button>
          <button type="button" onClick={onUpload}><ImageUp size={17} strokeWidth={1.9} />Загрузить медиа<ArrowRight size={16} strokeWidth={2} /></button>
          <button type="button" onClick={() => go("requests")}><Inbox size={17} strokeWidth={1.9} />Посмотреть заявки<ArrowRight size={16} strokeWidth={2} /></button>
        </Card>

        <Card
          title={<><AlertTriangle size={18} strokeWidth={2} aria-hidden="true" className={attention.length ? "is-warning" : ""} />Требует внимания</>}
          actions={attention.length ? <span className="cms-count-badge">{attention.length}</span> : null}
          className="cms-attention"
        >
          {loading ? <Skeleton height={40} radius={10} /> : attention.length ? attention.map((item) => (
            <button key={item.id} type="button" onClick={item.onClick}><span>{item.label}</span><ArrowRight size={16} strokeWidth={2} /></button>
          )) : <p className="cms-muted">Всё в порядке: новых заявок и черновиков нет.</p>}
        </Card>

        <Card title={<><Clock3 size={18} strokeWidth={2} aria-hidden="true" />Последняя активность</>} className="cms-activity">
          {overviewState === "loading" && !overview ? <Skeleton height={120} radius={10} />
            : overviewState === "error" && !overview ? <p className="cms-muted">Журнал сейчас недоступен.</p>
              : overview?.activity.length ? (
                <ol>
                  {overview.activity.slice(0, 6).map((item) => (
                    <li key={item.id} className={isProblem(item.action) ? "is-problem" : ""}>
                      <span>{describeActivity(item)}</span>
                      <small>{formatWhen(item.createdAt)}{item.actor ? ` · ${item.actor}` : ""}</small>
                    </li>
                  ))}
                </ol>
              ) : <p className="cms-muted">Событий пока нет — здесь появятся сохранения, публикации и загрузки.</p>}
        </Card>
      </aside>
    </div>
  );
}
