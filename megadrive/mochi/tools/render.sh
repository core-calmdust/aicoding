#!/bin/sh
# PETTANTAN! (Mega Drive): one song from the ROM's own sound driver to a WAV (mednafen, real time).
#   sh tools/render.sh <song number (tools/music.js SONGS)> <seconds> <out.wav> [SOLO channel]
set -e
cd "$(dirname "$0")/.."
N=$1; S=$2; W=$3; T=/tmp/mdt/r_$N_$$
mkdir -p /tmp/mdt
OUT=$T.bin SONGTEST=$N SOLO=$4 sh build.sh > /dev/null 2>&1
sh tools/run-emu.sh $T.bin $((S + 2)) $T.mov
ffmpeg -loglevel error -y -i $T.mov -vn -ac 2 -ar 44100 $W
rm -f $T.bin $T.mov
