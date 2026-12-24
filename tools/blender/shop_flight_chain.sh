#!/bin/zsh
# Round 5: render the flight in lock-sized chunks (about 40 frames per heavy-lock slot), encode and commit after
# each chunk so a cut-off run still delivers its done range.  Usage:
#   tools/blender/shop_flight_chain.sh PNG_DIR WIDTH "0-39 40-79 ..." [SAMPLES]
# Skips a chunk whose PNGs all exist (rerunnable). Stops at a DEADLINE file time (epoch s) if one is given.
PNG=$1; W=$2; CHUNKS=$3; SAMPLES=${4:-56}
B=/Applications/Blender.app/Contents/MacOS/Blender
REPO=${0:A:h:h:h}
cd "$REPO" || exit 2
mkdir -p "$PNG"
for c in ${=CHUNKS}; do
  a=${c%-*}; b=${c#*-}
  if [[ -n "$DEADLINE" && $(date +%s) -gt $DEADLINE ]]; then echo "CHAIN deadline before $W $c"; break; fi
  missing=0
  for f in $(seq $a $b); do [[ -f "$PNG/fl-$W-$(printf %04d $f).png" ]] || missing=1; done
  if [[ $missing == 1 ]]; then
    echo "CHAIN start $W $c $(date +%H:%M:%S)"
    # a lock request gives up after 30 min in the queue (exit 3, seen 00:28 behind two other windows): retry
    # until the deadline instead of losing the chunk
    for try in 1 2 3 4 5 6; do
      FL_SKIP=1 ~/super-brain/scripts/heavy-lock.sh run stradigi 3000 -- $B -b --factory-startup --python tools/blender/shop_flight.py -- \
        --width $W --frames $c --out "$PNG" --samples $SAMPLES > "$PNG/log-$W-$c.txt" 2>&1
      rc=$?
      echo "CHAIN rendered $W $c exit $rc try $try $(date +%H:%M:%S) $(grep -c RENDERED "$PNG/log-$W-$c.txt") frames"
      [[ $rc != 3 ]] && break
      [[ -n "$DEADLINE" && $(date +%s) -gt $DEADLINE ]] && break
    done
  fi
  python3 tools/blender/shop_flight_encode.py "$PNG" $W | tail -1
  git add assets/frames/shop-flight-$W-*.webp assets/frames/shop-flight.json proof/w12 2>/dev/null
  git commit -qm "w12: flight $W frames $c (chunk)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && echo "CHAIN committed $W $c $(git log --oneline -1 | cut -c1-8)"
done
echo "CHAIN done $W $(date +%H:%M:%S)"
