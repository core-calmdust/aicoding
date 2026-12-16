// RETRO PLAYER — Super Famicom machine for the site: the API arcade/retro/sfc.js calls (LakeSnes, MIT).
// Picture: 256 × (224 | 239) RGBA, the two halves of each 512-wide LakeSnes pixel averaged (same as the pixel on a
// non-hires screen). Sound: the DSP's own 32 kHz stereo, untouched (the page resamples it band-limited).
#include <stdint.h>
#include <stdbool.h>
#include <stdlib.h>
#include <string.h>
#include "snes.h"
#include "ppu.h"
#include "apu.h"
#include "dsp.h"
#include "cart.h"
#include "input.h"
#define EX __attribute__((visibility("default")))
extern bool ppu_skipRender;
static Snes* S;
static uint8_t* rom; static int romCap = 0;
static uint8_t fb[256 * 239 * 4];
static int16_t snd[2048 * 2]; static int sndN = 0;
static uint8_t* st; static int stCap = 0;
static uint8_t* sramShadow; static int sramN = 0;
EX void sfc_init(void) { S = snes_init(); }
EX uint8_t* sfc_rom_buffer(int n) { if (n > romCap) { free(rom); rom = malloc(n); romCap = n; } return rom; }
EX int sfc_load(int n) {
  if (!snes_loadRom(S, rom, n)) return 0;
  free(rom); rom = 0; romCap = 0;   // LakeSnes keeps its own copy
  sramN = S->cart->ramSize; free(sramShadow); sramShadow = sramN ? malloc(sramN) : 0;
  if (sramN) memcpy(sramShadow, S->cart->ram, sramN);
  int n2 = snes_saveState(S, 0); stCap = n2 + 4096; st = malloc(stCap);
  return 1;
}
EX void sfc_reset(int hard) { snes_reset(S, hard); }
// mask bits: LakeSnes's own order 0..11 = B Y SELECT START UP DOWN LEFT RIGHT A X L R
EX void sfc_set_input(int p, int m) { if (p == 0) S->input1->currentState = m; else S->input2->currentState = m; }
static int frameH(void) { return S->ppu->frameOverscan ? 239 : 224; }
EX int sfc_height(void) { return frameH(); }
// skip 1: the picture of this frame is not shown (sprites are still evaluated, for the flags the game can read)
EX void sfc_run_frame(int skip) {
  ppu_skipRender = skip & 1;
  snes_runFrame(S);
  ppu_skipRender = false;
  // sound: the samples made this frame, straight from the DSP's ring
  Dsp* d = S->apu->dsp;
  int n = d->sampleCount; if (n > 2047) n = 2047;
  int at = (int)d->sampleOffset - n;   // everything made since the last read, so the frames join without a gap
  for (int i = 0; i < n; i++) { int k = (at + i) & 0x7ff; snd[i * 2] = d->sampleBuffer[k * 2]; snd[i * 2 + 1] = d->sampleBuffer[k * 2 + 1]; }
  d->sampleCount = 0; sndN = n;
  if (skip & 1) return;
  Ppu* p = S->ppu; int h = frameH();
  for (int y = 0; y < h; y++) {
    int y1 = p->frameInterlace ? y : y + (p->evenFrame ? 0 : 239);
    const uint8_t* s = &p->pixelBuffer[y1 * 2048];
    uint8_t* o = &fb[y * 1024];
    for (int x = 0; x < 256; x++, s += 8, o += 4) {   // bytes B G R x, two per pixel
      o[0] = (s[2] + s[6] + 1) >> 1; o[1] = (s[1] + s[5] + 1) >> 1; o[2] = (s[0] + s[4] + 1) >> 1; o[3] = 255;
    }
  }
}
EX uint8_t* sfc_framebuffer(void) { return fb; }
EX int sfc_audio_frames(void) { return sndN; }
EX int16_t* sfc_audio(void) { return snd; }
EX uint8_t* sfc_ram(void) { return S->ram; }
EX int sfc_sram_size(void) { return sramN; }
EX uint8_t* sfc_sram(void) { return S->cart->ram; }
EX int sfc_sram_dirty(void) {
  if (!sramN || !memcmp(sramShadow, S->cart->ram, sramN)) return 0;
  memcpy(sramShadow, S->cart->ram, sramN); return 1;
}
EX uint8_t* sfc_state_buffer(void) { return st; }
EX int sfc_state_size(void) { return snes_saveState(S, 0); }
EX int sfc_state_save(uint8_t* b) { return snes_saveState(S, b); }
EX int sfc_state_load(uint8_t* b, int n) { return snes_loadState(S, b, n); }
EX int sfc_fps_x1000(void) { return S->palTiming ? 50007 : 60099; }
