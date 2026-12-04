import { getCmsAccess } from "../../../../site/cms-access";
import { cmsDb } from "../../../../site/cms-store";
import { periodOf, readOverviewBundle } from "../../../(classic)/admin/overview";

export const dynamic = "force-dynamic";

/**
 * The CMS overview: counts of materials and requests for a period of 7, 30 or
 * 90 days, the requests day by day, and the latest entries of the audit log.
 */
export async function GET(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
  const days = periodOf(new URL(request.url).searchParams.get("days"));
  try {
    const db = await cmsDb();
    return Response.json(await readOverviewBundle(db, days));
  } catch (error) {
    console.error("[cms] обзор: база недоступна", error instanceof Error ? error.message : error);
    return Response.json({ error: "База недоступна" }, { status: 503 });
  }
}
