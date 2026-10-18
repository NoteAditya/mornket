import { DEALS, type Deal, type Vertical } from "@/data/deals";
import { ENTITIES } from "@/data/entities";
import { dateMs } from "./format";

const NAME2SLUG = new Map<string, string>();
for (const e of ENTITIES) { NAME2SLUG.set(e.name.toLowerCase(), e.slug); for (const a of e.aliases) NAME2SLUG.set(a.toLowerCase(), e.slug); }
NAME2SLUG.set("nvidia", "nvidia"); NAME2SLUG.set("softbank", "softbank"); NAME2SLUG.set("andreessen horowitz", "a16z");
export const investorSlug = (n: string) => NAME2SLUG.get(n.toLowerCase());

type Role = "company" | "lead" | "participant";
export function dealsFor(slug: string): (Deal & { role: Role })[] {
  return DEALS.flatMap((d): (Deal & { role: Role })[] => {
    if (d.entity === slug) return [{ ...d, role: "company" as const }];
    if (d.leads.some((l) => investorSlug(l) === slug)) return [{ ...d, role: "lead" as const }];
    if (d.investors.some((l) => investorSlug(l) === slug)) return [{ ...d, role: "participant" as const }];
    return [];
  }).sort((a, b) => dateMs(b.date) - dateMs(a.date));
}

export const charted = () => DEALS.filter((d) => d.status === "closed" && (d.kind === "venture" || d.kind === "strategic") && d.amountM);

export function byQuarter() {
  const m = new Map<string, Record<Vertical, number>>();
  for (const d of charted()) {
    const t = new Date(dateMs(d.date)); const q = `${t.getUTCFullYear()} Q${Math.floor(t.getUTCMonth() / 3) + 1}`;
    const r = m.get(q) ?? { "physical-ai": 0, robotics: 0, hardware: 0 };
    r[d.verticals[0]] += d.amountM!; m.set(q, r);
  }
  // fill gaps
  const keys = [...m.keys()].sort(); if (!keys.length) return [];
  const [y0, q0] = keys[0].split(" Q").map(Number); const [y1, q1] = keys.at(-1)!.split(" Q").map(Number);
  const out: { q: string; v: Record<Vertical, number> }[] = [];
  for (let y = y0, q = q0; y < y1 || (y === y1 && q <= q1); q === 4 ? (y++, q = 1) : q++) { const k = `${y} Q${q}`; out.push({ q: k, v: m.get(k) ?? { "physical-ai": 0, robotics: 0, hardware: 0 } }); }
  return out;
}
export function bySegment() {
  const m = new Map<string, { sum: number; n: number }>();
  for (const d of charted()) { const r = m.get(d.segment) ?? { sum: 0, n: 0 }; r.sum += d.amountM!; r.n++; m.set(d.segment, r); }
  return [...m.entries()].map(([seg, r]) => ({ seg, ...r })).sort((a, b) => b.sum - a.sum);
}
export function topInvestors(n = 12) {
  const m = new Map<string, { lead: number; part: number }>();
  for (const d of DEALS.filter((x) => x.status === "closed" && (x.kind === "venture" || x.kind === "strategic"))) {
    for (const l of d.leads) { const r = m.get(l) ?? { lead: 0, part: 0 }; r.lead++; m.set(l, r); }
    for (const l of d.investors) { const r = m.get(l) ?? { lead: 0, part: 0 }; r.part++; m.set(l, r); }
  }
  return [...m.entries()].map(([name, r]) => ({ name, slug: investorSlug(name), ...r, total: r.lead + r.part }))
    .filter((x) => x.total >= 2).sort((a, b) => b.total - a.total || b.lead - a.lead).slice(0, n);
}
