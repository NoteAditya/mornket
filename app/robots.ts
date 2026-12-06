import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  const b = process.env.GITHUB_PAGES === "true" ? "https://noteaditya.github.io/mornket" : "https://phyai-wire.vercel.app";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }], sitemap: `${b}/sitemap.xml` };
}
