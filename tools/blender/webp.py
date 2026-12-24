#!/usr/bin/env python3
# R8: encode the 2560 px desktop macro frames (PNG from opening.py --png-dir) to WebP in assets/frames/opening,
# and drop the JPEG of the same frame so nothing ships twice. Quality 84 + sharp YUV, method 6: q74 smeared the
# brushed bevel into flat bands at 1920 (proof/r8/bevel-d1920-pair.png), and 84 still keeps the pre-scroll desktop
# set inside fca6e77 + 0.3 MB (proof/R8-NOTES.md has the measured numbers).
#   python3 tools/blender/webp.py PNG_DIR [--q 74] [--last 62]
import argparse, os
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(REPO, "assets", "frames", "opening")
ap = argparse.ArgumentParser()
ap.add_argument("png_dir")
ap.add_argument("--q", type=int, default=84)
ap.add_argument("--last", type=int, default=62)
a = ap.parse_args()
total = 0
for f in range(1, a.last + 1):
    src = os.path.join(a.png_dir, f"f_{f:03d}.png")
    dst = os.path.join(OUT, f"f_{f:03d}.webp")
    Image.open(src).convert("RGB").save(dst, "WEBP", quality=a.q, method=6, use_sharp_yuv=True)
    total += os.path.getsize(dst)
    jpg = os.path.join(OUT, f"f_{f:03d}.jpg")
    if os.path.exists(jpg):
        os.remove(jpg)
print(f"WEBP_DONE frames=1-{a.last} q={a.q} bytes={total} avg={total // a.last}")
