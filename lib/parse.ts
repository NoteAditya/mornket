import { XMLParser } from "fast-xml-parser";
import type { Source } from "@/data/sources";
import type { RawItem } from "./types";

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text", processEntities: true, htmlEntities: true, trimValues: true });
const arr = <T,>(x: T | T[] | undefined): T[] => (x == null ? [] : Array.isArray(x) ? x : [x]);
const txt = (x: unknown): string => {
  if (x == null) return "";
  if (typeof x === "string" || typeof x === "number") return String(x);
  if (Array.isArray(x)) return txt(x[0]);
  if (typeof x === "object") { const o = x as Record<string, unknown>; return txt(o["#text"] ?? o["@_href"] ?? ""); }
  return "";
};
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
export const clean = (s: string) => s
  .replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (e.startsWith("#x") ? String.fromCodePoint(parseInt(e.slice(2), 16)) : e.startsWith("#") ? String.fromCodePoint(+e.slice(1)) : m))
  .replace(/\s+/g, " ").replace(/The post .{0,200} appeared first on .*$/i, "").replace(/\[\s*(…|\.\.\.)\s*\]/g, "…").trim();
const cut = (s: string, n = 240) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n) > 80 ? s.lastIndexOf(" ", n) : n).replace(/[,;:\s]+$/, "") + "…" : s);

function linkOf(e: Record<string, unknown>): string {
  const l = e.link;
  if (typeof l === "string") return l;
  for (const x of arr(l as unknown)) {
    if (typeof x === "string") return x;
    const o = x as Record<string, string>;
    if (o["@_href"] && (!o["@_rel"] || o["@_rel"] === "alternate")) return o["@_href"];
  }
  return txt(e.guid) || txt(e.id);
}

export function parseFeed(body: string, src: Source): RawItem[] {
  if (src.format === "hn") {
    const j = JSON.parse(body) as { hits: { title: string; url?: string; objectID: string; created_at: string; points: number; num_comments: number; author: string }[] };
    return j.hits.filter((h) => h.title).map((h) => ({
      title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, summary: "", publishedAt: h.created_at,
      source: "Hacker News", sourceId: src.id, channel: "hn", weight: src.weight, scope: src.scope, points: h.points, comments: h.num_comments,
      author: h.author, discussUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
    }));
  }
  const doc = xml.parse(body) as Record<string, any>;
  const items: Record<string, unknown>[] = doc?.rss?.channel?.item ? arr(doc.rss.channel.item) : doc?.feed?.entry ? arr(doc.feed.entry) : doc?.["rdf:RDF"]?.item ? arr(doc["rdf:RDF"].item) : [];
  return items.slice(0, 60).map((e) => {
    const title = clean(txt(e.title));
    let url = linkOf(e).trim();
    const summary = cut(clean(txt(e.description ?? e.summary ?? e["content:encoded"] ?? e.content ?? e["media:group"] ?? "")));
    const publishedAt = txt(e.pubDate ?? e.published ?? e.updated ?? e["dc:date"] ?? e["a10:updated"]);
    let author = txt(e["dc:creator"] ?? (e.author as any)?.name ?? e.author);
    if (src.channel === "reddit") author = author.replace(/^\/?u\//, "");
    if (src.format === "arxiv") url = url.replace(/v\d+$/, "");
    return { title, url, summary: src.channel === "reddit" ? "" : summary, publishedAt, source: src.name, sourceId: src.id, channel: src.channel, weight: src.weight, scope: src.scope, author: author || undefined };
  }).filter((i) => i.title && /^https?:\/\//.test(i.url));
}
