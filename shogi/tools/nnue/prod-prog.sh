#!/bin/bash
# The site's net (2048 wide, two passes over the 4.17 billion positions of train.bin, then the 1280 most used units: TRAIN.md)
# made again with the output buckets chosen by the game's progress (doc 0.88: about +24 in the small test).
#   bash shogi/tools/nnue/prod-prog.sh
#     1. $D/progress.prg (the small test's; fitted from train.bin if there is none)
#     2. pass 1: gtrain.py --progress -> $D/gp2048.bin            (about 15 hours; stops and continues with the same command)
#     3. pass 2: from pass 1's weights, lr 0.0002 -> 0.00002 -> $D/gp2048b.bin   (about 15 hours)
#     4. prune.py --keep 1280 -> $D/gp1280.bin, the engine's buckets checked against the trainer's
#     5. match-kp.sh, 20000 nodes x 1000 games against the 512 net: the site's net (nnue-s1280.bin.gz), then gp1280.bin
# D (default "/Volumes/Orico A 8TB/shogi_data") = the data disk. A finished step is not done again (its output file is there).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); SHOGI=$(cd "$HERE/../.." && pwd); D=${D:-/Volumes/Orico A 8TB/shogi_data}; WORK=${WORK:-$HOME/shogi-kp-work}
T=${TRAIN:-$D/train.bin}; SHAPE="--hidden ${HIDDEN:-2048} --ob 8 --l1 8 --l2 64"; KEEP=${KEEP:-1280}; NODES=${NODES:-20000}; GAMES=${GAMES:-100}; PROCS=${PROCS:-10}
[ -f "$T" ] || { echo "no $T (set D=... or TRAIN=...)"; exit 1; }
mkdir -p "$WORK"; cd "$HERE"
[ -f "$D/progress.prg" ] || python3 progress.py "$T" "$D/progress.prg" | grep -v "M  loss"
# a pass is finished when its log says so (the net file is also written at every report on the way)
done_() { [ -f "$1" ] && grep -q "^done: " "$1"; }
if ! done_ "$D/gp2048.log"; then
  echo "pass 1 (the log: $D/gp2048.log)"
  python3 gtrain.py "$T" "$D/gp2048.bin" $SHAPE --passes 1 --progress "$D/progress.prg" $EXTRA >> "$D/gp2048.log" 2>&1 || { tail -5 "$D/gp2048.log"; exit 1; }
fi
tail -2 "$D/gp2048.log" | head -1
if ! done_ "$D/gp2048b.log"; then
  echo "pass 2 (the log: $D/gp2048b.log)"
  python3 gtrain.py "$T" "$D/gp2048b.bin" $SHAPE --passes 1 --progress "$D/progress.prg" --init "$D/gp2048.bin.ckpt" --lr 0.0002 --lr-end 0.00002 $EXTRA >> "$D/gp2048b.log" 2>&1 || { tail -5 "$D/gp2048b.log"; exit 1; }
fi
tail -2 "$D/gp2048b.log" | head -1
python3 prune.py "$D/gp2048b.bin" "$T" "$D/gp$KEEP.bin" --keep $KEEP
KP=$(bash "$HERE/build-kp.sh" "$WORK" "$D/gp$KEEP.bin" | tail -1)
python3 progress.py --check "$D/gp$KEEP.bin" "$T" --kptool "$KP"
gzip -dc "$SHOGI/nnue-s1280.bin.gz" > "$WORK/site-s1280.bin"
echo "== the site's net (buckets by pieces in hand)"
bash "$HERE/match-kp.sh" "$WORK/site-s1280.bin" $NODES $GAMES $PROCS
echo "== gp$KEEP (buckets by progress)"
bash "$HERE/match-kp.sh" "$D/gp$KEEP.bin" $NODES $GAMES $PROCS
