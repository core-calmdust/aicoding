/* GHOST TRAIN (PC Engine): the flashlight's palettes (beam.c lays the light into the background with them): the
   world's palettes as loaded, their lit copies (the cone's rim and core: game.js's 'screen' of the light's colours),
   the light's breathing and its warmer colour on a weak
   cell. Runs from overlay bank 13 (far()). */
#include "play.h"
#pragma clang section text=".rom_bank13" rodata=".rom_bank13.rodata"
#define TABSEC __attribute__((section(".rom_bank13.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u8 bm_pals, cur_pal_b; extern u16 cur_pal_o;
extern u16 bm_vce[8 * 16] NOZP; extern u8 bm_dirty;
u16 base_pal[4 * 16] NOZP;   /* (RAM: the light's cone in the play, cone.c; THE END's, end.h) */

/* VCE colours are G R B, 3 bits each (bits 8-6, 5-3, 2-0) */
static const u8 BLUT[2][2][2][3][8] = {   /* [warm][dip][level][B R G][c]: tools/tables.py */
#include "../build/blut.inc"
};
const u8 (*bm_lut)[3][8];   /* this light's two levels (beam2a.s) */
static u8 o_q = 255;
u8 bm_job = 255, bm_dark;   /* the lit palette being made (one a frame), 255 none; the dark stages (beam2a.s) */
void pal_step(void), make_lc(void);   /* beam2a.s (the world's palettes lit; the light's sky colours by band: lc_tab) */
static void make_pals(u8 dip, u8 warm) { bm_lut = BLUT[warm][dip]; bm_job = 0; make_lc(); }

void beam_pal_init(void) {
  o_q = 255; bm_dark = LV(LH_FLAGS) & 1;
  make_pals(0, 0); while (bm_job != 255) pal_step();
}

void beam_pal_step(void) {
  /* breathing (game.js beamField: a slow sway, a dip now and then), warmer on a weak cell */
  /* (the slow sway is a few percent: no step of the PC Engine's 8 levels; the dips show) */
  u8 dip = ((frame >> 2) * 37 & 63) == 5;
  u8 key = dip | (S.bat < (25 << 8) ? 2 : 0);
  if (key != o_q && bm_job == 255) { o_q = key; make_pals(dip, key >> 1); }
  pal_step();
}

#pragma clang attribute pop
