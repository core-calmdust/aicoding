#!/bin/sh
# Fetch ngdevkit (LGPL-3.0, https://github.com/dciabrin/ngdevkit) at a fixed commit and build the parts this
# game uses — the C runtime (crt0, link script, libngdevkit) and nullbios, the open-source replacement BIOS —
# with Ubuntu's gcc-m68k-linux-gnu and sdcc instead of ngdevkit's own toolchain.
#   sh tools/ngdk.sh [dir]     (default /tmp/ngdevkit-src; prints the dir)
set -e
NGDK_COMMIT=6962480b4aaab53c85235a383ff6ab8d59330bc1
D=${1:-/tmp/ngdevkit-src}
HERE=$(cd "$(dirname "$0")" && pwd)
if [ ! -f "$D/.built-$NGDK_COMMIT" ]; then
  rm -rf "$D"; git clone -q https://github.com/dciabrin/ngdevkit "$D" >&2
  git -C "$D" checkout -q $NGDK_COMMIT
  SH=$D/.shim; mkdir -p $SH
  for t in as ld ar ranlib objcopy nm objdump; do ln -sf "$(command -v m68k-linux-gnu-$t)" $SH/m68k-neogeo-elf-$t; done
  cp "$HERE/m68k-neogeo-elf-gcc" $SH/; chmod +x $SH/m68k-neogeo-elf-gcc
  for t in sdcc sdasz80 sdldz80 sdar sdranlib sdobjcopy; do ln -sf "$(command -v $t)" $SH/z80-neogeo-ihx-${t#sd}; done
  ln -sf "$(command -v sdcc)" $SH/z80-neogeo-ihx-sdcc
  for t in sdasz80 sdldz80 sdar sdranlib sdobjcopy; do ln -sf "$(command -v $t)" $SH/z80-neogeo-ihx-$t; done
  ( cd "$D" && autoreconf -i >/dev/null 2>&1 && PATH=$SH:$PATH ./configure -q --prefix=$D/.inst --enable-external-toolchain \
      --enable-external-emudbg --enable-external-gngeo >&2 && PATH=$SH:$PATH make -s -C include >&2 && PATH=$SH:$PATH make -s -C runtime >&2 \
      && PATH=$SH:$PATH make -s -C nullbios >&2 )
  touch "$D/.built-$NGDK_COMMIT"
fi
echo "$D"
