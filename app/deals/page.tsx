import type { Metadata } from "next";
import Link from "next/link";
import { DEALS } from "@/data/deals";
import { charted, byQuarter, bySegment, topInvestors, investorSlug } from "@/lib/deals";
import { getFeed, detectedDeals } from "@/lib/data";
import { StackedQuarters, HBars, InvestorDots } from "@/components/charts/Bars";
import { Source, VKey } from "@/components/Bits";
import { usd, fmtDate, dateMs, istDay, VERT_LABEL } from "@/lib/format";

export const revalidate = 600;
export const metadata: Metadata = { title: "Deals tracker", description: "Sourced funding rounds, IPOs and acquisitions across Physical AI, robotics and hardware, plus rounds detected live from the news." };

export default async function Deals() {
  const { items } = await getFeed();
  const ch = charted(); const total = ch.reduce((a, d) => a + d.amountM!, 0);
  const y26 = ch.filter((d) => d.date.startsWith("2026")).reduce((a, d) => a + d.amountM!, 0);
  const biggest = [...ch].sort((a, b) => b.amountM! - a.amountM!)[0];
  const q = byQuarter(); const seg = bySegment(); const inv = topInvestors(12);
  const wire = detectedDeals(items).slice(0, 14);
  const rows = [...DEALS].sort((a, b) => dateMs(b.date) - dateMs(a.date));
  return (
    <div className="wrap">
      <header className="ph">
        <p className="k">{DEALS.length} sourced entries · {DEALS.filter((d) => d.status === "reported").length} reported-only · updated as signals land</p>
        <h1>Funding &amp; deals</h1>
        <p>Rounds, IPOs, SPACs and acquisitions with a source and date on every row. Charts count only closed private rounds with a disclosed amount. Talks and &ldquo;sources say&rdquo; items are listed but never charted.</p>
      </header>
      <div className="kpis">
        <div className="kpi"><span className="k">Sourced private capital</span><div className="v">{usd(total)}</div><div className="s">{ch.length} closed rounds, 2024 to date</div></div>
        <div className="kpi"><span className="k">2026 so far</span><div className="v">{usd(y26)}</div><div className="s">In this dataset</div></div>
        <div className="kpi"><span className="k">Largest round</span><div className="v">{usd(biggest.amountM)}</div><div className="s">{biggest.company} · {biggest.round}</div></div>
        <div className="kpi"><span className="k">Detected this window</span><div className="v">{wire.length}</div><div className="s">Rounds spotted in headlines, unverified</div></div>
      </div>

      <section className="sec">
        <div className="sh"><h2>Capital by quarter</h2><div className="legend" style={{ marginLeft: "auto" }}>{(["physical-ai", "robotics", "hardware"] as const).map((v) => <span key={v}><VKey v={v} />{VERT_LABEL[v]}</span>)}</div></div>
        <div className="card panel"><StackedQuarters data={q} /><p className="note">Aggregated from the sourced rows below, by each deal&apos;s primary vertical. Waymo&apos;s $16B round dominates Q1 2026.</p></div>
      </section>

      <div className="sec cols-2">
        <section><div className="sh"><h2>By segment</h2><span className="k">Closed, disclosed</span></div>
          <div className="card panel"><HBars label="Capital by segment" data={seg.map((s) => ({ k: s.seg, v: s.sum, sub: `${s.n}` }))} /></div></section>
        <section><div className="sh"><h2>Most active investors</h2><div className="legend" style={{ marginLeft: "auto" }}><span><i style={{ width: 10, height: 10, background: "var(--ink)", display: "inline-block" }} />Led</span><span><i style={{ width: 10, height: 10, border: "1px solid var(--ink)", display: "inline-block" }} />Joined</span></div></div>
          <div className="card panel"><InvestorDots data={inv} /></div></section>
      </div>

      <section className="sec">
        <div className="sh"><h2>Detected on the wire</h2><span className="k">Auto-extracted from headlines · verify before use</span></div>
        {wire.length ? <ul className="wire">{wire.map((s) => (
          <li key={s.id}><div className="amt">{usd(s.funding!.amountM)}<small>{istDay(s.publishedAt)}</small></div>
            <div><a className="t" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a><div className="m"><span className="flag u">Unverified</span><Source name={s.source} channel={s.channel} /><Link className="when" href={`/s/${s.id}`}>Signal ↗</Link></div></div></li>
        ))}</ul> : <p className="empty">No funding headlines in the current window.</p>}
      </section>

      <section className="sec">
        <div className="sh"><h2>Deal log</h2><span className="n">{rows.length}</span></div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Date</th><th>Company</th><th>Deal</th><th>Amount</th><th>Valuation</th><th>Segment</th><th>Lead / buyer</th><th>Status</th><th>Source</th></tr></thead>
          <tbody>{rows.map((d) => (
            <tr key={d.id} className={d.status === "reported" ? "rep" : ""}>
              <td className="n">{fmtDate(d.date)}</td>
              <td className="co">{d.entity ? <Link href={`/e/${d.entity}`}>{d.company}</Link> : d.company}</td>
              <td>{d.round}</td>
              <td className="n" title={d.amountNote}>{usd(d.amountM)}{d.amountNote ? "*" : ""}</td>
              <td className="n" title={d.valuationNote}>{d.valuationB ? `$${d.valuationB}B` : d.valuationNote ? "n/d*" : "—"}</td>
              <td>{d.segment}</td>
              <td>{d.leads.length ? d.leads.map((l, i) => { const s = investorSlug(l); return <span key={l}>{i ? ", " : ""}{s ? <Link href={`/e/${s}`}>{l}</Link> : l}</span>; }) : "—"}</td>
              <td><span className={`flag ${d.status === "closed" ? "v" : d.status === "pending" ? "r" : "u"}`}>{d.status}</span></td>
              <td><a href={d.source.url} target="_blank" rel="noopener noreferrer nofollow">{d.source.name} ↗</a></td>
            </tr>
          ))}</tbody>
        </table></div>
        <p className="note">* Hover for the note (e.g. &ldquo;up to&rdquo;, local currency or undisclosed valuation). n/d = not disclosed. Blank means we could not verify it, not zero.</p>
      </section>
    </div>
  );
}
