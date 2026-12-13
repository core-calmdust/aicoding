#!/bin/sh
# PETTANTAN! (Mega Drive): how often play runs past its frame, and where the 68000's time goes (see the spec, §1).
#   sh tools/perf.sh late  <STAGETEST>              -> late frames of 600 (STAGETEST = round*10 + stage-1), the lowest stack
#   sh tools/perf.sh prof  <STAGETEST>              -> time per function (H-int sampler, 512-byte buckets spread over symbols)
#   sh tools/perf.sh fine  <STAGETEST> <hex> <sh>   -> the hottest source lines from address <hex>, buckets of 2^sh bytes
#   sh tools/perf.sh late-prof <STAGETEST>          -> per function, counting only the frames that ran late
#   PLAN=tools/fanplan.txt FANTEST=1 sh tools/perf.sh late 0   -> the same while fanning (A every 24 frames, the fan never runs out)
#   SNDPROF=1 ... late -> the sound driver's time by part · BUSTEST=1 ... late -> YM writes a frame, how long the Z80 (the drums) is held
#   every run prints a state hash (score, position, seed at the end): a change made only for speed must leave it as it was;
#   VBTEST=1 also prints a sprite hash (every sprite table of the run) and the lines of the pieces in TM(i, ...);
#   SATHASH=1 the sprite hash alone (VBTEST takes the stack below the bss: compare speed-only changes with SATHASH)
#   EMU=md ... -> the same in the site's emulator core (tools/mdrun.js): what players feel, about twice mednafen's late frames
# Builds use NODIE (the player cannot die) and tools/perfplan.txt as the input. Needs mednafen (tools/run-emu.sh).
cd "$(dirname "$0")/.."
MODE=$1; ST=$2; PLAN=${PLAN:-tools/perfplan.txt}; OUT=/tmp/mdt/pf.bin; SAV=/tmp/mdt/.mednafen/sav
mkdir -p /tmp/mdt
setbase() { sed -i "s/.set PROF_BASE, .*/.set PROF_BASE, $1/; s/lsr.l   #[0-9], %d0/lsr.l   #$2, %d0/" src/crt0.s; }
run() { rm -f $SAV/pf.*; if [ "$EMU" = md ]; then mkdir -p $SAV; node tools/mdrun.js $OUT $(( ${SECS:-${1:-45}} * 60 )) $SAV/pf.sav; else sh tools/run-emu.sh $OUT ${SECS:-${1:-45}} /tmp/mdt/pf.mov; fi; }
case $MODE in
  late) NODIE=1 STAGETEST=$ST TEST=$PLAN OUT=$OUT sh build.sh >/tmp/mdt/build.log 2>&1 || { tail -5 /tmp/mdt/build.log; exit 1; }; run 45 ;;
  prof) NODIE=1 STAGETEST=$ST PROF=1 TEST=$PLAN OUT=$OUT sh build.sh >/tmp/mdt/build.log 2>&1 || { tail -5 /tmp/mdt/build.log; exit 1; }; run 50 ;;
  late-prof) PROFLATE=0 PROFLATE_SH=9 NODIE=1 STAGETEST=$ST PROF=1 TEST=$PLAN OUT=$OUT sh build.sh >/tmp/mdt/build.log 2>&1 || { tail -5 /tmp/mdt/build.log; exit 1; }; run 50 ;;
  fine) setbase 0x$3 $4; NODIE=1 STAGETEST=$ST PROF=1 PROFTOP=1 TEST=$PLAN OUT=$OUT sh build.sh >/tmp/mdt/build.log 2>&1 || { tail -5 /tmp/mdt/build.log; exit 1; }; setbase 0 7; run 50 ;;
  *) echo "usage: see the top of this file"; exit 1 ;;
esac
python3 tools/perf.py $MODE ${3:-0} ${4:-7}
