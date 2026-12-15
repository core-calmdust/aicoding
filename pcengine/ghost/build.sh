#!/bin/sh
# GHOST TRAIN (PC Engine): build the HuCARD image.  sh pcengine/ghost/build.sh [stage]
set -e
cd "$(dirname "$0")"
CC=${LLVM_MOS:-/opt/llvm-mos}/bin/mos-pce-clang
N=${1:-0}
mkdir -p build
python3 tools/pack.py 3 wpal=build/w$N.pal.bin wmap=build/w$N.map.bin wbands=build/w$N.bands.bin @track=build/t$N.bin @wtiles=build/w$N.tiles.bin
$CC -Os -g -o build/code.pce src/proto.c src/bg.c src/irq.s src/fast.s src/draw.s src/cells.s -Wa,--defsym,D_WTILES_BANK=$(grep -o 'D_WTILES_BANK [0-9]*' build/data.h | cut -d' ' -f2)
python3 tools/rom.py build/code.pce ghosttrain.pce 3
# llvm-mos: an array it puts in the zero page can come out as "abs,x/y $00xx" (the I/O page on the PC Engine, whose zero
# page is at $2000): refuse such code (mark the array NOZP, src/hw.h)
if /opt/llvm-mos/bin/llvm-objdump -d build/code.pce.elf | grep -E ": [0-9a-f]{2} [0-9a-f]{2} 00[[:space:]]+[a-z]+[[:space:]]+.[0-9a-f]{1,2},[xy]"; then
  echo "error: zero-page array accessed as abs,x/y at \$00xx (mark it NOZP)"; exit 1
fi
