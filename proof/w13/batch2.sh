#!/bin/zsh
WT=/Users/keenoarrington/stradigi-wt-web-w13; O=$WT/proof/w13
mkdir -p $O/v2; cp $O/v1/checks.json $O/v2/checks.json
node $WT/proof/w13/verify.mjs $WT $O/v2 webkit,keys,contrast > $O/v2.log 2>&1; echo "verify exit $?" >> $O/v2.log
touch $O/batch2.done
