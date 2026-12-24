#!/usr/bin/env python3
# Round 4: encode one station's rendered PNGs (shop_stations.py) to the page's WebP frames, write the proof contact
# strip, measure the copy clear zone, and merge the station into assets/frames/shop-stations.json for w11.
#   python3 tools/blender/shop_frames_encode.py PNG_DIR STATION [--q 80]
# Quality: the brief's 40-90 KB per 1280 frame. The encoder steps q down until the station's mean 1280 frame fits
# under 90 KB, so a busy frame (switchboard) and a quiet one (sign) both land in budget without hand tuning.
import argparse, json, os
from PIL import Image, ImageStat, ImageDraw

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(REPO, "assets", "frames")
PROOF = os.path.join(REPO, "proof", "w10")
ap = argparse.ArgumentParser()
ap.add_argument("png_dir")
ap.add_argument("station", type=int)
ap.add_argument("--q", type=int, default=90)   # st2 at q82 averaged 20 KB: dark frames leave room, spend it on edge sharpness
a = ap.parse_args()
n = a.station
meta = json.load(open(os.path.join(a.png_dir, f"st{n}-meta.json")))
os.makedirs(PROOF, exist_ok=True)
CLEAR = {"1280": dict(side="left", x0=0.0, x1=0.4, y0=0.0, y1=1.0), "390": dict(side="bottom", x0=0.0, x1=1.0, y0=0.62, y1=1.0)}
NAME = {"1280": "1280", "390": "390"}
info = {}
for wk in ("1280", "390"):
    srcs = [os.path.join(a.png_dir, f"st{n}-{wk}-{f:02d}.png") for f in range(16)]
    q = a.q
    while True:
        sizes = []
        for f, s in enumerate(srcs):
            dst = os.path.join(OUT, f"shop-st{n}-{NAME[wk]}-{f:02d}.webp")
            Image.open(s).convert("RGB").save(dst, "WEBP", quality=q, method=6, use_sharp_yuv=True)
            sizes.append(os.path.getsize(dst))
        avg = sum(sizes) / len(sizes)
        if avg <= 90_000 or q <= 60:
            break
        q -= 4
    last = Image.open(srcs[-1]).convert("L")
    W, H = last.size
    cz = CLEAR[wk]
    zone = last.crop((int(cz["x0"] * W), int(cz["y0"] * H), int(cz["x1"] * W), int(cz["y1"] * H)))
    rest = last.crop((int(0.42 * W), 0, W, H)) if wk == "1280" else last.crop((0, 0, W, int(0.6 * H)))
    zs, rs = ImageStat.Stat(zone), ImageStat.Stat(rest)
    w = meta["widths"][wk]
    info[wk] = dict(size=[W, H], files=f"assets/frames/shop-st{n}-{NAME[wk]}-{{00..15}}.webp", count=16, webp_q=q,
                    bytes_avg=int(avg), bytes_max=max(sizes), bytes_total=sum(sizes),
                    clear_zone=dict(cz, mean_luma_lit=round(zs.mean[0], 1), luma_sd_lit=round(zs.stddev[0], 1),
                                    subject_mean_luma_lit=round(rs.mean[0], 1)),
                    subject_centre=w["subject_centre"], s_centre=w["s_centre"],
                    render_s_total=round(sum(w["render_s"]), 1))
# contact strip: frames 0, 5, 10, 15 at both widths (390 strip scaled to the 1280 row height)
row_h = 300
tiles = []
for wk in ("1280", "390"):
    for f in (0, 5, 10, 15):
        im = Image.open(os.path.join(a.png_dir, f"st{n}-{wk}-{f:02d}.png")).convert("RGB")
        tiles.append(im.resize((int(im.width * row_h / im.height), row_h), Image.LANCZOS))
sheet = Image.new("RGB", (sum(t.width for t in tiles) + 4 * (len(tiles) - 1), row_h), (0, 0, 0))
x = 0
for t in tiles:
    sheet.paste(t, (x, 0))
    x += t.width + 4
sheet.save(os.path.join(PROOF, f"contact-st{n}.jpg"), quality=86)
jp = os.path.join(OUT, "shop-stations.json")
doc = json.load(open(jp)) if os.path.exists(jp) else dict(
    note="Round 4 station close-ups (w10). Frame f of 16 = the station's scroll progress f/15, dark (0) to lit (15). "
         "Centres are [x, y] fractions of the frame, y from the top. clear_zone is where w11 sets copy: kept dark.",
    frames_per_station=16, stations={})
doc["stations"][str(n)] = dict(system=meta["system"], widths=info)
json.dump(doc, open(jp, "w"), indent=1)
print(json.dumps({k: dict(q=v["webp_q"], avg=v["bytes_avg"], max=v["bytes_max"], zone=v["clear_zone"]["mean_luma_lit"],
                          subj=v["clear_zone"]["subject_mean_luma_lit"], t=v["render_s_total"]) for k, v in info.items()}))
