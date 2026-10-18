import type { Signal } from "./types";
export const slim = (s: Signal): Signal => ({ ...s, summary: s.summary.length > 200 ? s.summary.slice(0, s.summary.lastIndexOf(" ", 200)) + "…" : s.summary, also: s.also.slice(0, 4) });
