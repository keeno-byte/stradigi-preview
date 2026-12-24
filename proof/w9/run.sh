#!/bin/zsh
# usage: run.sh <tag> [only]   snapshot HEAD (+ w7's station stills not yet committed) and run check.mjs
set -u
TAG=$1; ONLY=${2:-}
SC=/private/tmp/claude-501/-Users-keenoarrington-Library-Application-Support-Claude-Strategy-scratch-workspaces-89443921-d818-428d-b045-ab5224131ddb-2ac450a2-1534-4719-a0c5-c9a2a091f4cd-scratch-2026-12-10-f43131/705e8d94-93ea-48ce-beee-34f7a9f1ff1a/scratchpad
WT=/Users/keenoarrington/stradigi-wt-web-w9
SITE=$SC/site-$TAG; BASE=$SC/base
mkdir -p $SITE; git -C $WT archive HEAD | tar -x -C $SITE
for n in 1 2 3 4 5 6; do f=assets/img/shop-station-$n-390.webp; [ -f $SITE/$f ] || cp /Users/keenoarrington/stradigi-wt-web-w7/$f $SITE/$f 2>/dev/null; done
[ -d $BASE ] || { mkdir -p $BASE; git -C $WT archive f17c8cb | tar -x -C $BASE; }
node $WT/proof/w9/check.mjs $SITE $BASE $WT/proof/w9/$TAG $ONLY > $WT/proof/w9/$TAG.log 2>&1
echo "exit $?" >> $WT/proof/w9/$TAG.log
touch $WT/proof/w9/$TAG.done
