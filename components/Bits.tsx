import Link from "next/link";
import { CHANNEL_LABEL, type Channel } from "@/data/sources";
import { ENTITY_BY_SLUG } from "@/data/entities";
import type { Vertical } from "@/data/deals";

export const Logo = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
    <rect width="22" height="22" rx="4" fill="#151410" />
    <path d="M3 13h3.6l2-7 3 11 2-8 1.4 4H19" fill="none" stroke="#ffb547" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Meter({ score, v }: { score: number; v?: Vertical }) {
  const on = Math.max(1, Math.min(5, Math.ceil(score / 20)));
  return (
    <span className={`meter ${v ?? ""}`} role="img" aria-label={`Signal strength ${score} of 100`} title={`Signal ${score}/100`}>
      {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < on ? "on" : ""} />)}
    </span>
  );
}

const GLYPH: Record<Channel, string> = { publisher: "PUB", substack: "SUB", vc: "VC", reddit: "R/", x: "X", arxiv: "ARX", github: "GH", hn: "HN", company: "CO" };
export function Source({ name, channel }: { name: string; channel: Channel }) {
  return (
    <span className="src" title={`${CHANNEL_LABEL[channel]} · ${name}`}>
      <b className={channel} aria-label={CHANNEL_LABEL[channel]}>{GLYPH[channel]}</b>
      <span>{name}</span>
    </span>
  );
}

export function VKey({ v }: { v: Vertical }) { return <span className={`vk ${v}`} aria-hidden="true" />; }

export function EntityTags({ slugs, max = 4 }: { slugs: string[]; max?: number }) {
  return (
    <>
      {slugs.slice(0, max).map((s) => {
        const e = ENTITY_BY_SLUG[s];
        return e ? <Link key={s} href={`/e/${s}`} className="tag">{e.name}</Link> : null;
      })}
      {slugs.length > max ? <span className="tag">+{slugs.length - max}</span> : null}
    </>
  );
}

export function Trace({ data, w = 360, h = 54, stroke = "currentColor" }: { data: number[]; w?: number; h?: number; stroke?: string }) {
  const max = Math.max(1, ...data);
  const step = w / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [i * step, h - 4 - (d / max) * (h - 10)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return (
    <svg className="trace" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Signal volume over the last 48 hours">
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={w * f} x2={w * f} y1={0} y2={h} stroke="var(--rule)" strokeDasharray="2 3" />)}
      <path d={`${line}L${w} ${h}L0 ${h}Z`} fill={stroke} opacity=".07" />
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r="3" fill="var(--hot)" />
    </svg>
  );
}
