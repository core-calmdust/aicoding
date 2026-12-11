#!/bin/sh
# PETTANTAN! (Mega Drive): how often play runs past its frame, and where the 68000's time goes (see the spec, §1).
#   sh tools/perf.sh late  <STAGETEST>              -> late frames of 600 (STAGETEST = round*10 + stage-1), the lowest stack
#   sh tools/perf.sh prof  <STAGETEST>              -> time per function (H-int sampler, 512-byte buckets spread over symbols)
#   sh tools/perf.sh fine  <STAGETEST> <hex> <sh>   -> the hottest source lines from address <hex>, buckets of 2^sh bytes
#   sh tools/perf.sh late-prof <STAGETEST>          -> per function, counting only the frames that ran late
# Builds use NODIE (the player cannot die) and tools/perfplan.txt as the input. Needs mednafen (tools/run-emu.sh).
cd "$(dirname "$0")/.."
MODE=$1; ST=$2; OUT=/tmp/mdt/pf.bin; SAV=/tmp/mdt/.mednafen/sav
mkdir -p /tmp/mdt
setbase() { sed -i "s/.set PROF_BASE, .*/.set PROF_BASE, $1/; s/lsr.l   #[0-9], %d0/lsr.l   #$2, %d0/" src/crt0.s; }
run() { rm -f $SAV/pf.*; sh tools/run-emu.sh $OUT ${1:-45} /tmp/mdt/pf.mov; }
case $MODE in
  late) NODIE=1 STAGETEST=$ST TEST=tools/perfplan.txt OUT=$OUT sh build.sh >/dev/null 2>&1; run 45 ;;
  prof) NODIE=1 STAGETEST=$ST PROF=1 TEST=tools/perfplan.txt OUT=$OUT sh build.sh >/dev/null 2>&1; run 50 ;;
  late-prof) PROFLATE=0 PROFLATE_SH=9 NODIE=1 STAGETEST=$ST PROF=1 TEST=tools/perfplan.txt OUT=$OUT sh build.sh >/dev/null 2>&1; run 50 ;;
  fine) setbase 0x$3 $4; NODIE=1 STAGETEST=$ST PROF=1 PROFTOP=1 TEST=tools/perfplan.txt OUT=$OUT sh build.sh >/dev/null 2>&1; setbase 0 7; run 50 ;;
  *) echo "usage: see the top of this file"; exit 1 ;;
esac
python3 tools/perf.py $MODE ${3:-0} ${4:-7}
