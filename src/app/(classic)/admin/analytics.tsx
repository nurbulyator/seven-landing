"use client";

import { Globe2, Inbox, PlugZap } from "lucide-react";
import { AreaChart, BarList } from "./charts";
import { TrafficCard, type LoadState } from "./dashboard";
import { sourceLabel } from "../../../site/lib/request-sources";
import { collectionLabels, formatDay, formatNumber, plural, reportOf, requestStatusLabels, type Analytics, type Overview, type Period } from "./types";
import { Card, EmptyState, Skeleton } from "./ui";

/** Metrika's names for traffic sources, as an editor would say them. */
const sourceNames: Record<string, string> = {
  "Direct traffic": "Прямые заходы",
  "Search engine traffic": "Поисковые системы",
  "Link traffic": "Переходы по ссылкам",
  "Social network traffic": "Социальные сети",
  "Internal traffic": "Внутренние переходы",
  "Ad traffic": "Реклама",
  "Recommendation system traffic": "Рекомендательные системы",
  "Messenger traffic": "Мессенджеры",
  "Cached page traffic": "Сохранённые страницы",
  "Mailing traffic": "Почтовые рассылки",
};

/** A page address without the scheme and the host: what the editor recognises. */
function pagePath(url: string) {
  try { const parsed = new URL(url); return `${decodeURI(parsed.pathname)}${parsed.search}` || "/"; }
  catch { return url; }
}

const requestsWord = (value: number) => plural(value, "заявка", "заявки", "заявок").replace(/^[\d\s ]+/, "");

/**
 * Analytics beyond the overview: visits with the pages and sources behind them
 * from Metrika, and what the CMS itself knows — requests by day and by form,
 * materials by section. Each part shows only when its source has data.
 */
export function AnalyticsView({ analytics, analyticsState, overview, overviewState, period, onPeriod, onRetry, onConnect }: {
  analytics: Analytics | null;
  analyticsState: LoadState;
  overview: Overview | null;
  overviewState: LoadState;
  period: Period;
  onPeriod: (period: Period) => void;
  onRetry: () => void;
  onConnect: () => void;
}) {
  const metrika = reportOf(analytics);
  const trend = overview?.trend;
  const stats = overview?.stats;
  const requestsInPeriod = trend?.byDay.reduce((sum, day) => sum + day.count, 0) ?? 0;
  const loadingOverview = overviewState === "loading" && !overview;

  return (
    <div className="cms-stack">
      <TrafficCard title="Посещаемость" analytics={analytics} state={analyticsState} period={period} onPeriod={onPeriod} onRetry={onRetry} onConnect={onConnect} />

      <div className="cms-grid-2">
        <Card title="Популярные страницы" description={metrika ? `Страницы входа за ${metrika.days} дней` : undefined}>
          {metrika ? <BarList label="Визиты по страницам входа" rows={metrika.pages.map((page) => ({ key: page.url, label: pagePath(page.url), hint: page.url, value: page.visits }))} empty="Метрика не вернула страниц за период" />
            : <EmptyState icon={PlugZap} title="Нужна Яндекс Метрика" compact>Страницы появятся после подключения счётчика.</EmptyState>}
        </Card>
        <Card title="Источники трафика" description={metrika ? `Последний источник визита, ${metrika.days} дней` : undefined}>
          {metrika ? <BarList label="Визиты по источникам" rows={metrika.sources.map((source) => ({ key: source.name, label: sourceNames[source.name] ?? source.name, value: source.visits }))} empty="Метрика не вернула источников за период" />
            : <EmptyState icon={Globe2} title="Нужна Яндекс Метрика" compact>Источники появятся после подключения счётчика.</EmptyState>}
        </Card>
      </div>

      <Card
        title="Обращения"
        description={`Заявки из форм всех сайтов за ${period} дней — по данным CMS`}
        actions={trend ? <span className="cms-muted">{formatNumber(requestsInPeriod)} {requestsWord(requestsInPeriod)}</span> : null}
      >
        {loadingOverview ? <Skeleton height={200} radius={12} />
          : overviewState === "error" && !overview ? <p className="cms-muted">Данные по заявкам сейчас недоступны.</p>
            : trend && requestsInPeriod > 0 ? <AreaChart height={200} label={`Заявки по дням за ${period} дней`} unit={requestsWord} points={trend.byDay.map((day) => ({ key: day.date, label: formatDay(day.date), value: day.count }))} />
              : <EmptyState icon={Inbox} title="Заявок за период не было" compact />}
      </Card>

      <div className="cms-grid-2">
        <Card title="Заявки по формам" description="Откуда пришли обращения за период">
          {loadingOverview ? <Skeleton height={120} radius={10} /> : <BarList label="Заявки по источнику" rows={(trend?.bySource ?? []).map((row) => ({ key: row.source, label: sourceLabel(row.source || "site"), value: row.count }))} empty="Заявок за период не было" />}
        </Card>
        <Card title="Заявки по статусам" description="Все заявки в CMS">
          {loadingOverview ? <Skeleton height={120} radius={10} /> : <BarList label="Заявки по статусу" rows={Object.entries(requestStatusLabels).map(([status, label]) => ({ key: status, label, value: trend?.byStatus[status] ?? 0 })).filter((row) => row.value > 0)} empty="Заявок пока нет" />}
        </Card>
      </div>

      <Card title="Материалы по разделам" description="Опубликовано и в черновиках" bodyClassName="cms-card__body--flush">
        {loadingOverview ? <Skeleton height={120} radius={10} /> : stats && stats.materials.total ? (
          <div className="cms-table-wrap">
            <table className="cms-table cms-table--compact">
              <thead><tr><th scope="col">Раздел</th><th scope="col">Опубликовано</th><th scope="col">Черновики</th><th scope="col">Всего</th></tr></thead>
              <tbody>
                {Object.entries(stats.materials.byCollection).sort((a, b) => b[1].total - a[1].total).map(([collection, counts]) => (
                  <tr key={collection} className="is-static">
                    <td>{collectionLabels[collection] ?? collection}</td>
                    <td data-label="Опубликовано">{formatNumber(counts.published)}</td>
                    <td data-label="Черновики">{formatNumber(counts.draft)}</td>
                    <td data-label="Всего"><b>{formatNumber(counts.total)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="cms-muted cms-table-empty">Материалов пока нет.</p>}
      </Card>
    </div>
  );
}
