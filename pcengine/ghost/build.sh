#!/bin/sh
# GHOST TRAIN (PC Engine): build the HuCARD image ghosttrain.pce.  sh pcengine/ghost/build.sh [first stage]
# (the worlds' art comes first: tools/art.sh, which runs the browser version in Chromium)
set -e
cd "$(dirname "$0")"
CC=${LLVM_MOS:-/opt/llvm-mos}/bin/mos-pce-clang
CB=35                                  # code banks: 3 fixed (0xA000-0xFFFF) + 32 overlays (0x8000)
mkdir -p build
node tools/level.js > /dev/null
node tools/trackbin.js > /dev/null
python3 tools/tables.py
node tools/defs.js
node tools/font.js > /dev/null
node tools/dump-amb.js > /dev/null    # (what moves in the backdrops: build/art/amb.json, amb.h)
[ -f build/art/shots.json ] || node tools/dump-shots.js   # (the hazards: drawn by the browser version, needs Chromium)
grep -qs glyphs build/art/card.json || node tools/dump-card.js   # (the clear screen's sign, conductor, stamp, the stage card's letters: the same)
[ -f build/art/boss.json ] || node tools/dump-boss.js     # (the bosses: the same)
python3 tools/sprites.py > /dev/null
python3 tools/sign.py > /dev/null
python3 tools/cardsign.py > /dev/null
python3 tools/cleartab.py > /dev/null
[ build/scenes.bin -nt tools/scenes.js ] || node tools/scenes.js   # (CONTINUE? and GAME OVER: from build/scene/*.bin, tools/extract-scenes.js)
node tools/music.js                      # (the music and effects: build/music.bin, sndtab.s)
python3 tools/moon.py > /dev/null          # (the skies' moons: sprites, build/moon.bin)
node tools/moonpack.js > /dev/null         # (its blocks packed)
python3 tools/boss.py > /dev/null          # (the bosses' blocks: build/boss_<k>.bin, into their stages' pages)
python3 tools/clocktab.py                  # (KING CUCKOO's pendulum tables: build/clocktab.h)
[ -f build/front/title.bin ] || node tools/extract-front.js   # (the title: drawn by the browser version, needs Chromium)
[ build/front.bin -nt tools/front.js ] && [ build/front.bin -nt tools/scenes.js ] && [ build/front.bin -nt build/front/title.bin ] || node tools/front.js
node tools/wheel.js > /dev/null         # (the ferris wheel the ROM draws: build/wheel.bin)
[ -f build/story/park.bin ] || node tools/extract-story.js   # (the opening: drawn by the browser version, needs Chromium)
[ build/story.bin -nt tools/story.js ] && [ build/story.bin -nt build/story/park.bin ] && [ build/story.bin -nt build/story/pics.bin ] && [ build/story.bin -nt tools/wheel.js ] && [ build/story.bin -nt tools/scenes.js ] || node tools/story.js
[ build/end.bin -nt tools/theend.js ] && [ build/end.bin -nt build/story/theend.bin ] && [ build/end.bin -nt tools/story.js ] && [ build/end.bin -nt tools/scenes.js ] && [ build/end.bin -nt tools/wheel.js ] || node tools/theend.js > /dev/null   # (EASY's THE END: build/end.bin, end.h, end.inc)
[ -f build/front/select.bin ] || node tools/extract-select.js   # (the mode select: the same)
[ build/select.bin -nt tools/select.js ] && [ build/select.bin -nt build/front/select.bin ] && [ build/select.bin -nt tools/scenes.js ] || node tools/select.js
[ -f build/map/cap.bin ] || node tools/extract-map.js   # (the manor map: the same)
[ build/map.bin -nt tools/map.js ] && [ build/map.bin -nt build/map/cap.bin ] || node tools/map.js
PC=5                                   # (code in the card's page 0: the linker's banks 64 .., the front screens')
python3 tools/packall.py $CB @spat=build/spr.pat.bin spal=build/spr.pal.bin @sign=build/sign.bin @music=build/music.bin @moon=build/moon.bin @conf=build/conf.bin wheel=build/wheel.bin page3=build/scenes.bin front=build/front.bin pcode=$PC blob:sel=build/select.bin blob:op=build/story.bin blob:wst=build/wheels.bin spill:map=build/map.bin spill:end=build/end.bin spill:cardq=build/cardq.bin
$CC -Os -g -mlto-zp=0 $CFLAGS -DSTAGE0=${1:-0} ${1:+-DSTAGE_TEST} -o build/code.pce src/main.c src/moon.c src/amb.c src/amb2.c src/tut.c src/tut2.c src/tut3.c src/tuta.s src/boss.c src/bossv.c src/ring.c src/ringb.c src/clock.c src/storm.c src/stormv.c src/stormr.c src/manor.c src/manorv.c src/manorb.c src/flash.c src/dark.c src/front.c src/fronta.s src/front2.c src/fronta2.s src/front3.c src/select.c src/select2.c src/selecta.s src/select3.c src/select4.c src/story.c src/storya.s src/end.c src/ende.s src/endc.s src/endd.s src/end3.c src/end4.c src/enda.s src/wheel.c src/wheela.s src/map.c src/map2.c src/map3.c src/scene.c src/scene2.c src/scenea.s src/scenea2.s src/flasha.s src/desc.c src/bg.c src/phys.c src/cart.c src/spr.c src/play.c src/ghost.c src/ghost2.c src/spawn.c src/shots.c src/pred.c src/svc.c src/svc8.c src/view.c src/view2.c src/clear.c src/ticket.c src/rec.c src/rec2.c src/entry.c src/entry2.c src/entry3.c src/entry4.c src/tkitems.c src/signvram.c src/tkasm.s src/dima.s src/hud.c src/beam.c src/beam2.c src/beam2a.s src/cone.c src/outline.s src/fill.s src/conea.s src/cone12.s src/card.c src/card2.c src/card3.c src/card4.c src/card5.c src/card6.c src/card7.c src/card8.c src/card9.c src/cardA.c src/cardB.c src/cardC.c src/cardD.c src/cardE.c src/tkrev.c src/debug.c src/debug2.c src/debug3.c src/debug4.c src/bossh.c src/math.c src/snd.c src/sndrv.s build/sndtab.s src/irq.s src/fast.s src/draw.s src/cells.s src/mul.s src/hudg.s src/spra.s src/beamr.s src/fxa.s
python3 tools/rom.py build/code.pce ghosttrain.pce $CB $PC
# the soft stack grows down from $4000 over nothing: the RAM's variables (with the static stack, .noinit) must end
# 112 bytes below it (the deepest seen: about 70, a boss's balls in a far() in a far() with an interrupt on top)
HS=$(/opt/llvm-mos/bin/llvm-nm build/code.pce.elf | awk '$3=="__heap_start"{print $1}')
if [ -z "$NORAMCHECK" ] && [ $((0x$HS & 0xFFFF)) -gt $((0x4000 - 112)) ]; then echo "error: RAM too full for the soft stack (variables end at \$$(printf %X $((0x$HS & 0xFFFF))), over \$3F90)"; exit 1; fi
# THE END's slots (src/enda.s) are the game's fx, pops .. sh, which must follow one another
python3 - <<'PY'
import subprocess
s = {l.split()[3]: (int(l.split()[0], 16), int(l.split()[1], 16)) for l in subprocess.run(['/opt/llvm-mos/bin/llvm-nm', '-S', 'build/code.pce.elf'], capture_output=True, text=True).stdout.splitlines() if len(l.split()) == 4}
names = ['fx', 'pops', 'gh', 'cp_y', 'gp_y', 'sh']
for a, b in zip(names, names[1:]):
    if s[a][0] + s[a][1] != s[b][0]: raise SystemExit('error: THE END\'s slots: %s does not follow %s (src/enda.s)' % (b, a))
if s['sh'][0] + s['sh'][1] - s['fx'][0] < 1536: raise SystemExit('error: THE END\'s slots: fx .. sh under 1536 bytes')
PY
# llvm-mos: an array it puts in the zero page can come out as "abs,x/y $00xx" (the I/O page on the PC Engine, whose zero
# page is at $2000): refuse such code (mark the array NOZP, src/hw.h)
# (the sound driver's tables, data in its code bank, are skipped)
# (and THE END's tables in its code, endd.s RW0 .. COREM)
T0=$(/opt/llvm-mos/bin/llvm-nm build/code.pce.elf | awk '$3=="snd_tab"{print $1}'); T1=$(/opt/llvm-mos/bin/llvm-nm build/code.pce.elf | awk '$3=="snd_tab_end"{print $1}')
D0=$(/opt/llvm-mos/bin/llvm-nm build/code.pce.elf | awk '$3=="RW0"{print $1; exit}'); D1=$(/opt/llvm-mos/bin/llvm-nm build/code.pce.elf | awk '$3=="COREM"{print $1; exit}')
if /opt/llvm-mos/bin/llvm-objdump -d build/code.pce.elf | grep -E ": [0-9a-f]{2} [0-9a-f]{2} 00[[:space:]]+[a-z]+[[:space:]]+.[0-9a-f]{1,2},[xy]" | awk -v a=$((0x$T0)) -v b=$((0x$T1)) -v c=$((0x${D0:-0})) -v d=$((0x${D1:-0})) '{ split($1, p, ":"); v = 0; h = p[1]; for (i = 1; i <= length(h); i++) v = v * 16 + index("0123456789abcdef", substr(h, i, 1)) - 1; if ((v < a || v >= b) && (v < c || v >= d)) { print; n++ } } END { exit !n }'; then
  echo "error: zero-page array accessed as abs,x/y at \$00xx (mark it NOZP)"; exit 1
fi
