/* GHOST TRAIN (PC Engine): the tutorial — ten short lessons on real track (bitbox/games/ghost/game.js stepTut,
   drawTutCap, the LESSON n card, the TUTORIAL CLEAR! screen; stages.js TUT). Overlay bank 18 (far()).
   The lesson's lines sit in a box at the top of the screen, as the browser's: here a strip of BG of its own, BAT rows
   TR0.. under the sprite tables, shown by raster bands over the world's (tut_bands: one for its top, one for each line
   of words with the scroll that puts its letters on whole tiles, the world back under it; no sprites in them, as the
   browser's box is all but opaque). Its rows and the tiles of its edges and insides were worked out by tools/defs.js
   (build/tut.h: in bank TD, read through 0x6000); the letters' tiles are made here from the font (view.c's, bank 4), in
   cells taken from the sprite cache. Once the lesson's goal is met its border and words go gold (its palette's 2 and 3). The LESSON n card and the clear screen's banner and line are sprites made here. The state: the boss's
   fields (no boss in a lesson; BS.k, BS.von, BS.nup stay 0). */
#include "tutor.h"
#pragma clang section text=".rom_bank18" rodata=".rom_bank18.rodata"
#include "../build/defs.h"
#define TD 24                     /* the tables' bank */
#define TUTSEC __attribute__((section(".rom_bank24.rodata")))
#define TUTSEC18 __attribute__((section(".rom_bank18.rodata")))
#include "../build/tut.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

static u8 tu_h(void) { return TU_L * 10 + 8; }
/* the card's letters' cells (LESSON n: the second S the first's; the space none) */
static const u8 CARD_C[9] TUTSEC18 = { 0, 1, 2, 2, 3, 4, 255, 5, 6 };
static const char S_OK[] = "OK!";

void tut_card(void), tut_clear(void);   /* (tut3.c, bank 28) */
extern u8 sl_n; void stage_load_b(void);   /* (main.c, bank 15: the stage's loading, then tut_begin) */

/* the goal met: the box's border and words gold (its palette's 2 and 3: tut2.c sets them back for the next lesson) */
static void box_gold(void) {
  __asm__ volatile("sei");   /* (the bands' interrupt writes the VCE too) */
  VCE_ALO = PAL_N * 16 + 2; VCE_AHI = 0;
  VCE_DLO = (u8)VC_M; VCE_DHI = VC_M >> 8; VCE_DLO = (u8)VC_M; VCE_DHI = VC_M >> 8;
  __asm__ volatile("cli");
}

/* ---------------- each frame (main.c, after play_step) ---------------- */
/* (play_result 4: the tutorial is over, back to the select: tut3.c) */
/* the lesson S.tut_i (again): the stage's loading, then its start (tut2.c tut_begin) */
static void reload(void) { sl_n = LV_TUT0 + S.tut_i; far(15, stage_load_b); }
void tut_step(void) {
  if (S.mode == M_TCLEAR) { far(28, tut_clear); return; }   /* (tut3.c) */
  TU_UNDER = PX(C.y) - PX(cam_y) < 34 + tu_h();   /* (game.js: the cart's y + 16 − 30 above the box's bottom) */
  if (S.mode == M_INTRO && S.t == 71) far(28, tut_card);   /* (its cells, the screen still off: tut3.c) */
  if (S.mode == M_INTRO && S.t > 74) {   /* the card, blinking gold */
    u8 p = (S.t >> 3) & 1 ? SPAL_GOLD : SPAL_TEXT, n = S.tut_i >= 9 ? 9 : 8;
    s16 x = 161 - 16 * (s16)n;
    for (u8 k = 0; k < n; k++) if (CARD_C[k] != 255) spr_raw(TU_BASE + TU_NB - 8 + CARD_C[k], x + 16 * k, 120, p, SA_FRONT);
  }
  if (S.mode == M_DYING) { if (S.t > 100) reload(); return; }   /* (a miss: the lesson again, no life lost) */
  if (S.mode != M_PLAY) return;
  u8 g = TU_G, n = TU_N;
  s16 x = PX(C.x), goal = (s16)LV(LH_GOAL);
  u8 at = goal && x >= goal, met = 0;
  if (g == 0) met = at;
  else if (g == 1) met = S.tut_c >= n;
  else if (g == 2) met = S.chain >= n;
  else if (g == 3) met = S.tut_bat;
  else { s16 y = PX(C.y); const s16 *u = TUPS; for (u8 i = (u8)LV(LH_NTUPS); i; i--, u += 2) if (x > u[0] && x < u[0] + 160 && y < u[1] + 12) met = 1; }
#ifdef TUTFAST
  met |= S.t > 60;   /* (a test: each lesson met at once) */
#endif
  if (!S.tut_ok && met) {
    S.tut_ok = 1; S.tut_okt = 0; sfx(SFX_ONEUP);
    pop_add(C.x, C.y - ((s32)44 << FX), 70, HC_M, S_OK); sparks(C.x, C.y - ((s32)20 << FX), 12, HC_M);
    box_gold();
  }
  if (S.tut_ok) {
    if (C.inv < 2) C.inv = 2;
    if (++S.tut_okt > 75) {
      if (S.tut_i + 1 >= NTUT) {   /* the last: TUTORIAL CLEAR! (the box down; its cells and more for the banner) */
        S.mode = M_TCLEAR; S.t = 0; beam_on = 0; TU_SHOW = 0; music(MUS_CLEAR);
        if (NCL + 3 > TU_NB) { u8 more = NCL + 3 - TU_NB; TU_BASE = spr_reserve(more); TU_NB += more; }
        return;
      }
      S.tut_i++; reload();
    }
    return;
  }
  if (at) { S.tut_ok = 2; sfx(SFX_DUD); reload(); }   /* at the station without it: the lesson again (TRY AGAIN!) */
}

/* the frame's bands: tuta.s tut_bands */

#pragma clang attribute pop
