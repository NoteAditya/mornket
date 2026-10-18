#!/usr/bin/env python3
"""Mornket box collector.

Uses the Agent Reach toolchain installed on the box (feedparser for RSS/Atom,
yt-dlp-resolved YouTube channel feeds, public GitHub Atom feeds, Reddit public
RSS, and twitter-cli for X once cookies are supplied) to gather signals,
normalise + dedupe them, and POST new ones to the site's /api/ingest.

Config: ~/.config/mornket/collector.env (chmod 600, never committed)
  MORNKET_INGEST_URL, MORNKET_INGEST_TOKEN, optional TWITTER_AUTH_TOKEN / TWITTER_CT0
Run:    ~/.local/share/pipx/venvs/agent-reach/bin/python collector/collect.py [--dry-run]
"""
from __future__ import annotations
import hashlib, html, json, os, re, shutil, subprocess, sys, time, urllib.request
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
IST = ZoneInfo("Asia/Kolkata")

import feedparser  # provided by the Agent Reach venv

HERE = Path(__file__).resolve().parent
STATE = HERE / "state"; STATE.mkdir(exist_ok=True)
SEEN_F = STATE / "seen.json"
ENV_F = Path(os.environ.get("MORNKET_ENV", Path.home() / ".config/mornket/collector.env"))
UA = "MornketCollector/1.0 (+https://mornket.vercel.app/sources)"
WINDOW_S = 4 * 86400  # only push items from the last 4 days

X_QUERIES = [  # used only when X cookies are configured
    "humanoid robot (funding OR raises OR launch) -is:retweet",
    "\"physical AI\" -is:retweet",
    "(Figure OR \"Physical Intelligence\" OR \"Skild AI\" OR \"1X\" OR Apptronik) robot",
    "(Groq OR Cerebras OR Etched OR Tenstorrent) chip",
]
X_ACCOUNTS = ["adcock_brett", "physical_int", "SkildAI", "1x_tech", "Apptronik", "UnitreeRobotics", "BostonDynamics", "NVIDIARobotics", "Waymo", "wayve_ai"]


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


def fetch_x(env: dict) -> tuple[list[dict], dict]:
    if not (env.get("TWITTER_AUTH_TOKEN") and env.get("TWITTER_CT0")):
        return [], {"channel": "x", "state": "needs-access", "note": "Awaiting account cookies"}
    exe = shutil.which("twitter") or str(Path.home() / ".local/bin/twitter")
    xenv = {**os.environ, "TWITTER_AUTH_TOKEN": env["TWITTER_AUTH_TOKEN"], "TWITTER_CT0": env["TWITTER_CT0"]}
    items, errs = [], 0
    jobs = [["search", q, "--max", "20", "--json"] for q in X_QUERIES] + [["user-posts", a, "--max", "10", "--json"] for a in X_ACCOUNTS]
    for args in jobs:
        try:
            p = subprocess.run([exe, *args], capture_output=True, text=True, timeout=60, env=xenv)
            data = json.loads(p.stdout or "[]")
        except Exception:  # noqa: BLE001
            errs += 1; continue
        rows = data.get("data", data) if isinstance(data, dict) else data
        for t in rows or []:
            if not isinstance(t, dict): continue
            tid = str(t.get("id") or t.get("rest_id") or ""); user = (t.get("author") or {}).get("screenName") or t.get("screen_name") or t.get("user", {}).get("screen_name")
            text = clean(t.get("text") or t.get("full_text"), 280)
            if not tid or not user or len(text) < 30: continue
            likes = (t.get("metrics") or {}).get("likes") or t.get("favorite_count") or 0
            items.append({"title": text[:200], "summary": text, "url": f"https://x.com/{user}/status/{tid}", "publishedAt": t.get("createdAt") or t.get("created_at"),
                          "source": f"X · @{user}", "sourceId": f"x-{user.lower()}", "channel": "x", "scope": "broad", "points": int(likes) if str(likes).isdigit() else None, "author": f"@{user}"})
    state = "live" if items else ("error" if errs else "live")
    return items, {"channel": "x", "state": state, "count": len(items), "note": None if items or not errs else "twitter-cli returned errors"}


def key(url: str) -> str:
    u = re.sub(r"[?#].*$", "", url.strip()).rstrip("/").lower().replace("://www.", "://")
    return hashlib.sha1(u.encode()).hexdigest()[:16]


def main() -> int:
    dry = "--dry-run" in sys.argv
    env = load_env()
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
    channels.append(xstatus)
    print(f"{datetime.now(IST).strftime('%Y-%m-%d %H:%M IST')} fetched={len(items)} fresh={len(fresh)} failed_feeds={len(fails)}")
    for f in fails: print("  fail", f)
    print("  x:", xstatus.get("state"), xstatus.get("note") or "")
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
