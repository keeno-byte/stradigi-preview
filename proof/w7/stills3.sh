#!/bin/zsh
# One heavy-lock job (R3 w7, stills run 4): station 6 again with the S placed where the lens can see it.
cd "$(dirname "$0")/../.."
B=(/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python tools/blender/shop.py --)
t0=$(date +%s)
SHOP_ADAPTIVE=0.03 $B --mode final --only ${K:-s6-1280,s6-390} --samples 128 --tag stations3 > proof/w7/stills3.log 2>&1 || { echo "FAIL stills3" > proof/w7/stills3.done; exit 1; }
echo "stills3_s=$(( $(date +%s)-t0 ))" > proof/w7/stills3.done
