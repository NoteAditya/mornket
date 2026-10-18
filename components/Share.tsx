"use client";
import { useState } from "react";
export function Share({ path, title }: { path: string; title: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn" onClick={async () => {
      const url = location.origin + path;
      try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1800); } } catch {}
    }}>{done ? "Link copied" : "Share link"}</button>
  );
}
