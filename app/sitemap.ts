import type { MetadataRoute } from "next";
import { ENTITIES } from "@/data/entities";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const b = process.env.GITHUB_PAGES === "true" ? "https://noteaditya.github.io/mornket" : "https://phyai-wire.vercel.app";
  return [...["", "/signals", "/entities", "/deals", "/market", "/sources"].map((p) => ({ url: b + p, changeFrequency: "hourly" as const })), ...ENTITIES.map((e) => ({ url: `${b}/e/${e.slug}`, changeFrequency: "daily" as const }))];
}
