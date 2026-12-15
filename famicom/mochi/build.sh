#!/bin/sh
# PETTANTAN! (Famicom): build the ROM → famicom/mochi/pettantan.nes
set -e
cd "$(dirname "$0")"
mkdir -p build src/gen
node tools/build-stages.js >/dev/null
node tools/build-tables.js
node tools/build-music.js
node tools/bootlogo.js
node tools/between.js
python3 tools/build-chr.py >/dev/null
ca65 -I src -o build/mochi.o src/mochi.s -g
ld65 -C src/mochi.cfg -o pettantan.nes build/mochi.o -Ln build/labels.txt -m build/map.txt
echo "pettantan.nes $(wc -c < pettantan.nes) bytes"
# the touch lever's mark (player.s tnear) → arcade/retro/games.js nearRam
node ../../tools/retro-near.js pettantan-fc "$(awk '$3==".tnear"{print $2}' build/labels.txt)" 0
