# mdcore (Mega Drive / Genesis core)

`mdcore.wasm` is built unchanged from [andrewnakas/mdcore](https://github.com/andrewnakas/mdcore)
commit `3db92517338179ea7797af1559255ccecaffb237` (0.1.0) with its own `build.sh`
(Ubuntu clang 18.1.3, wasm32, freestanding). MIT licence — see `LICENSE` in this folder.

mdcore was written from the hardware documentation and contains no code from GPL or
"non-commercial" Mega Drive emulators. The page talks to the wasm exports (`md_*`, see
`src/mdcore.h` upstream) directly from `../md.js`; the upstream JS front end is not used.

To rebuild: clone that commit, run `./build.sh`, copy `web/mdcore.wasm` here.
