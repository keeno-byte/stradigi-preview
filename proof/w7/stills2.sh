#!/bin/zsh
# One heavy-lock job (R3 w7, stills run 3): the stills run 2 had not reached, 1280s first. 128 spp + adaptive 0.03:
# run 2 took 6-10 min a frame on a machine shared with CI, which would have missed the 2:30 PM deadline.
cd "$(dirname "$0")/../.."
B=(/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python tools/blender/shop.py --)
t0=$(date +%s)
K=s3-1280,s4-1280,s5-1280,s6-1280,s2-390,s3-390,s4-390,s5-390,s6-390,street-1280,street-390
SHOP_ADAPTIVE=0.03 $B --mode final --only $K --samples 128 --tag stations2 > proof/w7/stills2.log 2>&1 || { echo "FAIL stills2" > proof/w7/stills2.done; exit 1; }
echo "stills2_s=$(( $(date +%s)-t0 ))" > proof/w7/stills2.done
