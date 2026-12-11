#!/bin/bash
# The small test (width 1024, 1.04 billion positions, one pass, 20000 nodes x 1000 games against the 512 net) with the 8 output
# buckets chosen by the game's progress instead of the number of pieces in hand — everything else as d (micro's evaluation as the
# teacher, lambda 1.0, oscale 1.0: +43 under search v9, doc 0.86), so the difference to d is the buckets alone.
#   bash shogi/tools/nnue/pilot-prog.sh
#     1. the data: $D/micro1b.bin (or $D/micro.bin; MICRO=<file> for another). Made here if there is none: micro's evaluation
#        of the first 1.04 billion positions of $D/train.bin (relabel.py --static, about 4 hours; continues where it stopped)
#     2. progress.py: the progress weights from the first 20 million positions -> $D/progress.prg (a minute)
#     3. gtrain.py --progress -> $D/pilot_$NAME.bin (continues from its .ckpt), the engine's buckets checked against the trainer's
#     4. match-kp.sh: 20000 nodes, 1000 games
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk. NAME (default g). EXTRA: more options for gtrain.py.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; NAME=${NAME:-g}; N=1040000000
WORK=${WORK:-$HOME/shogi-kp-work}
[ -d "$D" ] || { echo "no such folder: $D (set D=...)"; exit 1; }
size() { [ -f "$1" ] && wc -c < "$1" | tr -d ' ' || echo 0; }
if [ -z "$MICRO" ]; then
  for f in "$D/micro1b.bin" "$D/micro.bin"; do [ "$(size "$f")" -ge $((N * 40)) ] && { MICRO=$f; break; }; done
fi
if [ -z "$MICRO" ]; then
  MICRO="$D/micro1b.bin"; Y=${Y:-$HOME/shogi-yo-ours}; E="$Y/yo-SFNN_ka2_2048_8_64_progress8"
  [ -x "$E" ] || { echo "no micro data ($D/micro1b.bin) and no engine at $E to make it"; exit 1; }
  [ -f "$D/train.bin" ] || { echo "no micro data ($D/micro1b.bin) and no $D/train.bin to make it from"; exit 1; }
  echo "making $MICRO (micro's evaluation of 1.04 billion positions, about 4 hours)"
  python3 "$HERE/relabel.py" "$D/train.bin" "$MICRO" --static --scale 1 --engine "$E" --opt "EvalDir=$Y/eval-SFNN_ka2_2048_8_64_progress8" --opt FV_SCALE=24 --count $N --procs 10
fi
echo "data: $MICRO"
cd "$HERE"
python3 progress.py "$MICRO" "$D/progress.prg" | grep -v "M  loss"
python3 gtrain.py "$MICRO" "$D/pilot_$NAME.bin" --hidden 1024 --ob 8 --l1 8 --l2 64 --passes 1 --max $N --lambda 1.0 --oscale 1.0 --progress "$D/progress.prg" $EXTRA > "$D/pilot_$NAME.log" 2>&1 || { tail -5 "$D/pilot_$NAME.log"; exit 1; }
tail -2 "$D/pilot_$NAME.log"
KP=$(bash "$HERE/build-kp.sh" "$WORK" "$D/pilot_$NAME.bin" | tail -1)
python3 progress.py --check "$D/pilot_$NAME.bin" "$MICRO" --kptool "$KP"
echo "== $NAME (d, the same with the buckets by pieces in hand: +43)"
bash "$HERE/match-kp.sh" "$D/pilot_$NAME.bin" 20000 100 10
