#!/usr/bin/env python3
# Round 5: encode the flight's rendered PNGs (shop_flight.py) to the page's WebP frames, measure the copy clear
# zone per frame, merge every chunk's meta into assets/frames/shop-flight.json and write proof contact strips.
#   python3 tools/blender/shop_flight_encode.py PNG_DIR WIDTH [--q 86]
# Only frames that exist are encoded: a partial run delivers its done range and the manifest lists the missing.
import argparse, glob, json, os, re
from PIL import Image, ImageStat, ImageDraw

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(REPO, "assets", "frames")
PROOF = os.path.join(REPO, "proof", "w12")
MAN = os.path.join(OUT, "shop-flight.json")
# brief: w13 sets copy in the left 40% of the laptop frame and the lower 38% of the phone frame
CLEAR = {"1280": dict(x0=0.0, x1=0.4, y0=0.0, y1=1.0), "390": dict(x0=0.0, x1=1.0, y0=0.62, y1=1.0)}
ap = argparse.ArgumentParser()
ap.add_argument("png_dir")
ap.add_argument("width")
ap.add_argument("--q", type=int, default=86)   # q86 sharp-YUV: key edges, ruled lines and star facets stay crisp
a = ap.parse_args()
wk = a.width

meta = {}
for p in sorted(glob.glob(os.path.join(a.png_dir, f"fl-{wk}-meta-*.json"))):
    m = json.load(open(p))
    for k, v in m["frames"].items():
        meta[int(k)] = v
    size = m["size"]
os.makedirs(PROOF, exist_ok=True)
man = json.load(open(MAN)) if os.path.exists(MAN) else {}
# timeline constants mirror shop_flight.py (DW=24, TR=12, first dwell at 12, 24-frame close)
NAMES = ["smart-automation", "authority-builder", "business-engine", "financial-clarity", "productivity-powerhouse", "growth-mentorship"]
DWELL = {k: (12 + (k - 1) * 36, 12 + (k - 1) * 36 + 24) for k in range(1, 7)}
END = DWELL[6][1] + 24
man.update(dict(frames=END + 1, name="shop-flight-{w}-{ffff}.webp",
                dwell={NAMES[k - 1]: list(DWELL[k]) for k in DWELL},
                travel=[[0, 11]] + [[DWELL[k][1] + 1, DWELL[k + 1][0] - 1] for k in range(1, 6)] + [[DWELL[6][1] + 1, END]],
                hero_crossfade_frame=0, clear_zone=CLEAR))
LUT = []
for a_c in (7.0, 9.0, 16.0):
    LUT += [min(255, int(round(x + a_c * (1 - x / 255.0) ** 4))) for x in range(256)]
done, sizes, rows = [], [], {}
cz = CLEAR[wk]
for f in range(END + 1):
    src = os.path.join(a.png_dir, f"fl-{wk}-{f:04d}.png")
    if not os.path.exists(src):
        continue
    try:
        im = Image.open(src).convert("RGB")
    except Exception as ex:   # a frame cut off mid-write when a slot is stopped at the deadline
        print("SKIP unreadable", src, ex)
        continue
    # LIGHT FLOOR (brief: "never a black frame"): the 390 pass measured its darkest 64 px cell at 0-3 of 255 in
    # most frames (ceiling corners, under the counter). A night-blue toe lift raises true black to about
    # (7, 9, 16) and is gone by the mid-tones, so shadows read as room, not void, and nothing lit changes.
    im = im.point(LUT)
    dst = os.path.join(OUT, f"shop-flight-{wk}-{f:04d}.webp")
    im.save(dst, "WEBP", quality=a.q, method=6, use_sharp_yuv=True)
    sizes.append(os.path.getsize(dst))
    W, H = im.size
    g = im.convert("L")
    zone = g.crop((int(cz["x0"] * W), int(cz["y0"] * H), int(cz["x1"] * W), int(cz["y1"] * H)))
    st = ImageStat.Stat(zone)
    # darkest 10% of the frame, on a 64 px grid: the light-floor check (no black region anywhere)
    small = g.resize((max(1, W // 64), max(1, H // 64)), Image.BILINEAR)
    vals = sorted(small.getdata())
    m = meta.get(f, {})
    rows[f] = dict(clear_mean_luma=round(st.mean[0], 1), clear_p95_luma=round(sorted(zone.resize((40, 40)).getdata())[int(0.95 * 1600)], 1),
                   floor_min_cell_luma=vals[0], object=m.get("object"), s=m.get("s"), phase=m.get("phase"),
                   station=m.get("station"), render_s=m.get("render_s"), bytes=sizes[-1])
    done.append(f)
key = wk
prev = man.get("widths", {}).get(key, {})
man.setdefault("widths", {})[key] = dict(size=size if meta else prev.get("size"), webp_q=a.q, done=len(done),
                                       missing=[f for f in range(END + 1) if f not in done],
                                       mean_bytes=int(sum(sizes) / max(len(sizes), 1)), total_bytes=sum(sizes),
                                       per_frame={str(f): rows[f] for f in done})
json.dump(man, open(MAN, "w"), indent=1)
# contact strips: every 6th done frame, 8 per row, numbered
pick = [f for f in done if f % 6 == 0 or f in (END,)]
if pick:
    tw = 240 if wk == "1280" else 120
    th = int(tw * (800 / 1280 if wk == "1280" else 1266 / 585))
    cols = 8
    sheet = Image.new("RGB", (cols * tw, ((len(pick) + cols - 1) // cols) * (th + 14)), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(pick):
        im = Image.open(os.path.join(a.png_dir, f"fl-{wk}-{f:04d}.png")).convert("RGB").point(LUT).resize((tw, th), Image.LANCZOS)
        x, y = (i % cols) * tw, (i // cols) * (th + 14)
        sheet.paste(im, (x, y + 14))
        d.text((x + 3, y + 1), f"{f}", fill=(230, 230, 230))
    sheet.save(os.path.join(PROOF, f"contact-{wk}.jpg"), quality=82)
# README status block (between markers; the prose above it is hand-written)
RD = os.path.join(PROOF, "README.md")
txt = open(RD).read() if os.path.exists(RD) else "# w12: one camera flight through one room\n\n"
MK = "<!-- status -->"
head = txt.split(MK)[0]
def ranges(fs):
    out, a0 = [], None
    for i, f in enumerate(fs):
        if a0 is None:
            a0 = f
        if i == len(fs) - 1 or fs[i + 1] != f + 1:
            out.append(f"{a0}-{f}" if a0 != f else f"{a0}")
            a0 = None
    return ", ".join(out) or "none"
lines = [MK, "## Status (written by shop_flight_encode.py after every chunk)", ""]
for w_, info in sorted(man["widths"].items()):
    done_f = sorted(int(x) for x in info["per_frame"])
    rs = [v["render_s"] for v in info["per_frame"].values() if v.get("render_s")]
    lines.append(f"- {w_}: {len(done_f)}/{END + 1} frames done ({ranges(done_f)}); missing: {ranges(info['missing'])}; "
                 f"mean {info['mean_bytes'] // 1000} KB/frame, total {info['total_bytes'] // 1000} KB; "
                 f"render mean {round(sum(rs) / max(len(rs), 1), 1)} s/frame")
open(RD, "w").write(head + "\n".join(lines) + "\n")
print("ENCODED", wk, len(done), "frames, mean", int(sum(sizes) / max(len(sizes), 1)), "B, missing", END + 1 - len(done))
