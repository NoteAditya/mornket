const TZ = "Asia/Kolkata";
export const istTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
export const istDay = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short" }).format(new Date(iso));
export const istFull = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const istStamp = (iso: string) => `${istDay(iso)} · ${istTime(iso)} IST`;
export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 1) return "now"; if (m < 60) return `${m}m`; const h = Math.round(m / 60); if (h < 48) return `${h}h`; return `${Math.round(h / 24)}d`;
}
export const usd = (m: number | null | undefined) => m == null ? "—" : m >= 1000 ? `$${(m / 1000).toFixed(m % 1000 === 0 ? 0 : m >= 10000 ? 0 : 2).replace(/\.?0+$/, "")}B` : `$${Math.round(m)}M`;
export const usdB = (b: number | null | undefined) => b == null ? "—" : b >= 1000 ? `$${(b / 1000).toFixed(b % 1000 ? 1 : 0)}T` : `$${b}B`;
export const fmtDate = (d: string) => {
  if (/^\d{4}$/.test(d)) return d;
  if (/^\d{4}-\d{2}$/.test(d)) return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d + "-15"));
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d));
};
export const dateMs = (d: string) => Date.parse(/^\d{4}-\d{2}$/.test(d) ? d + "-15" : /^\d{4}$/.test(d) ? d + "-07-01" : d);
export const VERT_LABEL = { "physical-ai": "Physical AI", robotics: "Robotics", hardware: "Hardware" } as const;
export const CAT_LABEL = { funding: "Funding", deal: "M&A / IPO", product: "Product", research: "Research", partnership: "Partnership", people: "People", policy: "Policy" } as const;
