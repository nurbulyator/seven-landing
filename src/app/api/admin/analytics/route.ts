import { getCmsAccess } from "../../../../site/cms-access";
import { periodOf, type Period } from "../../../(classic)/admin/overview";
import type { AnalyticsReport } from "../../../(classic)/admin/types";

export const dynamic = "force-dynamic";

const API = "https://api-metrika.yandex.net/stat/v1/data";

type Report = { totals?: number[]; data?: Array<{ dimensions?: Array<{ name?: string }>; metrics?: number[] }> };
type TimeReport = { time_intervals?: Array<[string, string]>; data?: Array<{ metrics?: number[][] }> };


/**
 * Metrika answers slowly and counts requests per token, and an editor opening
 * the overview a few times a minute should not spend them. Five minutes is
 * fresher than Metrika's own processing delay.
 */
const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; report: AnalyticsReport }>();

async function metrika<T>(path: string, params: Record<string, string>, token: string): Promise<T> {
  const response = await fetch(`${path}?${new URLSearchParams(params)}`, { headers: { Authorization: `OAuth ${token}` }, cache: "no-store" });
  if (!response.ok) throw new Error(`Metrika ${response.status}`);
  return response.json() as Promise<T>;
}

async function report(counterId: string, token: string, days: Period): Promise<AnalyticsReport> {
  const period = { ids: counterId, date1: `${days - 1}daysAgo`, date2: "today", accuracy: "full" };
  const [series, pages, sources, previous] = await Promise.all([
    metrika<TimeReport>(`${API}/bytime`, { ...period, metrics: "ym:s:visits", group: "day" }, token),
    // The breakdowns are extras: a failure there leaves the totals standing.
    metrika<Report>(API, { ...period, metrics: "ym:s:visits", dimensions: "ym:s:startURL", limit: "20" }, token).catch(() => null),
    metrika<Report>(API, { ...period, metrics: "ym:s:visits", dimensions: "ym:s:lastTrafficSource", limit: "8" }, token).catch(() => null),
    metrika<Report>(API, { ids: counterId, date1: `${days * 2 - 1}daysAgo`, date2: `${days}daysAgo`, metrics: "ym:s:visits", accuracy: "full" }, token).catch(() => null),
  ]);
  const values = series.data?.[0]?.metrics?.[0] ?? [];
  const points = (series.time_intervals ?? []).map(([start], index) => ({ date: start.slice(0, 10), visits: Math.round(values[index] ?? 0) }));
  const rows = (data: Report | null) => (data?.data ?? []).map((row) => ({ name: row.dimensions?.[0]?.name ?? "—", visits: Math.round(row.metrics?.[0] ?? 0) }));
  const previousTotal = previous?.totals?.[0];
  return {
    configured: true,
    days,
    visits: points.reduce((sum, point) => sum + point.visits, 0),
    previousVisits: typeof previousTotal === "number" && previousTotal > 0 ? Math.round(previousTotal) : null,
    series: points,
    pages: rows(pages).map((row) => ({ url: row.name, visits: row.visits })),
    sources: rows(sources),
  };
}

/**
 * Visits from Yandex Metrika for 7, 30 or 90 days. The token stays on the
 * server; without the counter and the token the answer says so and carries no
 * numbers, so the panel never shows a figure that was not measured.
 */
export async function GET(request?: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const counterId = String(process.env.YANDEX_METRIKA_COUNTER_ID ?? "").trim();
  const token = String(process.env.YANDEX_METRIKA_TOKEN ?? "").trim();
  if (!counterId || !token) return Response.json({ configured: false, visits: null, pages: [] });
  const days = periodOf(request ? new URL(request.url).searchParams.get("days") : null);
  const key = `${counterId}:${days}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return Response.json(hit.report);
  try {
    const result = await report(counterId, token, days);
    cache.set(key, { at: Date.now(), report: result });
    return Response.json(result);
  } catch (error) {
    console.error("[cms] Метрика не ответила", { days, error: error instanceof Error ? error.message : String(error) });
    return Response.json({ configured: true, visits: null, pages: [], error: "Метрика пока не отвечает" }, { status: 502 });
  }
}
