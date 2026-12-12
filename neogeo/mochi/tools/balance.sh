#!/bin/sh
# PETTANTAN! (NEOGEO): each part of a song alone on both machines (the Mega Drive version's SOLO build and this one's),
# and how loud this one is beside it — for MIX in tools/ngmusic.js. Needs ffmpeg.
#   sh tools/balance.sh <song> <part 0-9> [part ...]      (parts: megadrive/mochi/tools/music.js's channels)
set -e
cd "$(dirname "$0")/.."
S=$1; shift
T=$(mktemp -d)
for c in "$@"; do
  (cd ../../megadrive/mochi && OUT=$T/md$c.bin SONGTEST=$S SOLO=$c sh build.sh > /dev/null 2>&1)
  R=$(node tools/mdrun.js $T/md$c.bin 1500 $T/md$c.raw)
  ffmpeg -loglevel error -y -f s16le -ar $R -ac 2 -i $T/md$c.raw -ss 2 -ar 48000 $T/md$c.wav
  sh tools/render.sh $S 24 $T/ng$c.wav $c
  python3 - $T $c <<'PY'
import sys, wave, struct, math
T, c = sys.argv[1], sys.argv[2]
def rms(f):
  w = wave.open(f); n = min(w.getnframes(), 48000 * 22); d = struct.unpack('<%dh' % (n * w.getnchannels()), w.readframes(n))
  return math.sqrt(sum(x * x for x in d) / len(d))
a = rms('%s/md%s.wav' % (T, c)); b = rms('%s/ng%s.wav' % (T, c))
print('part', c, 'MD %.0f NG %.0f  NG/MD %+.1f dB' % (a, b, 20 * math.log10(max(b, 1) / max(a, 1))))
PY
done
rm -rf $T
