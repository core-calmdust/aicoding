/* GHOST TRAIN (SFC) test runner: LakeSnes (MIT) with no window. Runs a ROM under a plan and writes pictures, sound and
   memory dumps, so the ROM can be checked from the command line (tools/run.sh builds it against a LakeSnes checkout).
   plan lines:  <frames> <buttons|-> [shot.png]      hold the buttons that many frames, then (optionally) save the picture
                W <file.wav>                         start writing the sound (stopped at the end)
                M <hexaddr> <len> <file>             dump 65816 memory (bank:addr as 24-bit hex)
                P <hexaddr> <hexbyte>                poke one byte of WRAM ($7E0000-$7FFFFF)
                S <hexoffset> <hexbyte>              poke one byte of the cart's SRAM (from its start)
                R                                    print the BG layers and the DMA / HDMA channels
                # comment
   buttons: U D L R A B X Y S(tart) E(select) l r */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "snes.h"
#include "zlib_png.h"

static uint8_t pix[512 * 480 * 4];
static int16_t smp[800 * 2 * 2];
static FILE *wav; static long wavn;
static void wav_open(const char *f) { wav = fopen(f, "wb"); uint8_t h[44] = {0}; fwrite(h, 1, 44, wav); wavn = 0; }
static void w32(FILE *f, uint32_t v) { fputc(v, f); fputc(v >> 8, f); fputc(v >> 16, f); fputc(v >> 24, f); }
static void w16(FILE *f, uint16_t v) { fputc(v, f); fputc(v >> 8, f); }
static void wav_close(void) {
  if (!wav) return; fseek(wav, 0, SEEK_SET); fwrite("RIFF", 1, 4, wav); w32(wav, 36 + wavn * 4); fwrite("WAVEfmt ", 1, 8, wav);
  w32(wav, 16); w16(wav, 1); w16(wav, 2); w32(wav, 32040); w32(wav, 32040 * 4); w16(wav, 4); w16(wav, 16);
  fwrite("data", 1, 4, wav); w32(wav, wavn * 4); fclose(wav); wav = 0;
}
static void shot(Snes *s, const char *f) {
  snes_setPixels(s, pix);
  static uint8_t rgb[256 * 224 * 3];
  for (int y = 0; y < 224; y++) for (int x = 0; x < 256; x++) {
    uint8_t *p = &pix[((16 + y * 2) * 512 + x * 2 + 1) * 4];
    rgb[(y * 256 + x) * 3] = p[2]; rgb[(y * 256 + x) * 3 + 1] = p[1]; rgb[(y * 256 + x) * 3 + 2] = p[0];
  }
  png_write(f, rgb, 256, 224);
}
int main(int argc, char **argv) {
  if (argc < 3) { fprintf(stderr, "lakerun rom.sfc plan.txt\n"); return 1; }
  FILE *f = fopen(argv[1], "rb"); if (!f) return 1; fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
  uint8_t *rom = malloc(n); fread(rom, 1, n, f); fclose(f);
  Snes *s = snes_init(); if (!snes_loadRom(s, rom, n)) { fprintf(stderr, "bad rom\n"); return 1; }
  FILE *pl = fopen(argv[2], "r"); char ln[512]; long frame = 0;
  static const char *BTN = "BYESUDLRAXlr";
  while (fgets(ln, sizeof ln, pl)) {
    char a[256] = "", b[256] = "", c[256] = "";
    int k = sscanf(ln, "%255s %255s %255s", a, b, c); if (k < 1 || a[0] == '#') continue;
    if (a[0] == 'W') { wav_open(b); continue; }
#ifdef PROF
    /* a profile (a LakeSnes with prof_op in snes_runFrame, tools/prof.sh): "Q on", "Q off", "Q file" = cycles per address */
    if (a[0] == 'Q') { extern int prof_on; extern uint64_t *prof_hist; if (!strcmp(b, "on")) prof_on = 1; else if (!strcmp(b, "off")) prof_on = 0;
      else { FILE *o = fopen(b, "wb"); for (uint32_t i = 0; prof_hist && i < (1u << 24); i++) if (prof_hist[i]) { fwrite(&i, 4, 1, o); fwrite(&prof_hist[i], 8, 1, o); } fclose(o); } continue; }
#endif
    if (a[0] == 'M') { unsigned ad = strtoul(b, 0, 16); int len = atoi(c); char fn[256]; sscanf(ln, "%*s %*s %*s %255s", fn);
      FILE *o = fopen(fn, "wb"); for (int i = 0; i < len; i++) fputc(snes_read(s, ad + i), o); fclose(o); continue; }
    if (a[0] == 'V') { FILE *o = fopen(b, "wb"); fwrite(s->ppu->vram, 2, 0x8000, o); fwrite(s->ppu->cgram, 2, 0x100, o);
      fwrite(s->ppu->oam, 2, 0x100, o); fclose(o);
      fprintf(stderr, "pc %02x:%04x a %04x x %04x y %04x sp %04x\n", s->cpu->k, s->cpu->pc, s->cpu->a, s->cpu->x, s->cpu->y, s->cpu->sp); continue; }
    if (a[0] == 'R') { Ppu *p = s->ppu; for (int i = 0; i < 4; i++) fprintf(stderr, "bg%d map %04x chr %04x h %d v %d main %d\n", i + 1, p->bgLayer[i].tilemapAdr, p->bgLayer[i].tileAdr, p->bgLayer[i].hScroll, p->bgLayer[i].vScroll, p->layer[i].mainScreenEnabled);
      fprintf(stderr, "mode %d obj %d\n", p->mode, p->layer[4].mainScreenEnabled); for (int c = 0; c < 8; c++) fprintf(stderr, "dma%d hdma %d b %02x a %02x:%04x\n", c, s->dma->channel[c].hdmaActive, s->dma->channel[c].bAdr, s->dma->channel[c].aBank, s->dma->channel[c].aAdr);
      fprintf(stderr, "math clip %d prevent %d addsub %d sub %d half %d en", p->clipMode, p->preventMathMode, p->addSubscreen, p->subtractColor, p->halfColor); for (int i = 0; i < 6; i++) fprintf(stderr, " %d", p->mathEnabled[i]);
      fprintf(stderr, "\nwin w1 %d-%d w2 %d-%d", p->window1left, p->window1right, p->window2left, p->window2right); for (int i = 0; i < 6; i++) fprintf(stderr, " [%d%d%d%d %d]", p->windowLayer[i].window1enabled, p->windowLayer[i].window1inversed, p->windowLayer[i].window2enabled, p->windowLayer[i].window2inversed, p->windowLayer[i].maskLogic);
      fprintf(stderr, "\nlayers"); for (int i = 0; i < 5; i++) fprintf(stderr, " [m%d s%d mw%d sw%d]", p->layer[i].mainScreenEnabled, p->layer[i].subScreenEnabled, p->layer[i].mainScreenWindowed, p->layer[i].subScreenWindowed); fprintf(stderr, "\n"); continue; }
    if (a[0] == 'S') { unsigned ad = strtoul(b, 0, 16), v = strtoul(c, 0, 16); if (ad < s->cart->ramSize) s->cart->ram[ad] = v; continue; }   // a byte of the cart's SRAM
    if (a[0] == 'P') { unsigned ad = strtoul(b, 0, 16), v = strtoul(c, 0, 16); s->ram[ad & 0x1ffff] = v; continue; }
    int fr = atoi(a); uint16_t m = 0;
    if (b[0] != '-') for (char *p = b; *p; p++) { const char *q = strchr(BTN, *p); if (q) m |= 1 << (q - BTN); }
    for (int i = 0; i < 12; i++) snes_setButtonState(s, 1, i, (m >> i) & 1);
    for (int i = 0; i < fr; i++) {
      snes_runFrame(s); frame++;
      if (wav) { int ns = s->palTiming ? 641 : 534; snes_setSamples(s, smp, ns); fwrite(smp, 4, ns, wav); wavn += ns; }
    }
    if (k >= 3) shot(s, c);
  }
  wav_close();
  if (getenv("SRAM")) { static uint8_t sr[0x20000]; int sz = snes_saveBattery(s, sr); FILE *o = fopen(getenv("SRAM"), "wb"); fwrite(sr, 1, sz, o); fclose(o); }
  return 0;
}
