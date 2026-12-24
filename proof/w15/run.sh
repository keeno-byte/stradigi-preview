#!/bin/zsh
# w15 proof batch: run under heavy-lock (one browser at a time, sequential).
WT=/Users/keenoarrington/stradigi-wt-web-w15; O=$WT/proof/w15
{
node $O/rest.mjs $WT $O "" w14; echo "rest w14 exit $?"
node $O/rest.mjs $WT $O /Users/keenoarrington/stradigi-wt-web-wi5/assets/frames w12; echo "rest w12 exit $?"
python3 $O/contrast.py $O; echo "contrast exit $?"
node $O/verify.mjs $WT $O/v cls,perf,keys,layout,rm,nojs | tail -c 2500; echo "verify exit $?"
} > $O/run.log 2>&1
touch $O/run.done
