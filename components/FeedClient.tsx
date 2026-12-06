"use client";
import { useEffect, useMemo, useState } from "react";
import type { Signal, Category } from "@/lib/types";
import type { Channel } from "@/data/sources";
import { CHANNEL_LABEL } from "@/data/sources";
import { SignalRow } from "./SignalRow";
import { VKey } from "./Bits";
import { ago, CAT_LABEL, VERT_LABEL } from "@/lib/format";
import { useWatch } from "./watch";
import { ENTITY_BY_SLUG } from "@/data/entities";

type V = "all" | "physical-ai" | "robotics" | "hardware";
const RANGES = { "24h": 24, "7d": 168, "21d": 504 } as const;
type Range = keyof typeof RANGES;

export function FeedClient({ initial, channels, entity }: { initial: Signal[]; channels: Channel[]; entity?: string }) {
  const [items, setItems] = useState(initial);
  const [pending, setPending] = useState<Signal[]>([]);
  const [v, setV] = useState<V>("all"); const [ch, setCh] = useState<Channel[]>([]); const [cat, setCat] = useState<Category[]>([]);
  const [range, setRange] = useState<Range>("7d"); const [q, setQ] = useState(""); const [watchOnly, setWatchOnly] = useState(false);
  const [sort, setSort] = useState<"latest" | "signal">("latest"); const [limit, setLimit] = useState(50); const [now, setNow] = useState(() => Date.now());
  const [ent, setEnt] = useState<string | undefined>(entity); const [chatter, setChatter] = useState(false);
  const watch = useWatch();

  useEffect(() => { // read URL state once
    const p = new URLSearchParams(location.search);
    const vv = p.get("v"); if (vv && ["physical-ai", "robotics", "hardware"].includes(vv)) setV(vv as V);
    if (p.get("ch")) setCh(p.get("ch")!.split(",") as Channel[]); if (p.get("cat")) setCat(p.get("cat")!.split(",") as Category[]);
    const r = p.get("range"); if (r && r in RANGES) setRange(r as Range); if (p.get("q")) setQ(p.get("q")!); if (p.get("watch")) setWatchOnly(true);
    if (p.get("sort") === "signal") setSort("signal"); if (p.get("chatter")) setChatter(true); if (p.get("e")) setEnt(p.get("e")!);
  }, []);
  useEffect(() => { // write URL state
    if (entity) return;
    const p = new URLSearchParams();
    if (v !== "all") p.set("v", v); if (ch.length) p.set("ch", ch.join(",")); if (cat.length) p.set("cat", cat.join(","));
    if (range !== "7d") p.set("range", range); if (q) p.set("q", q); if (watchOnly) p.set("watch", "1"); if (sort !== "latest") p.set("sort", sort); if (chatter) p.set("chatter", "1"); if (ent) p.set("e", ent);
    const s = p.toString(); history.replaceState(null, "", s ? `?${s}` : location.pathname);
  }, [v, ch, cat, range, q, watchOnly, sort, ent, entity, chatter]);
  useEffect(() => { // near-real-time polling on server hosts (disabled in static GitHub Pages snapshot)
    if (process.env.NEXT_PUBLIC_GITHUB_PAGES === "true") return;
    const tick = async () => {
      setNow(Date.now());
      if (document.visibilityState !== "visible") return;
      try {
        const latest = items[0]?.publishedAt ?? new Date(0).toISOString();
        const r = await fetch(`/api/signals?since=${encodeURIComponent(latest)}&limit=80`, { cache: "no-store" });
        if (!r.ok) return; const j = (await r.json()) as { items: Signal[] };
        const have = new Set([...items, ...pending].map((i) => i.id));
        const fresh = j.items.filter((i) => !have.has(i.id) && (!entity || i.entities.includes(entity)));
        if (fresh.length) setPending((p) => [...fresh, ...p]);
      } catch {}
    };
    const id = setInterval(tick, 90_000); return () => clearInterval(id);
  }, [items, pending, entity]);

  const out = useMemo(() => {
    const t = q.trim().toLowerCase(); const lim = now - RANGES[range] * 3600e3;
    const f = items.filter((s) => Date.parse(s.publishedAt) >= lim && (v === "all" || s.verticals.includes(v)) && (!ch.length || ch.includes(s.channel)) && (!cat.length || s.categories.some((c) => cat.includes(c)))
      && (chatter || ch.includes(s.channel) || !(s.channel === "reddit" || s.channel === "x") || s.entities.length > 0 || s.categories.length > 0 || s.also.length > 0)
      && (!watchOnly || s.entities.some((e) => watch.includes(e))) && (!ent || s.entities.includes(ent)) && (!t || (s.title + " " + s.summary + " " + s.source).toLowerCase().includes(t)));
    return sort === "signal" ? [...f].sort((a, b) => b.score - a.score) : f;
  }, [items, v, ch, cat, range, q, watchOnly, watch, sort, now, ent, chatter]);

  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const s of items) c[s.channel] = (c[s.channel] ?? 0) + 1; return c; }, [items]);
  const tog = <T,>(arr: T[], x: T, set: (a: T[]) => void) => set(arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);

  return (
    <>
      <div className="feedbar">
        <div className="fb-row">
          <div className="switch" role="group" aria-label="Vertical">
            {(["all", "physical-ai", "robotics", "hardware"] as V[]).map((x) => (
              <button key={x} type="button" aria-pressed={v === x} onClick={() => setV(x)}>{x !== "all" ? <VKey v={x} /> : null}{x === "all" ? "All" : VERT_LABEL[x]}</button>
            ))}
          </div>
          <label className="fsearch">
            <span className="sr">Filter signals</span>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M9.3 9.3L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by keyword" />
          </label>
          <select className="fsel" value={range} onChange={(e) => setRange(e.target.value as Range)} aria-label="Time range"><option value="24h">Last 24h</option><option value="7d">Last 7 days</option><option value="21d">Last 21 days</option></select>
          <select className="fsel" value={sort} onChange={(e) => setSort(e.target.value as "latest" | "signal")} aria-label="Sort"><option value="latest">Latest first</option><option value="signal">Strongest signal</option></select>
        </div>
        <div className="fb-row scroll" role="group" aria-label="Channels">
          {!entity ? <button type="button" className="chip" aria-pressed={watchOnly} onClick={() => setWatchOnly(!watchOnly)}>★ Watchlist{watch.length ? <span className="c">{watch.length}</span> : null}</button> : null}
          <button type="button" className="chip" aria-pressed={chatter} onClick={() => setChatter(!chatter)} title="Community posts with no tracked entity or category are hidden by default">{chatter ? "Chatter shown" : "Chatter hidden"}</button>
          {channels.map((c) => <button key={c} type="button" className="chip" aria-pressed={ch.includes(c)} onClick={() => tog(ch, c, setCh)}>{CHANNEL_LABEL[c]}<span className="c">{counts[c] ?? 0}</span></button>)}
          <span aria-hidden="true" style={{ width: 1, alignSelf: "stretch", background: "var(--rule-2)", margin: "0 4px", flex: "none" }} />
          {(Object.keys(CAT_LABEL) as Category[]).map((c) => <button key={c} type="button" className="chip" aria-pressed={cat.includes(c)} onClick={() => tog(cat, c, setCat)}>{CAT_LABEL[c]}</button>)}
          {ent && !entity ? <button type="button" className="chip" aria-pressed onClick={() => setEnt(undefined)}>{ENTITY_BY_SLUG[ent]?.name ?? ent} ✕</button> : null}
        </div>
      </div>
      {pending.length ? <div className="fresh"><button type="button" onClick={() => { setItems((i) => [...pending, ...i].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))); setPending([]); window.scrollTo({ top: 0 }); }}>↑ {pending.length} new signal{pending.length > 1 ? "s" : ""}</button></div> : null}
      <p className="k" style={{ margin: "14px 0 0" }} aria-live="polite">{out.length} signal{out.length === 1 ? "" : "s"}{watchOnly && !watch.length ? " · star entities to build your watchlist" : ""}</p>
      {out.length ? (
        <ul className="rows">{out.slice(0, limit).map((s) => <SignalRow key={s.id} s={s} rel={ago(s.publishedAt, now)} />)}</ul>
      ) : <div className="empty">No signals match these filters yet.</div>}
      {out.length > limit ? <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}><button type="button" className="btn" onClick={() => setLimit((l) => l + 60)}>Show more · {out.length - limit} left</button></div> : null}
    </>
  );
}
