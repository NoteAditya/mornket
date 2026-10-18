import { scaleLog } from "d3-scale";
import type { Estimate } from "@/data/market";
const COL = { humanoid: "var(--rob)", "general-robotics": "var(--pai)", theoretical: "var(--ink-3)", hardware: "var(--hw)" } as const;
const f = (b: number) => (b >= 1000 ? `$${+(b / 1000).toFixed(1)}T` : `$${b}B`);
export function Spectrum({ data }: { data: Estimate[] }) {
  const W = 900, row = 42, m = { l: 210, r: 70, t: 26 }; const H = m.t + data.length * row + 10;
  const x = scaleLog().domain([10, 50000]).range([m.l, W - m.r]);
  const ticks = [10, 100, 1000, 10000];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Published market estimates on a log scale">
      {ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={m.t - 6} y2={H} stroke="var(--rule)" strokeDasharray="2 3" /><text x={x(t)} y={12} textAnchor="middle">{f(t)}</text></g>)}
      {data.map((d, i) => {
        const y = m.t + i * row + row / 2;
        return (
          <g key={d.id}>
            <text className="lbl" x={0} y={y - 2} style={{ fontWeight: 500 }}>{d.firm} · {d.horizon}</text>
            <text x={0} y={y + 13}>{d.scope.length > 34 ? d.scope.slice(0, 33) + "…" : d.scope}</text>
            <line x1={m.l} x2={W - m.r} y1={y} y2={y} stroke="var(--rule)" />
            {d.high ? <line x1={x(d.valueB)} x2={x(d.high)} y1={y} y2={y} stroke={COL[d.group]} strokeWidth={4} strokeLinecap="round" opacity={0.45} /> : null}
            <circle cx={x(d.valueB)} cy={y} r={6} fill={COL[d.group]} />
            <text className="val" x={x(d.high ?? d.valueB) + 12} y={y + 4}>{f(d.valueB)}{d.high ? `–${f(d.high)}` : ""}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function SpectrumCompact({ data }: { data: Estimate[] }) {
  const W = 360, row = 50, t = 22; const H = t + data.length * row;
  const x = scaleLog().domain([10, 50000]).range([8, W - 8]);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Published market estimates on a log scale">
      {[10, 100, 1000, 10000].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={t - 4} y2={H} stroke="var(--rule)" strokeDasharray="2 3" /><text x={x(v)} y={11} textAnchor="middle" style={{ fontSize: 10 }}>{f(v)}</text></g>)}
      {data.map((d, i) => { const y = t + i * row;
        return (
          <g key={d.id}>
            <text className="lbl" x={0} y={y + 16} style={{ fontSize: 12, fontWeight: 500 }}>{d.firm} · {d.horizon}</text>
            <text className="val" x={W} y={y + 16} textAnchor="end" style={{ fontSize: 12 }}>{f(d.valueB)}{d.high ? `–${f(d.high)}` : ""}</text>
            <line x1={0} x2={W} y1={y + 32} y2={y + 32} stroke="var(--rule)" />
            {d.high ? <line x1={x(d.valueB)} x2={x(d.high)} y1={y + 32} y2={y + 32} stroke={COL[d.group]} strokeWidth={4} strokeLinecap="round" opacity={0.45} /> : null}
            <circle cx={x(d.valueB)} cy={y + 32} r={5.5} fill={COL[d.group]} />
          </g>
        ); })}
    </svg>
  );
}
