import { refreshArchive } from "@/lib/refresh";
import { bearerOk, rateLimited, readJson, safeUrl, plain, deny } from "@/lib/security";
import type { RawItem, ChannelStatus } from "@/lib/types";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
const CHANNELS = new Set(["publisher", "substack", "vc", "reddit", "x", "arxiv", "github", "hn", "company"]);
const STATES = new Set(["live", "needs-access", "paused", "error"]);
const MAX_BYTES = 1_000_000;

type Body = { items?: unknown[]; channels?: unknown[] };
export async function POST(req: Request) {
  if (rateLimited(req, "ingest", 20, 10 * 60_000)) return deny(429, "rate limited");
  if (!bearerOk(req, process.env.INGEST_TOKEN)) return deny(401, "unauthorized");
  const body = await readJson<Body>(req, MAX_BYTES);
  if (!body || typeof body !== "object" || (body.items && !Array.isArray(body.items)) || (body.channels && !Array.isArray(body.channels))) return deny(400, "invalid body");
  const items: RawItem[] = [];
  for (const raw of (body.items ?? []).slice(0, 600)) {
    if (!raw || typeof raw !== "object") continue;
    const i = raw as Record<string, unknown>;
    const url = safeUrl(i.url); const title = plain(i.title, 300); const channel = String(i.channel);
    if (!url || title.length < 12 || !CHANNELS.has(channel)) continue;
    const pub = typeof i.publishedAt === "string" && !Number.isNaN(Date.parse(i.publishedAt)) ? i.publishedAt : undefined;
    items.push({
      title, url, summary: plain(i.summary, 400), publishedAt: pub, source: plain(i.source, 80) || channel, sourceId: plain(i.sourceId, 60).replace(/[^\w.-]/g, "") || `ingest-${channel}`,
      channel: channel as RawItem["channel"], points: typeof i.points === "number" && Number.isFinite(i.points) ? Math.max(0, Math.round(i.points)) : undefined,
      author: plain(i.author, 60) || undefined, discussUrl: safeUrl(i.discussUrl), scope: i.scope === "domain" ? "domain" : i.scope === "broad" ? "broad" : undefined,
      entityHint: typeof i.entityHint === "string" && /^[a-z0-9-]{1,60}$/.test(i.entityHint) ? i.entityHint : undefined,
    });
  }
  const channels: ChannelStatus[] = [];
  for (const raw of (body.channels ?? []).slice(0, 20)) {
    const c = (raw || {}) as Record<string, unknown>;
    if (!CHANNELS.has(String(c.channel)) || !STATES.has(String(c.state))) continue;
    channels.push({ channel: c.channel as ChannelStatus["channel"], state: c.state as ChannelStatus["state"], note: plain(c.note, 120) || undefined, checkedAt: new Date().toISOString(), count: typeof c.count === "number" ? Math.max(0, Math.round(c.count)) : undefined });
  }
  try { const r = await refreshArchive(items, channels); return Response.json({ ok: true, total: r.total, added: r.added, ingested: r.ingested }, { headers: { "cache-control": "no-store" } }); }
  catch (e) { console.error("ingest failed", e instanceof Error ? e.message : "unknown"); return deny(500, "store error"); }
}
const notAllowed = () => new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers: { allow: "POST", "content-type": "application/json" } });
export { notAllowed as GET, notAllowed as PUT, notAllowed as PATCH, notAllowed as DELETE };
