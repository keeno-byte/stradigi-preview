#!/bin/zsh
# One heavy-lock job (R3 w7, run 2 of the stills): six stations + street at 1280 and 390, haze-free stations.
cd "$(dirname "$0")/../.."
B=(/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python tools/blender/shop.py --)
t0=$(date +%s)
K=s1-1280,s1-390,s2-1280,s2-390,s3-1280,s3-390,s4-1280,s4-390,s5-1280,s5-390,s6-1280,s6-390,street-1280,street-390
$B --mode final --only $K --samples ${SPP:-192} --tag stations > proof/w7/stills.log 2>&1 || { echo "FAIL stills" > proof/w7/stills.done; exit 1; }
echo "stills_s=$(( $(date +%s)-t0 ))" > proof/w7/stills.done
