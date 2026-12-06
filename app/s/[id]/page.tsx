import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFeed } from "@/lib/data";
import { readArchiveFresh } from "@/lib/store";
import { idOf } from "@/lib/pipeline";
import type { Signal } from "@/lib/types";

// Find a signal by id, including ids of merged duplicates; fall back to an uncached archive read.
async function findSignal(id: string, items: Signal[]): Promise<Signal | undefined> {
  const hit = (list: Signal[]) => list.find((x) => x.id === id) ?? list.find((x) => x.also.some((a) => idOf(a.url) === id));
  return hit(items) ?? hit((await readArchiveFresh())?.items ?? []);
}
import { Meter, Source, EntityTags } from "@/components/Bits";
import { SignalRow } from "@/components/SignalRow";
import { Share } from "@/components/Share";
import { istStamp, CAT_LABEL, VERT_LABEL } from "@/lib/format";

export const revalidate = 600;
export const dynamicParams = true;
export async function generateStaticParams() {
  if (process.env.GITHUB_PAGES !== "true") return [];
  const feed = await getFeed();
  return feed.items.slice(0, 200).map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params; const s = await findSignal(id, (await getFeed()).items);
  return s ? { title: s.title, description: s.summary || `${s.source} · ${VERT_LABEL[s.verticals[0]]}` } : { title: "Signal" };
}

export default async function SignalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const feed = await getFeed();
  const s = await findSignal(id, feed.items);
  if (!s) notFound();
  const related = feed.items.filter((x) => x.id !== s.id && x.entities.some((e) => s.entities.includes(e))).slice(0, 6);
  return (
    <div className="wrap">
      <article className="det">
        <p className="k"><Link href="/signals">Signals</Link> / {VERT_LABEL[s.verticals[0]]}</p>
        <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 18, flexWrap: "wrap" }}>
          <Source name={s.source} channel={s.channel} /><span className="when">{istStamp(s.publishedAt)}</span><Meter score={s.score} v={s.verticals[0]} /><span className="mono muted" style={{ fontSize: 11 }}>SIGNAL {s.score}/100</span>
        </div>
        <h1>{s.title}</h1>
        {s.summary ? <p className="sum">{s.summary}</p> : null}
        <div className="tags" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 20 }}>
          {s.verticals.map((v) => <span key={v} className="tag">{VERT_LABEL[v]}</span>)}
          {s.categories.map((c) => <span key={c} className="tag">{CAT_LABEL[c]}</span>)}
          <EntityTags slugs={s.entities} max={8} />
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 26, flexWrap: "wrap" }}>
          <a className="btn pri" href={s.url} target="_blank" rel="noopener noreferrer nofollow">Read at {s.source} ↗</a>
          {s.discussUrl ? <a className="btn" href={s.discussUrl} target="_blank" rel="noopener noreferrer nofollow">Discussion ↗</a> : null}
          <Share path={`/s/${s.id}`} title={s.title} />
        </div>
        {s.also.length ? (
          <section style={{ marginTop: 40 }}>
            <div className="sh"><h2>Also reported by</h2><span className="n">{s.also.length}</span></div>
            <ul className="wire">{s.also.map((a) => <li key={a.url} style={{ gridTemplateColumns: "1fr" }}><a href={a.url} target="_blank" rel="noopener noreferrer nofollow"><Source name={a.source} channel={a.channel} /></a></li>)}</ul>
          </section>
        ) : null}
      </article>
      {related.length ? (
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="sh"><h2>Related signals</h2><span className="k">Same entities</span></div>
          <ul className="rows">{related.map((r) => <SignalRow key={r.id} s={r} />)}</ul>
        </section>
      ) : null}
    </div>
  );
}
