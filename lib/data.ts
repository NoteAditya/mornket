import { cache } from "react";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sweep, mergeArchive } from "./pipeline";
import { readArchive } from "./store";
import type { Signal, ChannelStatus } from "./types";
import { ENTITIES } from "@/data/entities";
import type { Channel } from "@/data/sources";

export interface Feed { items: Signal[]; generatedAt: string; liveSources: number; failedSources: number; channels: ChannelStatus[]; archivedAt?: string }

export const getFeed = cache(async (): Promise<Feed> => {
  if (process.env.GITHUB_PAGES === "true" && process.env.MORNKET_USE_BUILD_CACHE === "1") {
    const cachePath = join(process.cwd(), "scripts", ".pages_feed_cache.json");
    if (existsSync(cachePath)) {
      return JSON.parse(readFileSync(cachePath, "utf8")) as Feed;
    }
  }
  const [live, archive] = await Promise.all([sweep(), readArchive()]);
  const items = archive?.items?.length ? mergeArchive(archive.items, live.items) : live.items;
  const arch = new Map((archive?.channels ?? []).map((c) => [c.channel, c]));
  const recent = (c?: ChannelStatus) => !!c && c.state === "live" && Date.now() - Date.parse(c.checkedAt) < 3 * 3600e3;
  const extra = [...arch.values()].filter((c) => !live.channels.some((l) => l.channel === c.channel));
  const channels = [...live.channels.map((c) => ({ ...c, state: c.state === "live" || recent(arch.get(c.channel)) ? "live" as const : c.state })), ...extra]
    .map((c) => ({ ...c, count: items.filter((i) => i.channel === c.channel).length }));
  for (const ch of ["x"] as Channel[]) if (!channels.some((c) => c.channel === ch)) channels.push({ channel: ch, state: "needs-access", checkedAt: new Date().toISOString(), note: "awaiting account access", count: 0 });
  return { items, generatedAt: new Date().toISOString(), liveSources: live.ok.length, failedSources: live.failed.length, channels, archivedAt: archive?.updatedAt };
});

const H = 3600e3;
export function topSignals(items: Signal[], n = 5, windowH = 36) {
  const now = Date.now();
  const EVERGREEN = /^(how to|how do|what is|what are|why you|the best|guide|tips|\d+ (ways|tips|things))\b|collaboration request|\?$/i;
  const eligible = (s: Signal) => s.channel !== "arxiv" && !EVERGREEN.test(s.title) && (s.entities.length > 0 || s.categories.some((c) => c !== "people")) &&
    (s.channel === "reddit" || s.channel === "x" ? s.also.length > 0 : s.channel === "hn" ? (s.points ?? 0) >= 150 && s.entities.length > 0 : true);
  const ranked = items.filter((s) => now - Date.parse(s.publishedAt) < windowH * H && eligible(s))
    .map((s) => ({ s, r: s.score * Math.exp(-(now - Date.parse(s.publishedAt)) / (30 * H)) }))
    .sort((a, b) => b.r - a.r);
  const out: Signal[] = []; const srcSeen = new Map<string, number>(); const entSeen = new Map<string, number>();
  for (const { s } of ranked) {
    if ((srcSeen.get(s.sourceId) ?? 0) >= 1) continue;
    if (s.entities.some((e) => (entSeen.get(e) ?? 0) >= 2)) continue;
    out.push(s); srcSeen.set(s.sourceId, 1); s.entities.forEach((e) => entSeen.set(e, (entSeen.get(e) ?? 0) + 1));
    if (out.length >= n) break;
  }
  if (out.length < n) for (const { s } of ranked) { if (!out.includes(s)) out.push(s); if (out.length >= n) break; }
  return out;
}

export function trending(items: Signal[], n = 10) {
  const now = Date.now();
  const recent = new Map<string, number>(); const base = new Map<string, number>();
  for (const s of items) {
    const age = now - Date.parse(s.publishedAt);
    for (const e of s.entities) {
      if (age < 48 * H) recent.set(e, (recent.get(e) ?? 0) + 1 + s.score / 100);
      else if (age < 9 * 24 * H) base.set(e, (base.get(e) ?? 0) + (1 + s.score / 100) / 3.5);
    }
  }
  return [...recent.entries()].map(([slug, r]) => {
    const b = base.get(slug) ?? 0; const ent = ENTITIES.find((e) => e.slug === slug)!;
    return { slug, ent, mentions: items.filter((s) => s.entities.includes(slug) && now - Date.parse(s.publishedAt) < 48 * H).length, heat: r, delta: b ? (r - b) / b : 1 };
  }).filter((x) => x.ent).sort((a, b) => b.heat - a.heat || b.mentions - a.mentions).slice(0, n);
}

export function volumeSeries(items: Signal[], hours = 48, bucketH = 2) {
  const now = Date.now(); const n = Math.ceil(hours / bucketH);
  const b = Array.from({ length: n }, () => 0);
  for (const s of items) { const age = (now - Date.parse(s.publishedAt)) / H; if (age >= 0 && age < hours) b[n - 1 - Math.floor(age / bucketH)] += 1; }
  return b;
}

export function detectedDeals(items: Signal[]) {
  const seen = new Set<string>();
  return items.filter((s) => s.funding && s.categories.includes("funding")).filter((s) => {
    const k = (s.entities[0] || s.funding!.company || s.title).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true;
  });
}

export function forEntity(items: Signal[], slug: string) { return items.filter((s) => s.entities.includes(slug)); }
