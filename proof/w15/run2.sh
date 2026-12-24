#!/bin/zsh
# Re-run of the resting check on the final code (13be318), both manifests.
WT=/Users/keenoarrington/stradigi-wt-web-w15; O=$WT/proof/w15
{ node $O/rest.mjs $WT $O "" w14; echo "rest w14 exit $?"; node $O/rest.mjs $WT $O /Users/keenoarrington/stradigi-wt-web-wi5/assets/frames w12; echo "rest w12 exit $?"; } > $O/run2.log 2>&1
touch $O/run2.done
