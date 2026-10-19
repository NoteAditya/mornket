import { refreshArchive } from "@/lib/refresh";
import { bearerOk, rateLimited, deny } from "@/lib/security";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

async function run() {
  try { const r = await refreshArchive(); return Response.json({ ok: true, at: new Date().toISOString(), total: r.total, added: r.added, wrote: r.wrote }, { headers: { "cache-control": "no-store" } }); }
  catch { return deny(500, "refresh failed"); }
}
// GET is used only by Vercel Cron, which sends `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: Request) {
  if (rateLimited(req, "cron", 10, 10 * 60_000)) return deny(429, "rate limited");
  if (!bearerOk(req, process.env.CRON_SECRET)) return deny(401, "unauthorized");
  return run();
}
// POST is the GitHub Actions backstop (REFRESH_TOKEN).
export async function POST(req: Request) {
  if (rateLimited(req, "refresh", 10, 10 * 60_000)) return deny(429, "rate limited");
  if (!bearerOk(req, process.env.REFRESH_TOKEN)) return deny(401, "unauthorized");
  return run();
}
