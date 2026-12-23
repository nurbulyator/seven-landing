import { siteOrigin } from "../site-origin.ts";

/** The configured CMS origin includes the HTTPS port but never the demo basePath.
 * Do not derive it from client-controlled forwarding headers. */
export function rejectForeignWrite(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  const host = request.headers.get("host")?.toLowerCase();
  const expected = new URL(siteOrigin);
  const localDev = process.env.NODE_ENV === "development" && origin === `http://${host}`;
  if ((fetchSite !== null && fetchSite !== "same-origin") ||
      (!localDev && (origin !== expected.origin || host !== expected.host))) {
    return Response.json({ error: "Запрос отклонён" }, { status: 403 });
  }
  return null;
}

export function mediaType(request: Request) {
  return request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
}

function invalid(status = 400) {
  return Response.json({ error: status === 413 ? "Слишком большой запрос" : "Некорректные данные" }, { status });
}

// Count bytes before JSON/multipart parsing, including when Content-Length is absent.
async function readBytes(request: Request, limit: number): Promise<Buffer | Response> {
  if (Number(request.headers.get("content-length")) > limit) return invalid(413);
  const reader = request.body?.getReader();
  if (!reader) return invalid();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, size);
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return invalid(413);
      }
      chunks.push(value);
    }
  } catch {
    return invalid();
  } finally {
    reader.releaseLock();
  }
}

export async function readJsonObject(request: Request, limit: number): Promise<Record<string, unknown> | Response> {
  if (mediaType(request) !== "application/json") return invalid(415);
  const bytes = await readBytes(request, limit);
  if (bytes instanceof Response) return bytes;
  try {
    const input = JSON.parse(bytes.toString("utf8"));
    return input && typeof input === "object" && !Array.isArray(input) ? input : invalid();
  } catch {
    return invalid();
  }
}

export async function readEditorJson(request: Request) {
  return rejectForeignWrite(request) ?? readJsonObject(request, 2 * 1024 * 1024);
}

export async function readForm(request: Request, limit: number) {
  if (mediaType(request) !== "multipart/form-data" && mediaType(request) !== "application/x-www-form-urlencoded") return invalid(415);
  const bytes = await readBytes(request, limit);
  if (bytes instanceof Response) return bytes;
  try {
    return await new Response(new Uint8Array(bytes), { headers: { "content-type": request.headers.get("content-type")! } }).formData();
  } catch {
    return invalid();
  }
}
