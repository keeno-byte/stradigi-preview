# Dev-only placeholder frames (never committed): w7's lit still, ramped dark->lit
# with a 6% push-in, in w10's naming, so station-scrub.js has a real path to scrub.
import json, os, sys
from PIL import Image, ImageEnhance
root = sys.argv[1]
man = {"note": "DEV PLACEHOLDER (w11), w10 schema", "frames_per_station": 16,
       "stations": {str(n): {"widths": {"1280": {"count": 16}, "390": {"count": 16}}} for n in range(1, 7)}}
have = json.load(open(f"{root}/assets/frames/shop-stations.json"))["stations"] if os.path.exists(f"{root}/assets/frames/shop-stations.json") else {}
for n in range(1, 7):
    if str(n) in have: continue
    for w in ("1280", "390"):
        src = Image.open(f"{root}/assets/img/shop-station-{n}-{w}.webp").convert("RGB")
        W, H = src.size
        for i in range(16):
            t = i / 15
            z = 1 + 0.06 * t
            cw, ch = W / z, H / z
            im = src.crop(((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2)).resize((W, H), Image.LANCZOS)
            im = ImageEnhance.Brightness(im).enhance(0.18 + 0.82 * t)
            im.save(f"{root}/assets/frames/shop-st{n}-{w}-{i:02d}.webp", quality=72)
mp = f"{root}/assets/frames/shop-stations.json"
if os.path.exists(mp):  # fill mode: keep w10's real stations, add placeholders only for the missing ones
    real = json.load(open(mp))
    for k, v in man["stations"].items():
        real["stations"].setdefault(k, dict(v, placeholder=True))
    man = real
json.dump(man, open(mp, "w"), indent=1)
