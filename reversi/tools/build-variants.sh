#!/bin/sh
# Test builds of engine.c for tools/edax-anchor.js --variant (never loaded by the site): the mechanisms around Multi-ProbCut
# and the evaluation's lean, as engine.wasm files under tools/variants/. Rebuild after engine.c changes.
#   g0 = -DGEN=0 (move generation by SIMD, the default until 2026-11-21), g1 = -DGEN=1 (Kogge-Stone on plain integers)
#   se0 = -DSE_MAX=0 (without the small endgame table, the engine until 2026-11-22), sM_L = -DSE_MAX=M -DSE_LOG=L (other sizes;
#   the default is 12 / 14)
#   lc = -DLAZYCUT (the last move: no count of the opponent's flips when the bound already fails low)
#   pn = -DPNET (the pattern network of tools/train/netz/pnet.py instead of the tables, once its blob is loaded)
#   nn = -DMPC_NONEST (no cut inside a probe), pN = -DMPC_PRE=N (probe only when the static evaluation is within N/100 discs
#   of the bound), kN = -DENDK=N (the width of the search to the end ×N/100), v150_190 = -DEVOFF_E=150 -DEVOFF_O=190
set -e
cd "$(dirname "$0")/.."
b() { name=$1; shift; clang --target=wasm32 -O3 -msimd128 -nostdlib -fno-builtin -w -Wl,--no-entry -Wl,--export-dynamic -Wl,--allow-undefined "$@" -o tools/variants/engine_$name.wasm engine.c; }
b nn -DMPC_NONEST
b p200 -DMPC_PRE=200
b p400 -DMPC_PRE=400
b nn_p200 -DMPC_NONEST -DMPC_PRE=200
b nn_p400 -DMPC_NONEST -DMPC_PRE=400
b k150 -DENDK=150
b v150_190 -DEVOFF_E=150 -DEVOFF_O=190
b g1 -DGEN=1
b g0 -DGEN=0
b lc -DLAZYCUT
b se0 -DSE_MAX=0
b s12_16 -DSE_MAX=12 -DSE_LOG=16
b s13_16 -DSE_MAX=13 -DSE_LOG=16
b pn -DPNET      # the evaluation as a network over the patterns once a blob is loaded (tools/pn-load.js, edax-anchor.js --pnet; tools/train/netz/pnet.py)

# engine_mt.wasm variants (tools/mt-bench.js --wasm): mt_se0 = without the small endgame table
bm() { name=$1; shift; clang --target=wasm32 -O3 -msimd128 -matomics -mbulk-memory -DMT -nostdlib -fno-builtin -w -Wl,--no-entry -Wl,--export-dynamic -Wl,--shared-memory -Wl,--import-memory -Wl,--max-memory=1073741824 -Wl,--allow-undefined "$@" -o tools/variants/engine_mt_$name.wasm engine.c; }
bm se0 -DSE_MAX=0
ls -l tools/variants
