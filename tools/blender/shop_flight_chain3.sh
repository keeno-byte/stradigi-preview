#!/bin/zsh
# w14: render the 3x plan (shop-flight-plan.json) in lock-sized chunks of new frame indexes, encode + commit after
# each so a cut-off keeps its work.  Usage: tools/blender/shop_flight_chain3.sh PNG_DIR WIDTH "0-49 50-99 ..." SAMPLES
# Kept stops in a range are skipped by shop_flight.py; FL_SKIP skips PNGs a cut-off slot already wrote.
PNG=$1; W=$2; CHUNKS=$3; SAMPLES=${4:-48}
OLD=${OLD:-/private/tmp/claude-501/w14/old/assets/frames}
B=/Applications/Blender.app/Contents/MacOS/Blender
REPO=${0:A:h:h:h}
cd "$REPO" || exit 2
mkdir -p "$PNG"
for c in ${=CHUNKS}; do
  a=${c%-*}; b=${c#*-}
  if [[ -n "$DEADLINE" && $(date +%s) -gt $DEADLINE ]]; then echo "CHAIN deadline before $W $c"; break; fi
  need=$(python3 -c "import json,os;p=json.load(open('tools/blender/shop-flight-plan.json'))['$W'];print(sum(1 for e in p if $a<=e['n']<=$b and not e['keep'] and not os.path.exists('$PNG/fl-$W-%04d.png'%e['n'])))")
  if [[ $need != 0 ]]; then
    echo "CHAIN start $W $c ($need to render) $(date +%H:%M:%S)"
    for try in 1 2 3 4 5 6 7 8; do
      # own session (setsid): if a holder is stopped from outside (08:14 it was the coordinator's HOLD, exit 143)
      # only heavy-lock + Blender die and this loop re-queues the chunk; FL_SKIP keeps every finished PNG
      FL_SKIP=1 python3 -c 'import os,sys; os.setsid(); os.execvp(sys.argv[1], sys.argv[1:])' ~/super-brain/scripts/heavy-lock.sh run stradigi 3000 -- $B -b --factory-startup --python tools/blender/shop_flight.py -- \
        --width $W --frames $c --plan tools/blender/shop-flight-plan.json --out "$PNG" --samples $SAMPLES > "$PNG/log-$W-$c-$try.txt" 2>&1
      rc=$?
      echo "CHAIN rendered $W $c exit $rc try $try $(date +%H:%M:%S) $(grep -c RENDERED "$PNG/log-$W-$c-$try.txt") frames"
      [[ $rc != 3 && $rc != 143 && $rc != 137 ]] && break
      [[ -n "$DEADLINE" && $(date +%s) -gt $DEADLINE ]] && break
    done
  fi
  python3 tools/blender/shop_flight_encode3.py "$PNG" $W --old "$OLD" | tail -1
  git add assets/frames/shop-flight-$W-*.webp assets/frames/shop-flight.json proof/w14 tools/blender 2>/dev/null
  git commit -qm "w14: flight $W 3x frames $c (chunk)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && echo "CHAIN committed $W $c $(git log --oneline -1 | cut -c1-8)"
done
echo "CHAIN done $W $(date +%H:%M:%S)"
