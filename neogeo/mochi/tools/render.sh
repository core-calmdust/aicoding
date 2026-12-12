#!/bin/sh
# PETTANTAN! (NEOGEO): one song from the cartridge's own sound driver to a WAV (the site's core under node).
#   sh tools/render.sh <song number (megadrive/mochi/tools/music.js SONGS)> <seconds> <out.wav> [SOLO channel 0-9]
set -e
cd "$(dirname "$0")/.."
T=/tmp/ngr_$$.neo
OUT=$T SONGTEST=$1 SOLO=$4 sh build.sh > /dev/null 2>&1
node tools/run.js $T $(( $2 * 60 + 60 )) --wav $3.full.wav > /dev/null
ffmpeg -loglevel error -y -ss 1 -i $3.full.wav -ar 48000 $3 && rm -f $3.full.wav $T
