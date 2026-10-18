"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Bits";

const NAV = [["/", "Brief"], ["/signals", "Signals"], ["/entities", "Entities"], ["/deals", "Deals"], ["/market", "Market"]] as const;
export function Header({ stamp }: { stamp: string }) {
  const p = usePathname() || "/";
  const cur = (h: string) => (h === "/" ? p === "/" : p.startsWith(h) || (h === "/entities" && p.startsWith("/e/")) || (h === "/signals" && p.startsWith("/s/")));
  return (
    <header className="hd">
      <div className="wrap hd-in">
        <Link href="/" className="brand" aria-label="Mornket home"><Logo /> Mornket <small>Physical AI · Robotics · Hardware</small></Link>
        <nav className="nav" aria-label="Primary">
          {NAV.map(([h, l]) => <Link key={h} href={h} aria-current={cur(h) ? "page" : undefined}>{l}</Link>)}
        </nav>
        <div className="hd-r">
          <span className="live"><span className="dot" aria-hidden="true" />LIVE · {stamp}</span>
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
