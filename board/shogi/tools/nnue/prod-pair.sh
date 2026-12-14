#!/bin/bash
# The production run of form pair (doc 0.99: at width 1024 four passes gave +135 against the 512 net where one pass gave +72
# and our form +59): width 2048, micro's evaluation as the teacher on ALL of train.bin (4.17 billion positions), 3 passes.
#   bash board/shogi/tools/nnue/prod-pair.sh
#     1. the data: $D/micro1b.bin (the first 1.04 billion, there since 12-09) + $D/micro_rest.bin (the rest, made here with
#        relabel.py --static: about 11 hours; stopping is safe, the same command goes on)
#     2. gtrain.py --form pair --hidden 2048 --passes 3 -> $D/pp2048.bin (the log: $D/pp2048.log; about 36 hours; continues
#        from its .ckpt with the same command)
#     3. match-kp.sh, 20000 nodes x 1000 games against the 512 net: the site's net, then pp2048.bin
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; Y (default ~/shogi-yo-ours) = where micro's engine is.
# HIDDEN / PASSES / NAME (2048 / 3 / pp$HIDDEN) for another run; EXTRA: more options for gtrain.py.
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
  python3 gtrain.py "$A" "$B" "$D/$NAME.bin" --form pair --hidden $HIDDEN --ob 8 --l1 8 --l2 64 --passes $PASSES --lambda 1.0 --oscale 1.0 --val "$VAL" $EXTRA >> "$D/$NAME.log" 2>&1 || { tail -5 "$D/$NAME.log"; exit 1; }
fi
grep "M  loss" "$D/$NAME.log" | awk 'NR % 50 == 0'; grep "M  loss" "$D/$NAME.log" | tail -1
gzip -dc "$SHOGI/nnue-s1280.bin.gz" > "$WORK/site-s1280.bin"
echo "== the site's net"
bash "$HERE/match-kp.sh" "$WORK/site-s1280.bin" 20000 100 10
echo "== $NAME"
bash "$HERE/match-kp.sh" "$D/$NAME.bin" 20000 100 10
