#!/bin/zsh
# Wait (max $1 s) until a harness result file appears or wild-w10 gets a new commit. Prints what happened.
MAX=${1:-230}; TAG=${2:-r1}; W10=$(git -C /Users/keenoarrington/stradigi-wt-web-w11 rev-parse wild-w10)
for i in $(seq 1 $((MAX/10))); do
  [ -f /Users/keenoarrington/stradigi-wt-web-w11/proof/w11/$TAG.done ] && { echo "DONE $TAG"; exit 0; }
  [ "$(git -C /Users/keenoarrington/stradigi-wt-web-w11 rev-parse wild-w10)" != "$W10" ] && { echo "W10 $(git -C /Users/keenoarrington/stradigi-wt-web-w11 log --oneline -1 wild-w10)"; exit 0; }
  sleep 10
done
echo "TIMEOUT $(~/super-brain/scripts/heavy-lock.sh status 2>&1 | head -2 | tr '\n' ' ')"
