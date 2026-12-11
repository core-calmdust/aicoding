#!/bin/sh
# Copies the reversi engine into a checkout of the Praline repository (github.com/core-calmdust/praline, "Praline REV", Apache-2.0):
#   sh reversi/tools/praline-export.sh ~/Documents/GitHub/praline
# engine.c / engine.js / engine.wasm / engine-wasm.js / engine_mt.wasm / weights.bin.gz / book.bin -> <praline>/rev/, shared/praline/*.h -> <praline>/shared/praline/,
# with an SPDX line put at the top of each source file. The rest of rev/ (praline-rev.js, mt-worker.js, node-worker.js, coi-sw.js,
# node.js, demo/, examples/, the manuals) lives in
# the Praline repository only. Afterwards there: node rev/examples/node-play.js 18 22 (a quick check), then commit.
set -e
R=$(cd "$(dirname "$0")/.." && pwd); S=$(cd "$R/../../shared/praline" && pwd); P=$1
[ -n "$P" ] && [ -d "$P/rev" ] || { echo "usage: sh reversi/tools/praline-export.sh <praline checkout (with rev/)>"; exit 1; }
H='SPDX-License-Identifier: Apache-2.0 — Praline REV (https://github.com/core-calmdust/praline), Copyright 2026 core-calmdust'
for f in engine.c engine.js; do { echo "/* $H */"; cat "$R/$f"; } > "$P/rev/$f"; done
for f in engine.wasm engine-wasm.js engine_mt.wasm weights.bin.gz book.bin; do cp "$R/$f" "$P/rev/$f"; done
mkdir -p "$P/shared/praline"
HS='SPDX-License-Identifier: Apache-2.0 — Praline (https://github.com/core-calmdust/praline), Copyright 2026 core-calmdust'
for f in "$S"/*.h; do { echo "/* $HS */"; cat "$f"; } > "$P/shared/praline/$(basename "$f")"; done
V=$(grep -o "Worker('engine.js?v=[0-9]*" "$R/index.html" | head -1 | sed 's/.*v=//'); VM=$(grep -o "engine_mt.wasm?v=[0-9]*" "$R/index.html" | head -1 | sed 's/.*v=//'); C=$(git -C "$R" rev-parse --short HEAD 2>/dev/null || echo "?")
printf 'engine.js v%s, engine_mt.wasm v%s (the site, reversi/index.html), from github.com/core-calmdust/aicoding at %s, %s\n' "$V" "$VM" "$C" "$(date -u +%Y-%m-%d)" > "$P/rev/SOURCE.txt"
echo "copied into $P: $(cat "$P/rev/SOURCE.txt")"
