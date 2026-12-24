#!/bin/zsh
# One heavy-lock job (R3 w7): route check, combined lightmap bake (2K, both states) + room GLB + webp sidecars,
# then every still from the same scene (hero, six stations, street; 1280 and 390). Times in proof/w7/final.done.
cd "$(dirname "$0")/../.."
B=(/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python tools/blender/shop.py --)
t0=$(date +%s)
$B --mode route > proof/w7/route.log 2>&1 || { echo "FAIL route" > proof/w7/final.done; exit 1; }
$B --mode bake --size 2048 --samples ${BAKE_SPP:-128} > proof/w7/bake.log 2>&1 || { echo "FAIL bake" > proof/w7/final.done; exit 1; }
python3 tools/blender/shop_lightmap_pack.py > proof/w7/pack.log 2>&1
t1=$(date +%s)
echo "bake_s=$((t1-t0))" > proof/w7/bake.done
$B --mode final --all --samples ${SPP:-192} > proof/w7/final.log 2>&1 || { echo "FAIL stills bake_s=$((t1-t0))" > proof/w7/final.done; exit 1; }
echo "bake_s=$((t1-t0)) stills_s=$(( $(date +%s)-t1 )) total_s=$(( $(date +%s)-t0 ))" > proof/w7/final.done
