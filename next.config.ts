import type { NextConfig } from "next";

const isPages = process.env.GITHUB_PAGES === "true";

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  ...(isPages
    ? {
        output: "export",
        basePath: "/mornket",
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : {
        async redirects() {
          // Old domain: send page traffic to the new name; /api/* (collector ingest, cron refresh) keeps working on both hosts.
          return [{ source: "/:path((?!api/).*)", has: [{ type: "host", value: "mornket.vercel.app" }], destination: "https://phyai-wire.vercel.app/:path", permanent: true }];
        },
        async headers() {
          const csp = [
            "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https:",
            "font-src 'self'", "connect-src 'self'", "frame-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'",
            "form-action 'self'", "manifest-src 'self'", "worker-src 'self'", "upgrade-insecure-requests",
          ].join("; ");
          const common = [
            { key: "Content-Security-Policy", value: csp },
            { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
            { key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()" },
            { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
            { key: "X-DNS-Prefetch-Control", value: "off" },
          ];
          return [
            { source: "/(.*)", headers: common },
            { source: "/api/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
          ];
        },
      }),
};
export default config;
