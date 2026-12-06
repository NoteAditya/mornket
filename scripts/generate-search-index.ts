import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { getFeed } from "@/lib/data";
import { ENTITIES } from "@/data/entities";
import { istDay } from "@/lib/format";

const KL: Record<string, string> = {
  startup: "Startup",
  giant: "Giant",
  investor: "Investor",
  founder: "Person",
};

async function main() {
  const feed = await getFeed();
  const { items } = feed;
  const ents = ENTITIES.map((e) => ({
    t: "entity",
    title: e.name,
    sub: `${KL[e.kind]} · ${e.focus}`,
    href: `/e/${e.slug}`,
    k: [e.slug, ...e.aliases, e.segment ?? ""].join(" "),
  }));
  const sig = items.slice(0, 400).map((s) => ({
    t: "signal",
    title: s.title,
    sub: `${s.source} · ${istDay(s.publishedAt)}`,
    href: `/s/${s.id}`,
    k: `${s.entities.join(" ")} ${s.categories.join(" ")}`,
  }));

  writeFileSync(
    resolve(process.cwd(), "scripts/.pages_feed_cache.json"),
    JSON.stringify(feed),
    "utf8"
  );
  writeFileSync(
    resolve(process.cwd(), "public/search-index.json"),
    JSON.stringify([...ents, ...sig]),
    "utf8"
  );
  console.log(`Generated static search-index.json (${ents.length} entities, ${sig.length} signals)`);
}

main().catch((err) => {
  console.warn("Static search index generation fallback:", err);
  writeFileSync(resolve(process.cwd(), "public/search-index.json"), "[]", "utf8");
});
