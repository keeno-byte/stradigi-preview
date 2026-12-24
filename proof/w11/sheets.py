# Contact sheets of the station stills: rows = stations 1..6, columns = progress 0, 25, 50, 75, 100 %.
import sys, glob
from PIL import Image
d = sys.argv[1]
ids = ["smart-automation", "authority-builder", "business-engine", "financial-clarity-system", "productivity-powerhouse", "growth-mentorship"]
for w, tw in (("1280", 400), ("390", 180)):
    ims = [[Image.open(f"{d}/st-{w}-{i}-{p:03d}.png").convert("RGB") for p in (0, 25, 50, 75, 100)] for i in ids]
    th = int(tw * ims[0][0].height / ims[0][0].width)
    s = Image.new("RGB", (5 * tw + 16, 6 * th + 20), (60, 0, 0))
    for r, row in enumerate(ims):
        for c, im in enumerate(row): s.paste(im.resize((tw, th), Image.LANCZOS), (c * (tw + 4), r * (th + 4)))
    s.save(f"{d}/sheet-stations-{w}.jpg", quality=78)
print("ok")
