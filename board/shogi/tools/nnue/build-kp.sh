#!/bin/bash
# Native builds for the HalfKP-style kit (tools/nnue/TRAIN.md), into the folder <out>:
#   prep, trainkp                 data and training
#   usimatch                      the site's engine with the current net (tools/match), the opponent in matches
#   kptool-<KB>-<H>               the engine built with -DNUE_KB=<KB> -DNUE_H=<H> for a HalfKP net (evalpos, walk, bench, USI)
#   bash build-kp.sh <out> [net]  (the net's header gives KB and H; else KB / H from the environment, default 9 / 512)
#   prints the kptool path last.
# Optional: WASM=1 also builds <out>/engine_kp.wasm (SIMD, the same flags as engine_simd512.wasm + NUE_KB), to see its size.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); SHOGI=$(cd "$HERE/../.." && pwd)
OUT=${1:?usage: build-kp.sh <out folder> [net]}; mkdir -p "$OUT"
KB=${KB:-9}; H=${H:-512}
if [ -n "$2" ] && [ -f "$2" ]; then
  MAGIC=$(od -An -t x4 -N 4 "$2" | tr -d ' ')
  if [ "$MAGIC" = 4b45554e ] || [ "$MAGIC" = 4f45554e ] || [ "$MAGIC" = 4d45554e ] || [ "$MAGIC" = 5345554e ]; then H=$(od -An -t d4 -j 4 -N 4 "$2" | tr -d ' '); KB=$(od -An -t d4 -j 12 -N 4 "$2" | tr -d ' '); fi
  # NUEM: an MLP beside the linear output (trainkp --l1): its sizes go into the build
  if [ "$MAGIC" = 4d45554e ]; then L1=$(od -An -t d4 -j 16 -N 4 "$2" | tr -d ' '); L2=$(od -An -t d4 -j 20 -N 4 "$2" | tr -d ' '); MI=$(od -An -t d4 -j 24 -N 4 "$2" | tr -d ' '); MLP="-DNUE_L1=$L1 -DNUE_L2=$L2 -DNUE_MI=$MI"; MTAG="-m$MI-$L1-$L2"; fi
  # NUES: the same with 8 output buckets and an MLP per bucket
  if [ "$MAGIC" = 5345554e ]; then L1=$(od -An -t d4 -j 16 -N 4 "$2" | tr -d ' '); L2=$(od -An -t d4 -j 20 -N 4 "$2" | tr -d ' '); MI=$(od -An -t d4 -j 24 -N 4 "$2" | tr -d ' '); MLP="-DNUE_MB=8 -DNUE_L1=$L1 -DNUE_L2=$L2 -DNUE_MI=$MI"; MTAG="-s$MI-$L1-$L2"; fi
  # NUEP: gtrain.py --form pair (engine.c nuePairEval)
  if [ "$MAGIC" = 5045554e ]; then H=$(od -An -t d4 -j 4 -N 4 "$2" | tr -d ' '); KB=1; MLP="-DNUE_PAIR -DNUE_P1=$(od -An -t d4 -j 16 -N 4 "$2" | tr -d ' ') -DNUE_P2=$(od -An -t d4 -j 20 -N 4 "$2" | tr -d ' ')"; MTAG="-pair"; fi
  # NUEX (2026-12-18): NUEP + the bucket mode (1: by both kings' ranks, 16 buckets), the head (1: dense) and the threats (mode, width) in the header
  if [ "$MAGIC" = 5845554e ]; then
    H=$(od -An -t d4 -j 4 -N 4 "$2" | tr -d ' '); KB=1; NB=$(od -An -t d4 -j 28 -N 4 "$2" | tr -d ' ')
    MLP="-DNUE_PAIR -DNUE_P1=$(od -An -t d4 -j 16 -N 4 "$2" | tr -d ' ') -DNUE_P2=$(od -An -t d4 -j 20 -N 4 "$2" | tr -d ' ') -DNUE_NB=$NB"; MTAG="-pair"
    [ "$(od -An -t d4 -j 32 -N 4 "$2" | tr -d ' ')" = 1 ] && { MLP="$MLP -DNUE_PKING"; MTAG="$MTAG-k"; }
    [ "$(od -An -t d4 -j 36 -N 4 "$2" | tr -d ' ')" = 1 ] && { MLP="$MLP -DNUE_PDENSE"; MTAG="$MTAG-d"; }
    TM=$(od -An -t d4 -j 40 -N 4 "$2" | tr -d ' '); TW=$(od -An -t d4 -j 44 -N 4 "$2" | tr -d ' ')
    [ "$TM" -gt 0 ] && { MLP="$MLP -DNUE_THREAT=$TM -DNUE_T=$TW"; MTAG="$MTAG-t$TM-$TW"; }
    MTAG="$MTAG$(od -An -t d4 -j 16 -N 4 "$2" | tr -d ' ')-$(od -An -t d4 -j 20 -N 4 "$2" | tr -d ' ')"
  fi
fi
CUR_H=$(gzip -dc "$SHOGI/nnue.bin.gz" | od -An -t d4 -j 4 -N 4 | tr -d ' ')
cc -O3 -w -o "$OUT/prep" "$HERE/prep.c"
cc -O3 -w -o "$OUT/trainkp" "$HERE/trainkp.c" -lpthread -lm
cc -O3 -DNATIVE -DNUE_H=$CUR_H ${COARSE:+-DNODE_COARSE} -w -o "$OUT/usimatch" "$SHOGI/tools/match/usimatch.c"
cc -O3 -DNATIVE -DNUE_KB=$KB -DNUE_H=$H $MLP -w -o "$OUT/kptool-$KB-$H$MTAG" "$HERE/kptool.c"
if [ -n "$WASM" ]; then
  clang --target=wasm32 -O3 -nostdlib -fno-builtin -w -Wl,--no-entry -Wl,--export-dynamic -msimd128 -DNUE_KB=$KB -DNUE_H=$H -o "$OUT/engine_kp.wasm" "$SHOGI/engine.c"
fi
echo "$OUT/kptool-$KB-$H$MTAG"
