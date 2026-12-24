#!/bin/zsh
# Drop w11's untracked dev placeholder frames (they would block the merge), merge wild-w10, regenerate the stills block.
set -eu
WT=/Users/keenoarrington/stradigi-wt-web-w11
cd $WT
git ls-files --others --exclude-standard -- assets/frames | grep -E '^assets/frames/shop-(st[1-6]-(1280|390)-[0-9]{2}\.webp|stations\.json)$' | while read f; do python3 -c 'import os,sys; os.remove(sys.argv[1])' "$WT/$f"; done
git merge --no-edit wild-w10
python3 $WT/proof/w11/stills.py $WT
