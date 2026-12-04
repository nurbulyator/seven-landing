import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

/**
 * Rebuilds every prerendered page and the sitemap from what the database holds
 * now. Called by the deploy right after the new release is up.
 *
 * Why it exists: pages are prerendered by `next build`, and the build has no
 * database, so a fresh release serves the shipped defaults — contacts, texts,
 * CMS entries in the sitemap — until each page's periodic refresh. This makes
 * the first real visit after a deploy see the CMS content.
 *
 * Off unless REVALIDATE_TOKEN is set; the token goes in `Authorization: Bearer`.
 */
function authorised(request: Request) {
  const token = process.env.REVALIDATE_TOKEN?.trim() ?? "";
  if (token.length < 32) return null;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expected = Buffer.from(token);
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function POST(request: Request) {
  const allowed = authorised(request);
  if (allowed === null) return Response.json({ error: "Не настроено" }, { status: 404 });
  if (!allowed) return Response.json({ error: "Нет доступа" }, { status: 401 });

  // The root layout covers every page of every section; the sitemap is a
  // route of its own.
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  return Response.json({ ok: true });
}
