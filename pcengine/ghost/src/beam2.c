/* GHOST TRAIN (PC Engine): the flashlight's palettes (beam.c lays the light into the background with them): the
   world's palettes as loaded, their lit copies (the cone's rim and core: game.js's 'screen' of the light's colours),
   the light's own palette and its dotted tiles for bare sky; the light's breathing and its warmer colour on a weak
   cell. Runs from overlay bank 13 (far()). */
#include "play.h"
#pragma clang section text=".rom_bank13" rodata=".rom_bank13.rodata"
#define TABSEC __attribute__((section(".rom_bank13.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define LPAL 14
extern u8 bm_pals; extern u16 bm_tile0;
extern u16 bm_vce[8 * 16] NOZP; extern u8 bm_dirty;
u16 base_pal[4 * 16] NOZP;                         /* the world's palettes as loaded (THE END borrows it: end.h) */

/* VCE colours are G R B, 3 bits each (bits 8-6, 5-3, 2-0) */
static const u8 BLUT[2][2][2][3][8] = {   /* [warm][dip][level][B R G][c]: tools/tables.py */
#include "../build/blut.inc"
};
static const u8 (*lut)[3][8];   /* this light's two levels */
static u8 o_q = 255;
static u8 pal_job = 255;   /* the lit palette being made (one a frame), 255 none */
static void make_pals(u8 dip, u8 warm) { lut = BLUT[warm][dip]; pal_job = 0; }
static void pal_step(void) {   /* one of the 2P lit palettes into bm_vce; all made: to the VCE at the next blank */
  if (pal_job == 255) return;
  u8 P = bm_pals, lv = pal_job >= P, p = lv ? pal_job - P : pal_job;
  const u16 *b = base_pal + p * 16; u16 *o = bm_vce + pal_job * 16;
  const u8 *LB = lut[lv][0], *LR = lut[lv][1], *LG = lut[lv][2];
  o[0] = 0;
  if (!lv && (LV(LH_FLAGS) & 1)) for (u8 i = 1; i < 16; i++) o[i] = b[i];   /* (the dark stages: the rim is the world unlit, dark.c) */
  else for (u8 i = 1; i < 16; i++) { u16 c = b[i]; o[i] = (u16)LB[c & 7] | ((u16)LR[(c >> 3) & 7] << 3) | ((u16)LG[(c >> 6) & 7] << 6); }
  if (++pal_job >= 2 * P) { pal_job = 255; bm_dirty = 1; }
}

void beam_pal_init(void) {
  /* the world's palettes, read back from the VCE */
  u8 P = bm_pals;
  __asm__ volatile("sei");
  VCE_ALO = 0; VCE_AHI = 0;
  for (u8 i = 0; i < P * 16; i++) { u8 lo = VCE_DLO; u8 hi = VCE_DHI; base_pal[i] = lo | ((u16)(hi & 1) << 8); }
  /* the light's own palette: the sky's dots (1 the rim's, 2 the core's) */
  VCE_ALO = LPAL << 4; VCE_AHI = 0;
  VCE_DLO = 0; VCE_DHI = 0; VCE_DLO = 0x6B; VCE_DHI = 1; VCE_DLO = 0xFE; VCE_DHI = 1;   /* (5,5,3) (7,7,6) */
  __asm__ volatile("cli");
  /* the dotted tiles: the rim 1 in 4 pixels of entry 1, the core every other pixel of entry 2 */
  vaddr(bm_tile0 << 4);
  for (u8 r = 0; r < 8; r++) vw(r & 1 ? 0 : (r & 2 ? 0x22 : 0x88));       /* planes 0/1: entry 1 = plane 0 */
  for (u8 r = 0; r < 8; r++) vw(0);
  for (u8 r = 0; r < 8; r++) vw((u16)(r & 1 ? 0x55 : 0xAA) << 8);          /* entry 2 = plane 1 */
  for (u8 r = 0; r < 8; r++) vw(0);
  o_q = 255;
  make_pals(0, 0); while (pal_job != 255) pal_step();
}

void beam_pal_step(void) {
  /* breathing (game.js beamField: a slow sway, a dip now and then), warmer on a weak cell */
  /* (the slow sway is a few percent: no step of the PC Engine's 8 levels; the dips show) */
  u8 dip = ((frame >> 2) * 37 & 63) == 5;
  u8 key = dip | (S.bat < (25 << 8) ? 2 : 0);
  if (key != o_q && pal_job == 255) { o_q = key; make_pals(dip, key >> 1); }
  pal_step();
}

#pragma clang attribute pop
