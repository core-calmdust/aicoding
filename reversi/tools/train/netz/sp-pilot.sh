#!/bin/sh
# Does self-play data (rvlabel gen) make the network stronger? (2026-12-09, plan: claude/reversi-mac-verification.md「評価の精度・段階2」)
#   sh netz/sp-pilot.sh "<data folder with games90/, pn_valid.x, sample/s_valid.bin>" sp1 [mix]
# The self-play games in <folder>/sp1 (as far as they go) -> ply files (target = mix · search value + (1 − mix) · result,
# default 0.5) -> mixed into the usual training data (games90, one in 4) -> the site's network trained again the same way
# (32 dimensions, 16 hidden, 8 bits, 80,000 steps) -> its Multi-ProbCut sigma -> 1000 openings × 2 games against the site's
# network with the same settings (18,22,24,28). Each step is skipped when its output is there (FORCE=1: all again).
T=$(cd "$(dirname "$0")/.." && pwd); R=$(cd "$T/../.." && pwd); D=$1; S=${2:-sp1}; MIX=${3:-0.5}; NAME=pn_${S}m$(echo "$MIX" | tr -d .)
[ -d "$D/games90" ] && [ -d "$D/$S" ] || { echo "usage: sh netz/sp-pilot.sh <data folder> <self-play folder name> [mix]"; exit 1; }
CAF="caffeinate -i"; command -v caffeinate >/dev/null 2>&1 || CAF=""
cd "$T" && cc -O3 -o rvlabel rvlabel.c -lz -lm 2>/dev/null && cc -O3 -o rvx netz/rvx.c -lz || { echo "build failed"; exit 1; }
set -e
if [ -n "$FORCE" ] || [ ! -f "$D/$NAME.x" ]; then
  rm -rf "$D/${S}_m"; ./rvlabel gen-export "$D/$S" "$D/${S}_m" --mix "$MIX"
  ./rvx "$D/games90" "$D/$NAME.x" --every 4 --add "$D/${S}_m"; rm -rf "$D/${S}_m"
fi
cd "$D"
if [ -n "$FORCE" ] || ! grep -q "^parameters" "$NAME.log" 2>/dev/null; then
  $CAF python3 "$T/netz/pnet.py" 32 16 80000 "$NAME" --qat 96 --seq --train "$NAME.x" --valid pn_valid.x --ref "$T/netz/ref" 2>&1 | tee "$NAME.log"
fi
cd "$R"
B="tools/train/$NAME.bin"
if [ -n "$FORCE" ] || [ ! -f "$B" ]; then
  python3 tools/train/netz/pnet-export.py "$D/$NAME.pt" "$B.tmp" --bits 8
  M=$(node tools/pn-mpc.js "$D/sample/s_valid.bin" --pnet "$B.tmp" --n 1500 --depth 12 | tail -1 | sed 's/.*--mpc //')
  python3 tools/train/netz/pnet-export.py "$D/$NAME.pt" "$B" --bits 8 --mpc "$M"; rm -f "$B.tmp"; echo "mpc $M"
fi
echo; echo "== $NAME"; grep "rmse" "$D/$NAME.log" | tail -1; grep "vs Edax" "$D/$NAME.log" | tail -1
$CAF node tools/pn-match.js --a "$B" --b weights.bin.gz --cfg 18,22,24,28 --n 1000 2>/dev/null | tee "$D/$NAME.match.txt"
