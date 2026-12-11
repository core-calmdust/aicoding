#!/bin/bash
# Where do our search tree and YaneuraOu's part? Both search the same position to the same depth from scratch, with the
# same evaluation (the site's net; YaneuraOu through tools/match/yo-ours.patch), and write one line a node:
#   S <ply> <depth> <alpha> <beta> <the move that led here> [ex]     a search node (ex: with a move excluded)
#   Q <ply> <alpha> <beta> <move>                                     a quiescence node
# The two traces are put side by side from the first line that differs.
#   bash tools/match/treecmp.sh <opening number, 1..100> <depth> [lines to show (40)]
# PARAMS: our search's parameters (default: the preset Y2 of tools/match/spsa.py = YaneuraOu's numbers and switches, so that
# what differs is what the switches do not cover). NET (default nnue-s1280.bin.gz). WORK (default ~/shogi-yo-ours).
# The first run builds YaneuraOu (as yo-ours.sh; needs the patch of 2026-12-11 with the trace: delete $WORK/yo-ours to rebuild).
set -e
HERE=$(cd "$(dirname "$0")" && pwd); SHOGI=$(cd "$HERE/../.." && pwd); WORK=${WORK:-$HOME/shogi-yo-ours}; mkdir -p "$WORK"
K=${1:?usage: treecmp.sh <opening number> <depth> [lines]}; D=${2:?depth}; SHOW=${3:-40}
REV=b3055ce46448da507af74c5d982c817ee991106c
if [ ! -x "$WORK/yo-ours" ] || ! grep -q OURTRACE "$WORK/src/source/engine/yaneuraou-engine/yaneuraou-search.cpp" 2>/dev/null; then
  [ -d "$WORK/src" ] || git clone -q https://github.com/yaneurao/YaneuraOu "$WORK/src"
  git -C "$WORK/src" checkout -q $REV && git -C "$WORK/src" checkout -q -- . && git -C "$WORK/src" apply "$HERE/yo-ours.patch"
  CPU=AVX2; [ "$(uname -m)" = arm64 ] && CPU=APPLEM1
  make -C "$WORK/src/source" -j"$(getconf _NPROCESSORS_ONLN)" TARGET_CPU=$CPU YANEURAOU_EDITION=YANEURAOU_ENGINE_MATERIAL MATERIAL_LEVEL=100 COMPILER=clang++ normal > "$WORK/build.log" 2>&1 || { tail -20 "$WORK/build.log"; exit 1; }
  cp "$WORK/src/source/YaneuraOu-by-gcc" "$WORK/yo-ours"; touch "$WORK/.patch2"
fi
NET=${NET:-$SHOGI/nnue-s1280.bin.gz}; gzip -dc "$NET" > "$WORK/site.bin" 2>/dev/null || cp "$NET" "$WORK/site.bin"
m=$(od -An -t x4 -N 4 "$WORK/site.bin" | tr -d ' '); h=$(od -An -t d4 -j 4 -N 4 "$WORK/site.bin" | tr -d ' '); NF="-DNUE_H=$h"
[ "$m" = 5345554e ] && NF="$NF -DNUE_KB=1 -DNUE_MB=8 -DNUE_L1=$(od -An -t d4 -j 16 -N 4 "$WORK/site.bin" | tr -d ' ') -DNUE_L2=$(od -An -t d4 -j 20 -N 4 "$WORK/site.bin" | tr -d ' ') -DNUE_MI=$(od -An -t d4 -j 24 -N 4 "$WORK/site.bin" | tr -d ' ')"
( cd "$HERE" && cc -O2 -DNATIVE -DSEARCH_TRACE $NF -w -o "$WORK/treecmp" treecmp.c )
PARAMS=${PARAMS:-$(sed -n 's/^Y2 = "\([^"]*\)".*/\1/p' "$HERE/spsa.py")}
OP=$(sed -n "${K}p" "$HERE/openings.txt"); [ -n "$OP" ] || { echo "no opening $K"; exit 1; }
cd "$WORK"
echo "ours:      $(OPENINGS="$HERE/openings.txt" OURTRACE=1 KPPARAMS="$PARAMS" ./treecmp site.bin "$D" $((K - 1)) 2> tr-ours.txt)"
echo "YaneuraOu: $( (printf 'usi\nsetoption name BookFile value no_book\nsetoption name Threads value 1\nsetoption name USI_Hash value 256\nisready\nusinewgame\nposition startpos moves %s\ngo depth %s\n' "$OP" "$D"; while ! grep -q bestmove yo-out.txt 2>/dev/null; do sleep 0.2; done; echo quit) | OURTRACE=1 OURNET="$WORK/site.bin" ./yo-ours 2> tr-yo-all.txt | tee yo-out.txt | grep "info depth" | tail -1 | sed 's/ pv .*//')"
rm -f yo-out.txt
# YaneuraOu's root is a search node at ply 0 (ours is a loop of its own): its lines are left out; and only the last
# iteration is compared (ours writes every iteration too: the last one starts at the last line that is a first root move)
grep -v "^S 0 " tr-yo-all.txt > tr-yo.txt
echo "nodes traced: ours $(wc -l < tr-ours.txt), YaneuraOu $(wc -l < tr-yo.txt)   (all iterations; $WORK/tr-ours.txt, tr-yo.txt)"
python3 - "$SHOW" <<'PY'
import sys
a = open('tr-ours.txt').read().split('\n'); b = open('tr-yo.txt').read().split('\n'); n = int(sys.argv[1])
i = 0
while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
print(f'the same for the first {i} lines; from there (ours | YaneuraOu):')
for k in range(max(0, i - 3), i + n):
    x = a[k] if k < len(a) else ''; y = b[k] if k < len(b) else ''
    print(f'{k:6d} {"  " if x == y else "!="} {x:34s} | {y}')
PY
