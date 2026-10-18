"use client";
import { toggleWatch, useWatch } from "./watch";
export function WatchStar({ slug, name, label = false }: { slug: string; name: string; label?: boolean }) {
  const on = useWatch().includes(slug);
  return (
    <button type="button" className={label ? "btn" : "star"} aria-pressed={on} onClick={() => toggleWatch(slug)} aria-label={on ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`} title={on ? "Watching" : "Watch"}>
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6l1.9 4.1 4.5.5-3.4 3 1 4.4L8 11.4l-3.9 2.2 1-4.4-3.4-3 4.5-.5z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
      {label ? (on ? "Watching" : "Watch") : null}
    </button>
  );
}
