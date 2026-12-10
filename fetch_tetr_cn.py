#!/usr/bin/env python3
"""Fetch top 300 TETRA LEAGUE players with country=CN from TETRA CHANNEL API."""
import csv
import json
import sys
import time
import urllib.parse
import urllib.request

API = "https://ch.tetr.io/api/users/by/league"
COUNTRY = "CN"
TARGET = 300
PAGE = 100
SESSION = "dsh-tetr-cn-%d" % int(time.time())


def fetch(after=None):
    params = {"limit": PAGE, "country": COUNTRY}
    if after:
        params["after"] = after
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "dsh-agent/1.0 (contact: local)",
            "Accept": "application/json",
            "X-Session-ID": SESSION,
        },
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                payload = json.loads(r.read().decode("utf-8"))
            if not payload.get("success"):
                raise RuntimeError("API error: %s" % payload.get("error"))
            return payload["data"]["entries"]
        except Exception as exc:  # noqa: BLE001
            print("attempt %d failed: %s" % (attempt + 1, exc), file=sys.stderr)
            if attempt == 2:
                raise
            time.sleep(3 + attempt * 3)


entries = []
after = None
while len(entries) < TARGET:
    batch = fetch(after)
    if not batch:
        break
    entries.extend(batch)
    p = batch[-1]["p"]
    after = "%s:%s:%s" % (p["pri"], p["sec"], p["ter"])
    print("fetched %d" % len(entries), file=sys.stderr)
    if len(entries) >= TARGET or len(batch) < PAGE:
        break
    time.sleep(1.2)

entries = entries[:TARGET]

rows = []
for i, e in enumerate(entries, 1):
    lg = e.get("league") or {}
    gp = lg.get("gamesplayed") or 0
    gw = lg.get("gameswon") or 0
    rows.append(
        {
            "rank_cn": i,
            "username": e.get("username", ""),
            "user_id": e.get("_id", ""),
            "tr": round(lg.get("tr", 0), 2) if lg.get("tr") is not None else "",
            "glicko": round(lg.get("glicko", 0), 2) if lg.get("glicko") else "",
            "rd": round(lg.get("rd", 0), 2) if lg.get("rd") else "",
            "gxe": round(lg.get("gxe", 0), 2) if lg.get("gxe") is not None else "",
            "rank": lg.get("rank", ""),
            "best_rank": lg.get("bestrank", ""),
            "league_games": gp,
            "league_wins": gw,
            "win_rate_pct": round(gw / gp * 100, 2) if gp else "",
            "apm": lg.get("apm", ""),
            "pps": lg.get("pps", ""),
            "vs": lg.get("vs", ""),
            "decaying": lg.get("decaying", ""),
            "xp": round(e.get("xp", 0), 2),
            "ar": e.get("ar", ""),
            "country": e.get("country", ""),
            "registered": (e.get("ts") or "")[:10],
            "supporter": e.get("supporter", ""),
            "total_games": e.get("gamesplayed", ""),
            "total_wins": e.get("gameswon", ""),
            "gametime_hours": round(e.get("gametime", 0) / 3600, 1) if e.get("gametime") is not None else "",
        }
    )

out = "/tmp/tetrio_league_top300_CN.csv"
fields = list(rows[0].keys())
with open(out, "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    w.writerows(rows)

print("wrote %d rows to %s" % (len(rows), out))
print(json.dumps(rows[0], ensure_ascii=False, indent=1))
