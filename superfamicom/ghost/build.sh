#!/bin/sh
# GHOST TRAIN (Super Famicom) — build the ROM. Needs cc65 (ca65/ld65, apt) and node.
#   sh superfamicom/ghost/build.sh   -> superfamicom/ghost/ghosttrain.sfc
set -e
cd "$(dirname "$0")"
B=build; mkdir -p $B
[ -f $B/data.bin ] || node tools/pack.js
node tools/pause.js
OBJS=
for s in main header; do ca65 -g --cpu 65816 -I src -I $B --bin-include-dir $B $DEFS -o $B/$s.o src/$s.s; OBJS="$OBJS $B/$s.o"; done
ld65 -C src/rom.cfg -o $B/code.bin -m $B/map.txt -Ln $B/labels.txt $OBJS
node tools/romcat.js $B/code.bin $B/data.bin ghosttrain.sfc
