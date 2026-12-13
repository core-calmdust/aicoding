#!/bin/sh
# usage: build.sh <geolith-libretro checkout> <out.wasm>
set -e
G=$1; OUT=$2; HERE=$(cd "$(dirname "$0")" && pwd)
W=$(mktemp -d); cp -r "$G/src" "$W/src"; S=$W/src
# our changes to Geolith (run-ahead: a frame not shown draws nothing, geo_lspc_set_novid): geolith-aicoding.patch
(cd "$W" && patch -p1 -s < "$HERE/geolith-aicoding.patch")
# no bus errors are ever raised by Geolith: drop the per-instruction setjmp (slow and needs JS glue in wasm)
sed -i 's/^\t\tm68ki_check_bus_error_trap();/\t\t\/* ngcore: no bus error trap *\//' $S/m68k/m68kcpu.c
grep -q 'ngcore: no bus error trap' $S/m68k/m68kcpu.c
sed -i 's/^\tm68ki_exception_bus_error();/\t\/* ngcore: unused *\//' $S/m68k/m68kcpu.c
emcc -O3 -flto -I$S -I$G/deps/miniz -I$G/deps/speex -I$G/deps -DOUTSIDE_SPEEX -DRANDOM_PREFIX=geo -DFLOATING_POINT \
  -DMINIZ_NO_STDIO -DMINIZ_NO_TIME -DMINIZ_NO_ARCHIVE_WRITING_APIS -DMINIZ_NO_DEFLATE_APIS \
  "$HERE/ngcore.c" "$HERE/cdstub.c" $S/geo.c $S/geo_lspc.c $S/geo_m68k.c $S/geo_memcard.c $S/geo_mixer.c $S/geo_neo.c \
  $S/geo_rtc.c $S/geo_serial.c $S/geo_ymfm.c $S/geo_z80.c $S/geo_vfs.c $S/m68k/m68kcpu.c $S/m68k/m68kops.c \
  $S/ymfm/ymfm_adpcm.c $S/ymfm/ymfm_opn.c $S/ymfm/ymfm_ssg.c $S/z80/z80.c $G/deps/miniz/miniz.c $G/deps/speex/resample.c \
  -sSTANDALONE_WASM --no-entry -sSUPPORT_LONGJMP=0 -sINITIAL_MEMORY=48MB -sSTACK_SIZE=1MB -sERROR_ON_UNDEFINED_SYMBOLS=0 \
  -sFILESYSTEM=0 -o "$OUT"
rm -rf "$W"
