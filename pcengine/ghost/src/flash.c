/* GHOST TRAIN (PC Engine): the screen's flash (game.js: S.flash / 10 of white over the play area, S.flash counting
   down a frame at a time from 6 at a bolt, 3 at a firework). The PC Engine has no translucency: the colours themselves
   are blended toward white (main.c dim_col's tables, white with dim_lv's bit 7; its low 4 bits the level in 16ths),
   from their ROM: the world's background palettes but the flashlight's and the HUD's, one frame, the sprites' the
   next (bit 6: they are still to do), so a level every other frame: S.flash 6-5, 4-3, 2-1, then back. The backdrop's
   bands go through dim_col (main.c bands). THUNDERHEAD's palettes every frame while it lasts (bossv.c writes them
   again as the light hits him).
   Overlay bank 26 (play.c calls it through far()). */
#include "play.h"
#include "boss.h"
#include "bg.h"
#include "../build/data.h"
#include "../build/spr.h"
#pragma clang section text=".rom_bank26" rodata=".rom_bank26.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u8 dim_lv, cur_pal_b, bm_pals; extern u16 cur_pal_o; u16 dim_col(u16 c);
void flash16(u16 at, const u16 *src);   /* flasha.s */

static void bg_pals(void) {
  map3(cur_pal_b); const u16 *w = (const u16 *)(0x6000 + (cur_pal_o & 0x1FFF));
  for (u8 p = 0; p < 14; p++) if (p < bm_pals || p >= 12) flash16((u16)p << 4, w + ((u16)p << 4));
}
static void spr_pals(void) {
  map3(D_SPAL_BANK); const u16 *w = (const u16 *)(0x6000 + D_SPAL_OFS);
  for (u8 p = 0; p < SPR_WPALS; p++) flash16(256 + ((u16)p << 4), w + ((u16)p << 4));
}
static void storm_pals(void) {   /* (his two: tools/boss.py's bin, the palettes first, the flashed ones from 160) */
  map3(boss_bank); const u16 *w = (const u16 *)(0x6000 + (BS.fl_on ? 160 : 0));
  flash16(256 + 8 * 16, w); flash16(256 + 9 * 16, w + 16);
}
__attribute__((section(".rom_bank26.rodata"))) static const u8 LV[4] = { 0, 2, 6, 9 };   /* (S.flash 1-2, 3-4, 5-6: about S.flash / 10 in 16ths) */
void flash_step(void) {
  u8 want = S.flash ? 0x80 | LV[(u8)(S.flash + 1) >> 1] : 0, cur = dim_lv;
  if (cur && !(cur & 0x80)) return;   /* (STAGE CLEAR's dim: clear.c) */
  u8 nx = cur;
  if ((cur & 0x8F) != (want ? want : (cur ? 0x80 : 0))) {
    dim_lv = nx = (want ? want : 0x80) | 0x40; dim_col(0);   /* (the tables; level 0: the colours as they are) */
    bg_pals();
  } else if (cur & 0x40) {
    spr_pals();
    nx = (cur & 0x0F) ? cur & ~0x40 : 0;
  }
  if (cur | nx && BS.von && BS.k == BK_STORM) storm_pals();
  dim_lv = nx;
  map3(bg_trk_bank + 1);
}
#pragma clang attribute pop
