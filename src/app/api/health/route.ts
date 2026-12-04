import { cmsDb } from "../../../site/cms-store";
import { mediaStorageConfigured } from "../../../site/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Deploy smoke check. A Next server boots happily with an unreachable database
 * and only fails once a visitor asks for content, so CI needs one URL that says
 * whether the release can actually serve the site.
 *
 * `database` decides the status code. Media storage is reported but does not
 * fail the check: without it the public pages are fine and only CMS uploads
 * break, which should not roll back a release.
 */
export async function GET() {
  const checks = { database: false, media: mediaStorageConfigured() };

  try {
    const db = await cmsDb();
    await db.prepare("SELECT 1").first();
    checks.database = true;
  } catch {
    // Reported as database:false below; the reason belongs in the server log,
    // not in a public response body.
  }

  return Response.json(
    { ok: checks.database, checks },
    { status: checks.database ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
