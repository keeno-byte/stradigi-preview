import sys, glob
from PIL import Image
out, pat, cols, tw = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
fs = sorted(glob.glob(pat)); ims = [Image.open(f).convert('RGB') for f in fs]
th = int(tw * ims[0].height / ims[0].width); rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (cols * tw, rows * th), (40, 0, 0))
for i, im in enumerate(ims): s.paste(im.resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
s.save(out, quality=80); print(len(fs), [f.split('/')[-1] for f in fs])
