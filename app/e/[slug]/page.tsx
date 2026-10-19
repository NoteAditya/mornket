import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ENTITIES, ENTITY_BY_SLUG } from "@/data/entities";
import { getFeed, forEntity } from "@/lib/data";
import { dealsFor } from "@/lib/deals";
import { SignalRow } from "@/components/SignalRow";
import { WatchStar } from "@/components/WatchStar";
import { Trace, VKey } from "@/components/Bits";
import { fmtDate, usd, VERT_LABEL } from "@/lib/format";

export const revalidate = 600;
export const dynamicParams = false;
export function generateStaticParams() { return ENTITIES.map((e) => ({ slug: e.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = ENTITY_BY_SLUG[(await params).slug]; return e ? { title: e.name, description: `${e.name}: ${e.focus} Sourced facts, deals and live signals.` } : {};
}
const KL: Record<string, string> = { startup: "Startup", giant: "Giant", investor: "Investor", founder: "Person" };

export default async function EntityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const e = ENTITY_BY_SLUG[slug]; if (!e) notFound();
  const { items } = await getFeed();
  const news = forEntity(items, slug);
  const deals = dealsFor(slug);
  const days = Array.from({ length: 21 }, (_, i) => news.filter((s) => { const d = Math.floor((Date.now() - Date.parse(s.publishedAt)) / 864e5); return d === 20 - i; }).length);
  const rel = [...(e.people ?? []), ...(e.org ?? []), ...ENTITIES.filter((x) => x.org?.includes(slug) || x.people?.includes(slug)).map((x) => x.slug)].filter((x, i, a) => ENTITY_BY_SLUG[x] && a.indexOf(x) === i && x !== slug);
  const derived = e.kind === "investor" ? deals.filter((d) => d.role !== "company").map((d) => ({ label: d.role === "lead" ? "Led" : "Participated", value: `${d.company} · ${d.round}${d.amountM ? ` · ${usd(d.amountM)}` : ""}`, source: d.source })) : [];
  const facts = [...e.facts, ...derived];
  return (
    <div className="wrap">
      <section className="prof">
        <div>
          <p className="k"><Link href="/entities">Entities</Link> / {KL[e.kind]}{e.segment ? ` · ${e.segment}` : ""}</p>
          <h1>{e.name}</h1>
          <p className="focus">{e.focus}</p>
          <p className="cite">Source: <a href={e.focusSource.url} target="_blank" rel="noopener noreferrer nofollow">{e.focusSource.name}</a> · {fmtDate(e.focusSource.date)}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 22, flexWrap: "wrap", alignItems: "center" }}>
            <WatchStar slug={e.slug} name={e.name} label />
            {e.site ? <a className="btn" href={e.site} target="_blank" rel="noopener noreferrer nofollow">Website ↗</a> : null}
            <Link className="btn" href={`/signals?e=${e.slug}&range=21d`}>All signals</Link>
            {e.verticals.map((v) => <span key={v} className="tag"><VKey v={v} />{VERT_LABEL[v]}</span>)}
          </div>
        </div>
        <aside className="card panel" aria-label="Signal activity">
          <span className="k">Signal activity · 21 days</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 10 }}><span className="serif" style={{ fontSize: 44, lineHeight: 1 }}>{news.length}</span><span className="muted" style={{ fontSize: 13 }}>signals mention {e.name}</span></div>
          <Trace data={days} w={300} h={60} />
          {rel.length ? <><span className="k" style={{ display: "block", marginTop: 16 }}>Connected</span><div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>{rel.map((r) => <Link key={r} href={`/e/${r}`} className="tag">{ENTITY_BY_SLUG[r].name}</Link>)}</div></> : null}
        </aside>
      </section>

      {facts.length ? (
        <section className="sec">
          <div className="sh"><h2>Sourced facts</h2><span className="k">Each with source &amp; date</span></div>
          <table className="facts"><tbody>
            {facts.map((f, i) => (
              <tr key={i}><th scope="row">{f.label}</th><td>{f.value}<br /><span className="cite"><a href={f.source.url} target="_blank" rel="noopener noreferrer nofollow">{f.source.name}</a> · {fmtDate(f.source.date)}</span></td></tr>
            ))}
          </tbody></table>
        </section>
      ) : null}

      {deals.length && e.kind !== "investor" ? (
        <section className="sec">
          <div className="sh"><h2>Deals</h2><span className="n">{deals.length}</span></div>
          <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Date</th><th>Round</th><th>Amount</th><th>Valuation</th><th>Lead</th><th>Status</th><th>Source</th></tr></thead><tbody>
            {deals.map((d) => <tr key={d.id} className={d.status === "reported" ? "rep" : ""}><td className="n">{fmtDate(d.date)}</td><td>{d.round}</td><td className="n">{usd(d.amountM)}</td><td className="n">{d.valuationB ? `$${d.valuationB}B` : "—"}</td><td>{d.leads.join(", ") || "—"}</td><td>{d.status}</td><td><a href={d.source.url} target="_blank" rel="noopener noreferrer nofollow">{d.source.name} ↗</a></td></tr>)}
          </tbody></table></div>
        </section>
      ) : null}

      <section className="sec">
        <div className="sh"><h2>Latest signals</h2><Link href={`/signals?e=${e.slug}&range=21d`} className="k">Filter feed →</Link></div>
        {news.length ? <ul className="rows">{news.slice(0, 15).map((s) => <SignalRow key={s.id} s={s} />)}</ul> : <p className="empty">No signals in the last 21 days. New mentions appear here automatically.</p>}
      </section>
    </div>
  );
}
