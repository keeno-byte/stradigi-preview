# Contrast on the actual pixels: the copy hidden, the frame under each text box, its brightest 10 % against the text colour.
import json, re, sys
from PIL import Image
O = sys.argv[1]; d = json.load(open(O + '/checks.json'))['contrast']
def lum(rgb):
    c = [x / 255 for x in rgb]; c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
out = []; worst = 99
for w, sts in d.items():
    for k, st in enumerate(sts):
        im = Image.open(f'{O}/bg-{w}-{k+1}.png').convert('RGB')
        for b in st['r']:
            if b['w'] <= 0: continue
            box = im.crop((max(0, b['x']), max(0, b['y']), min(im.width, b['x'] + b['w']), min(im.height, b['y'] + b['h'])))
            ls = sorted(lum(p) for p in box.getdata())
            if not ls: continue
            bg = ls[int(len(ls) * 0.9)]
            if 'station-num' in b['sel']: bg = lum((10, 16, 28))  # the pill's own opaque fill (css/station.css)
            t = [int(x) for x in re.findall(r'[\d.]+', b['c'])[:3]]
            cr = (lum(t) + 0.05) / (bg + 0.05)
            worst = min(worst, cr); out.append((w, k + 1, b['sel'][:14], round(cr, 2)))
low = [o for o in out if o[3] < 4.5]
print('boxes', len(out), 'worst', round(worst, 2), 'under4.5', low[:10])
