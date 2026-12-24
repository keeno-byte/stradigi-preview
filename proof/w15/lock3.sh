#!/bin/zsh
# Retry heavy-lock on exit 3 (queue/gate busy) until 1:00 PM ET.
O=/Users/keenoarrington/stradigi-wt-web-w15/proof/w15
for i in $(seq 1 40); do
  ~/super-brain/scripts/heavy-lock.sh run stradigi 1200 -- $O/run3.sh; rc=$?
  echo "$(date '+%H:%M:%S') attempt $i rc=$rc" >> $O/lock3.log
  [[ $rc -ne 3 ]] && break
  [[ $(date +%H%M) -ge 1300 ]] && break
  sleep 60
done
echo "final rc=$rc" >> $O/lock3.log; touch $O/lock3.done
