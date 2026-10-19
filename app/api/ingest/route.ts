import { timingSafeEqual } from "node:crypto";
import { refreshArchive } from "@/lib/refresh";
import type { RawItem, ChannelStatus } from "@/lib/types";

export const maxDuration = 60;
const CHANNELS = new Set(["publisher", "substack", "vc", "reddit", "x", "arxiv", "github", "hn", "company"]);
function authed(req: Request) {
  const want = process.env.INGEST_TOKEN; const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!want || !got || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
export async function POST(req: Request) {
  if (!authed(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  let body: { items?: RawItem[]; channels?: ChannelStatus[] };
  try { body = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const items = (body.items ?? []).slice(0, 600).filter((i) => i && typeof i.title === "string" && typeof i.url === "string" && /^https?:\/\//.test(i.url) && CHANNELS.has(i.channel))
    .map((i) => ({ title: i.title.slice(0, 300), url: i.url.slice(0, 600), summary: (i.summary ?? "").slice(0, 400), publishedAt: i.publishedAt, source: String(i.source ?? i.channel).slice(0, 80), sourceId: String(i.sourceId ?? `ingest-${i.channel}`).slice(0, 60), channel: i.channel, points: typeof i.points === "number" ? i.points : undefined, author: i.author?.slice(0, 60), discussUrl: i.discussUrl?.slice(0, 600), scope: i.scope === "domain" ? "domain" : i.scope === "broad" ? "broad" : undefined, entityHint: typeof i.entityHint === "string" ? i.entityHint.slice(0, 60) : undefined } as RawItem));
  const channels = (body.channels ?? []).filter((c) => CHANNELS.has(c.channel)).map((c) => ({ channel: c.channel, state: c.state, note: c.note?.slice(0, 120), checkedAt: new Date().toISOString(), count: c.count }));
  try { return Response.json({ ok: true, ...(await refreshArchive(items, channels)) }); }
  catch (e) { console.error("ingest failed", e instanceof Error ? e.message : e); return Response.json({ ok: false, error: "store error" }, { status: 500 }); }
}
export function GET() { return Response.json({ error: "method not allowed" }, { status: 405 }); }
