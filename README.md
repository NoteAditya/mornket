# PhyAI Wire

Live at https://phyai-wire.vercel.app (formerly Mornket; mornket.vercel.app redirects pages here, `/api/*` still served on both).

Signals for Physical AI, robotics and the hardware beneath them. Next.js 16 (App Router) on Vercel.

## Develop
```bash
npm install
npm run dev        # http://localhost:3150
npm run build && npm start
```

## How data flows
1. **Vercel** fetches publisher, newsletter, lab, VC, arXiv, HN and GitHub feeds directly
   (`data/sources.ts`), with a 10-minute fetch cache and ISR pages (5–10 min).
2. **Box collector** (`collector/`) runs every ~45 min on the agent box using the Agent Reach
   toolchain and POSTs to `/api/ingest` (bearer token). It covers Reddit, extra Substacks and VC blogs,
   company YouTube channels, GitHub releases, and X once cookies are supplied.
3. Ingested + swept items are merged into one archive object in Vercel Blob (`mornket-v2/archive.json`).
4. Twice-daily refresh of `/api/cron/refresh` (sweep + merge + store): Vercel cron at 07:00 and 19:00 IST
   (`CRON_SECRET`), plus a GitHub Actions backstop at 07:45 and 19:45 IST (`REFRESH_TOKEN`, repo secret `MORNKET_REFRESH_TOKEN`).
5. The feed page polls `/api/signals` every 90 s.

## Environment (set in Vercel; never commit)
| Name | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | archive store |
| `INGEST_TOKEN` | bearer token for `/api/ingest` |
| `CRON_SECRET` | Vercel cron auth |
| `REFRESH_TOKEN` | GitHub Actions backstop auth for `/api/cron/refresh` |

## Collector
```bash
# config lives outside the repo
cat ~/.config/mornket/collector.env   # MORNKET_INGEST_URL, MORNKET_INGEST_TOKEN, optional TWITTER_AUTH_TOKEN / TWITTER_CT0
~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py --dry-run   # preview
~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py             # push
npx tsx --tsconfig tsconfig.json scripts/export-collector-sources.ts            # after editing data/sources.ts
```
Scheduled on the box with `collector/daemon.sh start` (every 30 min; `status` / `stop`). The box has no persistent cron/systemd, so re-run `collector/daemon.sh start` after a box restart. Logs: `~/.local/state/mornket/collector.log`.

**X channel:** add `TWITTER_AUTH_TOKEN` and `TWITTER_CT0` (from the account owner) to the env file;
the next run starts posting X signals automatically.

## Security

- **Write endpoints** (`/api/ingest`, `/api/cron/refresh`) require a bearer secret, checked in constant time (SHA-256 + `timingSafeEqual`). Missing or wrong token → 401.
  - `/api/ingest`: POST only (others 405), JSON only, 1 MB body cap, per-field schema validation (http(s) URLs only, HTML stripped, length caps, channel/state whitelists), at most 600 items per call.
  - `/api/cron/refresh`: GET only with `CRON_SECRET` (Vercel Cron), POST only with `REFRESH_TOKEN` (GitHub Actions backstop).
  - Rate limits: a Vercel WAF rule (10 req/min per IP on `/api/ingest` and `/api/cron/*`, free Hobby rule) plus a best-effort in-function limiter.
- **XSS**: React escapes all text; there is no `dangerouslySetInnerHTML`. Scraped HTML is stripped, only `http:`/`https:` links are stored or rendered, and external links use `rel="noopener noreferrer nofollow"`.
- **Headers**: strict CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), HSTS (2y, preload), `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, COOP/CORP.
- **Secrets** live only in Vercel env, the GitHub Actions secret, and `~/.config/mornket/collector.env` (mode 600, never committed). The collector opens no ports and redacts every secret value from its logs. Public APIs return display data only.
- **Rotate** with `openssl rand -hex 32`, piped into `vercel env add`, `gh secret set`, and the collector env file. Never print the values.
