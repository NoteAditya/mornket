import Link from "next/link";
export function Footer() {
  return (
    <footer className="ft">
      <div className="wrap ft-in">
        <div>
          <p className="big">Signals, not noise. Sources, not rumours.</p>
          <p className="muted" style={{ margin: 0, maxWidth: "52ch" }}>Every headline links to its original publisher. Every number on a profile, deal or market page carries its source and date. Modelled figures are labelled as estimates.</p>
        </div>
        <div><h4>Read</h4><ul><li><Link href="/">Today&apos;s brief</Link></li><li><Link href="/signals">All signals</Link></li><li><Link href="/deals">Deals tracker</Link></li><li><Link href="/market">Market sizing</Link></li></ul></div>
        <div><h4>Reference</h4><ul><li><Link href="/entities">Entities</Link></li><li><Link href="/sources">Sources &amp; channels</Link></li><li><Link href="/market#method">Methodology</Link></li><li><span className="muted">Times shown in IST</span></li></ul></div>
      </div>
    </footer>
  );
}
