#!/usr/bin/env python3
# w14: after a lift change in shop_flight_lift.json, list (and with --delete remove) rendered PNGs whose recorded
# lift no longer matches the plan, so the chain re-renders exactly those and a travel never mixes two lift curves.
#   python3 tools/blender/shop_flight_stale.py PNG_DIR WIDTH [--delete]
import json, os, sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
png, wk = sys.argv[1], sys.argv[2]
REL = float(sys.argv[sys.argv.index("--rel") + 1]) if "--rel" in sys.argv else 0.0
plan = {e["n"]: e for e in json.load(open(os.path.join(REPO, "tools", "blender", "shop-flight-plan.json")))[wk]}
meta = {}
for p in sorted(os.listdir(png), key=lambda x: os.path.getmtime(os.path.join(png, x))):   # newest meta wins
    if p.startswith(f"fl-{wk}-meta-") and p.endswith(".json"):
        m = json.load(open(os.path.join(png, p)))
        if m.get("plan3"):
            for k, v in m["frames"].items():
                if "render_s" in v:   # a dry/skipped entry carries no render time
                    meta[int(k)] = v
stale = []
for n, e in plan.items():
    f = os.path.join(png, f"fl-{wk}-{n:04d}.png")
    if e["keep"] or not os.path.exists(f):
        continue
    m = meta.get(n)
    # --rel R: a lift change under R (relative) is invisible next to its neighbours (luma moves ~R/2) and is not
    # worth a lock slot; the default 0 re-renders any change
    if m is None or any(abs((m.get(k) or 1.0) - (e.get(k) or 1.0)) > max(1e-3, REL * (e.get(k) or 1.0))
                        for k in ("lin", "lext", "lgl")) \
            or abs(m.get("f", -1) - e["f"]) > 1e-3:
        stale.append(n)
print("STALE", wk, len(stale), stale[:60])
if "--delete" in sys.argv:
    for n in stale:
        os.remove(os.path.join(png, f"fl-{wk}-{n:04d}.png"))
