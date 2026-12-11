#!/bin/sh
# Second round of pnet.py (2026-12-02): which change of shape lowers the error against Edax for the same work per evaluation?
#   sh netz/round2.sh "<folder with pn_train.x / pn_valid.x>"        (about 20-30 minutes each on the Mac, 7 runs)
# The first round's 32-dimension network (pn_32: 3.39 against Edax, tables 3.61) is the line to beat.
N=$(cd "$(dirname "$0")" && pwd); cd "$1" || exit 1
run() { name=$1; d=$2; h=$3; st=$4; shift 4; grep -q "^parameters" "$name.log" 2>/dev/null && [ -z "$FORCE" ] && { echo "$name: done"; return; }
  caffeinate -i python3 "$N/pnet.py" $d $h $st "$name" --seq --train pn_train.x --valid pn_valid.x --ref "$N/ref" "$@" 2>&1 | tee "$name.log"; }
runs() {
  run pn_e3   32 16 40000 --eg 3      # the table in 3 copies (bands of 20 phases)
  run pn_e6   32 16 40000 --eg 6      # 6 copies (bands of 10)
  run pn_h64  32 64 40000             # a larger fully connected part
  run pn_nb30 32 16 40000 --nb 30     # the fully connected part per 2 phases (the bias towards the side to move)
  run pn_nx   32 16 40000 --noext     # without mobility and the other extras (two move generations less per evaluation)
  run pn_q8   32 16 40000 --qat 96    # trained with 8-bit vectors
  run pn_32L  32 16 80000             # the first round's shape, twice as long
}
runs
echo; echo "== summary (the last lines of each log)"
for f in pn_32 pn_e3 pn_e6 pn_h64 pn_nb30 pn_nx pn_q8 pn_32L; do [ -f $f.log ] && { echo "-- $f"; grep "rmse" $f.log | tail -1; grep "vs Edax" $f.log | tail -1; }; done
