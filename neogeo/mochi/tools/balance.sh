# sh bal.sh song chans...
S=$1; shift
for c in "$@"; do
 (cd /home/user/aicoding/megadrive/mochi && OUT=/tmp/bal/md$c.bin SONGTEST=$S SOLO=$c sh build.sh >/dev/null 2>&1)
 R=$(node /tmp/bal/mdrun.js /tmp/bal/md$c.bin 1500 /tmp/bal/md$c.raw)
 ffmpeg -loglevel error -y -f s16le -ar $R -ac 2 -i /tmp/bal/md$c.raw -ss 2 -ar 48000 /tmp/bal/md$c.wav
 (cd /home/user/aicoding/neogeo/mochi && sh tools/render.sh $S 24 /tmp/bal/ng$c.wav $c)
 python3 - $c <<'PY'
import sys,wave,struct,math
c=sys.argv[1]
def rms(f):
  w=wave.open(f);n=min(w.getnframes(),48000*22);d=struct.unpack('<%dh'%(n*w.getnchannels()),w.readframes(n));return math.sqrt(sum(x*x for x in d)/len(d))
a=rms('/tmp/bal/md%s.wav'%c);b=rms('/tmp/bal/ng%s.wav'%c)
print('ch',c,'MD %.0f NG %.0f  NG/MD %+.1f dB'%(a,b,20*math.log10(max(b,1)/max(a,1))))
PY
done
