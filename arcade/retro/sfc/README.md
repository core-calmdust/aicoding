# sfccore (Super Famicom / SNES core)

`sfccore.wasm` is [LakeSnes](https://github.com/dinkc64/LakeSnes) (dinkc64's fork of angelo_wf's LakeSnes) at commit
`048a0d7`, built for wasm32 by `build.sh` (Ubuntu clang 18, freestanding: `src/libc.c` is the little libc it needs,
`src/shim/` its headers). MIT licence — see `LICENSE` in this folder.

    LAKE=<the LakeSnes checkout> sh build.sh

## What is ours

- `src/sfc.c`: the API `../sfc.js` calls (`sfc_*`). The picture is handed over as 256 × 224 (239 with overscan) RGBA,
  the two halves of each 512-wide LakeSnes pixel averaged; the sound is the DSP's own 32 kHz stereo, every sample made
  since the last frame (straight from its ring buffer, so the frames join without a gap; LakeSnes's own
  `snes_setSamples` resamples by picking the nearest sample). The page resamples it band-limited (`app.js`
  `sincResampler`). Battery RAM changes are found by comparing with a copy.
- `lakesnes-aicoding.patch` (`snes/ppu.c`): `ppu_skipRender` — a frame whose picture is not shown (the page's
  run-ahead) evaluates the sprites (the range/time-over flags the game can read) but draws nothing. The emulated
  frame is the same either way.
- `src/cx4stub.c`: the CX4 coprocessor is left out (its code needs libm; no game here uses it).

## Speed

Node 22 on the build machine: about 5.3 ms a frame drawn, 1.6 ms not drawn, 0.9 ms for a save + load of the state
(273 KB). The page turns run-ahead on only where two frames fit (`benchRunAhead`).
