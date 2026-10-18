# Mornket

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
4. A daily Vercel cron (`/api/cron/refresh`, guarded by `CRON_SECRET`) re-sweeps and merges.
5. The feed page polls `/api/signals` every 90 s.

## Environment (set in Vercel; never commit)
| Name | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | archive store |
| `INGEST_TOKEN` | bearer token for `/api/ingest` |
| `CRON_SECRET` | Vercel cron auth |

## Collector
```bash
# config lives outside the repo
cat ~/.config/mornket/collector.env   # MORNKET_INGEST_URL, MORNKET_INGEST_TOKEN, optional TWITTER_AUTH_TOKEN / TWITTER_CT0
~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py --dry-run   # preview
~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py             # push
npx tsx --tsconfig tsconfig.json scripts/export-collector-sources.ts            # after editing data/sources.ts
```
Scheduled with cron on the box (`crontab -l`): `*/45 * * * *` → `collector/run.sh` (logs to `~/.local/state/mornket/collector.log`).

**X channel:** add `TWITTER_AUTH_TOKEN` and `TWITTER_CT0` (from the account owner) to the env file;
the next run starts posting X signals automatically.
