#!/bin/zsh
WT=/Users/keenoarrington/stradigi-wt-web-w13; O=$WT/proof/w13
node $WT/proof/w13/verify.mjs $WT $O/v1 cls,paint,perf,keys,layout,contrast,rm,nojs > $O/v1.log 2>&1; echo "verify exit $?" >> $O/v1.log
$WT/proof/w13/lh.sh
touch $O/batch1.done
