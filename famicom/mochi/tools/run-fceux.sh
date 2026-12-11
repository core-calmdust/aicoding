#!/bin/sh
# run the ROM in FCEUX headless (Xvfb) with a plan file: tools/run-fceux.sh plan.txt [rom]
# WAV=out.wav records the sound (SDL's dummy audio driver, so no sound device is needed)
ROM=${2:-$(dirname "$0")/../pettantan.nes}
pgrep -x Xvfb >/dev/null || (Xvfb :99 -screen 0 800x600x24 >/dev/null 2>&1 &)
sleep 0.3
if [ -n "$WAV" ]; then SND="--sound 1 --soundrate 44100 --soundq 2 --soundrecord $WAV"; export SDL_AUDIODRIVER=dummy; else SND="--sound 0"; fi
PLAN=$(readlink -f "$1") DISPLAY=:99 timeout ${TMO:-120} /usr/games/fceux $SND --loadlua "$(dirname "$0")/lua/shots.lua" "$ROM" >/tmp/fceux.log 2>&1
