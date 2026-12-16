#!/bin/sh
# GHOST TRAIN (NEOGEO) — build the cartridge. Needs gcc-m68k-linux-gnu, sdcc, python3, node (apt).
#   node tools/gtstages.js && node tools/ngart.js     (the courses and the art: data/*.c, build/c.bin, build/s.bin)
#   sh neogeo/ghost/build.sh                            -> neogeo/ghost/ghosttrain.neo
set -e
cd "$(dirname "$0")"
CC=m68k-linux-gnu-gcc
B=build; mkdir -p $B
CFLAGS="-m68000 -mstrict-align -fno-store-merging -fdisable-rtl-combine -O2 -fomit-frame-pointer -ffreestanding -fno-builtin -nostdlib -Wall -Wno-unused-function -Wno-misleading-indentation -fno-pic -fno-asynchronous-unwind-tables -Isrc -Idata -I$B"
for v in SONGTEST SFXTEST GOALTEST NOANIM NOLAY PROF PERF NOMEMO NOSND STAGETEST BOSSTEST AUTOJUMP AUTOAIM NODIE DEBUG HUDOFF CALIB MANORDOOR SCRTEST NOBOOT; do eval "x=\${$v}"; [ -n "$x" ] && CFLAGS="$CFLAGS -D$v=$x"; done
if [ -f tools/ngmusic.js ] && [ -z "$NOSND" ]; then
  node tools/ngmusic.js
  sdasz80 -o $B/crt0.rel z80/crt0.s
  ZF=; [ -n "$SOLO" ] && ZF="-DSOLO=$SOLO"
  sdcc -mz80 -c --opt-code-speed --max-allocs-per-node ${ZALLOC:-3000} $ZF -I$B z80/snd.c -o $B/zsnd.rel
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
else
  # no sound yet: a Z80 that waits forever (jr $), an empty V ROM
  python3 -c "import sys; open('$B/m1.bin','wb').write(bytes([0xF3,0x18,0xFE]) + b'\xff' * (0x20000 - 3)); open('$B/v.bin','wb').write(bytes(0x10000))"
  CFLAGS="$CFLAGS -DNOSND=1"
fi
OBJS="$B/lib68k.o $B/spra.o"
# the start-up and the link: ours (neogeo/common: the vectors, the header, USER, the V-blank; cart.ld)
$CC -m68000 -x assembler-with-cpp -DNG_NGH=0x0452 '-DNG_NAME="GHOST TRAIN     "' -c ../common/crt0.S -o $B/crt0.o
$CC -m68000 -c src/spra.s -o $B/spra.o
$CC -m68000 -c src/lib68k.s -o $B/lib68k.o
if [ -n "$PROF" ]; then $CC -m68000 -c src/prof.s -o $B/prof.o; OBJS="$OBJS $B/prof.o"; fi
SRCS=${SRCS:-$(ls src/*.c data/*.c)}
for c in $SRCS; do o=$B/$(basename $c .c).o; $CC $CFLAGS -iquote src -iquote data -c $c -o $o; OBJS="$OBJS $o"; done
# P ROM bank 1 (0x200000 when switched in, src/ngsys.c bank_set): the front screens' tables, linked on their own; the
# program sees their names through --just-symbols
$CC $CFLAGS -iquote src -iquote data -c data/bank1/scrfront.c -o $B/scrfront.o
printf 'SECTIONS { . = 0x200000; .rodata : { *(.rodata .rodata.* .data .data.*) } /DISCARD/ : { *(.comment) *(.note*) *(.text*) *(.bss*) } }\n' > $B/bank1.ld
$CC -m68000 -nostdlib -T $B/bank1.ld $B/scrfront.o -o $B/bank1.elf
m68k-linux-gnu-objcopy -O binary -j .rodata $B/bank1.elf $B/bank1.bin
$CC -m68000 -nostdlib -Wl,--just-symbols=$B/bank1.elf -T ../common/cart.ld $B/crt0.o $OBJS \
  -o $B/rom.elf -Wl,-Map=$B/rom.map -Wl,--build-id=none -Wl,-z,noexecstack
m68k-linux-gnu-objcopy -O binary -S -R .comment $B/rom.elf $B/p.bin
# the program sees the second P ROM at 0x200000 (data/*__bank.c: the pictures' tables): P1 (1 MB) then P2
python3 - $B/p.bin $B/bank1.bin <<'PY'
import sys; f = sys.argv[1]; b = open(f, 'rb').read(); k = open(sys.argv[2], 'rb').read()
if len(b) > 0x200000: b = b[:0x100000] + b[0x200000:]
elif len(b) > 0x100000: sys.exit('P1 past 1 MB')
if len(b) > 0x200000: sys.exit('P2 bank 0 past 1 MB')
if len(k) > 0x100000: sys.exit('P2 bank 1 past 1 MB: %d' % len(k))
b = b + b'\xff' * (0x200000 - len(b)) + k + b'\xff' * (0x100000 - len(k))
print('P1+bank0 %d KB, bank 1 %d KB' % ((len(b) - 0x100000 - 0x100000 + 0x100000) >> 10, len(k) >> 10))
open(f, 'wb').write(b)
PY
python3 ../mochi/tools/neo.py ${OUT:-ghosttrain.neo} $B/p.bin $B/s.bin $B/m1.bin $B/v.bin $B/c.bin --name 'GHOST TRAIN' --manu 'CALMDUST' --ngh 0x0452
ls -l ${OUT:-ghosttrain.neo} $B/p.bin | awk '{print $5, $9}'
