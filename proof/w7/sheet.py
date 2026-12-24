import sys, os
from PIL import Image, ImageDraw
d, tag, out = sys.argv[1], sys.argv[2], sys.argv[3]
keys = ["1280","390"] + [f"s{i}-{w}" for i in range(1,7) for w in ("1280","390")] + ["street-1280","street-390"]
tiles=[]
for k in keys:
    p=os.path.join(d,f"smoke{tag}-{k}.jpg")
    if not os.path.exists(p): continue
    im=Image.open(p).convert("RGB"); h=300; w=int(im.width*h/im.height); im=im.resize((w,h))
    ImageDraw.Draw(im).text((4,4),k,fill=(255,80,80)); tiles.append(im)
rows=[];row=[];W=0
for t in tiles:
    row.append(t)
    if len(row)==4: rows.append(row); row=[]
if row: rows.append(row)
SW=max(sum(t.width for t in r)+4*len(r) for r in rows); sheet=Image.new("RGB",(SW,len(rows)*304),(40,40,40))
for i,r in enumerate(rows):
    x=0
    for t in r: sheet.paste(t,(x,i*304)); x+=t.width+4
sheet.save(out)
