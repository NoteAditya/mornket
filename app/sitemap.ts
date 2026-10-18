import type { MetadataRoute } from "next";
import { ENTITIES } from "@/data/entities";
export default function sitemap(): MetadataRoute.Sitemap {
  const b = "https://mornket.vercel.app";
  return [...["", "/signals", "/entities", "/deals", "/market", "/sources"].map((p) => ({ url: b + p, changeFrequency: "hourly" as const })), ...ENTITIES.map((e) => ({ url: `${b}/e/${e.slug}`, changeFrequency: "daily" as const }))];
}
