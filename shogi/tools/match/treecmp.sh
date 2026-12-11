#!/bin/bash
# Where do our search tree and YaneuraOu's part? Both search the same position to the same depth from scratch, with the
# same evaluation (the site's net; YaneuraOu through yo-ours.patch, kept outside this repository: $WORK/yo-ours.patch or YOPATCH), and write one line a node:
#   S <ply> <depth> <alpha> <beta> <the move that led here> [ex]     a search node (ex: with a move excluded)
#   Q <ply> <alpha> <beta> <move>                                     a quiescence node
# The two traces are put side by side from the first line that differs.
#   bash tools/match/treecmp.sh <position number (opening 1..100)> <depth> [lines to show (40)]
# PARAMS: our search's parameters. Default: search v9 with YaneuraOu's numbers (spsa.py Y2). Search v10 (a re-implementation of
# YaneuraOu's search, for measuring only: kept out of this repository, 2026-12-11) is the default when its files are in
# place (shogi/search10.h): "200=1,201=1,0=0", equal moves in a common order
# and the histories' tables indexed by common keys — YaneuraOu gets the same (OURCANON, in the patch) — and no mate in one
# in either (OURNOM1; the two mate-in-one routines find different mates, the only difference left). With these the two
# trees are the same line for line: all 100 openings at depth 10 and the 34 middle and endgame positions of
# treecmp-mid.txt at depth 9 (2026-12-11; a search of ours that finds a mate stops at that depth, so its trace is the shorter one).
# POS=<file of move lists> (default openings.txt; treecmp-mid.txt = positions from the middle and the end of games).
# PARAMS="$(sed -n 's/^Y2 = "\([^"]*\)".*/\1/p' tools/match/spsa.py)" = search v9 with YaneuraOu's numbers (parts after 3 plies).
# NET (default nnue-s1280.bin.gz). WORK (default ~/shogi-yo-ours).
# The first run builds YaneuraOu (as yo-ours.sh; rebuilt by itself when the patch in $WORK is older than 2026-12-11's, with the trace, the common order and OURNOM1).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); SHOGI=$(cd "$HERE/../.." && pwd); WORK=${WORK:-$HOME/shogi-yo-ours}; mkdir -p "$WORK"
K=${1:?usage: treecmp.sh <opening number> <depth> [lines]}; D=${2:?depth}; SHOW=${3:-40}
REV=b3055ce46448da507af74c5d982c817ee991106c
if [ ! -x "$WORK/yo-ours" ] || ! grep -q OUR_NOM1 "$WORK/src/source/engine/yaneuraou-engine/yaneuraou-search.cpp" 2>/dev/null; then
  [ -d "$WORK/src" ] || git clone -q https://github.com/yaneurao/YaneuraOu "$WORK/src"
  git -C "$WORK/src" checkout -q $REV && git -C "$WORK/src" checkout -q -- . && { [ -e "${YOPATCH:-$WORK/yo-ours.patch}" ] || { echo "the patch for YaneuraOu is not in this repository (it holds lines of a GPL program): put it at $WORK/yo-ours.patch or set YOPATCH"; exit 1; }; } && git -C "$WORK/src" apply "${YOPATCH:-$WORK/yo-ours.patch}"
  CPU=AVX2; [ "$(uname -m)" = arm64 ] && CPU=APPLEM1
  make -C "$WORK/src/source" -j"$(getconf _NPROCESSORS_ONLN)" TARGET_CPU=$CPU YANEURAOU_EDITION=YANEURAOU_ENGINE_MATERIAL MATERIAL_LEVEL=100 COMPILER=clang++ normal > "$WORK/build.log" 2>&1 || { tail -20 "$WORK/build.log"; exit 1; }
  cp "$WORK/src/source/YaneuraOu-by-gcc" "$WORK/yo-ours"; touch "$WORK/.patch2"
fi
NET=${NET:-$SHOGI/nnue-s1280.bin.gz}; gzip -dc "$NET" > "$WORK/site.bin" 2>/dev/null || cp "$NET" "$WORK/site.bin"
m=$(od -An -t x4 -N 4 "$WORK/site.bin" | tr -d ' '); h=$(od -An -t d4 -j 4 -N 4 "$WORK/site.bin" | tr -d ' '); NF="-DNUE_H=$h"
[ "$m" = 5345554e ] && NF="$NF -DNUE_KB=1 -DNUE_MB=8 -DNUE_L1=$(od -An -t d4 -j 16 -N 4 "$WORK/site.bin" | tr -d ' ') -DNUE_L2=$(od -An -t d4 -j 20 -N 4 "$WORK/site.bin" | tr -d ' ') -DNUE_MI=$(od -An -t d4 -j 24 -N 4 "$WORK/site.bin" | tr -d ' ')"
( cd "$HERE" && cc -O2 -DNATIVE -DSEARCH_TRACE $NF -w -o "$WORK/treecmp" treecmp.c )
[ -e "$SHOGI/search10.h" ] && DEF=200=1,201=1,0=0 || DEF=$(sed -n 's/^Y2 = "\([^"]*\)".*/\1/p' "$HERE/spsa.py")   # (search v10 is not in the repository: see the header)
PARAMS=${PARAMS:-$DEF}; POS=${POS:-$HERE/openings.txt}; [ -e "$POS" ] || POS="$HERE/$POS"
OP=$(sed -n "${K}p" "$POS"); [ -n "$OP" ] || { echo "no position $K"; exit 1; }
cd "$WORK"
echo "ours:      $(OPENINGS="$POS" OURTRACE=1 KPPARAMS="$PARAMS" ./treecmp site.bin "$D" $((K - 1)) 2> tr-ours.txt)"
echo "YaneuraOu: $( (printf 'usi\nsetoption name BookFile value no_book\nsetoption name Threads value 1\nsetoption name USI_Hash value 256\nisready\nusinewgame\nposition startpos moves %s\ngo depth %s\n' "$OP" "$D"; while ! grep -q bestmove yo-out.txt 2>/dev/null; do sleep 0.2; done; echo quit) | OURCANON=1 OURNOM1=1 OURTRACE=1 OURNET="$WORK/site.bin" ./yo-ours 2> tr-yo-all.txt | tee yo-out.txt | grep "info depth" | tail -1 | sed 's/ pv .*//')"
rm -f yo-out.txt
# the root's own lines are left out (search v9 has none: its root is a loop of its own)
grep -v "^S 0 " tr-yo-all.txt > tr-yo.txt; grep -v "^S 0 " tr-ours.txt > tr-ours2.txt; mv tr-ours2.txt tr-ours.txt
echo "nodes traced: ours $(wc -l < tr-ours.txt), YaneuraOu $(wc -l < tr-yo.txt)   (all iterations; $WORK/tr-ours.txt, tr-yo.txt)"
python3 - "$SHOW" <<'PY'
import sys
a = open('tr-ours.txt').read().split('\n'); b = open('tr-yo.txt').read().split('\n'); n = int(sys.argv[1])
i = 0
while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
if i >= max(len(a), len(b)) - 1: print(f'the two trees are the same: all {i} lines'); sys.exit()
print(f'the same for the first {i} lines; from there (ours | YaneuraOu):')
for k in range(max(0, i - 3), i + n):
    x = a[k] if k < len(a) else ''; y = b[k] if k < len(b) else ''
    print(f'{k:6d} {"  " if x == y else "!="} {x:34s} | {y}')
PY
