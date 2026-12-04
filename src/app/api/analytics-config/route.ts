
export const dynamic = "force-dynamic";
export async function GET() {
  const counterId = String(process.env.YANDEX_METRIKA_COUNTER_ID ?? "").trim();
  return Response.json({ counterId: /^\d+$/.test(counterId) ? counterId : null }, { headers: { "cache-control": "public, max-age=300" } });
}
