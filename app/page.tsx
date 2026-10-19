import Link from "next/link";
import { getFeed, topSignals, trending, volumeSeries, detectedDeals } from "@/lib/data";
import { Meter, Source, EntityTags, Trace, VKey } from "@/components/Bits";
import { istFull, istTime, istDay, usd, fmtDate, dateMs, VERT_LABEL, CAT_LABEL } from "@/lib/format";
import { DEALS } from "@/data/deals";
import { ESTIMATES, MODEL_DEFAULTS } from "@/data/market";
import type { Vertical } from "@/data/deals";

export const revalidate = 300;

export default async function Home() {
  const feed = await getFeed();
  const items = feed.items;
  const now = Date.now();
  const last48 = items.filter((s) => now - Date.parse(s.publishedAt) < 48 * 3600e3);
  const top = topSignals(items, 5);
  const hot = trending(items, 8);
  const maxHeat = Math.max(1, ...hot.map((h) => h.heat));
  const vol = volumeSeries(items, 48, 2);
  const wireDetected = detectedDeals(items).slice(0, 3);
  const curated = DEALS.filter((d) => d.status !== "reported" && d.amountM).sort((a, b) => dateMs(b.date) - dateMs(a.date)).slice(0, 5 - Math.min(2, wireDetected.length));
  const lanes: Vertical[] = ["physical-ai", "robotics", "hardware"];
  const sam = MODEL_DEFAULTS.tamB * MODEL_DEFAULTS.nonChinaShare; const som = sam * MODEL_DEFAULTS.somShare;
  const hum = ESTIMATES.filter((e) => e.group === "humanoid");

  return (
    <>
      <div className="wrap">
        <section className="mast" aria-labelledby="h1">
          <div>
            <p className="k">{istFull(feed.generatedAt)} · Signal desk</p>
            <h1 id="h1" style={{ marginTop: 14 }}>Signals from the <em>physical</em> frontier.</h1>
            <p className="lede">Funding, launches, research and moves across Physical AI, robotics and the hardware beneath them. Pulled from original publishers, newsletters, labs and communities, then deduplicated and ranked.</p>
          </div>
          <div className="sweep" aria-label="Sweep status">
            <div className="row"><span className="k">Signals · last 48h</span><span className="k">Sweep {istTime(feed.generatedAt)} IST</span></div>
            <div className="row" style={{ marginTop: 10 }}><span className="big">{last48.length}</span><span className="mono muted" style={{ fontSize: 12 }}>{items.length} tracked · 21d</span></div>
            <Trace data={vol} />
            <dl>
              <div><dt>Sources live</dt><dd>{feed.liveSources}</dd></div>
              <div><dt>Entities</dt><dd>{new Set(last48.flatMap((s) => s.entities)).size}</dd></div>
              <div><dt>Funding items</dt><dd>{last48.filter((s) => s.categories.includes("funding")).length}</dd></div>
            </dl>
          </div>
        </section>

        <section className="scope" aria-labelledby="brief-h">
          <div className="scope-hd">
            <h2 id="brief-h">The Brief</h2><span className="k hide-sm">Top signals · last 36h</span>
            <Link href="/signals?sort=signal&range=24h" className="k" style={{ marginLeft: "auto", color: "var(--amber)" }}>All ranked →</Link>
          </div>
          <div className="brief">
            {top.map((s, i) => (
              <article key={s.id} className={`bi${i === 0 ? " lead" : ""}`}>
                <div className="no"><span>{String(i + 1).padStart(2, "0")} · {s.categories[0] ? CAT_LABEL[s.categories[0]] : VERT_LABEL[s.verticals[0]]}</span><Meter score={s.score} /></div>
                <h3><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a></h3>
                {s.summary ? <p>{s.summary}</p> : null}
                <div className="meta">
                  <Source name={s.source} channel={s.channel} />
                  <span className="when">{istTime(s.publishedAt)} IST</span>
                  {s.also.length ? <span className="tag">+{s.also.length} sources</span> : null}
                  <EntityTags slugs={s.entities} max={2} />
                  <Link prefetch={false} href={`/s/${s.id}`} className="tag" aria-label={`Signal page for ${s.title}`}>Share ↗</Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="sec cols-2">
          <section aria-labelledby="tr-h">
            <div className="sh"><h2 id="tr-h">Trending entities</h2><span className="k">Mentions · 48h</span></div>
            <ol className="trend">
              {hot.map((h) => (
                <li key={h.slug}>
                  <Link className="nm" href={`/e/${h.slug}`}>{h.ent.name}<small>{h.ent.focus}</small></Link>
                  <span className="heat" aria-hidden="true"><i style={{ width: `${Math.round((h.heat / maxHeat) * 100)}%` }} /></span>
                  <span className="ct">{h.mentions}</span>
                </li>
              ))}
            </ol>
            <p style={{ marginTop: 14 }}><Link href="/entities" className="k">All {`entities`} →</Link></p>
          </section>
          <section aria-labelledby="fw-h">
            <div className="sh"><h2 id="fw-h">Funding wire</h2><span className="k">Verified + detected</span></div>
            <ul className="wire">
              {wireDetected.map((s) => (
                <li key={s.id}>
                  <div className="amt">{usd(s.funding!.amountM)}<small>{istDay(s.publishedAt)}</small></div>
                  <div><a className="t" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a>
                    <div className="m"><span className="flag u" title="Detected from a headline; not yet verified">Detected</span><Source name={s.source} channel={s.channel} /></div></div>
                </li>
              ))}
              {curated.map((d) => (
                <li key={d.id}>
                  <div className="amt">{usd(d.amountM)}<small>{fmtDate(d.date)}</small></div>
                  <div><span className="t">{d.entity ? <Link href={`/e/${d.entity}`}>{d.company}</Link> : d.company} · {d.round}{d.valuationB ? ` at $${d.valuationB}B` : ""}</span>
                    <div className="m"><span className="flag v">Sourced</span><a className="when" href={d.source.url} target="_blank" rel="noopener noreferrer nofollow">{d.source.name} ↗</a>{d.leads.length ? <span className="when">Lead: {d.leads.join(", ")}</span> : null}</div></div>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 14 }}><Link href="/deals" className="k">Deals tracker →</Link></p>
          </section>
        </div>

        <div className="sec">
          <div className="sh"><h2>By vertical</h2><span className="k">Strongest · 72h</span></div>
          <div className="cols-3">
            {lanes.map((v) => {
              const l = items.filter((s) => s.verticals.includes(v) && now - Date.parse(s.publishedAt) < 72 * 3600e3 && !top.includes(s)).sort((a, b) => b.score - a.score).slice(0, 5);
              return (
                <section key={v} className={`lane ${v}`} aria-label={VERT_LABEL[v]}>
                  <h3><VKey v={v} />{VERT_LABEL[v]}<Link href={`/signals?v=${v}`}>See all</Link></h3>
                  <ul className="mini">
                    {l.map((s) => (
                      <li key={s.id}><a className="t" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a>
                        <div className="m"><Meter score={s.score} v={v} /><Source name={s.source} channel={s.channel} /><span className="when">{istTime(s.publishedAt)}</span></div></li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>

        <section className="sec" aria-labelledby="mk-h">
          <div className="sh"><h2 id="mk-h">Market, in one line</h2><Link href="/market" className="k">TAM · SAM · SOM →</Link></div>
          <div className="kpis">
            <div className="kpi"><span className="k">TAM · 2040</span><div className="v">${MODEL_DEFAULTS.tamB}B</div><div className="s">General-purpose robotics, McKinsey base case</div></div>
            <div className="kpi"><span className="k">SAM · <span className="est-badge">Estimate</span></span><div className="v">${sam.toFixed(0)}B</div><div className="s">Value outside China, per McKinsey&apos;s ~50% split</div></div>
            <div className="kpi"><span className="k">SOM · <span className="est-badge">Estimate</span></span><div className="v">${som.toFixed(1)}B</div><div className="s">Assumed 10% share for one leading vendor</div></div>
            <div className="kpi"><span className="k">Humanoid range</span><div className="v">$38B→$7T</div><div className="s">{hum.length} published forecasts, 2035 to 2050</div></div>
          </div>
        </section>
      </div>
    </>
  );
}
