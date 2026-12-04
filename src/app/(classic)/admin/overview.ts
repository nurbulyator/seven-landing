import type { SqlDatabase } from "../../../db/client";

/**
 * What the CMS overview and analytics show about the site's own data: counts
 * of materials and requests, their trend, and the audit log. Server-only — it
 * reads the database. Every figure is counted by Postgres; nothing is loaded
 * whole into memory.
 */

export type CollectionCounts = { total: number; published: number; draft: number };

export type OverviewStats = {
  requests: {
    /** Waiting for an editor: status «new». */
    open: number;
    total: number;
    /** Received in the chosen period and in the one before it, for the trend. */
    period: number;
    previous: number;
  };
  materials: CollectionCounts & {
    /** Created in the chosen period. */
    created: number;
    byCollection: Record<string, CollectionCounts>;
  };
  media: { total: number };
};

export type ActivityItem = {
  id: number;
  action: string;
  /** The editor who did it; empty for events the site itself records. */
  actor: string;
  /** What it was done to, in words an editor reads: a title, a file, a request. */
  subject: string;
  createdAt: string;
};

export type RequestTrend = {
  /** One entry per day of the period, oldest first, days without requests included. */
  byDay: Array<{ date: string; count: number }>;
  bySource: Array<{ source: string; count: number }>;
  byStatus: Record<string, number>;
};

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

export function periodOf(value: string | null | undefined): Period {
  const days = Number(value);
  return (PERIODS as readonly number[]).includes(days) ? (days as Period) : 30;
}

function daysAgo(days: number, now = new Date()) {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

/**
 * The first day of a period of whole UTC days ending today, as `YYYY-MM-DD`;
 * stored timestamps are UTC wall clock, `YYYY-MM-DD HH:MM:SS`, and compare as text.
 * The counts and the chart both start here, so «за 30 дней» is one figure on
 * the overview and in the analytics.
 */
function firstDay(days: number, now = new Date()) {
  return daysAgo(days - 1, now).toISOString().slice(0, 10);
}

export async function readOverview(db: SqlDatabase, days: Period = 30): Promise<OverviewStats> {
  const now = new Date();
  const start = `${firstDay(days, now)} 00:00:00`;
  const before = `${firstDay(days * 2, now)} 00:00:00`;
  const [requests, materials, media] = await Promise.all([
    db.prepare(`SELECT
        COUNT(*) FILTER (WHERE status = 'new')::int AS open,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE created_at >= ?)::int AS period,
        COUNT(*) FILTER (WHERE created_at >= ? AND created_at < ?)::int AS previous
      FROM form_requests`).bind(start, before, start).first<OverviewStats["requests"]>(),
    db.prepare(`SELECT collection, status, COUNT(*)::int AS count, COUNT(*) FILTER (WHERE created_at >= ?)::int AS created
      FROM content_entries GROUP BY collection, status`).bind(start).all<{ collection: string; status: string; count: number; created: number }>(),
    db.prepare("SELECT COUNT(*)::int AS total FROM media_assets").first<{ total: number }>(),
  ]);

  const byCollection: Record<string, CollectionCounts> = {};
  const totals = { total: 0, published: 0, draft: 0, created: 0 };
  for (const row of materials.results) {
    const counts = (byCollection[row.collection] ??= { total: 0, published: 0, draft: 0 });
    const published = row.status === "published";
    counts.total += row.count;
    totals.total += row.count;
    totals.created += row.created;
    if (published) { counts.published += row.count; totals.published += row.count; }
    else { counts.draft += row.count; totals.draft += row.count; }
  }

  return {
    requests: requests ?? { open: 0, total: 0, period: 0, previous: 0 },
    materials: { ...totals, byCollection },
    media: { total: media?.total ?? 0 },
  };
}

export async function readRequestTrend(db: SqlDatabase, days: Period = 30): Promise<RequestTrend> {
  // Whole days: the first bucket starts at midnight UTC `days - 1` days ago.
  const first = firstDay(days);
  const start = `${first} 00:00:00`;
  const [daily, sources, statuses] = await Promise.all([
    db.prepare("SELECT substring(created_at, 1, 10) AS date, COUNT(*)::int AS count FROM form_requests WHERE created_at >= ? GROUP BY 1 ORDER BY 1")
      .bind(start).all<{ date: string; count: number }>(),
    db.prepare("SELECT source, COUNT(*)::int AS count FROM form_requests WHERE created_at >= ? GROUP BY source ORDER BY count DESC LIMIT 8")
      .bind(start).all<{ source: string; count: number }>(),
    db.prepare("SELECT status, COUNT(*)::int AS count FROM form_requests GROUP BY status").all<{ status: string; count: number }>(),
  ]);
  const counted = new Map(daily.results.map((row) => [row.date, row.count]));
  const byDay = Array.from({ length: days }, (_, index) => {
    const date = new Date(`${first}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: counted.get(key) ?? 0 };
  });
  return {
    byDay,
    bySource: sources.results,
    byStatus: Object.fromEntries(statuses.results.map((row) => [row.status, row.count])),
  };
}

/** A title or a file name out of an event's details; never the details as a whole. */
function subjectOf(action: string, target: string, details: string): string {
  let parsed: Record<string, unknown> = {};
  try {
    const value: unknown = JSON.parse(details);
    if (value && typeof value === "object" && !Array.isArray(value)) parsed = value as Record<string, unknown>;
  } catch {
    // Old rows may hold plain text; the target still says what was touched.
  }
  const text = (key: string) => (typeof parsed[key] === "string" ? String(parsed[key]) : "");
  if (action.startsWith("content.")) return text("title") || target;
  if (action.startsWith("media.")) return text("filename") || target;
  if (action.startsWith("request.")) return target.replace(/^(form_requests:|request\/)/, "#");
  return target;
}

export async function readActivity(db: SqlDatabase, limit = 12): Promise<ActivityItem[]> {
  const { results } = await db
    .prepare(`SELECT id, action, actor_email AS actor, target, details, created_at AS "createdAt" FROM audit_events ORDER BY created_at DESC, id DESC LIMIT ?`)
    .bind(Math.max(1, Math.min(limit, 50)))
    .all<{ id: number; action: string; actor: string; target: string; details: string; createdAt: string }>();
  return results.map((row) => ({
    id: row.id,
    action: row.action,
    actor: row.actor,
    subject: subjectOf(row.action, row.target, row.details),
    createdAt: row.createdAt,
  }));
}

export type Overview = { days: Period; stats: OverviewStats; trend: RequestTrend; activity: ActivityItem[] };

/** Everything the overview shows for a period — for the first render and for the API alike. */
export async function readOverviewBundle(db: SqlDatabase, days: Period = 30): Promise<Overview> {
  const [stats, trend, activity] = await Promise.all([readOverview(db, days), readRequestTrend(db, days), readActivity(db, 12)]);
  return { days, stats, trend, activity };
}
