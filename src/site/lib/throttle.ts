/**
 * Best-effort in-process throttle shared by the public endpoints.
 *
 * It lives in one process's memory and resets on restart, so it blunts scripted
 * abuse rather than enforcing a real limit — that belongs on the reverse proxy.
 * Buckets are pruned on write because the key comes from a client-supplied
 * header: an attacker rotating X-Forwarded-For must not be able to grow the map
 * without bound.
 */
type Bucket = { count: number; until: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

/** The caller's address as the reverse proxy reported it. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || "unknown";
}

function prune(now: number): void {
  for (const [id, bucket] of buckets) {
    if (bucket.until <= now) buckets.delete(id);
  }
  if (buckets.size < MAX_BUCKETS) return;
  // Every bucket is still live, so drop the oldest insertions rather than let
  // the map keep growing for as long as the flood lasts.
  let excess = buckets.size - MAX_BUCKETS + 1;
  for (const id of buckets.keys()) {
    buckets.delete(id);
    if (--excess <= 0) break;
  }
}

export function overLimit(scope: string, key: string, limit: number): boolean {
  const id = `${scope}:${key}`;
  const bucket = buckets.get(id);
  if (!bucket) return false;
  if (bucket.until <= Date.now()) {
    buckets.delete(id);
    return false;
  }
  return bucket.count >= limit;
}

export function recordHit(scope: string, key: string, windowMs: number): void {
  const now = Date.now();
  const id = `${scope}:${key}`;
  const bucket = buckets.get(id);
  if (bucket && bucket.until > now) {
    bucket.count += 1;
    return;
  }
  if (buckets.size >= MAX_BUCKETS) prune(now);
  buckets.set(id, { count: 1, until: now + windowMs });
}

export function clearHits(scope: string, key: string): void {
  buckets.delete(`${scope}:${key}`);
}

/** Test seams: the map is module state shared by every route. */
export function resetThrottle(): void {
  buckets.clear();
}

export function throttleSize(): number {
  return buckets.size;
}
