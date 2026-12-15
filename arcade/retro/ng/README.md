# ngcore (NEOGEO AES core) and nullbios

No SNK BIOS or any other file that may not be redistributed is used or needed: the console boots the open-source
nullbios, and the only cartridge is our own (`neogeo/mochi/pettantan.neo`).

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

## `nullbios-aes.zip`

nullbios, the open-source replacement BIOS of [ngdevkit](https://github.com/dciabrin/ngdevkit) (Damien Ciabrini,
LGPL-3.0, texts in `licenses/ngdevkit-*.txt`), built unchanged from commit
`6962480b4aaab53c85235a383ff6ab8d59330bc1`. `sh neogeo/mochi/tools/ngdk.sh` fetches that commit and builds it with
Ubuntu's `gcc-m68k-linux-gnu` and `sdcc`; this file is its `nullbios/rom/aes.zip` (same bytes, sha1 `f50011a9…`).
The source is at the commit above.

The game links ngdevkit's C runtime (crt0, link script, `libngdevkit`, LGPL-3.0) from the same commit; the whole game
is public source with its build script (`neogeo/mochi/build.sh`), so it can be relinked against a changed runtime.
