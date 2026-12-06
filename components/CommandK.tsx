"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Doc = { t: "entity" | "signal" | "page"; title: string; sub?: string; href: string; ext?: boolean; k: string };
const PAGES: Doc[] = [
  { t: "page", title: "Today's brief", href: "/", k: "brief home today top" },
  { t: "page", title: "All signals", href: "/signals", k: "signals feed news" },
  { t: "page", title: "Funding & deals tracker", href: "/deals", k: "deals funding rounds investors" },
  { t: "page", title: "Market sizing: TAM / SAM / SOM", href: "/market", k: "market tam sam som size estimates" },
  { t: "page", title: "Entities directory", href: "/entities", k: "entities companies investors founders" },
  { t: "page", title: "Watchlist", href: "/signals?watch=1", k: "watchlist starred saved" },
  { t: "page", title: "Sources & channels", href: "/sources", k: "sources channels feeds" },
];

export function CommandK() {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [docs, setDocs] = useState<Doc[] | null>(null); const [sel, setSel] = useState(0);
  const inp = useRef<HTMLInputElement>(null); const r = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } else if (e.key === "/" && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) { e.preventDefault(); setOpen(true); } };
    const o = () => setOpen(true);
    window.addEventListener("keydown", k); window.addEventListener("mk:cmdk", o);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("mk:cmdk", o); };
  }, []);
  useEffect(() => {
    if (!open) return; setTimeout(() => inp.current?.focus(), 10); document.body.style.overflow = "hidden";
    const searchUrl = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true"
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/search-index.json`
      : "/api/search";
    if (!docs) fetch(searchUrl).then((x) => x.json()).then((j: Doc[]) => setDocs(j)).catch(() => setDocs([]));
    return () => { document.body.style.overflow = ""; };
  }, [open, docs]);
  const res = useMemo(() => {
    const all = [...PAGES, ...(docs ?? [])]; const t = q.trim().toLowerCase();
    if (!t) return all.filter((d) => d.t !== "signal").slice(0, 9).concat((docs ?? []).filter((d) => d.t === "signal").slice(0, 5));
    const parts = t.split(/\s+/);
    return all.map((d) => { const hay = (d.title + " " + (d.sub ?? "") + " " + d.k).toLowerCase(); if (!parts.every((p) => hay.includes(p))) return null; const s = (d.title.toLowerCase().startsWith(t) ? 3 : 0) + (d.t === "entity" ? 2 : d.t === "page" ? 1 : 0); return { d, s }; })
      .filter(Boolean).sort((a, b) => b!.s - a!.s).slice(0, 14).map((x) => x!.d);
  }, [q, docs]);
  useEffect(() => setSel(0), [q]);
  if (!open) return null;
  const go = (d: Doc) => { setOpen(false); setQ(""); if (d.ext) window.open(d.href, "_blank", "noopener,noreferrer"); else r.push(d.href); };
  return (
    <div className="cmdk-back" onClick={() => setOpen(false)}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}>
        <div className="cmdk-in">
          <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M9.3 9.3L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          <input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search entities, signals, pages…" aria-label="Search query" role="combobox" aria-expanded="true" aria-controls="cmdk-list"
            onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === "Enter" && res[sel]) go(res[sel]); }} />
        </div>
        <ul id="cmdk-list" role="listbox">
          {res.length ? res.map((d, i) => (
            <li key={d.t + d.href} role="option" aria-selected={i === sel}>
              <a href={d.href} aria-selected={i === sel} onClick={(e) => { e.preventDefault(); go(d); }} onMouseEnter={() => setSel(i)}>
                <span className="ty">{d.t}</span><span className="tt">{d.title}{d.sub ? <small>{d.sub}</small> : null}</span>
              </a>
            </li>
          )) : <li className="empty" style={{ padding: 24 }}>{docs ? "No matches" : "Loading…"}</li>}
        </ul>
        <div className="hint"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span></div>
      </div>
    </div>
  );
}
