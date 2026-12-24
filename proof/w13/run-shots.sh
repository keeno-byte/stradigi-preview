#!/bin/zsh
# usage: run-shots.sh <tag> "<w1:specs> <w2:specs>" [mode]. Serves the worktree itself; result: proof/w13/<tag>.log + .done
WT=/Users/keenoarrington/stradigi-wt-web-w13; TAG=$1; MODE=${3:-}
: > $WT/proof/w13/$TAG.log
for pair in ${=2}; do node $WT/proof/w13/shot.mjs $WT $WT/proof/w13/$TAG ${pair%%:*} ${pair#*:} $MODE >> $WT/proof/w13/$TAG.log 2>&1; done
echo "exit $?" >> $WT/proof/w13/$TAG.log; touch $WT/proof/w13/$TAG.done
