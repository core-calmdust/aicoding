#!/bin/sh
# Do the values of our own search make better targets than the games' results? (2026-12-04, plan: 計画書「E 2. 正解の付け方」)
#   sh netz/relabel-pilot.sh "<folder with sample/train.bin, pn_valid.x>"       (the Mac: about 3 hours of reading, then 3 short trainings)
# The 20.8 million positions of sample/train.bin are read again by the site's own engine and evaluation (depth 10, exact with 16
# empties or fewer), and the same network (32 dimensions, 16 hidden) is trained from nothing three times on the same positions:
# with the games' results (o), the search's values (s) and the mean of the two (h). The line to compare: "vs Edax ... | all".
# Everything can be stopped and started again with the same command.
T=$(cd "$(dirname "$0")/.." && pwd); D=$1; [ -f "$D/sample/train.bin" ] || { echo "no $D/sample/train.bin"; exit 1; }
DEPTH=${DEPTH:-10}; STEPS=${STEPS:-8000}; S="$D/sample"
cd "$T" || exit 1
CAF="caffeinate -i"; command -v caffeinate >/dev/null 2>&1 || CAF=""
cc -O3 -o rvlabel rvlabel.c -lz -lm 2>/dev/null && cc -O3 -o rvx netz/rvx.c -lz || { echo "build failed"; exit 1; }
$CAF ./rvlabel label "$S/train.bin" "$S/train_d$DEPTH.bin" --weights ../../weights.bin.gz --depth $DEPTH --exact 16 --empties 0-60 --blend 0 || exit 1
[ -f "$S/pp_h/ply00.bin" ] || python3 netz/relabel-mix.py "$S/train.bin" "$S/train_d$DEPTH.bin" "$S/pp" || exit 1
for k in o s h; do [ -f "$S/pp_$k.x" ] || ./rvx "$S/pp_$k" "$S/pp_$k.x" --every 1 || exit 1; done
cd "$D" || exit 1
for k in o s h; do grep -q "^parameters" "pp_$k.log" 2>/dev/null && [ -z "$FORCE" ] && { echo "pp_$k: done"; continue; }
  $CAF python3 "$T/netz/pnet.py" 32 16 $STEPS "pp_$k" --seq --train "sample/pp_$k.x" --valid pn_valid.x --ref "$T/netz/ref" 2>&1 | tee "pp_$k.log"; done
echo; echo "== summary (o: the games' results, s: our search's values, h: the mean of the two)"
for k in o s h; do echo "-- pp_$k"; grep "rmse" "pp_$k.log" | tail -1; grep "vs Edax" "pp_$k.log" | tail -1; done
