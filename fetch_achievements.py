#!/usr/bin/env python3
"""Fetch TETRA CHANNEL achievement data (achievement, cutoffs, leaderboard).

Each achievement is stored as one JSON object per line (JSONL):
    {"id": 18, "fetched_at": "...+08:00", "response": {...raw API json...}}
Failed entries are still written, with "response": null and "error".
The "response" value is the API payload as-is, including the full
leaderboard it returns (100 entries).
Both the output file and the raw-response cache (".ach_raw.json", which
is gitignored) live next to this script; delete the cache to refetch.
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timezone, timedelta

IDS = (
    list(range(18, 35))
    + [40, 41, 43, 44, 45]
    + list(range(49, 57))
    + list(range(59, 67))
    + list(range(55937, 55945))
)
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, ".ach_raw.json")
OUT = os.path.join(HERE, "tetrio_achievements.jsonl")
API = "https://ch.tetr.io/api/achievements/%d"
SLEEP = 2.0
TZ = timezone(timedelta(hours=8))

cache = {}
if os.path.exists(CACHE):
    with open(CACHE, encoding="utf-8") as f:
        cache = json.load(f)


def get(k):
    req = urllib.request.Request(
        API % k,
        headers={"User-Agent": "dsh-agent/1.0", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def ts():
    return datetime.now(TZ).isoformat(timespec="seconds")


for i, k in enumerate(IDS):
    key = str(k)
    if key in cache:
        continue
    resp = {"success": False, "error": {"msg": "fetch failed"}}
    for attempt in range(3):
        try:
            resp = get(k)
            break
        except Exception as exc:  # noqa: BLE001
            print("retry %s: %s" % (k, exc), file=sys.stderr)
            time.sleep(3)
    cache[key] = {"at": ts(), "response": resp}
    with open(CACHE, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False)
    print("done %d/%d (k=%s)" % (i + 1, len(IDS), k), file=sys.stderr)
    if i < len(IDS) - 1:
        time.sleep(SLEEP)

lines = []
ok = 0
for k in IDS:
    e = cache.get(str(k)) or {"at": None, "response": None}
    rec = {"id": k, "fetched_at": e.get("at")}
    resp = e.get("response")
    if isinstance(resp, dict) and resp.get("success") is True:
        ok += 1
        rec["response"] = resp
    else:
        err = resp.get("error") if isinstance(resp, dict) else None
        rec["response"] = None
        rec["error"] = (
            err.get("msg", "unknown error") if isinstance(err, dict) else "unknown error"
        )
    lines.append(json.dumps(rec, ensure_ascii=False))

with open(OUT, "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
print("wrote %s (%d records, %d ok)" % (OUT, len(lines), ok))
