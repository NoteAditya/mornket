import { put } from "@vercel/blob";
import type { Archive } from "./types";

const PATH = "mornket-v2/archive.json";
function storeBase(): string | null {
  const t = process.env.BLOB_READ_WRITE_TOKEN;
  const m = t?.match(/^vercel_blob_rw_([A-Za-z0-9]+)_/);
  return m ? `https://${m[1].toLowerCase()}.public.blob.vercel-storage.com` : null;
}

export async function readArchive(): Promise<Archive | null> {
  const base = storeBase();
  if (!base) return null;
  try {
    const r = await fetch(`${base}/${PATH}`, { next: { revalidate: 900, tags: ["archive"] }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    return (await r.json()) as Archive;
  } catch { return null; }
}

/** Uncached read, used only as a fallback when a requested signal is missing from the cached feed. */
export async function readArchiveFresh(): Promise<Archive | null> {
  const base = storeBase();
  if (!base) return null;
  try { const r = await fetch(`${base}/${PATH}`, { cache: "no-store", signal: AbortSignal.timeout(6000) }); return r.ok ? ((await r.json()) as Archive) : null; } catch { return null; }
}

export async function writeArchive(a: Archive) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("store unavailable");
  await put(PATH, JSON.stringify(a), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
}
