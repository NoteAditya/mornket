import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    // Old domain: send page traffic to the new name; /api/* (collector ingest, cron refresh) keeps working on both hosts.
    return [{ source: "/:path((?!api/).*)", has: [{ type: "host", value: "mornket.vercel.app" }], destination: "https://phyai-wire.vercel.app/:path", permanent: true }];
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }];
  },
};
export default config;
