#!/bin/sh
# PETTANTAN! (NEOGEO) — build the cartridge. Needs gcc-m68k-linux-gnu, sdcc, python3, node (apt).
#   sh neogeo/mochi/build.sh        -> neogeo/mochi/pettantan.neo
set -e
cd "$(dirname "$0")"
CC=m68k-linux-gnu-gcc
B=build; mkdir -p $B
CFLAGS="-m68000 -mstrict-align -fno-store-merging -fdisable-rtl-combine -O2 -fomit-frame-pointer -ffreestanding -fno-builtin -nostdlib -Wall -Wno-unused-function -Wno-misleading-indentation -fno-pic -fno-asynchronous-unwind-tables -Isrc -Idata -I$B/md"
for v in HTREC STAGETEST NODIE TESTPLAN_ON HELLO SONGTEST SFXTEST PERF SONGHURRY AMBTEST NOBOOT; do eval "x=\${$v}"; [ -n "$x" ] && CFLAGS="$CFLAGS -D$v=$x"; done
# the sound: the songs, effects and samples (tools/ngmusic.js), the Z80 driver (sdcc) -> M1: the driver and its fixed
# data in 0x0000-0x7FFF, the songs in 16 KB banks from 0x8000
node tools/ngmusic.js
node tools/howto.js
sdasz80 -o $B/crt0.rel z80/crt0.s
ZF=; [ -n "$SOLO" ] && ZF="-DSOLO=$SOLO"; [ -n "$SNDPROF" ] && ZF="$ZF -DSNDPROF=1"
sdcc -mz80 -c --opt-code-speed --max-allocs-per-node ${ZALLOC:-3000} $ZOPT $ZF -I$B z80/snd.c -o $B/zsnd.rel
sdcc -mz80 -c -I$B $B/zdata.c -o $B/zdata.rel
sdcc -mz80 --no-std-crt0 --code-loc 0x0200 --data-loc 0xF910 $B/crt0.rel $B/zsnd.rel $B/zdata.rel -o $B/drv.ihx
python3 - "$B" <<'PY'
import sys; B = sys.argv[1]
m = bytearray(b'\xff' * 0x8000)
for ln in open(B + '/drv.ihx'):
    n, a, t = int(ln[1:3], 16), int(ln[3:7], 16), int(ln[7:9], 16)
    if t == 0:
        if a + n > 0x8000: sys.exit('Z80 driver past 0x8000')
        m[a:a + n] = bytes.fromhex(ln[9:9 + 2 * n])
m += open(B + '/songs.bin', 'rb').read()
m += b'\xff' * (0x20000 - len(m))
open(B + '/m1.bin', 'wb').write(m)
PY
OBJS="$B/lib68k.o $B/spra.o"
# the start-up and the link: ours (neogeo/common: the vectors, the header, USER, the V-blank; cart.ld)
$CC -m68000 -x assembler-with-cpp -DNG_NGH=0x0451 '-DNG_NAME="PETTANTAN!      "' -c ../common/crt0.S -o $B/crt0.o
$CC -m68000 -c src/spra.s -o $B/spra.o
$CC -m68000 -c src/lib68k.s -o $B/lib68k.o
# the game itself is the Mega Drive version's (megadrive/mochi): copied beside each other so that its "..." includes
# find this version's headers (md.h, spr.h, gfx.h ...) rather than the Mega Drive's
MD=../../megadrive/mochi; mkdir -p $B/md
for f in src/game.c src/game.h src/phys.c src/phys.h data/stages.c data/stages.h data/leaves.c data/leaves.h; do cp $MD/$f $B/md/; done
SRCS=${SRCS:-$(ls src/*.c data/*.c $B/md/*.c 2>/dev/null)}
for c in $SRCS; do o=$B/$(basename $c .c).o; $CC $CFLAGS -iquote src -iquote data -c $c -o $o; OBJS="$OBJS $o"; done
$CC -m68000 -nostdlib -T ../common/cart.ld $B/crt0.o $OBJS \
  -o $B/rom.elf -Wl,-Map=$B/rom.map -Wl,--build-id=none -Wl,-z,noexecstack
m68k-linux-gnu-objcopy -O binary -S -R .comment $B/rom.elf $B/p.bin
python3 tools/neo.py ${OUT:-pettantan.neo} $B/p.bin ${SROM:-$B/s.bin} $B/m1.bin ${VROM:-$B/v.bin} ${CROM:-$B/c.bin} --name 'PETTANTAN!' --manu 'CALMDUST' --ngh 0x0451
# the touch lever's mark (game.c touch_near) → arcade/retro/games.js nearRam (the site's build only)
if [ -z "$OUT" ]; then node ../../tools/retro-near.js pettantan-ng "$(m68k-linux-gnu-nm $B/rom.elf | awk '$3=="touch_near"{print $1}')" 100000; fi
