import { timingSafeEqual, createHash } from "node:crypto";

/** Constant-time bearer check against one or more configured secrets (unset secrets never match). */
export function bearerOk(req: Request, ...secrets: (string | undefined)[]): boolean {
  const m = (req.headers.get("authorization") || "").match(/^Bearer\s+(\S{16,512})$/);
  if (!m) return false;
  const got = createHash("sha256").update(m[1]).digest();
  let ok = false;
  for (const s of secrets) {
    if (!s || s.length < 32) continue;
    const want = createHash("sha256").update(s).digest();
    if (timingSafeEqual(got, want)) ok = true; // hashing equalises lengths; loop doesn't short-circuit
  }
  return ok;
}

/** Best-effort per-instance fixed-window rate limit (no external store on the free tier). */
const hits = new Map<string, { n: number; t: number }>();
export function rateLimited(req: Request, bucket: string, limit: number, windowMs: number): boolean {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const k = `${bucket}:${ip}`; const now = Date.now(); const h = hits.get(k);
  if (!h || now - h.t > windowMs) { hits.set(k, { n: 1, t: now }); if (hits.size > 5000) hits.clear(); return false; }
  h.n++; return h.n > limit;
}

/** Read a JSON body with a hard byte cap. Returns undefined when too large or invalid. */
export async function readJson<T>(req: Request, maxBytes: number): Promise<T | undefined> {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > maxBytes) return undefined;
  if (!/application\/json/i.test(req.headers.get("content-type") || "")) return undefined;
  const reader = req.body?.getReader(); if (!reader) return undefined;
  const chunks: Uint8Array[] = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > maxBytes) { reader.cancel().catch(() => {}); return undefined; } chunks.push(value); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T; } catch { return undefined; }
}

export const safeUrl = (u: unknown): string | undefined => {
  if (typeof u !== "string" || u.length > 1000) return undefined;
  try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : undefined; } catch { return undefined; }
};
export const plain = (s: unknown, n: number): string =>
  typeof s === "string" ? s.replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";

export const deny = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
