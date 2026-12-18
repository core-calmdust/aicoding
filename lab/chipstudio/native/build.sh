#!/bin/sh
# BIT8YTE — builds the sound engine (src/*.c) to WebAssembly and writes it into the page as js/core/b8core.js (the
# module's bytes in base64, so the AudioWorklet, the workers and node load it without a fetch). Needs clang with the
# wasm32 target (LLVM 15 or later); no other library. Then: node tools/wasmtest.js (the C engine against the script's).
# The master's inserts (src/mfx.c, with the allocator mem.c) are a module of their own, js/core/b8mfx.js, built with
# WebAssembly SIMD (the two sides in the two lanes: the same samples, faster); where SIMD is missing the page keeps the
# script's inserts. Then: node tools/mfxwasmtest.js.
#   -ffp-contract=off: no fused multiply-add, so every product is rounded as the script's is (the same samples)
set -e
cd "$(dirname "$0")"
T=${TMPDIR:-/tmp}
FLAGS="--target=wasm32 -O2 -ffp-contract=off -nostdlib -fno-builtin -Wall -Wno-unused-function -Wl,--no-entry -Wl,--export-dynamic -Wl,--allow-undefined -Wl,--strip-all"
clang $FLAGS -o "$T/b8core.wasm" $(ls src/*.c | grep -v '/mfx\.c$')
clang $FLAGS -msimd128 -o "$T/b8mfx.wasm" src/mfx.c src/mem.c
# the module into a script: wasm, out, the name (CS.<name>), what it is, the sources whose notices go with it
PACK='
const fs = require("fs"), [, wasm, out, name, what, notes] = process.argv, b = fs.readFileSync(wasm), h = require("crypto").createHash("sha256").update(b).digest("hex").slice(0, 12);
const note = notes ? notes.split(",").map(f => { const t = fs.readFileSync("src/" + f, "utf8"); return t.slice(2, t.indexOf("*/")).replace(/\*\//g, "").trim(); }).join("\n\n") : "";
const js = "/* BIT8YTE — " + what + " as WebAssembly: made by native/build.sh, do not edit. " + b.length + " bytes, sha256 " + h + (note ? "\n\n" + note : "") + " */\n" +
  "(function (G) { const CS = G.CS || (G.CS = {}); CS." + name + " = \"" + b.toString("base64") + "\"; })(typeof globalThis !== \"undefined\" ? globalThis : this);\n";
fs.writeFileSync(out, js); console.log(out.replace(/^.*\/js\//, "js/") + ":", b.length, "bytes,", h);
'
# (the engine carries code that follows ymfm, emu2413 and ayumi: their notices, from the sources, go with it)
node -e "$PACK" "$T/b8core.wasm" ../js/core/b8core.js B8CORE "the sound engine (native/src, C)" fm4.c,vrc7.c,msx.c
node -e "$PACK" "$T/b8mfx.wasm" ../js/core/b8mfx.js B8MFX "the master's inserts (native/src/mfx.c, C, SIMD)" ""
