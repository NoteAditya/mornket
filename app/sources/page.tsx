import type { Metadata } from "next";
import { ALL_SOURCES as SOURCES, CHANNEL_LABEL, type Channel } from "@/data/sources";
import { getFeed } from "@/lib/data";
import { Source } from "@/components/Bits";
import { istStamp } from "@/lib/format";

export const revalidate = 600;
export const metadata: Metadata = { title: "Sources & channels", description: "Every publisher, newsletter, lab, VC and community PhyAI Wire reads, and the live status of each channel." };
const ORDER: Channel[] = ["publisher", "substack", "vc", "company", "arxiv", "github", "hn", "reddit", "x"];
const STATE: Record<string, string> = { live: "Live", "needs-access": "Awaiting access", paused: "Paused", error: "Not responding" };

export default async function Sources() {
  const feed = await getFeed();
  const ch = new Map(feed.channels.map((c) => [c.channel, c]));
  return (
    <div className="wrap">
      <header className="ph">
        <p className="k">{SOURCES.length} direct feeds · no news aggregators</p>
        <h1>Sources &amp; channels</h1>
        <p>PhyAI Wire reads publishers, newsletters, labs, VC firms and communities directly. Headlines always link to the original. Community posts (Reddit, Hacker News, X) are weighted lower than reporting.</p>
      </header>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {ORDER.map((c) => { const s = ch.get(c); return (
          <div className="kpi" key={c}><span className="k">{CHANNEL_LABEL[c]}</span><div className="v" style={{ fontSize: 26 }}>{s ? (s.note === "Session expired" ? "Session expired" : STATE[s.state]) : "Live"}</div><div className="s">{s?.count != null ? `${s.count} signals · ` : ""}{s?.checkedAt ? istStamp(s.checkedAt) : ""}</div></div>
        ); })}
      </div>
      {ORDER.map((c) => { const list = SOURCES.filter((s) => s.channel === c); if (!list.length) return null; return (
        <section key={c} className="sec">
          <div className="sh"><h2>{CHANNEL_LABEL[c]}</h2><span className="n">{list.length}</span></div>
          <ul className="ents" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {list.map((s) => <li key={s.id} className="card" style={{ padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}><a href={s.home} target="_blank" rel="noopener noreferrer nofollow"><Source name={s.name} channel={s.channel} /></a><span className="k">{s.scope === "domain" ? "On-topic" : "Filtered"}</span></li>)}
          </ul>
        </section>
      ); })}
    </div>
  );
}
