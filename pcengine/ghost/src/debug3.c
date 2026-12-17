/* GHOST TRAIN (PC Engine): the debug mode's screen (debug.c): BAT 64 × 32 of spaces, the font's tiles from 128
   (ticket.c's font, read through MPR3), three palettes' colour 1, a plain backdrop with no bands, the words. Page code
   bank 68 (the card's page 0). */
#include "play.h"
#pragma clang section text=".rom_bank68" rodata=".rom_bank68.rodata"
#define SEC __attribute__((section(".rom_bank68.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern u8 o0[]; extern const u8 TFONT[]; extern volatile u8 vbl_count, spl_n, spl_ready;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
void dbg_row(void);
static const char HF[] SEC = "DEBUG MODEI:OK  II:BACK  <>:CHANGE";
static void put(u16 a, u16 p, const char *s, u8 n) { vaddr(a); do vw(p | (u8)(*s++ + 96)); while (--n); }
#define D o0
static const u16 PAL[3] SEC = { 0x1B6, 0x1F8, 0x124 };   /* (colour 1 of palettes 0-2: white-ish, gold, grey) */
void dbg_screen(void) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                       /* BAT 64 × 32: the font's tiles from 0x800 */
  vaddr(0); for (u16 i = 0; i < 0x8000; i++) vw(i < 0x800 ? 128 : 0);   /* (BAT: the space; the sprite table too) */
  vaddr(0x800); u8 m3 = get3(); map3(16);
  const u8 *g = (const u8 *)(((u16)TFONT & 0x1FFF) | 0x6000);
  for (u8 c = 0; c < 96; c++, g += 8) for (u8 r = 0; r < 16; r++) vw(r < 8 ? g[r] : 0);
  map3(m3);
  __asm__ volatile("sei");
  for (u8 p = 0; p < 3; p++) { VCE_ALO = p * 16 + 1; VCE_AHI = 0; VCE_DLO = (u8)PAL[p]; VCE_DHI = (u8)(PAL[p] >> 8); }
  __asm__ volatile("cli");
  spl_line[0] = 0; spl_bx[0] = 0; spl_by[0] = 0; spl_col[0] = 0x009; spl_n = 1; spl_ready = 1;   /* (the backdrop, no bands) */
  for (u8 k = 0; k < 8; k++) D[k] = 0; D[4] = 2;   /* (lives 3; o0 is the title's between visits) */
  put(2 * 64 + 15, 0x1000, HF, 10); put(25 * 64 + 8, 0x2000, HF + 10, 24);   /* (the head, the foot) */
  for (u8 k = 0; k < 9; k++) { D[8] = k; far(66, dbg_row); }
  vdc_cr = 0x0088; vreg(5, vdc_cr);      /* (the backdrop and the BG, the blank's interrupt; no sprites, no raster) */
}
#pragma clang attribute pop
