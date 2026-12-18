#!/bin/bash
# The light parts of the article of doc 1.02 (sh11235.com, 2026-12: the strongest published shogi NNUE work), at width 1024 on
# the same 1.04 billion positions as pilot-form.sh (micro's evaluation as the teacher, lambda 1.0, oscale 1.0), one pass each,
# form pair:
#   i   the 8 buckets by pieces in hand, the split head 8 + 1 -> 64        (pilot-form.sh's i, +72 against the 512 net on 12-15)
#   k   the 16 buckets by both kings' ranks (--bucket kings), the same head
#   d   the dense head 16 -> 64 (--head dense), the 8 buckets by pieces in hand
#   kd  both
# then each plays the 512 net at 20000 nodes, 1000 games (match-kp.sh; i again, so that all four play on the same day).
# The answer: the last "valid" of each and the games. A small difference here is NOT a reason to stop (こあ, 12-18: the article is
# the proof that these work at scale); the threat features come next either way.
#   bash board/shogi/tools/nnue/pilot-ls.sh
# RUNS="k kd" for some of them only; PLAY=0 without the games. About 1.5 hours a run on the Mac + about an hour of games each.
# Stop: Ctrl+C (or in another tab: pkill -f pilot-ls.sh; pkill -f gtrain.py; pkill -f usimatch); the same command goes on
# (a run continues from its .ckpt, a finished one is not trained again).
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; MICRO / VAL = the files (default micro1b.bin / micro_val.bin).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; MICRO=${MICRO:-$D/micro1b.bin}; VAL=${VAL:-$D/micro_val.bin}
[ -f "$MICRO" ] || { echo "no data: $MICRO"; exit 1; }
[ -f "$VAL" ] || { echo "no validation file: $VAL"; exit 1; }
cd "$HERE"
for NAME in ${RUNS:-i k d kd}; do
  case $NAME in
    i)  F="--ob 8 --l1 8 --l2 64";;
    k)  F="--ob 16 --bucket kings --l1 8 --l2 64";;
    d)  F="--ob 8 --head dense --l1 16 --l2 64";;
    kd) F="--ob 16 --bucket kings --head dense --l1 16 --l2 64";;
    *) echo "unknown run: $NAME"; exit 1;;
  esac
  OUT="$D/pilot_$NAME.bin"
  if ! { [ -f "$D/pilot_$NAME.log" ] && grep -q "^done: " "$D/pilot_$NAME.log"; }; then
    python3 gtrain.py "$MICRO" "$OUT" --form pair --hidden 1024 $F --passes 1 --lambda 1.0 --oscale 1.0 --val "$VAL" $EXTRA >> "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
  fi
  echo "== $NAME ($F)"; grep "M  loss" "$D/pilot_$NAME.log" | tail -1
  [ "$PLAY" = 0 ] || bash "$HERE/match-kp.sh" "$OUT" 20000 100 10
done
