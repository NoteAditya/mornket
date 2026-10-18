"use client";
import { useEffect, useState } from "react";
const KEY = "mk.watch.v1";
export function readWatch(): string[] { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
export function toggleWatch(slug: string) {
  const w = readWatch(); const n = w.includes(slug) ? w.filter((x) => x !== slug) : [...w, slug];
  localStorage.setItem(KEY, JSON.stringify(n)); window.dispatchEvent(new Event("mk:watch"));
}
export function useWatch() {
  const [w, setW] = useState<string[]>([]);
  useEffect(() => { const f = () => setW(readWatch()); f(); window.addEventListener("mk:watch", f); window.addEventListener("storage", f); return () => { window.removeEventListener("mk:watch", f); window.removeEventListener("storage", f); }; }, []);
  return w;
}
