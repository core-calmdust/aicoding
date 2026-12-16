#!/bin/sh
# Run the ROM headless under a plan (see lakerun.c):  sh tools/run.sh plan.txt [rom]
# The runner is LakeSnes (MIT, the same core as the site's player, arcade/retro/sfc/README.md) with no window. Fetch it
# once into $LAKE (default /tmp/lakesnes):  git clone https://github.com/dinkc64/LakeSnes /tmp/lakesnes
# and check out the commit named in arcade/retro/sfc/README.md.
set -e
D=$(cd "$(dirname "$0")" && pwd); L=${LAKE:-/tmp/lakesnes}
if [ ! -x $L/lakerun ] || [ $D/lakerun.c -nt $L/lakerun ]; then
  cc -O2 -w -I$L/snes -I$D -o $L/lakerun $D/lakerun.c $(ls $L/snes/*.c) -lm
fi
exec $L/lakerun ${2:-$D/../ghosttrain.sfc} "$1"
