#!/usr/bin/env python3
"""PhyAI Wire box collector (formerly Mornket).

Uses the Agent Reach toolchain installed on the box (feedparser for RSS/Atom,
yt-dlp-resolved YouTube channel feeds, public GitHub Atom feeds, Reddit public
RSS, and twitter-cli for X once cookies are supplied) to gather signals,
normalise + dedupe them, and POST new ones to the site's /api/ingest.

Config: ~/.config/mornket/collector.env (chmod 600, never committed)
  MORNKET_INGEST_URL, MORNKET_INGEST_TOKEN, optional TWITTER_AUTH_TOKEN / TWITTER_CT0
Run:    ~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py [--dry-run]
"""
from __future__ import annotations
import hashlib, html, json, os, random, re, shutil, subprocess, sys, time, urllib.request
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
IST = ZoneInfo("Asia/Kolkata")

import feedparser  # provided by the Agent Reach venv

HERE = Path(__file__).resolve().parent
STATE = HERE / "state"; STATE.mkdir(exist_ok=True)
SEEN_F = STATE / "seen.json"
ENV_F = Path(os.environ.get("MORNKET_ENV", Path.home() / ".config/mornket/collector.env"))
UA = "PhyAIWireCollector/1.0 (+https://phyai-wire.vercel.app/sources)"
WINDOW_S = 4 * 86400  # only push items from the last 4 days

X_QUERIES = [  # search is a fallback only (twitter-cli 0.8.5 search currently returns 404); one query per run
    "humanoid robot funding", "\"physical AI\"", "robotics startup raises", "AI chip startup",
]
X_ACCOUNTS = json.loads((Path(__file__).resolve().parent / "x_accounts.json").read_text())["accounts"]
X_MIN_INTERVAL_S = 2 * 3600   # be gentle with the account: X at most every 2 hours
X_MAX_REQUESTS = 60


def load_env() -> dict:
    env = {}
    if ENV_F.exists():
        for line in ENV_F.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1); env[k.strip()] = v.strip()
    env.update({k: v for k, v in os.environ.items() if k.startswith(("MORNKET_", "TWITTER_"))})
    return env


def clean(s: str | None, n: int = 260) -> str:
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    return s[: n - 1] + "…" if len(s) > n else s


def iso(entry) -> str | None:
    for k in ("published_parsed", "updated_parsed"):
        t = entry.get(k)
        if t: return datetime(*t[:6], tzinfo=timezone.utc).isoformat()
    return None


def fetch_feed(src: dict) -> tuple[list[dict], str | None]:
    try:
        req = urllib.request.Request(src["url"], headers={"User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, */*"})
        with urllib.request.urlopen(req, timeout=20) as r: body = r.read()
    except Exception as e:  # noqa: BLE001
        return [], f"{type(e).__name__}: {str(e)[:80]}"
    d = feedparser.parse(body)
    out = []
    for e in d.entries[:40]:
        link, title = e.get("link"), clean(e.get("title"), 300)
        if not link or not title: continue
        item = {"title": title, "url": link, "publishedAt": iso(e), "source": src["name"], "sourceId": src["id"], "channel": src["channel"], "scope": src.get("scope", "broad")}
        if src["channel"] == "reddit":
            item["discussUrl"] = link; item["author"] = clean((e.get("author") or "").replace("/u/", "u/"), 60)
        elif src["channel"] == "github":
            item["title"] = f"{src['name'].replace('GitHub · ', '')} release: {title}"[:300]
            item["summary"] = clean(e.get("summary"), 200)
        else:
            item["summary"] = clean(e.get("summary") or e.get("description"), 260)
        out.append(item)
    return out, None


def _x_rows(data):
    rows = data.get("data", data) if isinstance(data, dict) else data
    return rows if isinstance(rows, list) else []


def fetch_x(env: dict) -> tuple[list[dict], dict | None]:
    """Gentle X collection via twitter-cli user-posts. Returns (items, status|None); None = skipped this cycle."""
    if not (env.get("TWITTER_AUTH_TOKEN") and env.get("TWITTER_CT0")):
        return [], {"channel": "x", "state": "needs-access", "note": "Awaiting account cookies"}
    st_f = STATE / "x_state.json"
    st = json.loads(st_f.read_text()) if st_f.exists() else {}
    now = time.time()
    if now - st.get("last_run", 0) < X_MIN_INTERVAL_S and "--force-x" not in sys.argv:
        return [], None
    exe = shutil.which("twitter") or str(Path.home() / ".local/bin/twitter")
    xenv = {**os.environ, "TWITTER_AUTH_TOKEN": env["TWITTER_AUTH_TOKEN"], "TWITTER_CT0": env["TWITTER_CT0"]}
    hint = {a["handle"].lower(): a for a in X_ACCOUNTS}
    items, reqs, errs, auth_fail, limited = [], 0, 0, False, False

    def call(args):
        nonlocal reqs
        reqs += 1
        p = subprocess.run([exe, *args], capture_output=True, text=True, timeout=60, env=xenv)
        err = (p.stderr or "") + ("" if p.stdout.strip().startswith(("{", "[")) else p.stdout)
        code = next((c for c in ("401", "403", "429", "404") if re.search(rf"\b{c}\b", err)), None)
        try: data = json.loads(p.stdout) if p.stdout.strip() else None
        except Exception: data = None  # noqa: BLE001
        if isinstance(data, dict) and data.get("ok") is False: code = code or "err"
        return data, code

    def add(t, via):
        a = t.get("author") or {}
        user = a.get("screenName") if isinstance(a, dict) else str(a).lstrip("@")
        tid = str(t.get("id") or "")
        text = re.sub(r"https?://t\.co/\S+", "", t.get("text") or "").strip()
        text = clean(text, 280)
        if not tid or not user or len(text) < 25: return
        if text.startswith("@") or re.match(r"^\(?\d+/\d+\)?$", text[-6:].strip()): return  # skip replies and thread fragments
        m = t.get("metrics") or {}
        meta = hint.get(user.lower()) or hint.get(via.lower()) or {}
        items.append({"title": text[:240], "summary": "", "url": f"https://x.com/{user}/status/{tid}", "publishedAt": t.get("createdAtISO") or t.get("createdAt"),
                      "source": f"X · @{user}", "sourceId": f"x-{user.lower()}", "channel": "x", "scope": meta.get("scope", "broad"),
                      "points": m.get("likes") if isinstance(m.get("likes"), int) else None, "author": f"@{user}",
                      "entityHint": meta.get("entity") or None,
                      "discussUrl": f"https://x.com/{via}/status/{tid}" if t.get("isRetweet") and via.lower() != user.lower() else None})

    order = X_ACCOUNTS[:]; random.shuffle(order)
    for acc in order:
        if reqs >= X_MAX_REQUESTS - 1: break
        data, code = call(["user-posts", acc["handle"], "--max", "8", "--json"])
        if code == "429":
            limited = True; time.sleep(90)
            data, code = call(["user-posts", acc["handle"], "--max", "8", "--json"])
            if code == "429": break  # back off for the rest of this run
        if code in ("401", "403"): auth_fail = True; break
        if code or data is None: errs += 1
        else:
            for t in _x_rows(data):
                if isinstance(t, dict): add(t, acc["handle"])
        time.sleep(random.uniform(2, 5))
    # search fallback: one query, skipped for 24h after a 404
    if not auth_fail and reqs < X_MAX_REQUESTS and now > st.get("search_off_until", 0):
        q = X_QUERIES[int(now // 7200) % len(X_QUERIES)]
        data, code = call(["search", q, "--max", "15", "--json"])
        if code == "404" or data is None: st["search_off_until"] = now + 86400
        elif not code:
            for t in _x_rows(data):
                if isinstance(t, dict): add(t, "search")
    st["last_run"] = now; st["last_requests"] = reqs; st_f.write_text(json.dumps(st))
    if auth_fail:
        return items, {"channel": "x", "state": "needs-access", "note": "Session expired", "count": len(items)}
    state = "live" if items else "error"
    note = "rate limited; backed off" if limited else (None if items else "no posts returned")
    print(f"  x: {reqs} requests, {len(items)} posts, {errs} handle errors")
    return items, {"channel": "x", "state": state, "count": len(items), "note": note}


def key(url: str) -> str:
    u = re.sub(r"[?#].*$", "", url.strip()).rstrip("/").lower().replace("://www.", "://")
    return hashlib.sha1(u.encode()).hexdigest()[:16]


def _install_redaction(env: dict) -> None:
    """Never let a secret reach stdout/logs: mask any configured token or cookie value."""
    import builtins
    secrets = [v for k, v in env.items() if v and len(v) >= 8 and any(t in k for t in ("TOKEN", "CT0", "SECRET", "COOKIE"))]
    raw_print = builtins.print
    def safe_print(*a, **kw):
        out = []
        for x in a:
            t = str(x)
            for sv in secrets: t = t.replace(sv, "[redacted]")
            out.append(t)
        raw_print(*out, **kw)
    builtins.print = safe_print


def main() -> int:
    dry = "--dry-run" in sys.argv
    env = load_env()
    _install_redaction(env)
    sources = json.loads((HERE / "sources.json").read_text())
    seen: dict[str, float] = json.loads(SEEN_F.read_text()) if SEEN_F.exists() else {}
    now = time.time()
    items, per_ch, fails = [], {}, []
    for src in sources:
        if src["channel"] == "reddit": time.sleep(3)  # stay well under Reddit's anonymous rate limit
        got, err = fetch_feed(src)
        if err and "429" in err:
            time.sleep(12); got, err = fetch_feed(src)
        ch = per_ch.setdefault(src["channel"], {"ok": 0, "fail": 0, "n": 0})
        if err: ch["fail"] += 1; fails.append(f"{src['id']}: {err}")
        else: ch["ok"] += 1; ch["n"] += len(got)
        items += got
    xi, xstatus = fetch_x(env); items += xi
    fresh, dupe_titles = [], set()
    for it in items:
        ts = it.get("publishedAt"); 
        try: age = now - datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp() if ts else 0
        except Exception: age = 0  # noqa: BLE001
        k = key(it["url"]); tk = re.sub(r"\W+", " ", it["title"].lower()).strip()[:90]
        if age > WINDOW_S or k in seen or tk in dupe_titles: continue
        dupe_titles.add(tk); fresh.append(it); it["_k"] = k
    channels = [{"channel": c, "state": "live" if v["ok"] else "error", "count": v["n"], "note": None if v["ok"] else "feeds not responding"} for c, v in per_ch.items()]
    if xstatus: channels.append(xstatus)
    print(f"{datetime.now(IST).strftime('%Y-%m-%d %H:%M IST')} fetched={len(items)} fresh={len(fresh)} failed_feeds={len(fails)}")
    for f in fails: print("  fail", f)
    print("  x:", (xstatus or {}).get("state", "skipped (runs every 2h)"), (xstatus or {}).get("note") or "")
    if dry:
        for it in fresh[:15]: print("  ", it["channel"], "|", it["source"], "|", it["title"][:90])
        return 0
    last_f = STATE / "last_post"
    if not fresh and last_f.exists() and now - float(last_f.read_text() or 0) < 3 * 3600:
        print("nothing new; skipping post (archive still fresh)"); return 0
    url, tok = env.get("MORNKET_INGEST_URL"), env.get("MORNKET_INGEST_TOKEN")
    if not url or not tok:
        print("missing MORNKET_INGEST_URL / MORNKET_INGEST_TOKEN in", ENV_F); return 2
    payload = json.dumps({"items": [{k: v for k, v in it.items() if k != "_k" and v is not None} for it in fresh[:600]],
                          "channels": [{k: v for k, v in c.items() if v is not None} for c in channels]}).encode()
    req = urllib.request.Request(url, data=payload, method="POST", headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=90) as r: resp = json.loads(r.read() or b"{}")
    except Exception as e:  # noqa: BLE001
        print("ingest failed:", type(e).__name__, str(e)[:120]); return 1
    print("ingest:", {k: resp.get(k) for k in ("ok", "total", "added", "ingested")})
    if resp.get("ok"):
        for it in fresh: seen[it["_k"]] = now
        seen = {k: v for k, v in seen.items() if now - v < 10 * 86400}
        SEEN_F.write_text(json.dumps(seen)); last_f.write_text(str(now))
    return 0 if resp.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
