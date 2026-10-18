import type { Metadata } from "next";
import { getFeed } from "@/lib/data";
import { ENTITIES } from "@/data/entities";
import { EntityDirectory, type Card } from "@/components/EntityDirectory";
import { istDay } from "@/lib/format";

export const revalidate = 600;
export const metadata: Metadata = { title: "Entities", description: "Startups, giants, investors and founders shaping Physical AI, robotics and hardware, with sourced facts and live signals." };

export default async function Entities() {
  const { items } = await getFeed();
  const cards: Card[] = ENTITIES.map((e) => {
    const m = items.filter((s) => s.entities.includes(e.slug));
    return { slug: e.slug, name: e.name, kind: e.kind, verticals: e.verticals, segment: e.segment, focus: e.focus, mentions: m.length, latest: m[0] ? { title: m[0].title, when: istDay(m[0].publishedAt) } : undefined };
  }).sort((a, b) => b.mentions - a.mentions || a.name.localeCompare(b.name));
  const by = (k: string) => ENTITIES.filter((e) => e.kind === k).length;
  return (
    <div className="wrap">
      <header className="ph">
        <p className="k">{ENTITIES.length} tracked · {by("startup")} startups · {by("giant")} giants · {by("investor")} investors · {by("founder")} people</p>
        <h1>Who&apos;s building the physical stack</h1>
        <p>Every profile lists sourced facts with dates and the latest signals that mention it. Star any entity to build a watchlist; it stays on this device.</p>
      </header>
      <EntityDirectory cards={cards} />
    </div>
  );
}
