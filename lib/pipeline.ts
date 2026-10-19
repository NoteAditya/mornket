import { safeUrl } from "./security";
import { ENTITY_BY_SLUG } from "@/data/entities";
import { createHash } from "node:crypto";
import { SOURCES, ALL_SOURCES, type Source } from "@/data/sources";
import type { RawItem, Signal, Category, ChannelStatus } from "./types";
import { parseFeed } from "./parse";
import { tagVerticals, tagCategories, tagEntities, isRelevant, entityTier, extractFunding, isPhysicalAIEntity } from "./tag";

const UA = "Mozilla/5.0 (compatible; PhyAIWire/2.0; +https://phyai-wire.vercel.app)";
export const WINDOW_DAYS = 21;

export function canonical(u: string) {
  try {
    const x = new URL(u);
    x.hash = ""; x.hostname = x.hostname.replace(/^www\.|^old\.|^m\./, "");
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|ref|source|mc_|fbclid|gclid|cmpid|guccounter|smid|ncid|taid|sr_share|rss|feed)/i.test(k)) x.searchParams.delete(k);
    return (x.origin + x.pathname.replace(/\/+$/, "") + (x.search || "")).toLowerCase();
  } catch { return u.toLowerCase(); }
}
export const idOf = (u: string) => BigInt("0x" + createHash("sha1").update(canonical(u)).digest("hex").slice(0, 15)).toString(36);

const STOP = new Set("a an the and or of to in on for with from by at as is are be its it this that new how why what after over into via vs than more says said".split(" "));
const toks = (t: string) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N}$ ]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jacc = (a: Set<string>, b: Set<string>) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };

const CAT_W: Record<Category, number> = { funding: 0.6, deal: 0.6, product: 0.35, partnership: 0.3, policy: 0.3, research: 0.2, people: 0.2 };

const SOURCE_ENTITY: Record<string, string> = { a16z: "a16z", sequoia: "sequoia", lux: "lux-capital", "c-kleiner": "kleiner-perkins", "yt-figure": "figure", "yt-bd": "boston-dynamics", "yt-unitree": "unitree", "yt-1x": "1x", "yt-agility": "agility-robotics", "yt-pi": "physical-intelligence", "yt-wayve": "wayve", "yt-waymo": "waymo", "yt-nvidia": "nvidia" };
export function normalize(r: RawItem, nowMs = Date.now()): Signal | null {
  const url = safeUrl(r.url); if (!url) return null; // only http(s) links ever reach the UI
  r = { ...r, url, discussUrl: safeUrl(r.discussUrl) };
  const title = r.title.trim().slice(0, 300);
  if (!title || title.length < 12) return null;
  const summary = (r.summary || "").slice(0, 260);
  let t = Date.parse(r.publishedAt || "");
  if (!Number.isFinite(t) || t > nowMs + 3600e3) t = nowMs;
  if (nowMs - t > WINDOW_DAYS * 864e5) return null;
  const text = `${title}. ${summary}`;
  const verticals = tagVerticals(text);
  const entities = tagEntities(text);
  const scope = r.scope ?? "broad";
  const vcThesis = r.channel === "vc" && /\b(AI|robot\w*|hardware|chips?|semiconductor\w*|defen[cs]e|manufactur\w*|autonom\w*|industrial|energy|drones?|space|physical)\b/i.test(text);
  if (!vcThesis && !isRelevant(title, summary, scope, verticals, entities)) return null;
  const hint = r.entityHint ?? SOURCE_ENTITY[r.sourceId];
  if (hint && ENTITY_BY_SLUG[hint] && !entities.includes(hint)) entities.push(hint);
  if (!verticals.includes("physical-ai") && entities.some(isPhysicalAIEntity)) verticals.push("physical-ai");
  if (!verticals.length) {
    if (r.channel === "arxiv" && /cs\.AR|arch/i.test(r.sourceId)) verticals.push("hardware");
    else if (r.channel === "arxiv") verticals.push("robotics");
    else if (/semi|chip|hpc|platform|servethehome|eetimes|wiki|chipsandcheese|asianometry|morethanmoore|fabricated|electronics/i.test(r.sourceId)) verticals.push("hardware");
    else verticals.push("robotics");
  }
  let categories = tagCategories(title);
  if (r.channel === "arxiv" && !categories.includes("research")) categories = ["research", ...categories];
  const funding = categories.includes("funding") ? extractFunding(title) : undefined;
  return {
    id: idOf(r.url), title, url: r.url, summary, source: r.source, sourceId: r.sourceId, channel: r.channel,
    publishedAt: new Date(t).toISOString(), verticals: [...new Set(verticals)], categories, entities, score: 0, also: [],
    points: r.points, comments: r.comments, discussUrl: r.discussUrl, author: r.author, funding,
    _w: r.weight ?? 0.8,
  } as Signal & { _w: number };
}

export function scoreOf(s: Signal & { _w?: number }) {
  let raw = s._w ?? 0.8;
  raw += Math.min(0.8, s.categories.reduce((a, c) => a + CAT_W[c], 0));
  raw += Math.min(1, s.entities.reduce((a, e) => a + ({ 1: 0.5, 2: 0.3, 3: 0.2 } as const)[entityTier(e)], 0));
  raw += Math.min(1, 0.35 * s.also.length);
  if (s.points) raw += Math.min(0.8, Math.log10(s.points + 1) * 0.3);
  if (s.funding) raw += s.funding.amountM >= 1000 ? 0.6 : s.funding.amountM >= 100 ? 0.3 : 0.1;
  return Math.max(4, Math.min(99, Math.round((raw / 4) * 100)));
}

/** Dedupe by canonical URL, then by fuzzy title within 72h. Keeps the highest-weight source as primary. */
export function dedupe(list: (Signal & { _w?: number })[]): Signal[] {
  const byId = new Map<string, Signal & { _w?: number }>();
  for (const s of list) {
    const prev = byId.get(s.id);
    if (!prev) { byId.set(s.id, s); continue; }
    if ((s._w ?? 0) > (prev._w ?? 0)) byId.set(s.id, { ...s, also: prev.also });
  }
  const sorted = [...byId.values()].sort((a, b) => (b._w ?? 0) - (a._w ?? 0) || Date.parse(a.publishedAt) - Date.parse(b.publishedAt));
  const kept: { s: Signal & { _w?: number }; tk: Set<string> }[] = [];
  for (const s of sorted) {
    const tk = toks(s.title);
    const ts = Date.parse(s.publishedAt);
    const hit = tk.size >= 4 && kept.find((k) => Math.abs(Date.parse(k.s.publishedAt) - ts) < 72 * 3600e3 && jacc(k.tk, tk) >= 0.55);
    if (hit) {
      if (!hit.s.also.some((a) => a.url === s.url) && hit.s.sourceId !== s.sourceId && hit.s.also.length < 8) hit.s.also.push({ source: s.source, url: s.url, channel: s.channel });
      for (const e of s.entities) if (!hit.s.entities.includes(e)) hit.s.entities.push(e);
      for (const c of s.categories) if (!hit.s.categories.includes(c)) hit.s.categories.push(c);
      for (const v of s.verticals) if (!hit.s.verticals.includes(v)) hit.s.verticals.push(v);
      if (Date.parse(s.publishedAt) < Date.parse(hit.s.publishedAt)) hit.s.publishedAt = s.publishedAt;
    } else kept.push({ s, tk });
  }
  return kept.map(({ s }) => { s.score = scoreOf(s); const { _w, ...rest } = s; return rest as Signal; })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

async function fetchSource(src: Source): Promise<{ src: Source; items: RawItem[]; ok: boolean }> {
  try {
    const res = await fetch(src.url, {
      headers: { "user-agent": UA, accept: src.format === "hn" ? "application/json" : "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5" },
      signal: AbortSignal.timeout(9000), next: { revalidate: 600, tags: ["feeds"] },
    });
    if (!res.ok) return { src, items: [], ok: false };
    const body = await res.text();
    return { src, items: parseFeed(body, src), ok: true };
  } catch { return { src, items: [], ok: false }; }
}

export async function sweep(): Promise<{ items: Signal[]; ok: string[]; failed: string[]; channels: ChannelStatus[] }> {
  const results = await Promise.all(SOURCES.map(fetchSource));
  const now = Date.now();
  const norm = results.flatMap((r) => r.items.map((i) => normalize(i, now)).filter(Boolean) as Signal[]);
  const items = dedupe(norm);
  const at = new Date().toISOString();
  const byCh = new Map<string, { ok: number; fail: number }>();
  for (const r of results) { const c = byCh.get(r.src.channel) ?? { ok: 0, fail: 0 }; r.ok ? c.ok++ : c.fail++; byCh.set(r.src.channel, c); }
  const channels: ChannelStatus[] = [...byCh.entries()].map(([channel, c]) => ({ channel: channel as any, state: c.ok ? "live" : "error", checkedAt: at, count: items.filter((i) => i.channel === channel).length, note: `${c.ok}/${c.ok + c.fail} feeds responding` }));
  return { items, ok: results.filter((r) => r.ok).map((r) => r.src.id), failed: results.filter((r) => !r.ok).map((r) => r.src.id), channels };
}

const SRC_W = new Map(ALL_SOURCES.map((s) => [s.id, s.weight]));
const CH_W: Record<string, number> = { x: 0.8, reddit: 0.6, github: 0.7, publisher: 1, substack: 1, vc: 1, company: 1, arxiv: 0.8, hn: 0.9 };
export const weightOf = (s: Pick<Signal, "sourceId" | "channel">) => SRC_W.get(s.sourceId) ?? CH_W[s.channel] ?? 0.7;

/** Merge new signals into an archive list (dedupe, window, cap). */
export function mergeArchive(prev: Signal[], next: Signal[], cap = 2200): Signal[] {
  const prep = (s: Signal) => ({ ...s, also: [...s.also], entities: [...s.entities], categories: [...s.categories], verticals: [...s.verticals], _w: weightOf(s) });
  const all = dedupe([...next.map(prep), ...prev.map(prep)]);
  const cutoff = Date.now() - WINDOW_DAYS * 864e5;
  return all.filter((s) => Date.parse(s.publishedAt) >= cutoff).slice(0, cap);
}
