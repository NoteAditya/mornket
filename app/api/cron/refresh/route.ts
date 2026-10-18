import { refreshArchive } from "@/lib/refresh";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  try { return Response.json({ ok: true, ...(await refreshArchive()) }); } catch { return Response.json({ ok: false }, { status: 500 }); }
}
