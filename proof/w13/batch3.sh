#!/bin/zsh
WT=/Users/keenoarrington/stradigi-wt-web-w13; O=$WT/proof/w13
WEBKIT=/Users/keenoarrington/Library/Caches/ms-playwright/webkit-2336/pw_run.sh node $WT/proof/w13/verify.mjs $WT $O/v2 webkit,six > $O/v3.log 2>&1; echo "verify exit $?" >> $O/v3.log
$WT/proof/w13/run-shots.sh r3 "1280:top,f@0,f@0.03,f@0.1,f@0.25,f@0.5,f@0.75,f@0.95,f@1,#how-it-works 390:top,f@0,f@0.03,f@0.1,f@0.25,f@0.5,f@0.75,f@0.95,f@1,#how-it-works"
touch $O/batch3.done
