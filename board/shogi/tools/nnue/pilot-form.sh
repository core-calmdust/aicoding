#!/bin/bash
# Which layer form copies a teacher better (2026-12-13, doc 0.99)? Two nets of the same width (1024), on the same 1.04 billion
# positions with micro's evaluation as the teacher (lambda 1.0, oscale 1.0, the 8 buckets by pieces in hand), one pass each:
#   h  our form (gtrain.py's Net: the squared outputs straight to the result + a small MLP on the clipped ones)
#   i  --form pair (PairNet: products of the two halves -> 8 + 1 -> squared and clipped -> 64 -> 1)
#   i4 the same as i, 4 passes
# The first answer is the last "valid" of each (the distance to micro on positions not trained on). About 2 hours a pass; each
# continues from its .ckpt (a finished one is only written out again: i's file of 12-13 was torch's, now NUEP).
# (2026-12-14) then each plays the 512 net at 20000 nodes, 1000 games (match-kp.sh; d, our form with this teacher: +43).
# RUNS="h i" for some of them only; PLAY=0 without the games.
#   bash board/shogi/tools/nnue/pilot-form.sh
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; MICRO / VAL = the files (default micro1b.bin / micro_val.bin).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; MICRO=${MICRO:-$D/micro1b.bin}; VAL=${VAL:-$D/micro_val.bin}
[ -f "$MICRO" ] || { echo "no data: $MICRO"; exit 1; }
[ -f "$VAL" ] || { echo "no validation file: $VAL"; exit 1; }
cd "$HERE"
for NAME in ${RUNS:-h i i4}; do
  case $NAME in h) F="";; i) F="--form pair";; i4) F="--form pair --passes 4";; *) echo "unknown run: $NAME"; exit 1;; esac
  python3 gtrain.py "$MICRO" "$D/pilot_$NAME.bin" --hidden 1024 --ob 8 --l1 8 --l2 64 --passes 1 --lambda 1.0 --oscale 1.0 --val "$VAL" $F $EXTRA >> "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
  echo "== $NAME ${F:-our form}"; grep "M  loss" "$D/pilot_$NAME.log" | awk 'NR % 10 == 0' | tail -5; grep "M  loss" "$D/pilot_$NAME.log" | tail -1
  [ "$PLAY" = 0 ] || bash "$HERE/match-kp.sh" "$D/pilot_$NAME.bin" 20000 100 10
done
