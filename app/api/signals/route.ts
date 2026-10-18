import { getFeed } from "@/lib/data";
import { slim } from "@/lib/slim";
export const maxDuration = 30;
export async function GET(req: Request) {
  const u = new URL(req.url); const since = Date.parse(u.searchParams.get("since") || "") || 0; const limit = Math.min(1000, +(u.searchParams.get("limit") || 100));
  const v = u.searchParams.get("v"); const ch = u.searchParams.get("ch"); const e = u.searchParams.get("e");
  const feed = await getFeed();
  const items = feed.items.filter((s) => Date.parse(s.publishedAt) > since && (!v || s.verticals.includes(v as any)) && (!ch || s.channel === ch) && (!e || s.entities.includes(e))).slice(0, limit).map(slim);
  return Response.json({ generatedAt: feed.generatedAt, archivedAt: feed.archivedAt, channels: feed.channels.map(({ channel, state, count, checkedAt, note }) => ({ channel, state, count, checkedAt, note })), count: items.length, items }, { headers: { "cache-control": "public, s-maxage=90, stale-while-revalidate=300" } });
}
