# mdcore (Mega Drive / Genesis core)

`mdcore.wasm` is built from [andrewnakas/mdcore](https://github.com/andrewnakas/mdcore)
commit `3db92517338179ea7797af1559255ccecaffb237` (0.1.0) with `mdcore-aicoding.patch` applied, using its own
`build.sh` (Ubuntu clang 18.1.3, wasm32, freestanding). MIT licence — see `LICENSE` in this folder.

## Our changes (`mdcore-aicoding.patch`, sound only)

The upstream output was noisy: a hiss and crackle on top of the music and the PSG sound effects. Measured causes, and
what the patch does about each (2026-12-12):

- **The mixer's filter state was not in the save state** (static `mix_dc` / `mix_lp`). The page's run-ahead saves,
  runs one look-ahead frame and loads every frame, so the output jumped once a frame (error ~21 dB under the music,
  clicks up to half scale with the low-pass on). Now kept in `psg_t`: with or without run-ahead the sound is
  bit-identical.
- **PSG decimation**: the 223.7 kHz square waves and noise were box-averaged to 53 kHz, folding their edges back as
  inharmonic hiss. Now a 4th-order Butterworth (18 kHz) at the PSG clock, interpolated between the last two steps.
- **YM2612 output**: kept at the full 14 bits, without the 9-bit truncation and the model 1 "ladder" step (both add
  a broadband floor on quiet notes and decays; the games here were written against a clean YM2612).
- **DAC sample playback**: the level is integrated over each output sample at the exact write times (no 53 kHz
  timing jitter), then reconstructed by a 6th-order Butterworth just under half the measured write rate (0.43×, so
  6.3 kHz for a 14.67 kHz driver), removing the metallic images above it.
- **PSG level**: +4.7 dB (`PSG_GAIN` 1.71) to the balance of mednafen, which the music was mixed on (single-part
  builds: a PSG tone part 11.7 dB and the PSG noise part 16.5 dB under an FM part there, 16.4 / 21.1 dB here).
- `md_set_sound_mask` (tooling: mute FM channels / PSG channels) is exported.

## Speed (`mdcore-aicoding.patch`, same output)

The page's run-ahead emulates two frames a refresh, and phones got warm (2026-12-12). None of these change a bit of
the picture shown or the sound played (checked by hashing both over 12000 frames against the previous build):

- `md_set_skip(m)`: bit 0 skips drawing the planes for a frame whose picture is not shown (the sprite pass still runs,
  for the overflow / collision status bits and the dot overflow carried to the next line); bit 1 skips the sound
  synthesis for a frame whose sound is thrown away (the YM2612 timers still run: their status flags are all the CPUs
  can read back). The page uses 1 on the real frame and 2 on the look-ahead frame, which it rolls back.
- An FM channel whose four operators are keyed off and fully released outputs exactly 0 and is skipped.
- The vibrato phase step of each operator is kept until the LFO moves or a register is written.
- The operator's zero cut-off is at the exact floor (0xD00 instead of 0x1A00).

About a third less work a frame with run-ahead (Node: 2.0 → 1.4 ms).

The page does not turn on `md_set_audio_filter` (the model 1 style one-pole low-pass, ~4 kHz): it only made the sound
smaller and duller. The page resamples to the device rate with a windowed-sinc resampler (`../app.js`).

mdcore was written from the hardware documentation and contains no code from GPL or
"non-commercial" Mega Drive emulators. The page talks to the wasm exports (`md_*`, see
`src/mdcore.h` upstream) directly from `../md.js`; the upstream JS front end is not used.

To rebuild: clone that commit, `git apply mdcore-aicoding.patch`, run `./build.sh`, copy `web/mdcore.wasm` here.
