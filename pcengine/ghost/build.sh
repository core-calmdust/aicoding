#!/bin/sh
# GHOST TRAIN (PC Engine): build the HuCARD image ghosttrain.pce.  sh pcengine/ghost/build.sh [first stage]
# (the worlds' art comes first: tools/art.sh, which runs the browser version in Chromium)
set -e
cd "$(dirname "$0")"
CC=${LLVM_MOS:-/opt/llvm-mos}/bin/mos-pce-clang
CB=18                                  # code banks: 3 fixed (0xA000-0xFFFF) + 15 overlays (0x8000)
mkdir -p build
node tools/level.js > /dev/null
node tools/trackbin.js > /dev/null
python3 tools/tables.py
node tools/defs.js
node tools/font.js > /dev/null
[ -f build/art/shots.json ] || node tools/dump-shots.js   # (the hazards: drawn by the browser version, needs Chromium)
[ -f build/art/card.json ] || node tools/dump-card.js     # (the clear screen's sign, conductor, stamp: the same)
python3 tools/sprites.py > /dev/null
python3 tools/sign.py > /dev/null
python3 tools/cleartab.py > /dev/null
python3 tools/packall.py $CB @spat=build/spr.pat.bin spal=build/spr.pal.bin @sign=build/sign.bin
$CC -Os -g -mlto-zp=0 $CFLAGS -DSTAGE0=${1:-0} -o build/code.pce src/main.c src/bg.c src/phys.c src/cart.c src/spr.c src/play.c src/ghost.c src/ghost2.c src/spawn.c src/shots.c src/pred.c src/svc.c src/svc8.c src/view.c src/view2.c src/clear.c src/ticket.c src/tkitems.c src/signvram.c src/tkasm.s src/dima.s src/hud.c src/beam.c src/beam2.c src/math.c src/snd.c src/irq.s src/fast.s src/draw.s src/cells.s src/mul.s src/hudg.s src/spra.s src/beamr.s
python3 tools/rom.py build/code.pce ghosttrain.pce $CB
# llvm-mos: an array it puts in the zero page can come out as "abs,x/y $00xx" (the I/O page on the PC Engine, whose zero
# page is at $2000): refuse such code (mark the array NOZP, src/hw.h)
if /opt/llvm-mos/bin/llvm-objdump -d build/code.pce.elf | grep -E ": [0-9a-f]{2} [0-9a-f]{2} 00[[:space:]]+[a-z]+[[:space:]]+.[0-9a-f]{1,2},[xy]"; then
  echo "error: zero-page array accessed as abs,x/y at \$00xx (mark it NOZP)"; exit 1
fi
