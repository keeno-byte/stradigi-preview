#!/usr/bin/env python3
# w14: encode the 3x flight (shop_flight_plan.py numbering) to assets/frames/shop-flight-{w}-{nnnn}.webp, measure
# every final WebP and rewrite shop-flight.json in the new numbering (W12 keys kept + "segments").
#   python3 tools/blender/shop_flight_encode3.py PNG_DIR WIDTH --old OLD_FRAMES_DIR [--q 86]
# Per frame n, first that exists: the w14 PNG (rendered) -> a kept W12 stop (plan keep) -> W12's nearest frame as a
# PROVISIONAL stand-in. The stand-in keeps the page whole (every index exists, right pose to the nearest W12 frame)
# while a width is still rendering; the manifest and proof/w14/README.md list them as not done.
import argparse, json, os, shutil
from PIL import Image, ImageStat, ImageDraw

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(REPO, "assets", "frames")
PROOF = os.path.join(REPO, "proof", "w14")
MAN = os.path.join(OUT, "shop-flight.json")
PLAN = os.path.join(REPO, "tools", "blender", "shop-flight-plan.json")
CLEAR = {"1280": dict(x0=0.0, x1=0.4, y0=0.0, y1=1.0), "390": dict(x0=0.0, x1=1.0, y0=0.62, y1=1.0)}
FLOOR = 28   # brief: no flight frame with clear-zone mean luma under 28/255
ap = argparse.ArgumentParser()
ap.add_argument("png_dir")
ap.add_argument("width")
ap.add_argument("--old", required=True)
# w14: the lifted frames carry more visible detail: q86 averaged 40 KB (brief: about 30 KB or less). q80 measured
# 28 KB on the ledger stop with the ruled lines and the pen unchanged side by side at 1:1 (q76 started to smear)
ap.add_argument("--q", type=int, default=80)
a = ap.parse_args()
wk = a.width
plan = json.load(open(PLAN))
entries = plan[wk]
# W12's night-blue toe lift (shop_flight_encode.py): identical, so kept and new frames share one grade
LUT = []
for a_c in (7.0, 9.0, 16.0):
    LUT += [min(255, int(round(x + a_c * (1 - x / 255.0) ** 4))) for x in range(256)]

meta = {}
for p in sorted(os.listdir(a.png_dir), key=lambda x: os.path.getmtime(os.path.join(a.png_dir, x))):   # newest meta wins
    if p.startswith(f"fl-{wk}-meta-") and p.endswith(".json"):
        m = json.load(open(os.path.join(a.png_dir, p)))
        if m.get("plan3"):
            for k, v in m["frames"].items():
                meta[int(k)] = v
old_man = json.load(open(os.path.join(a.old, "shop-flight.json")))
old_pf = old_man["widths"][wk]["per_frame"]


def measure(path):
    im = Image.open(path).convert("L")
    W, H = im.size
    cz = CLEAR[wk]
    zone = im.crop((int(cz["x0"] * W), int(cz["y0"] * H), int(cz["x1"] * W), int(cz["y1"] * H)))
    small = im.resize((max(1, W // 64), max(1, H // 64)), Image.BILINEAR)
    return round(ImageStat.Stat(zone).mean[0], 1), sorted(small.getdata())[0], (W, H)


try:
    PREV = json.load(open(MAN))["widths"][wk]["per_frame"]
except Exception:
    PREV = {}
rows, sizes, src_kind = {}, [], {}
size = None
for e in entries:
    n, f = e["n"], e["f"]
    dst = os.path.join(OUT, f"shop-flight-{wk}-{n:04d}.webp")
    png = os.path.join(a.png_dir, f"fl-{wk}-{n:04d}.png")
    kind = None
    from_prev = False
    prev = PREV.get(str(n), {})
    if not os.path.exists(png) and prev.get("src") in ("rendered", "kept") and os.path.exists(dst):
        # PNG source gone (a restart cleared /private/tmp) but the committed WebP is a finished frame: keep it
        kind = prev["src"]
        from_prev = True
    elif os.path.exists(png):
        try:
            im = Image.open(png).convert("RGB").point(LUT)
            im.save(dst + ".tmp", "WEBP", quality=a.q, method=6, use_sharp_yuv=True)
            os.replace(dst + ".tmp", dst)
            kind = "rendered"
        except Exception as ex:   # a PNG cut off mid-write at a lock's max hold
            print("SKIP unreadable", png, ex)
    if kind is None:
        of = int(round(f))
        shutil.copyfile(os.path.join(a.old, f"shop-flight-{wk}-{of:04d}.webp"), dst)
        kind = "kept" if e["keep"] else "provisional"
    luma, cell, size = measure(dst)
    sizes.append(os.path.getsize(dst))
    m = prev if from_prev else (meta.get(n, {}) if kind == "rendered" else old_pf.get(str(int(round(f))), {}))
    rows[n] = dict(f=f, src=kind, clear_mean_luma=luma, floor_min_cell_luma=cell, lin=e["lin"], lext=e["lext"],
                   object=m.get("object"), s=m.get("s"), phase=e["kind"], station=e["station"],
                   render_s=m.get("render_s"), bytes=sizes[-1])
    src_kind[n] = kind
# stale W12 names past the new end (none today: 421 > 241) must not linger
N = len(entries)
man = json.load(open(MAN)) if os.path.exists(MAN) else {}
keys = plan["keys"]
man.update(dict(frames=keys["frames"], name="shop-flight-{w}-{ffff}.webp", dwell=keys["dwell"], travel=keys["travel"],
                hero_crossfade_frame=0, clear_zone=CLEAR, segments=keys["segments"]))
done = [n for n in range(N) if src_kind[n] != "provisional"]
man.setdefault("widths", {})[wk] = dict(size=list(size), webp_q=a.q, done=len(done),
                                       missing=[n for n in range(N) if src_kind[n] == "provisional"],
                                       mean_bytes=int(sum(sizes) / N), total_bytes=sum(sizes),
                                       per_frame={str(n): rows[n] for n in range(N)})
# a width still on the W12 layout (not yet run through this encoder) would now be mis-indexed: say so loudly
for w_, info in man["widths"].items():
    if len(info.get("per_frame", {})) != N:
        print("WARN width", w_, "still has", len(info.get("per_frame", {})), "frames: run this encoder for it")
json.dump(man, open(MAN, "w"), indent=1)

# luma per segment (brief: proof/w14/luma.json)
os.makedirs(PROOF, exist_ok=True)
LJ = os.path.join(PROOF, "luma.json")
lj = json.load(open(LJ)) if os.path.exists(LJ) else {}
segl = []
for s in keys["segments"]:
    ns = range(s["from"], s["to"] + 1)
    worst = min(ns, key=lambda n: rows[n]["clear_mean_luma"])
    segl.append(dict(kind=s["kind"], station=s["station"], **{"from": s["from"], "to": s["to"]},
                     min_luma=rows[worst]["clear_mean_luma"], at=worst,
                     under_28=[n for n in ns if rows[n]["clear_mean_luma"] < FLOOR],
                     provisional=sum(1 for n in ns if src_kind[n] == "provisional")))
lj[wk] = dict(floor=FLOOR, min=min(r["clear_mean_luma"] for r in rows.values()),
              min_excluding_hero_twin=min(rows[n]["clear_mean_luma"] for n in range(1, N)),
              under_28=[n for n in range(N) if rows[n]["clear_mean_luma"] < FLOOR], segments=segl)
json.dump(lj, open(LJ, "w"), indent=1)

# contact strip: every 6th frame, numbered with its source (r rendered, k kept, p provisional)
pick = [n for n in range(N) if n % 6 == 0 or n == N - 1]
tw = 200 if wk == "1280" else 100
th = int(tw * size[1] / size[0])
cols = 12
sheet = Image.new("RGB", (cols * tw, ((len(pick) + cols - 1) // cols) * (th + 14)), (20, 20, 24))
d = ImageDraw.Draw(sheet)
for i, n in enumerate(pick):
    im = Image.open(os.path.join(OUT, f"shop-flight-{wk}-{n:04d}.webp")).convert("RGB").resize((tw, th), Image.LANCZOS)
    x, y = (i % cols) * tw, (i // cols) * (th + 14)
    sheet.paste(im, (x, y + 14))
    col = (230, 230, 230) if rows[n]["clear_mean_luma"] >= FLOOR else (255, 90, 90)
    d.text((x + 3, y + 1), f"{n}{src_kind[n][0]} {rows[n]['clear_mean_luma']:.0f}", fill=col)
sheet.save(os.path.join(PROOF, f"contact-{wk}.jpg"), quality=80)
print("ENCODED3", wk, N, "frames:", sum(1 for k in src_kind.values() if k == "rendered"), "rendered,",
      sum(1 for k in src_kind.values() if k == "kept"), "kept,", N - len(done), "provisional; total",
      sum(sizes) // 1000, "KB; min luma (n>=1)", lj[wk]["min_excluding_hero_twin"], "under 28:", len(lj[wk]["under_28"]))
