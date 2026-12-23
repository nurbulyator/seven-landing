import { isImageType } from "../../../../site/lib/media-types";
import { cmsDb } from "../../../../site/cms-store";
import { getMediaObject } from "../../../../site/lib/storage";

export const dynamic = "force-dynamic";

const ASSET_QUERY =
  'SELECT object_key AS "objectKey", content_type AS "contentType", filename FROM media_assets WHERE id = ? LIMIT 1';

type Asset = { objectKey: string; contentType: string; filename: string };

/** Nothing here to serve. Uncached, so a later upload is not shadowed by a 404. */
function missing() {
  return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
}

/**
 * A dependency is down, which is not the same as the asset not existing —
 * every other route in this app answers 503 for that. Uncached and with
 * Retry-After, so the browser tries again once storage is back instead of
 * remembering a hole where the image was.
 */
function unavailable() {
  return new Response("Media temporarily unavailable", {
    status: 503,
    headers: { "cache-control": "no-store", "retry-after": "30" },
  });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: value } = await context.params;
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1 || String(id) !== value) return missing();

  // Both of these threw straight out of the handler before. Next answered 500,
  // and because this route backs an <img> the only visible symptom was a
  // broken image with a stack trace in the server log.
  let asset: Asset | null;
  try {
    const db = await cmsDb();
    asset = await db.prepare(ASSET_QUERY).bind(id).first<Asset>();
  } catch (error) {
    console.error(`media ${id}: database unavailable`, error);
    return unavailable();
  }
  if (!asset || (!isImageType(asset.contentType) && asset.contentType !== "image/svg+xml")) return missing();

  let object;
  try {
    // getMediaObject already maps a missing key to null and rethrows the rest,
    // so anything caught here is the storage itself being unreachable.
    object = await getMediaObject(asset.objectKey);
  } catch (error) {
    console.error(`media ${id}: object storage unavailable`, error);
    return unavailable();
  }
  if (!object) return missing();

  const headers = new Headers({
    "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
    "content-type": asset.contentType,
    "x-content-type-options": "nosniff",
    "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(asset.filename)}`,
  });
  if (object.contentLength) headers.set("content-length", String(object.contentLength));
  // Also sandbox legacy SVGs and prevent storage metadata from turning a file into HTML.
  headers.set("content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
  return new Response(object.body, { headers });
}
