#!/bin/sh
# PETTANTAN! (Mega Drive): run a ROM in mednafen under Xvfb for N seconds and record video+audio (QuickTime),
# then pull frames out with ffmpeg.   sh tools/run-emu.sh rom.bin seconds out.mov
export PATH=$PATH:/usr/games
ROM=$1; SECS=${2:-5}; OUT=${3:-/tmp/mdt/out.mov}
mkdir -p /tmp/mdt
pgrep -f "Xvfb :55" >/dev/null || (Xvfb :55 -screen 0 1024x768x24 >/dev/null 2>&1 &) ; sleep 0.5
rm -f "$OUT"; DISPLAY=:55 HOME=/tmp/mdt SDL_AUDIODRIVER=dummy timeout $SECS mednafen -sound 1 -sound.driver sdl -qtrecord "$OUT" -md.videoip 0 "$ROM" > /tmp/mdt/log.txt 2>&1
exit 0
