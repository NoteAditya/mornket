"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Bits";

const NAV = [["/", "Brief"], ["/signals", "Signals"], ["/entities", "Entities"], ["/deals", "Deals"], ["/market", "Market"]] as const;
const IST = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
export function Header({ updatedAt }: { updatedAt: string }) {
  const p = usePathname() || "/"; const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { // tick the "updated X min ago" label and keep server-rendered data fresh while the tab is visible
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 30000);
    const poll = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 120000);
    const vis = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(tick); clearInterval(poll); document.removeEventListener("visibilitychange", vis); };
  }, [router]);
  const mins = now ? Math.max(0, Math.round((now - Date.parse(updatedAt)) / 60000)) : null;
  const rel = mins == null ? "" : mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)} h ago`;
  const cur = (h: string) => (h === "/" ? p === "/" : p.startsWith(h) || (h === "/entities" && p.startsWith("/e/")) || (h === "/signals" && p.startsWith("/s/")));
  return (
    <header className="hd">
      <div className="wrap hd-in">
        <Link href="/" className="brand" aria-label="PhyAI Wire home"><Logo /><span className="wm">PhyAI<b>Wire</b></span> <small>Physical AI · Robotics · Hardware</small></Link>
        <nav className="nav" aria-label="Primary">
          {NAV.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h) ? "page" : undefined}>{l}</Link>)}
        </nav>
        <div className="hd-r">
          <span className="live" title={`Data updated ${IST(updatedAt)} IST`}><span className="dot" aria-hidden="true" />LIVE · <span suppressHydrationWarning>{rel ? `updated ${rel}` : `${IST(updatedAt)} IST`}</span></span>
          <button className="kbtn" type="button" onClick={() => window.dispatchEvent(new Event("mk:cmdk"))} aria-label="Search (Command K)">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M9.3 9.3L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            <span className="t">Search signals, entities</span><kbd>⌘K</kbd>
          </button>
        </div>
      </div>
      <nav className="subnav" aria-label="Sections">
        {NAV.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h) ? "page" : undefined}>{l}</Link>)}
      </nav>
    </header>
  );
}
