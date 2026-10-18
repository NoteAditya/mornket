"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { WatchStar } from "./WatchStar";
import { useWatch } from "./watch";
import { VKey } from "./Bits";
import { VERT_LABEL } from "@/lib/format";
import type { Vertical } from "@/data/deals";

export type Card = { slug: string; name: string; kind: string; verticals: Vertical[]; segment?: string; focus: string; mentions: number; latest?: { title: string; when: string } };
const KINDS = [["all", "All"], ["startup", "Startups"], ["giant", "Giants"], ["investor", "Investors"], ["founder", "People"]] as const;
const KL: Record<string, string> = { startup: "Startup", giant: "Giant", investor: "Investor", founder: "Person" };

export function EntityDirectory({ cards }: { cards: Card[] }) {
  const [k, setK] = useState<string>("all"); const [v, setV] = useState<"all" | Vertical>("all"); const [q, setQ] = useState(""); const [w, setW] = useState(false);
  const watch = useWatch();
  const list = useMemo(() => cards.filter((c) => (k === "all" || c.kind === k) && (v === "all" || c.verticals.includes(v)) && (!w || watch.includes(c.slug)) && (!q || (c.name + c.focus + (c.segment ?? "")).toLowerCase().includes(q.toLowerCase()))), [cards, k, v, q, w, watch]);
  return (
    <>
      <div className="feedbar">
        <div className="fb-row">
          <div className="switch" role="group" aria-label="Type">{KINDS.map(([id, l]) => <button key={id} type="button" aria-pressed={k === id} onClick={() => setK(id)}>{l}</button>)}</div>
          <div className="switch" role="group" aria-label="Vertical">
            {(["all", "physical-ai", "robotics", "hardware"] as const).map((x) => <button key={x} type="button" aria-pressed={v === x} onClick={() => setV(x)}>{x !== "all" ? <VKey v={x} /> : null}{x === "all" ? "Any vertical" : VERT_LABEL[x]}</button>)}
          </div>
          <label className="fsearch"><span className="sr">Filter entities</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or focus" /></label>
          <button type="button" className="chip" aria-pressed={w} onClick={() => setW(!w)}>★ Watchlist{watch.length ? <span className="c">{watch.length}</span> : null}</button>
        </div>
      </div>
      <p className="k" style={{ margin: "14px 0" }}>{list.length} entities</p>
      <div className="ents">
        {list.map((c) => (
          <article key={c.slug} className="card ent">
            <span className="star"><WatchStar slug={c.slug} name={c.name} /></span>
            <span className="kind">{KL[c.kind]}{c.segment ? ` · ${c.segment}` : ""}</span>
            <h3><Link href={`/e/${c.slug}`}>{c.name}</Link></h3>
            <p>{c.focus}</p>
            {c.latest ? <p style={{ fontSize: 12.5, color: "var(--ink-3)" }}><span className="mono">{c.latest.when}</span> · {c.latest.title.length > 90 ? c.latest.title.slice(0, 88) + "…" : c.latest.title}</p> : null}
            <div className="ft">{c.verticals.map((x) => <span key={x} className="tag"><VKey v={x} />{VERT_LABEL[x]}</span>)}<span className="tag" style={{ marginLeft: "auto" }}>{c.mentions} signals</span></div>
          </article>
        ))}
      </div>
    </>
  );
}
