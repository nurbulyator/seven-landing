import { cmsDb } from "../../../site/cms-store";

export const dynamic = "force-dynamic";

/** Ensure the migrated schema is readable without revealing the service topology. */
export async function GET() {
  let ok = false;
  try {
    const db = await cmsDb();
    await db.prepare("SELECT id FROM content_entries LIMIT 1").first();
    ok = true;
  } catch {
    // Return the same failure for unavailable and unmigrated databases.
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
