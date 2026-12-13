#!/bin/bash
# Which layer form copies a teacher better (2026-12-13, doc 0.99)? Two nets of the same width (1024), on the same 1.04 billion
# positions with micro's evaluation as the teacher (lambda 1.0, oscale 1.0, the 8 buckets by pieces in hand), one pass each:
#   h  our form (gtrain.py's Net: the squared outputs straight to the result + a small MLP on the clipped ones)
#   i  --form pair (PairNet: products of the two halves -> 8 + 1 -> squared and clipped -> 64 -> 1)
# The answer is the last "valid" of each (the distance to micro on positions not trained on); no games: the engine does not
# read form pair yet. About 2 hours a net; each continues from its .ckpt.
#   bash board/shogi/tools/nnue/pilot-form.sh
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk; MICRO / VAL = the files (default micro1b.bin / micro_val.bin).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; N=${N:-1040000000}
MICRO=${MICRO:-$D/micro1b.bin}; VAL=${VAL:-$D/micro_val.bin}
[ -f "$MICRO" ] || { echo "no data: $MICRO"; exit 1; }
[ -f "$VAL" ] || { echo "no validation file: $VAL"; exit 1; }
cd "$HERE"
for x in "h:" "i:--form pair"; do
  NAME=${x%%:*}; F=${x#*:}
  python3 gtrain.py "$MICRO" "$D/pilot_$NAME.bin" --hidden 1024 --ob 8 --l1 8 --l2 64 --passes 1 --max $N --lambda 1.0 --oscale 1.0 --val "$VAL" $F $EXTRA > "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
  echo "== $NAME ${F:-our form}"; grep "M  loss" "$D/pilot_$NAME.log" | awk 'NR % 10 == 0' | tail -5; grep "M  loss" "$D/pilot_$NAME.log" | tail -1
done
