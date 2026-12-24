#!/bin/zsh
# One heavy-lock job: final stills, then the two-state lightmap bake + GLB, then webp sidecars.
cd "$(dirname "$0")/../.."
B=/Applications/Blender.app/Contents/MacOS/Blender
t0=$(date +%s)
$B -b --factory-startup --python tools/blender/shop.py -- --mode final --samples 320 > proof/w4/final2.log 2>&1
t1=$(date +%s)
$B -b --factory-startup --python tools/blender/shop.py -- --mode bake --size 2048 --samples 64 > proof/w4/bake.log 2>&1
t2=$(date +%s)
python3 tools/blender/shop_lightmap_pack.py > proof/w4/pack.log 2>&1
echo "final_s=$((t1-t0)) bake_s=$((t2-t1)) total_s=$(( $(date +%s)-t0 ))" > proof/w4/batch.done
