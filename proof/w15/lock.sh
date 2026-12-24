#!/bin/zsh
# Retry heavy-lock on exit 3 (queue/gate busy) until 10:50 AM ET.
O=/Users/keenoarrington/stradigi-wt-web-w15/proof/w15
for i in $(seq 1 40); do
  ~/super-brain/scripts/heavy-lock.sh run stradigi 1200 -- $O/run.sh; rc=$?
  echo "$(date '+%H:%M:%S') attempt $i rc=$rc" >> $O/lock.log
  [[ $rc -ne 3 ]] && break
  [[ $(date +%H%M) -ge 1050 ]] && break
  sleep 60
done
echo "final rc=$rc" >> $O/lock.log; touch $O/lock.done
