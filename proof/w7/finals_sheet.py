# Contact sheet of the shipped station + street stills (assets/img/shop-station-*, shop-street-*) for review.
import os
from PIL import Image, ImageDraw
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "img")
names = [f"shop-station-{i}-{w}" for i in range(1, 7) for w in (1280, 390)] + ["shop-street-1280", "shop-street-390"]
tiles = []
for n in names:
    p = os.path.join(IMG, n + ".webp")
    if not os.path.exists(p):
        continue
    im = Image.open(p).convert("RGB")
    h = 360
    im = im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
    ImageDraw.Draw(im).text((6, 6), n.replace("shop-", ""), fill=(255, 90, 90))
    tiles.append(im)
rows = [tiles[i:i + 4] for i in range(0, len(tiles), 4)]
W = max(sum(t.width + 4 for t in r) for r in rows)
sheet = Image.new("RGB", (W, len(rows) * 364), (30, 30, 30))
for y, r in enumerate(rows):
    x = 0
    for t in r:
        sheet.paste(t, (x, y * 364))
        x += t.width + 4
sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "finals-sheet.jpg"), quality=86)
print(len(tiles), "tiles")
