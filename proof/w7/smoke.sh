#!/bin/zsh
# One heavy-lock job: 25% smokes of every camera (hero, six stations, street; both widths), then a 512 px bake
# test of both states and a GLB size check, all written to proof/w7.
cd "$(dirname "$0")/../.."
B=/Applications/Blender.app/Contents/MacOS/Blender
t0=$(date +%s)
$B -b --factory-startup --python tools/blender/shop.py -- --mode smoke --all --pct ${PCT:-25} --samples 24 --tag ${TAG:-1} > proof/w7/smoke${TAG:-1}.log 2>&1
t1=$(date +%s)
$B -b --factory-startup --python tools/blender/shop.py -- --mode bake --size 512 --samples 16 --tag test --glb-out proof/w7/smoke-room.glb > proof/w7/baketest.log 2>&1
echo "smoke_s=$((t1-t0)) baketest_s=$(( $(date +%s)-t1 ))" > proof/w7/smoke${TAG:-1}.done
