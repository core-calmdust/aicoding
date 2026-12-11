#!/bin/sh
# run the ROM in FCEUX headless (Xvfb) with a plan file: tools/run-fceux.sh plan.txt [rom]
ROM=${2:-$(dirname "$0")/../pettantan.nes}
pgrep -x Xvfb >/dev/null || (Xvfb :99 -screen 0 800x600x24 >/dev/null 2>&1 &)
sleep 0.3
PLAN=$(readlink -f "$1") DISPLAY=:99 timeout 120 /usr/games/fceux --sound 0 --loadlua "$(dirname "$0")/lua/shots.lua" "$ROM" >/tmp/fceux.log 2>&1
