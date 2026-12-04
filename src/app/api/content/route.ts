import { publishedEntries, publishedEntry } from "../../../site/cms-content";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const collection = url.searchParams.get("collection")?.slice(0, 48) ?? "";
  const slug = url.searchParams.get("slug")?.slice(0, 100);
  if (!collection) return Response.json({ error: "Не указана коллекция" }, { status: 400 });
  // The query lives in cms-content so the server components that render this
  // same content cannot drift from what the API returns.
  if (slug) {
    try {
      return Response.json({ entry: await publishedEntry(collection, slug) });
    } catch {
      return Response.json({ error: "Материалы временно недоступны" }, { status: 503 });
    }
  }
  return Response.json({ entries: await publishedEntries(collection) });
}
