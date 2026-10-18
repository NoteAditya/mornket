import { timingSafeEqual } from "node:crypto";
import { refreshArchive } from "@/lib/refresh";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const eq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function authed(req: Request) {
  const got = req.headers.get("authorization") || "";
  return [process.env.CRON_SECRET, process.env.REFRESH_TOKEN].some((t) => !!t && eq(got, `Bearer ${t}`));
}
export async function GET(req: Request) {
  if (!authed(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try { return Response.json({ ok: true, at: new Date().toISOString(), ...(await refreshArchive()) }); } catch { return Response.json({ ok: false }, { status: 500 }); }
}
export const POST = GET;
