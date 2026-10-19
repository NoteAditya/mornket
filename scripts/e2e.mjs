#!/usr/bin/env node
// End-to-end smoke test for PhyAI Wire. Usage:
//   node scripts/e2e.mjs [baseUrl] [--ingest-env ~/.config/mornket/collector.env] [--expect-box]
// Checks pages (desktop + mobile, console errors), feed freshness per channel, filters, Cmd-K,
// watchlist, share links, entity pages, deals + market charts, ingest/cron auth, internal link crawl
// and outbound citation links (non-404).
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:/.test(a)) || "https://phyai-wire.vercel.app").replace(/\/$/, "");
const envPath = (args[args.indexOf("--ingest-env") + 1] && args.includes("--ingest-env")) ? args[args.indexOf("--ingest-env") + 1].replace(/^~/, homedir()) : `${homedir()}/.config/mornket/collector.env`;
const EXPECT_BOX = args.includes("--expect-box");
const results = []; let failed = 0;
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); if (!pass) failed++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const H = 3600e3;

const browser = await chromium.launch();
async function newPage(mobile) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1" } : { viewport: { width: 1440, height: 900 } });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE }).catch(() => {});
  const page = await ctx.newPage(); const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 160)));
  page.on("response", (r) => { if (r.url().startsWith(BASE) && r.status() >= 400 && !r.url().includes("/nope")) errors.push(`${r.status()} ${r.url().replace(BASE, "")}`); });
  return { ctx, page, errors };
}

// ---------- API: feed + channels ----------
const api = await (await fetch(`${BASE}/api/signals?limit=200`)).json();
ok("archive refreshed recently (collector/cron/ingest)", api.archivedAt && Date.now() - Date.parse(api.archivedAt) < 2 * H, `archive updated ${api.archivedAt ? new Date(api.archivedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST" : "never"}`);
ok("api/signals returns items", Array.isArray(api.items) && api.items.length >= 50, `${api.items?.length} items`);
const now = Date.now();
const full0 = await (await fetch(`${BASE}/api/signals?limit=1000`)).json();
const SLOW = new Set(["vc", "substack", "github", "company"]); // blogs/newsletters/releases post weekly, not hourly
for (const c of api.channels ?? []) {
  const its = full0.items.filter((i) => i.channel === c.channel);
  const newest = its.length ? Math.max(...its.map((i) => Date.parse(i.publishedAt))) : 0;
  const ageH = newest ? ((now - newest) / H).toFixed(1) : "–";
  if (c.state === "live") ok(`channel ${c.channel}: live with fresh items`, its.length > 0 && now - newest < (SLOW.has(c.channel) ? 21 * 24 : 96) * H, `${its.length} in 21-day window · newest ${ageH}h old`);
  else ok(`channel ${c.channel}: shown as not connected (${c.state})`, c.state === "needs-access", c.note || "");
}
const full = await (await fetch(`${BASE}/api/signals?limit=1000`)).json();
const box = full.items.filter((i) => /^(c-|yt-|gh-)/.test(i.sourceId) || i.channel === "reddit");
ok("box-collector items visible on site", !EXPECT_BOX || box.length > 0, `${box.length} items from collector-fed sources`);

// ---------- Pages: desktop + mobile ----------
const sig = api.items[0];
const PAGES = ["/", "/signals", "/entities", "/deals", "/market", "/sources", "/e/figure", "/e/nvidia", "/e/a16z", "/e/jensen-huang", `/s/${sig.id}`];
for (const mobile of [false, true]) {
  const { ctx, page, errors } = await newPage(mobile);
  for (const p of PAGES) {
    errors.length = 0;
    const r = await page.goto(BASE + p, { waitUntil: "networkidle", timeout: 45000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const text = await page.locator("main").innerText().catch(() => "");
    const placeholder = /lorem ipsum|TODO|coming soon|placeholder/i.test(text);
    ok(`${mobile ? "mobile" : "desktop"} ${p}`, r.status() === 200 && !errors.length && overflow <= 1 && !placeholder,
      `${r.status()}${errors.length ? " · errors: " + errors.join(" | ") : ""}${overflow > 1 ? ` · h-overflow ${overflow}px` : ""}${placeholder ? " · placeholder text" : ""}`);
  }
  const r404 = await page.goto(BASE + "/nope-not-here", { waitUntil: "domcontentloaded" });
  ok(`${mobile ? "mobile" : "desktop"} 404 page`, r404.status() === 404 && (await page.locator("h1").innerText()).length > 0);
  await ctx.close();
}

// ---------- Interactions ----------
{
  const { ctx, page, errors } = await newPage(false);
  await page.goto(`${BASE}/signals`, { waitUntil: "networkidle" });
  const count = async () => +((await page.locator("p.k[aria-live]").innerText()).match(/\d+/)?.[0] ?? -1);
  const all = await count();
  await page.getByRole("group", { name: /vertical/i }).getByRole("button", { name: /Hardware/ }).click();
  const hw = await count();
  ok("feed filter: vertical", hw > 0 && hw < all && page.url().includes("v=hardware"), `${all} → ${hw}`);
  await page.getByRole("group", { name: /vertical/i }).getByRole("button", { name: /^All$/ }).click();
  await page.getByPlaceholder(/keyword/i).fill("nvidia");
  const kw = await count(); ok("feed filter: keyword", kw > 0 && kw < all, `nvidia → ${kw}`);
  await page.getByPlaceholder(/keyword/i).fill("");
  const chips = page.getByRole("group", { name: "Channels" });
  await chips.getByRole("button", { name: /^Publisher/ }).click();
  const pub = await count(); ok("feed filter: channel chip", pub > 0 && pub < all && page.url().includes("ch=publisher"), `publisher → ${pub}`);
  await chips.getByRole("button", { name: /^Publisher/ }).click();
  await chips.getByRole("button", { name: /^Funding/ }).click();
  const fu = await count(); ok("feed filter: category chip", fu >= 0 && fu < all, `funding → ${fu}`);
  await chips.getByRole("button", { name: /^Funding/ }).click();
  await page.getByRole("combobox", { name: "Range" }).selectOption("24h").catch(async () => page.locator("select.fsel").first().selectOption("24h"));
  const d1 = await count(); ok("feed filter: range 24h", d1 >= 0 && d1 <= all, `24h → ${d1}`);
  const more = page.getByRole("button", { name: /show more/i });
  await page.locator("select.fsel").first().selectOption("21d");
  await page.waitForTimeout(300); const before = await page.locator("ul.rows > li").count();
  if (await more.count()) { await more.click(); await page.waitForTimeout(300); const after = await page.locator("ul.rows > li").count(); ok("feed: show more", after > before, `${before} → ${after}`); } else ok("feed: show more (not needed)", true);
  // Cmd-K
  await page.keyboard.press("Control+k");
  const dlg = page.getByRole("dialog", { name: "Search" });
  await dlg.waitFor({ timeout: 5000 });
  await dlg.getByRole("combobox").fill("figure");
  await page.waitForTimeout(800);
  const opt = dlg.locator("#cmdk-list a, #cmdk-list [role=option]").first();
  const optText = await opt.innerText().catch(() => "");
  await page.keyboard.press("Enter"); await page.waitForURL(/\/e\/|\/s\//, { timeout: 10000 }).catch(() => {});
  ok("Cmd-K search navigates", /\/e\/figure/.test(page.url()), `${optText.split("\n")[0]} → ${page.url().replace(BASE, "")}`);
  // Header search button opens the palette too
  await page.locator("button.kbtn").click(); ok("header search button opens Cmd-K", await dlg.isVisible()); await page.keyboard.press("Escape");
  // Watchlist
  await page.goto(`${BASE}/e/figure`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Add Figure to watchlist/ }).first().click();
  const wl = await page.evaluate(() => localStorage.getItem("mk.watch.v1"));
  ok("watchlist: star saves locally", (wl || "").includes("figure"), wl || "");
  await page.goto(`${BASE}/signals?watch=1&range=21d`, { waitUntil: "networkidle" });
  const wc = await count(); ok("watchlist: feed filter", wc >= 0 && (await page.getByRole("button", { name: /Watchlist/ }).getAttribute("aria-pressed")) === "true", `${wc} signals for watchlist`);
  await page.goto(`${BASE}/entities`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Watchlist/ }).click();
  ok("watchlist: entity directory filter", (await page.locator("a[href='/e/figure']").count()) > 0);
  // Share
  await page.goto(`${BASE}/s/${sig.id}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Share link/ }).click();
  await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => "");
  ok("share link copies /s/ URL", clip.endsWith(`/s/${sig.id}`) || (await page.getByRole("button", { name: /Link copied/ }).count()) > 0, clip);
  const shared = await fetch(`${BASE}/s/${sig.id}`); ok("shared link resolves", shared.status === 200);
  // Deals
  await page.goto(`${BASE}/deals`, { waitUntil: "networkidle" });
  const bars = await page.locator("svg.chart rect").count(); const rows = await page.locator("table.tbl tbody tr").count();
  ok("deals: charts render", bars >= 20, `${bars} bars`); ok("deals: deal log", rows >= 40, `${rows} rows`);
  // Market
  await page.goto(`${BASE}/market`, { waitUntil: "networkidle" });
  const flow = page.locator(".flow svg");
  const paths = await flow.locator("path").count(); const ftxt = await flow.innerText().catch(async () => await flow.textContent());
  ok("market: TAM→SAM→SOM flow renders", paths >= 4 && /\$370B/.test(ftxt) && /\$185B/.test(ftxt) && /\$18\.5B/.test(ftxt), `${paths} flows`);
  const src = await page.locator(".flow a[href*='mckinsey.com']").count(); ok("market: flow shows its source", src > 0);
  await page.locator(".flow input[type=range]").nth(1).fill("0.2");
  ok("market: slider recomputes SOM", /\$37\.0B|\$37B/.test(await flow.textContent()));
  await page.locator(".flow select").selectOption("gs");
  ok("market: TAM selector switches source", /\$38\.0B|\$38B/.test(await flow.textContent()) && (await page.locator(".flow a[href*='goldmansachs.com']").count()) > 0);
  const spectrum = await page.locator("svg.chart circle").count(); ok("market: estimate spectrum", spectrum >= 8, `${spectrum} estimates`);
  ok("interactions: no console errors", !errors.length, errors.join(" | "));
  await ctx.close();
}

// ---------- Ingest / cron auth ----------
{
  const r1 = await fetch(`${BASE}/api/ingest`, { method: "POST", body: "{}" }); ok("ingest rejects missing token", r1.status === 401);
  const r2 = await fetch(`${BASE}/api/ingest`, { method: "POST", headers: { authorization: "Bearer nope" }, body: "{}" }); ok("ingest rejects wrong token", r2.status === 401);
  const tok = existsSync(envPath) ? (readFileSync(envPath, "utf8").match(/^MORNKET_INGEST_TOKEN=(.+)$/m) || [])[1] : null;
  if (tok) {
    const r3 = await fetch(`${BASE}/api/ingest`, { method: "POST", headers: { authorization: `Bearer ${tok.trim()}`, "content-type": "application/json" }, body: JSON.stringify({ items: [] }) });
    const j = await r3.json().catch(() => ({})); ok("ingest accepts collector token (sweep + merge + store)", r3.status === 200 && j.ok === true, `archive ${j.total} items`);
  } else ok("ingest accepts collector token", false, "no token file");
  const r4 = await fetch(`${BASE}/api/cron/refresh`); ok("cron route rejects unauthenticated calls", r4.status === 401);
}

// ---------- Link crawl ----------
{
  const seen = new Set(), queue = ["/"], external = new Map(); let bad = []; let sCount = 0;
  while (queue.length && seen.size < 160) {
    const p = queue.shift(); if (seen.has(p)) continue; seen.add(p);
    const r = await fetch(BASE + p, { signal: AbortSignal.timeout(30000) }).catch(() => ({ status: 0 })); if (r.status !== 200) { bad.push(`${r.status} ${p}`); continue; }
    const html = await r.text();
    for (const m of html.matchAll(/href="([^"#]+)"/g)) {
      const h = m[1].replace(/&amp;/g, "&");
      if (h.startsWith("/") && !h.startsWith("/_next") && !/\.(svg|png|ico|xml|txt)$/.test(h)) { const path = h.split("?")[0]; if (!seen.has(path) && !path.startsWith("/s/")) queue.push(path); if (h.startsWith("/s/") && sCount++ < 12) queue.push(h); }
      else if (/^https?:/.test(h) && !h.startsWith(BASE) && /\/(deals|market|e\/|sources)/.test(p)) external.set(h, p);
    }
  }
  ok("internal link crawl: all 200", !bad.length, `${seen.size} pages crawled${bad.length ? " · " + bad.join(", ") : ""}`);
  const ext = [...external.keys()]; const res = { ok: 0, blocked: 0, missing: [] };
  await Promise.all(Array.from({ length: 12 }, async (_, w) => {
    for (let i = w; i < ext.length; i += 12) {
      const u = ext[i]; let s = 0;
      try { const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36" } }); s = r.status; } catch { s = 0; }
      if (s === 404 || s === 410) res.missing.push(`${s} ${u}`); else if (s >= 200 && s < 400) res.ok++; else res.blocked++;
    }
  }));
  ok("outbound citation links: none 404", !res.missing.length, `${ext.length} links · ${res.ok} OK · ${res.blocked} bot-blocked/paywalled (401/403/timeout) · ${res.missing.length} missing ${res.missing.join(", ")}`);
}

await browser.close();
console.log(`\n${results.length - failed}/${results.length} checks passed against ${BASE} at ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`);
process.exit(failed ? 1 : 0);
