import { scaleBand, scaleLinear } from "d3-scale";
import type { Vertical } from "@/data/deals";
import { usd } from "@/lib/format";

const COL: Record<Vertical, string> = { "physical-ai": "var(--pai)", robotics: "var(--rob)", hardware: "var(--hw)" };
const ORDER: Vertical[] = ["physical-ai", "robotics", "hardware"];

export function StackedQuarters({ data }: { data: { q: string; v: Record<Vertical, number> }[] }) {
  const W = 760, H = 300, m = { t: 16, r: 8, b: 34, l: 52 };
  const x = scaleBand().domain(data.map((d) => d.q)).range([m.l, W - m.r]).padding(0.28);
  const tot = data.map((d) => ORDER.reduce((a, k) => a + d.v[k], 0));
  const y = scaleLinear().domain([0, Math.max(1, ...tot)]).nice().range([H - m.b, m.t]);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sourced private funding by quarter, stacked by vertical">
      {y.ticks(4).map((t) => <g key={t}><line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" strokeDasharray={t ? "2 3" : undefined} /><text x={m.l - 8} y={y(t) + 3.5} textAnchor="end">{usd(t)}</text></g>)}
      {data.map((d, i) => {
        let acc = 0;
        return (
          <g key={d.q}>
            {ORDER.map((k) => { const h = y(acc) - y(acc + d.v[k]); const r = <rect key={k} x={x(d.q)} y={y(acc + d.v[k])} width={x.bandwidth()} height={Math.max(0, h)} fill={COL[k]}><title>{`${d.q} · ${k}: ${usd(d.v[k])}`}</title></rect>; acc += d.v[k]; return r; })}
            {tot[i] ? <text className="val" x={x(d.q)! + x.bandwidth() / 2} y={y(tot[i]) - 6} textAnchor="middle">{usd(tot[i])}</text> : null}
            {(data.length <= 12 || i % 2 === 0) ? <text x={x(d.q)! + x.bandwidth() / 2} y={H - m.b + 16} textAnchor="middle">{d.q.replace(" ", "\u00a0")}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

export function HBars({ data, fmt = usd, color = "var(--ink)", label }: { data: { k: string; v: number; sub?: string; href?: string }[]; fmt?: (n: number) => string; color?: string; label: string }) {
  const W = 560, row = 30, m = { l: 168, r: 64 }; const H = data.length * row + 8;
  const x = scaleLinear().domain([0, Math.max(1, ...data.map((d) => d.v))]).range([m.l, W - m.r]);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {data.map((d, i) => (
        <g key={d.k} transform={`translate(0 ${i * row + 4})`}>
          <text className="lbl" x={0} y={15}>{d.k.length > 24 ? d.k.slice(0, 23) + "…" : d.k}</text>
          <rect x={m.l} y={5} width={Math.max(2, x(d.v) - m.l)} height={12} fill={color} rx={1} />
          <text className="val" x={x(d.v) + 6} y={15}>{fmt(d.v)}</text>
          {d.sub ? <text x={x(d.v) + 6 + fmt(d.v).length * 7 + 6} y={15}>{d.sub}</text> : null}
        </g>
      ))}
    </svg>
  );
}

export function InvestorDots({ data }: { data: { name: string; lead: number; part: number; total: number }[] }) {
  const W = 560, row = 28, m = { l: 168, r: 30 }; const H = data.length * row + 26;
  const x = scaleLinear().domain([0, Math.max(...data.map((d) => d.total))]).range([m.l, W - m.r]);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Most active investors by number of tracked deals">
      {x.ticks(Math.min(6, Math.max(...data.map((d) => d.total)))).map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={0} y2={H - 20} stroke="var(--rule)" strokeDasharray="2 3" /><text x={x(t)} y={H - 6} textAnchor="middle">{t}</text></g>)}
      {data.map((d, i) => (
        <g key={d.name} transform={`translate(0 ${i * row})`}>
          <text className="lbl" x={0} y={16}>{d.name}</text>
          <rect x={m.l} y={7} width={x(d.lead) - m.l} height={11} fill="var(--ink)" />
          <rect x={x(d.lead)} y={7} width={x(d.total) - x(d.lead)} height={11} fill="none" stroke="var(--ink)" strokeWidth={1} />
        </g>
      ))}
    </svg>
  );
}
