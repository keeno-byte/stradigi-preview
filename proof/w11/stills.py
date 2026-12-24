# Rewrite css/station.css's STILLS block: each station's static still (no JS,
# reduced motion, .is-still) is w10's lit last frame when the manifest has it.
import json, os, re, sys
wt = sys.argv[1]
ids = ["smart-automation", "authority-builder", "business-engine", "financial-clarity-system", "productivity-powerhouse", "growth-mentorship"]
mp = os.path.join(wt, "assets/frames/shop-stations.json")
m = json.load(open(mp)) if os.path.exists(mp) else {"stations": {}}
last = int(m.get("frames_per_station", 16)) - 1
def url(n, w):
    st = m["stations"].get(str(n), {}).get("widths", {}).get(w)
    f = f"assets/frames/shop-st{n}-{w}-{last:02d}.webp"
    if st and os.path.exists(os.path.join(wt, f)) and "PLACEHOLDER" not in m.get("note", ""):
        return "../" + f
    return f"../assets/img/shop-station-{n}-{w}.webp"
rows = [f'#{i:<24}{{ --still: url("{url(n + 1, "1280")}"); }}' for n, i in enumerate(ids)]
rows390 = [f'  #{i:<24}{{ --still: url("{url(n + 1, "390")}"); }}' for n, i in enumerate(ids)]
block = ("/* STILLS:BEGIN (proof/w11/stills.py writes this block from w10's manifest:\n"
         " * the LIT frame 15 for every rendered station, w7's still otherwise) */\n"
         + "\n".join(rows) + "\n@media (max-aspect-ratio: 5/8) {\n" + "\n".join(rows390) + "\n}\n/* STILLS:END */")
p = os.path.join(wt, "css/station.css"); s = open(p).read()
s = re.sub(r"/\* STILLS:BEGIN.*?/\* STILLS:END \*/", lambda _: block, s, flags=re.S)
open(p, "w").write(s); print(block.count("assets/frames"), "frame stills")
