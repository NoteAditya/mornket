import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "app", "api");
const apiBackupDir = path.join(root, "scripts", ".pages_api_backup");
const signalPagePath = path.join(root, "app", "s", "[id]", "page.tsx");
const searchJsonPath = path.join(root, "public", "search-index.json");
const feedCachePath = path.join(root, "scripts", ".pages_feed_cache.json");
const outDir = path.join(root, "out");

const originalSignalPage = fs.readFileSync(signalPagePath, "utf8");
let movedApi = false;

try {
  // 1. Temporarily move server-only app/api routes out during static GitHub Pages export
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(apiBackupDir)) fs.rmSync(apiBackupDir, { recursive: true, force: true });
    fs.renameSync(apiDir, apiBackupDir);
    movedApi = true;
  }

  // 2. Next.js output: "export" requires dynamicParams = false on dynamic signal pages
  const staticSignalPage = originalSignalPage.replace(
    "export const dynamicParams = true;",
    "export const dynamicParams = false;"
  );
  fs.writeFileSync(signalPagePath, staticSignalPage, "utf8");

  // 3. Emit static search-index.json for CommandK search
  execSync("npx tsx --tsconfig tsconfig.json scripts/generate-search-index.ts", {
    stdio: "inherit",
    env: { ...process.env, GITHUB_PAGES: "true" },
  });

  // 4. Clean stale out/ before export (preserve .next cache)
  fs.rmSync(outDir, { recursive: true, force: true });

  // 5. Build Next.js static export for /mornket basePath
  execSync("npx next build", {
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
      MORNKET_USE_BUILD_CACHE: "1",
      NEXT_PUBLIC_GITHUB_PAGES: "true",
      NEXT_PUBLIC_BASE_PATH: "/mornket",
    },
  });

  // 6. Ensure GitHub Pages serves _next/ assets without Jekyll filtering
  if (fs.existsSync(outDir)) {
    fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
  }
} finally {
  // Always restore original repository state so Vercel builds remain untouched
  fs.writeFileSync(signalPagePath, originalSignalPage, "utf8");
  if (movedApi && fs.existsSync(apiBackupDir)) {
    if (fs.existsSync(apiDir)) fs.rmSync(apiDir, { recursive: true, force: true });
    fs.renameSync(apiBackupDir, apiDir);
  }
  if (fs.existsSync(searchJsonPath)) {
    fs.rmSync(searchJsonPath, { force: true });
  }
  if (fs.existsSync(feedCachePath)) {
    fs.rmSync(feedCachePath, { force: true });
  }
}
