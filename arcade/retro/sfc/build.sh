#!/bin/sh
# Build sfccore.wasm: LAKE=<a checkout of github.com/dinkc64/LakeSnes at 048a0d7> sh build.sh   (clang + wasm-ld, wasm32)
set -e
cd "$(dirname "$0")"
: "${LAKE:?set LAKE to the LakeSnes checkout}"
W=$(mktemp -d)
cp "$LAKE"/snes/*.c "$LAKE"/snes/*.h "$W"/
rm "$W"/cx4.c                       # the CX4 is left out (needs libm; no game here uses it): src/cx4stub.c
(cd "$W" && patch -p2 -s < "$OLDPWD"/lakesnes-aicoding.patch)
cp src/*.c "$W"/; mkdir -p "$W"/shim; cp src/shim/*.h "$W"/shim/
(cd "$W" && clang --target=wasm32 -O2 -flto -ffreestanding -nostdlib -mbulk-memory -Ishim -I. -fvisibility=hidden -w \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,-z,stack-size=262144 -Wl,--initial-memory=8388608 -o sfccore.wasm \
  apu.c cart.c cpu.c dma.c dsp.c input.c ppu.c snes.c snes_other.c spc.c statehandler.c cx4stub.c libc.c sfc.c)
cp "$W"/sfccore.wasm sfccore.wasm
rm -rf "$W"
ls -l sfccore.wasm
