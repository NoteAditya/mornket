import Link from "next/link";
import type { Signal } from "@/lib/types";
import { Meter, Source, EntityTags } from "./Bits";
import { istTime, istDay } from "@/lib/format";
import { CAT_LABEL } from "@/lib/format";

export function SignalRow({ s, rel }: { s: Signal; rel?: string }) {
  const v = s.verticals[0];
  return (
    <li className="rowi">
      <div className="tm">
        <span className="h">{istTime(s.publishedAt)}</span>
        <span className="d" suppressHydrationWarning>{istDay(s.publishedAt).toUpperCase()} · IST{rel ? ` · ${rel}` : ""}</span>
      </div>
      <div>
        <h3><a href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a></h3>
        {s.summary ? <p>{s.summary}</p> : null}
        <div className="tags">
          {s.categories.slice(0, 2).map((c) => <span key={c} className="tag">{CAT_LABEL[c]}</span>)}
          <EntityTags slugs={s.entities} max={3} />
          {s.also.length ? <span className="tag" title={s.also.map((a) => a.source).join(", ")}>+{s.also.length} source{s.also.length > 1 ? "s" : ""}</span> : null}
          {s.points ? <span className="tag">▲ {s.points}</span> : null}
        </div>
      </div>
      <div className="side">
        <Source name={s.source} channel={s.channel} />
        <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Meter score={s.score} v={v} />
          <Link className="ib" prefetch={false} href={`/s/${s.id}`} aria-label="Open signal page" title="Signal page & share link">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 8.5l3-3M6 3.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M8 10.5l-1 1A2.5 2.5 0 013.5 8l1-1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
          </Link>
        </span>
      </div>
    </li>
  );
}
