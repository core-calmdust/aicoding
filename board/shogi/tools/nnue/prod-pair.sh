#!/bin/bash
# The production run of form pair (doc 0.99: at width 1024 four passes gave +135 against the 512 net where one pass gave +72
# and our form +59): width 2048, micro's evaluation as the teacher on ALL of train.bin (4.17 billion positions), 3 passes.
#   bash board/shogi/tools/nnue/prod-pair.sh
#     1. the data: $D/micro1b.bin (the first 1.04 billion, there since 12-09) + $D/micro_rest.bin (the rest, made here with
#        relabel.py --static: about 11 hours; stopping is safe, the same command goes on)
#     2. gtrain.py --form pair --hidden 2048 --passes 3 -> $D/pp2048.bin (the log: $D/pp2048.log; about 36 hours; continues
#        from its .ckpt with the same command)
#     3. yo-gikou.sh: our search + the new net against YaneuraOu + micro, 50000 nodes, 1000 games
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; Y (default ~/shogi-yo-ours) = where micro's engine is.
# HIDDEN / PASSES / NAME (2048 / 3 / pp$HIDDEN) for another run; EXTRA: more options for gtrain.py.
# (2026-12-17) going on from a finished run (more passes at a lower rate; the article of doc 1.00: others train 40 to 480 billion
# positions, pp2048 had 12.5):
#   NAME=pp2048b INIT="$D/pp2048.bin.ckpt" PASSES=4 EXTRA="--lr 0.0003 --lr-end 0.00001" bash board/shogi/tools/nnue/prod-pair.sh
#   (INIT: the weights to start from; about 51 hours for 4 passes)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); SHOGI=$(cd "$HERE/../.." && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; WORK=${WORK:-$HOME/shogi-kp-work}
HIDDEN=${HIDDEN:-2048}; PASSES=${PASSES:-3}; NAME=${NAME:-pp$HIDDEN}; T="$D/train.bin"; A="$D/micro1b.bin"; B="$D/micro_rest.bin"; VAL=${VAL:-$D/micro_val.bin}
size() { [ -f "$1" ] && wc -c < "$1" | tr -d ' ' || echo 0; }
[ -f "$T" ] || { echo "no $T"; exit 1; }
[ -f "$VAL" ] || { echo "no validation file: $VAL"; exit 1; }
N1=$(( $(size "$A") / 40 )); TOTAL=$(( $(size "$T") / 40 )); REST=$(( (TOTAL - N1) / 10 * 10 ))   # (relabel.py: a multiple of the 10 engines)
[ $N1 -gt 0 ] || { echo "no $A"; exit 1; }
mkdir -p "$WORK"; cd "$HERE"
if [ "$(size "$B")" != $(( REST * 40 )) ]; then
  Y=${Y:-$HOME/shogi-yo-ours}; E="$Y/yo-SFNN_ka2_2048_8_64_progress8"
  [ -x "$E" ] || { echo "no engine at $E to make $B"; exit 1; }
  echo "1. making $B: micro's evaluation of positions $N1 .. $TOTAL of train.bin"
  python3 relabel.py "$T" "$B" --static --scale 1 --engine "$E" --opt "EvalDir=$Y/eval-SFNN_ka2_2048_8_64_progress8" --opt FV_SCALE=24 --start $N1 --count $REST --procs 10
fi
echo "data: $A + $B ($TOTAL positions)"
if ! { [ -f "$D/$NAME.log" ] && grep -q "^done: " "$D/$NAME.log"; }; then
  echo "2. training (the log: $D/$NAME.log)"
  python3 gtrain.py "$A" "$B" "$D/$NAME.bin" --form pair --hidden $HIDDEN --ob 8 --l1 8 --l2 64 --passes $PASSES --lambda 1.0 --oscale 1.0 --val "$VAL" ${INIT:+--init "$INIT"} $EXTRA >> "$D/$NAME.log" 2>&1 || { tail -5 "$D/$NAME.log"; exit 1; }
fi
grep "M  loss" "$D/$NAME.log" | awk 'NR % 50 == 0'; grep "M  loss" "$D/$NAME.log" | tail -1
# (2026-12-17) the games: against micro (our search, 50000 nodes both, 1000 games on distinct openings), where the nets differ
# most clearly (the 512 net loses 80% to both). For comparison, the same match on 12-17: the 1280 net 213-778-9 (-222),
# pp2048 263-710-27 (-167).
MICRO=${MICRO:-$D/TuyouraOu11micro}
if [ -d "$MICRO" ]; then
  KPNET="$D/$NAME.bin" US=kp OPP=micro MICRO="$MICRO" OPENINGS=openings-1000.txt NODES=50000 GAMES=100 P=10 bash "$SHOGI/tools/match/yo-gikou.sh" | tail -3
else
  echo "== $NAME against the 512 net (no $MICRO for the match against micro)"; bash "$HERE/match-kp.sh" "$D/$NAME.bin" 20000 100 10
fi
