import { getFeed } from "@/lib/data";
import { ENTITIES } from "@/data/entities";
import { istDay } from "@/lib/format";
export const revalidate = 300;
const KL: Record<string, string> = { startup: "Startup", giant: "Giant", investor: "Investor", founder: "Person" };
export async function GET() {
  const { items } = await getFeed();
  const ents = ENTITIES.map((e) => ({ t: "entity", title: e.name, sub: `${KL[e.kind]} · ${e.focus}`, href: `/e/${e.slug}`, k: [e.slug, ...e.aliases, e.segment ?? ""].join(" ") }));
  const sig = items.slice(0, 400).map((s) => ({ t: "signal", title: s.title, sub: `${s.source} · ${istDay(s.publishedAt)}`, href: `/s/${s.id}`, k: s.entities.join(" ") + " " + s.categories.join(" ") }));
  return Response.json([...ents, ...sig]);
}
