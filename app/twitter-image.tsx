import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const alt = "PhyAI Wire — Signals for Physical AI, Robotics & Hardware";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function TwitterImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f3f0e8", color: "#151410", padding: "64px 72px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 10, background: "#151410", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="44" height="44" viewBox="0 0 22 22"><path d="M3 13h3.6l2-7 3 11 2-8 1.4 4H19" fill="none" stroke="#ffb547" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 52, fontWeight: 700, letterSpacing: -1.5 }}>
            PhyAI<span style={{ fontSize: 26, letterSpacing: 5, background: "#151410", color: "#f3f0e8", padding: "8px 12px 6px 14px", borderRadius: 4 }}>WIRE</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 76, lineHeight: 1.04, letterSpacing: -2, maxWidth: 1000 }}>Signals from the physical frontier.</div>
          <div style={{ fontSize: 30, color: "#55534a" }}>Physical AI · Robotics · Hardware — ranked news, sourced deals, cited market sizing</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {[["#2f43e6", "PHYSICAL AI"], ["#e2541c", "ROBOTICS"], ["#13805a", "HARDWARE"]].map(([c, l]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 22, letterSpacing: 2, border: "2px solid #151410", padding: "8px 14px", borderRadius: 4 }}>
              <div style={{ width: 14, height: 14, background: c }} />{l}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
