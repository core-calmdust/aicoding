# ngcore (NEOGEO AES core) and the CALMDUST BIOS

No SNK BIOS or any other file that may not be redistributed is used or needed: the console boots our own small
BIOS, and the cartridges are our own (`neogeo/mochi/pettantan.neo`, `neogeo/ghost/ghosttrain.neo`).

## `ngcore.wasm`

Built from [Geolith](https://github.com/libretro/geolith-libretro) commit `b165a0d` by `tools/ngcore/build.sh`
(emscripten, `STANDALONE_WASM`): Geolith's own source with our small front end `tools/ngcore/ngcore.c` (cartridge
only, AES mode, raw YM2610 output at about 55.9 kHz stereo, the 2 KB memory card exported for the page to keep, and
the cabinet's coin, service and test buttons as an MVS board wires them, for the game's own test mode) and
`cdstub.c` (the Neo Geo CD parts are not built). The build script removes Musashi's per-instruction bus-error
`setjmp` (Geolith never raises one; it would need JS glue in wasm), and applies `tools/ngcore/geolith-aicoding.patch`:
a frame the page will not show (run-ahead's real frame, `ng_set_skip(1)`) draws nothing, while the sprite line
buffers are kept as drawing would leave them, so every frame shown is the same bit for bit. Nothing else is changed.

    sh tools/ngcore/build.sh <geolith-libretro checkout> arcade/retro/ng/ngcore.wasm

Licences of what is inside (texts in `licenses/`):

| part | licence | file |
| --- | --- | --- |
| Geolith (Rupert Carmichael) | BSD-3-Clause | `geolith.txt` |
| Musashi 68000 core (Karl Stenerud) | MIT | `musashi.txt` |
| Z80 core (Nicolas Allemand) | MIT | `z80.txt` |
| ymfm YM2610 (Aaron Giles) | BSD-3-Clause | `ymfm.txt` |
| miniz | MIT | `miniz.txt` |
| Speex resampler | BSD-3-Clause | `speex.txt` |

## `calmbios-aes.zip`

The CALMDUST BIOS, written for this site (`neogeo/common/bios/`: `bios.S`, `sh build.sh` makes this file): a 128 KB
system ROM (`neo-epo.bin`, `neo-po.bin`) that sets the console up, hands the vectors to the cartridge and enters its
USER routine (request 0, then 2), with the fixed entry points a cartridge jumps to; and `000-lo.lo`, the sprites'
vertical-shrink line table, made by `mkbios.py` from the rule the console's L0 ROM follows. No logo, menus, card
manager or coin handling: the games do those themselves. The cartridges' start-up and link script are ours too
(`neogeo/common/crt0.S`, `cart.ld`).
