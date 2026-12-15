#!/bin/sh
# PETTANTAN! (Mega Drive / Genesis) — build the ROM. Needs gcc-m68k-linux-gnu (apt) and node.
#   sh megadrive/mochi/build.sh            -> megadrive/mochi/pettantan.bin
#   TEST=plan.txt sh build.sh              -> a test build that plays the inputs in plan.txt (tools/run-emu.sh)
set -e
cd "$(dirname "$0")"
CC=m68k-linux-gnu-gcc
mkdir -p build
CFLAGS="-m68000 -mstrict-align -fno-store-merging -fdisable-rtl-combine -O2 -fomit-frame-pointer -ffreestanding -fno-builtin -nostdlib -Wall -Wno-unused-function -fno-pic -fno-asynchronous-unwind-tables -Isrc -Idata"
if [ -n "$STAGETEST" ]; then CFLAGS="$CFLAGS -DSTAGETEST=$STAGETEST"; fi
if [ -n "$PARTEST" ]; then CFLAGS="$CFLAGS -DPARTEST"; fi
if [ -n "$PROF" ]; then CFLAGS="$CFLAGS -DPROF -g"; fi
if [ -n "$PROFTOP" ]; then CFLAGS="$CFLAGS -DPROFTOP"; fi
ASFLAGS=""
if [ -n "$PROFLATE" ]; then CFLAGS="$CFLAGS -DPROFLATE -DPROFLATE_BASE=$PROFLATE -DPROFLATE_SH=${PROFLATE_SH:-7}"; ASFLAGS="-Wa,--defsym,PROFLATE=1"; fi
if [ -n "$NODIE" ]; then CFLAGS="$CFLAGS -DNODIE"; fi
if [ -n "$FANTEST" ]; then CFLAGS="$CFLAGS -DFANTEST"; fi
if [ -n "$DROPTEST" ]; then CFLAGS="$CFLAGS -DDROPTEST"; fi
if [ -n "$DRVTIME" ]; then CFLAGS="$CFLAGS -DDRVTIME"; fi
if [ -n "$VBTEST" ]; then CFLAGS="$CFLAGS -DVBTEST"; fi
if [ -n "$SATHASH" ]; then CFLAGS="$CFLAGS -DSATHASH"; fi
if [ -n "$BTPROF" ]; then CFLAGS="$CFLAGS -DBTPROF"; fi
if [ -n "$SNDHASH" ]; then CFLAGS="$CFLAGS -DSNDHASH"; fi
if [ -n "$SNDBENCH" ]; then CFLAGS="$CFLAGS -DSNDBENCH"; fi
if [ -n "$SWOFF" ]; then CFLAGS="$CFLAGS -DSWOFF=1"; fi
if [ -n "$BENCH" ]; then CFLAGS="$CFLAGS -DBENCH"; fi
if [ -n "$SNDTEST" ]; then CFLAGS="$CFLAGS -DSNDTEST"; fi
if [ -n "$SOLO" ]; then CFLAGS="$CFLAGS -DSOLO=$SOLO"; fi
if [ -n "$BUSTEST" ]; then CFLAGS="$CFLAGS -DBUSTEST"; fi
if [ -n "$SNDPROF" ]; then CFLAGS="$CFLAGS -DSNDPROF"; fi
if [ -n "$STORYTEST" ]; then CFLAGS="$CFLAGS -DSTORYTEST"; fi
if [ -n "$JATEST" ]; then CFLAGS="$CFLAGS -DJATEST=$JATEST"; fi   # 1 = Japanese, 0 = English, whatever the save says
if [ -n "$SONGTEST" ]; then CFLAGS="$CFLAGS -DSONGTEST=$SONGTEST"; fi
if [ -n "$TEST" ]; then node tools/testplan.js "$TEST" > build/testplan.h; CFLAGS="$CFLAGS -DTESTPLAN=\"testplan.h\" -Ibuild"; fi
OBJS=""
for s in src/crt0.s src/lib68k.s src/spr68k.s src/sel68k.s; do o=build/$(basename $s .s).o; $CC -m68000 $ASFLAGS -c $s -o $o; OBJS="$OBJS $o"; done
for c in src/*.c data/*.c; do [ -f "$c" ] || continue; o=build/$(basename $c .c).o; $CC $CFLAGS -c $c -o $o; OBJS="$OBJS $o"; done
$CC -m68000 -nostdlib -T src/link.ld -o build/rom.elf $OBJS -Wl,-Map=build/rom.map -Wl,--build-id=none -Wl,-z,noexecstack
m68k-linux-gnu-objcopy -O binary build/rom.elf ${OUT:-pettantan.bin}
node tools/fixrom.js ${OUT:-pettantan.bin}
node -e "const m=require('fs').readFileSync('build/rom.map','utf8').match(/^\.text\s+0x([0-9a-f]+)\s+0x([0-9a-f]+)/m); console.log('free in front of the drum bank (0x1F8000): ' + ((0x1F8000 - parseInt(m[1], 16) - parseInt(m[2], 16)) / 1024).toFixed(1) + ' KB')"
# the touch lever's mark (game.c touch_near) → arcade/retro/games.js nearRam (the site's build only)
if [ -z "$OUT" ]; then node ../../tools/retro-near.js pettantan-md "$(m68k-linux-gnu-nm build/rom.elf | awk '$3=="touch_near"{print $1}')" ff0000; fi
