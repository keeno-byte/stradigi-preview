#!/usr/bin/env python3
"""Contact sheet: live (left) vs w7's Cycles still (right) for the six stations, both widths.
   python3 -I proof/w8/sheet.py <tag>   (reads proof/w8/<tag>.json, writes proof/w8/sheet-<tag>-<w>.jpg)"""
import json, sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', '..', 'assets', 'img')
tag = sys.argv[1]
res = json.load(open(os.path.join(HERE, tag + '.json')))
for w in ('1280', '390'):
    R = res.get('w' + w)
    if not R or not R.get('stations'):
        continue
    names = ['hero'] + ['s%d' % n for n in range(1, 7)] + ['street']
    still = {'hero': 'shop-still-%s.webp' % w, 'street': 'shop-street-%s.webp' % w}
    for n in range(1, 7):
        still['s%d' % n] = 'shop-station-%d-%s.webp' % (n, w)
    cw = 480 if w == '1280' else 200
    ch = int(cw * (800 / 1280 if w == '1280' else 844 / 390))
    rows = []
    for nm in names:
        st = next((s for s in R['stations'] if s['name'] == nm), None)
        if not st:
            continue
        live = Image.open(os.path.join(HERE, 'shots', st['file'])).convert('RGB').resize((cw, ch))
        ref = Image.open(os.path.join(IMG, still[nm])).convert('RGB').resize((cw, ch))
        rows.append((nm, live, ref))
    if w == '1280':
        sheet = Image.new('RGB', (cw * 2 + 30, len(rows) * (ch + 22) + 8), (12, 12, 14))
        for i, (nm, a, b) in enumerate(rows):
            y = 8 + i * (ch + 22)
            sheet.paste(a, (10, y + 14)); sheet.paste(b, (cw + 20, y + 14))
            ImageDraw.Draw(sheet).text((10, y), nm + '  live (left)  |  Cycles still (right)', fill=(200, 200, 200))
    else:
        sheet = Image.new('RGB', (len(rows) * (cw + 10) + 10, ch * 2 + 50), (12, 12, 14))
        for i, (nm, a, b) in enumerate(rows):
            x = 10 + i * (cw + 10)
            sheet.paste(a, (x, 20)); sheet.paste(b, (x, ch + 40))
            ImageDraw.Draw(sheet).text((x, 4), nm + ' live', fill=(200, 200, 200))
            ImageDraw.Draw(sheet).text((x, ch + 24), nm + ' still', fill=(200, 200, 200))
    out = os.path.join(HERE, 'sheet-%s-%s.jpg' % (tag, w))
    sheet.save(out, quality=82)
    print(out)
