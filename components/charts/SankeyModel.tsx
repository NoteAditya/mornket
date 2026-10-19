"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { sankey, sankeyLinkHorizontal, type SankeyNode, type SankeyLink } from "d3-sankey";

export type TamOpt = { id: string; label: string; valueB: number; src: string; url: string };
type N = { name: string; sub: string; key: string };
const fmt = (b: number) => (b >= 1000 ? `$${(b / 1000).toFixed(b >= 10000 ? 0 : 1)}T` : b >= 100 ? `$${b.toFixed(0)}B` : b >= 10 ? `$${b.toFixed(1)}B` : `$${b.toFixed(2)}B`);

export function SankeyModel({ opts, defaults }: { opts: TamOpt[]; defaults: { nonChinaShare: number; somShare: number } }) {
  const [tamId, setTam] = useState(opts[0].id); const [nc, setNc] = useState(defaults.nonChinaShare); const [so, setSo] = useState(defaults.somShare);
  const tam = opts.find((o) => o.id === tamId)!;
  const sam = tam.valueB * nc; const som = sam * so;
  const box = useRef<HTMLDivElement>(null); const [cw, setCw] = useState(900);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(([e]) => setCw(Math.round(e.contentRect.width))); ro.observe(el); return () => ro.disconnect(); }, []);
  const sm = cw < 560; const W = Math.max(300, cw); const H = sm ? 330 : 380; const LBL = sm ? 118 : 210;
  const g = useMemo(() => {
    const nodes: N[] = [
      { key: "tam", name: "TAM", sub: tam.label },
      { key: "cn", name: "China", sub: `${Math.round((1 - nc) * 100)}% of value` },
      { key: "sam", name: "SAM", sub: "Outside China · NA + Europe" },
      { key: "som", name: "SOM", sub: `One leading vendor · ${Math.round(so * 100)}%` },
      { key: "rest", name: "Rest of SAM", sub: "Competitors" },
    ];
    const links = [
      { source: 0, target: 1, value: tam.valueB * (1 - nc) }, { source: 0, target: 2, value: sam },
      { source: 2, target: 3, value: som }, { source: 2, target: 4, value: sam - som },
    ];
    return sankey<N, {}>().nodeWidth(sm ? 10 : 14).nodePadding(sm ? 44 : 38).nodeSort(null).extent([[2, 12], [W - LBL, H - 12]])({ nodes: nodes.map((d) => ({ ...d })), links: links.map((d) => ({ ...d })) });
  }, [tam, nc, so, sam, som, W, H, LBL]);
  const color = (k: string) => (k === "som" ? "var(--amber)" : k === "sam" ? "#d9d6c8" : k === "cn" ? "#6b6a5e" : k === "rest" ? "#8d8b7d" : "#ecebe2");
  return (
    <div ref={box}>
      <svg className="chart" width="100%" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`TAM ${fmt(tam.valueB)} flows to SAM ${fmt(sam)} and SOM ${fmt(som)}`}>
        {g.links.map((l: SankeyLink<N, {}>, i: number) => (
          <path key={i} d={sankeyLinkHorizontal()(l as any) ?? ""} fill="none" stroke={color((l.target as SankeyNode<N, {}>).key)} strokeOpacity={(l.target as any).key === "som" ? 0.75 : 0.28} strokeWidth={Math.max(1.5, l.width ?? 1)} style={{ transition: "stroke-width .4s, d .4s" }} />
        ))}
        {g.nodes.map((n: SankeyNode<N, {}>) => {
          const val = n.key === "tam" ? tam.valueB : n.key === "cn" ? tam.valueB * (1 - nc) : n.key === "sam" ? sam : n.key === "som" ? som : sam - som;
          const right = n.key === "tam" ? false : true; const x = right ? n.x1! + 10 : n.x1! + 10; const y = (n.y0! + n.y1!) / 2;
          return (
            <g key={n.key}>
              <rect x={n.x0} y={n.y0} width={n.x1! - n.x0!} height={Math.max(2, n.y1! - n.y0!)} fill={color(n.key)} rx={1} />
              <text className="lbl" x={x} y={y - 10} style={{ fontWeight: 600, fontSize: sm ? 11 : 12.5 }}>{n.name}{n.key === "sam" || n.key === "som" ? (sm ? " · est." : " · estimate") : ""}</text>
              <text className="val" x={x} y={y + 9} style={{ fontSize: sm ? 17 : 19, fontFamily: "var(--serif)" }}>{fmt(val)}</text>
              {sm && n.key === "tam" ? null : <text x={x} y={y + 25} style={{ fontSize: sm ? 10 : undefined }}>{sm ? n.sub.split(" · ")[0].replace("Outside China", "Ex-China").slice(0, 20) : n.sub}</text>}
            </g>
          );
        })}
      </svg>
      <div className="ctl">
        <label>TAM basis
          <select value={tamId} onChange={(e) => setTam(e.target.value)}>{opts.map((o) => <option key={o.id} value={o.id}>{o.label} · {fmt(o.valueB)}</option>)}</select>
          <span style={{ textTransform: "none", letterSpacing: 0 }}>Source: <a href={tam.url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "var(--scope-ink)", textDecoration: "underline" }}>{tam.src}</a></span>
        </label>
        <label>Share of value outside China <output>{Math.round(nc * 100)}%</output>
          <input type="range" min={0.2} max={0.8} step={0.05} value={nc} onChange={(e) => setNc(+e.target.value)} aria-valuetext={`${Math.round(nc * 100)} percent`} />
        </label>
        <label>Obtainable share for one vendor <output>{Math.round(so * 100)}%</output>
          <input type="range" min={0.01} max={0.3} step={0.01} value={so} onChange={(e) => setSo(+e.target.value)} aria-valuetext={`${Math.round(so * 100)} percent`} />
        </label>
      </div>
    </div>
  );
}
