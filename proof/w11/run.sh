#!/bin/zsh
# usage: run.sh <tag> [w9-only] [w11-only]   snapshot HEAD (+ dev placeholder frames if w10's are absent), run w9's
# page checks (layout,kb,tiers,facts,paint) and w11's station checks. Result: proof/w11/<tag>.done
set -u
TAG=$1; W9ONLY=${2:-layout,kb,tiers,facts}; W11ONLY=${3:-}
SC=/private/tmp/claude-501/-Users-keenoarrington-Library-Application-Support-Claude-Strategy-scratch-workspaces-89443921-d818-428d-b045-ab5224131ddb-2ac450a2-1534-4719-a0c5-c9a2a091f4cd-scratch-2026-12-10-f43131/705e8d94-93ea-48ce-beee-34f7a9f1ff1a/scratchpad
WT=/Users/keenoarrington/stradigi-wt-web-w11
SITE=$SC/w11site-$TAG; BASE=$SC/base
mkdir -p $SITE; git -C $WT archive HEAD | tar -x -C $SITE
python3 $WT/proof/w11/placeholders.py $SITE; python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print('placeholder stations:', [k for k,v in d['stations'].items() if v.get('placeholder')])" $SITE/assets/frames/shop-stations.json > $WT/proof/w11/$TAG.placeholder
[ -d $BASE ] || { mkdir -p $BASE; git -C $WT archive f17c8cb | tar -x -C $BASE; }
mkdir -p $WT/proof/w11/$TAG
[ "$W9ONLY" = "none" ] || node $WT/proof/w9/check.mjs $SITE $BASE $WT/proof/w11/$TAG $W9ONLY > $WT/proof/w11/$TAG.log 2>&1
[ "$W11ONLY" = "none" ] || node $WT/proof/w11/check.mjs $SITE $WT/proof/w11/$TAG $W11ONLY >> $WT/proof/w11/$TAG.log 2>&1
echo "exit $?" >> $WT/proof/w11/$TAG.log
touch $WT/proof/w11/$TAG.done
