# Turns the bake's display-referred lightmaps (proof/w7/lightmap-<state>-<size>.png, written by shop.py --mode bake
# through the still's AgX view transform) into the shipped sidecars: assets/3d/shop-lightmap-<state>.webp (2K,
# laptop) and -<state>-1k.webp (phone). Run with the system python3 (needs Pillow); Blender's python has none.
#   python3 tools/blender/shop_lightmap_pack.py
import json, os
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
PROOF = os.path.join(REPO, "proof", "w7")
D3 = os.path.join(REPO, "assets", "3d")
bake = json.load(open(os.path.join(PROOF, "bake.json")))
sizes = {}
for state, info in bake.items():
    im = Image.open(info["png"]).convert("RGB")
    for tag, px in (("", 2048), ("-1k", 1024)):
        out = os.path.join(D3, f"shop-lightmap-{state}{tag}.webp")
        # LANCZOS on the way down also averages out the bake's sample noise for the phone tier. q88 + sharp YUV:
        # the map now carries wood grain and print edges (albedo), which q82 smeared into blocks.
        (im if im.size[0] == px else im.resize((px, px), Image.LANCZOS)).save(out, "WEBP", quality=88, method=6,
                                                                             use_sharp_yuv=True)
        sizes[os.path.basename(out)] = os.path.getsize(out)
print(json.dumps(sizes, indent=1))
json.dump(sizes, open(os.path.join(PROOF, "lightmap-sizes.json"), "w"), indent=1)
