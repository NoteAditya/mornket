import type { Metadata } from "next";
import Link from "next/link";
import { ESTIMATES, STATS, ANNUAL_ROBOTICS_FUNDING, ANNUAL_SOURCE, MODEL_DEFAULTS } from "@/data/market";
import { SankeyModel, type TamOpt } from "@/components/charts/SankeyModel";
import { Spectrum, SpectrumCompact } from "@/components/charts/Spectrum";
import { HBars } from "@/components/charts/Bars";
import { getFeed, detectedDeals } from "@/lib/data";
import { charted } from "@/lib/deals";
import { fmtDate, usd } from "@/lib/format";

export const revalidate = 600;
export const metadata: Metadata = { title: "Market sizing", description: "Physical AI and humanoid TAM from Goldman Sachs, McKinsey, Morgan Stanley, Citi and ARK, with an explicit, adjustable SAM/SOM model." };

export default async function Market() {
  const { items } = await getFeed();
  const mck = ESTIMATES.find((e) => e.id === "mck-2040")!, gs = ESTIMATES.find((e) => e.id === "gs-2035")!, ms = ESTIMATES.find((e) => e.id === "ms-2050")!, citi = ESTIMATES.find((e) => e.id === "citi-2050")!;
  const opts: TamOpt[] = [
    { id: "mck", label: "McKinsey · general-purpose robotics 2040", valueB: mck.valueB, src: `${mck.source.name}, ${fmtDate(mck.published)}`, url: mck.source.url },
    { id: "gs", label: "Goldman Sachs · humanoids 2035 (base)", valueB: gs.valueB, src: `${gs.source.name}, ${fmtDate(gs.published)}`, url: gs.source.url },
    { id: "gsb", label: "Goldman Sachs · humanoids 2035 (blue-sky)", valueB: gs.high!, src: `${gs.source.name}, ${fmtDate(gs.published)}`, url: gs.source.url },
    { id: "ms", label: "Morgan Stanley · humanoids 2050", valueB: ms.valueB, src: `${ms.source.name}, ${fmtDate(ms.published)}`, url: ms.source.url },
    { id: "citi", label: "Citi GPS · humanoids 2050", valueB: citi.valueB, src: `${citi.source.name}, ${citi.published}`, url: citi.source.url },
  ];
  const sorted = [...ESTIMATES].sort((a, b) => a.horizon - b.horizon || a.valueB - b.valueB);
  const now = Date.now();
  const det = detectedDeals(items); const det7 = det.filter((s) => now - Date.parse(s.publishedAt) < 7 * 864e5);
  const fund7 = items.filter((s) => s.categories.includes("funding") && now - Date.parse(s.publishedAt) < 7 * 864e5).length;
  const y26 = charted().filter((d) => d.date.startsWith("2026")).reduce((a, d) => a + d.amountM!, 0);
  return (
    <div className="wrap">
      <header className="ph">
        <p className="k">Published estimates · cited · modelled figures labelled</p>
        <h1>How big is the physical frontier?</h1>
        <p>Banks and consultancies disagree by two orders of magnitude, mostly because they measure different things over different horizons. Below: every figure with its source and year, and a transparent model you can adjust.</p>
      </header>

      <section aria-labelledby="flow-h">
        <div className="sh"><h2 id="flow-h">TAM → SAM → SOM</h2><span className="k"><span className="est-badge">SAM &amp; SOM are estimates</span></span></div>
        <div className="flow"><SankeyModel opts={opts} defaults={MODEL_DEFAULTS} /></div>
        <p className="note">TAM is quoted from the selected source. SAM and SOM are PhyAI Wire&apos;s model, not published figures: they apply the two assumptions shown on the sliders. Defaults: 50% of value outside China (McKinsey&apos;s own split for 2040) and a 10% share for a single leading vendor.</p>
      </section>

      <section className="sec">
        <div className="sh"><h2>Live pulse</h2><span className="k">From the signal feed · updates through the day</span></div>
        <div className="kpis">
          <div className="kpi"><span className="k">Funding headlines · 7d</span><div className="v">{fund7}</div><div className="s">Signals tagged funding</div></div>
          <div className="kpi"><span className="k">Rounds detected · 7d</span><div className="v">{det7.length}</div><div className="s">{usd(det7.reduce((a, s) => a + s.funding!.amountM, 0))} headline total, unverified</div></div>
          <div className="kpi"><span className="k">Sourced capital · 2026</span><div className="v">{usd(y26)}</div><div className="s"><Link href="/deals">Deals tracker</Link> · closed rounds</div></div>
          <div className="kpi"><span className="k">Robotics VC · 2026 YTD</span><div className="v">$18.8B</div><div className="s"><a href={ANNUAL_SOURCE.url} target="_blank" rel="noopener noreferrer nofollow">Crunchbase News</a>, to 22 Jun 2026</div></div>
        </div>
      </section>

      <section className="sec">
        <div className="sh"><h2>The estimate spectrum</h2><div className="legend" style={{ marginLeft: "auto", flexWrap: "wrap" }}><span><i style={{ width: 9, height: 9, borderRadius: 9, background: "var(--rob)", display: "inline-block" }} />Humanoids</span><span><i style={{ width: 9, height: 9, borderRadius: 9, background: "var(--pai)", display: "inline-block" }} />General-purpose robotics</span><span><i style={{ width: 9, height: 9, borderRadius: 9, background: "var(--hw)", display: "inline-block" }} />AI hardware</span><span><i style={{ width: 9, height: 9, borderRadius: 9, background: "var(--ink-3)", display: "inline-block" }} />Theoretical ceiling</span></div></div>
        <div className="card panel"><div className="only-lg"><Spectrum data={sorted} /></div><div className="only-sm"><SpectrumCompact data={sorted} /></div><p className="note">Log scale. Bars show a published range (base to blue-sky, or core to all-in). The two grey rows are ceilings, not forecasts.</p></div>
        <ul className="est" style={{ marginTop: 18 }}>
          {sorted.map((e) => (
            <li key={e.id}>
              <span className="f">{e.firm}<small>{e.horizon} · published {fmtDate(e.published)}</small></span>
              <span className="b">{e.scope}. {e.basis} <a className="cite" href={e.source.url} target="_blank" rel="noopener noreferrer nofollow">{e.source.name} ↗</a></span>
              <span className="v">{e.valueB >= 1000 ? `$${+(e.valueB / 1000).toFixed(1)}T` : `$${e.valueB}B`}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="sec cols-2">
        <section>
          <div className="sh"><h2>Robotics venture funding</h2><span className="k">Crunchbase News</span></div>
          <div className="card panel"><HBars label="Annual robotics startup funding" data={ANNUAL_ROBOTICS_FUNDING.map((a) => ({ k: `${a.year} · ${a.note}`, v: a.valueB * 1000 }))} color="var(--rob)" />
            <p className="cite" style={{ marginTop: 10 }}>Source: <a href={ANNUAL_SOURCE.url} target="_blank" rel="noopener noreferrer nofollow">{ANNUAL_SOURCE.name}</a> · {fmtDate(ANNUAL_SOURCE.date)}</p></div>
        </section>
        <section>
          <div className="sh"><h2>Ground truth today</h2><span className="k">Units &amp; revenue</span></div>
          <table className="facts"><tbody>
            {STATS.map((s) => <tr key={s.id}><th scope="row">{s.label}</th><td><span className="serif" style={{ fontSize: 22 }}>{s.value}</span>{s.sub ? <span className="muted"> · {s.sub}</span> : null}<br /><span className="cite"><a href={s.source.url} target="_blank" rel="noopener noreferrer nofollow">{s.source.name}</a> · {fmtDate(s.source.date)}</span></td></tr>)}
          </tbody></table>
        </section>
      </div>

      <section className="sec" id="method">
        <div className="sh"><h2>Methodology &amp; assumptions</h2><span className="k">Read before quoting</span></div>
        <div className="cols-2">
          <ol className="method">
            <li><b>TAM is quoted, never computed.</b> The default is McKinsey&apos;s base case for general-purpose robotics, including humanoids: about $370B by 2040 (published 30 Jun 2025). Swap in Goldman Sachs, Morgan Stanley or Citi with the selector.</li>
            <li><b>SAM = TAM × share outside China.</b> McKinsey puts around 50% of 2040 value in China, with the rest split between Europe and North America. We treat the non-China share as serviceable for a Western vendor. That is an assumption; adjust it.</li>
            <li><b>SOM = SAM × one vendor&apos;s obtainable share.</b> The 10% default is an illustrative assumption for a single leading vendor, not a forecast.</li>
            <li><b>Horizons differ.</b> 2035, 2040 and 2050 figures are not comparable. Do not add them. The spectrum chart shows each at its own horizon.</li>
          </ol>
          <ol className="method" start={5} style={{ counterReset: "m 4" }}>
            <li><b>Ceilings are not markets.</b> ARK&apos;s $24–26T and Morgan Stanley&apos;s $30T global labour pool describe what could be substituted, not what will be sold.</li>
            <li><b>Funding charts aggregate the deal log.</b> Only closed rounds with a disclosed amount count. Talks, &ldquo;sources say&rdquo; and undisclosed acquisitions are listed but excluded.</li>
            <li><b>Detected rounds are unverified.</b> Amounts parsed from headlines feed the live pulse and are labelled. They join the deal log only after a source check.</li>
            <li><b>Currency.</b> Non-USD rounds use the USD figure reported by the cited outlet. Where none exists, the amount is left blank.</li>
          </ol>
        </div>
      </section>
    </div>
  );
}
