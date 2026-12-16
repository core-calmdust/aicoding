#!/bin/sh
# BIT8YTE — builds the sound engine (src/*.c) to WebAssembly and writes it into the page as js/core/b8core.js (the
# module's bytes in base64, so the AudioWorklet, the workers and node load it without a fetch). Needs clang with the
# wasm32 target (LLVM 15 or later); no other library. Then: node tools/wasmtest.js (the C engine against the script's).
#   -ffp-contract=off: no fused multiply-add, so every product is rounded as the script's is (the same samples)
set -e
cd "$(dirname "$0")"
OUT=${TMPDIR:-/tmp}/b8core.wasm
clang --target=wasm32 -O2 -ffp-contract=off -nostdlib -fno-builtin -Wall -Wno-unused-function \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,--allow-undefined -Wl,--strip-all -o "$OUT" src/*.c
node -e '
const fs = require("fs"), b = fs.readFileSync(process.argv[1]), h = require("crypto").createHash("sha256").update(b).digest("hex").slice(0, 12);
// (the binary carries code that follows ymfm, emu2413 and ayumi: their notices, from the sources, go with it)
const note = ["fm4.c", "vrc7.c", "msx.c"].map(f => { const t = fs.readFileSync("src/" + f, "utf8"); return t.slice(2, t.indexOf("*/")).replace(/\*\//g, "").trim(); }).join("\n\n");
const js = "/* BIT8YTE — the sound engine (native/src, C) as WebAssembly: made by native/build.sh, do not edit. " + b.length + " bytes, sha256 " + h + "\n\n" + note + " */\n" +
  "(function (G) { const CS = G.CS || (G.CS = {}); CS.B8CORE = \"" + b.toString("base64") + "\"; })(typeof globalThis !== \"undefined\" ? globalThis : this);\n";
fs.writeFileSync(process.argv[2], js); console.log("js/core/b8core.js:", b.length, "bytes,", h);
' "$OUT" ../js/core/b8core.js
