import type { Metadata } from "next";
import { getFeed } from "@/lib/data";
import { FeedClient } from "@/components/FeedClient";
import type { Channel } from "@/data/sources";
import { slim } from "@/lib/slim";

export const revalidate = 300;
export const metadata: Metadata = { title: "Signals", description: "Every signal across Physical AI, robotics and hardware, filterable by vertical, channel and category." };
const ORDER: Channel[] = ["publisher", "substack", "vc", "company", "arxiv", "github", "hn", "reddit", "x"];

export default async function Signals() {
  const feed = await getFeed();
  const items = feed.items.slice(0, 700).map(slim);
  return (
    <div className="wrap">
      <header className="ph">
        <p className="k">Live feed · refreshed through the day · IST</p>
        <h1>All signals</h1>
        <p>Ranked by a signal score that weighs the source, the kind of news, the entities involved and how many outlets carried it. New items appear without a reload.</p>
      </header>
      <FeedClient initial={items} channels={ORDER} />
    </div>
  );
}
