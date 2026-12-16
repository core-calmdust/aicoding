/* GHOST TRAIN (PC Engine): the stage hazards — game.js stepShots (hands, cogs, shells and their embers). Overlay bank 7. */
#include "play.h"
#include "snd.h"
#include "spr.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank7" rodata=".rom_bank7.rodata"
#define TABSEC __attribute__((section(".rom_bank7.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
/* ---------------- the shots (stage hazards; the bosses' own are in boss.c) ---------------- */
Shot sh[MAXSH] NOZP;
static void step_shots(u8 on) {
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    if (!b->k) continue;
    b->t++;
    s16 bx = PX(b->x), by = PX(b->y);
    switch (b->k) {
    case SK_HAND:
      if (on && b->t > 30 && b->t < 118 && in_beam(bx, by - 8, 7)) {
        b->cap++; if ((frame % 6) == 0) sfx(SFX_BOSSHIT);
        if (b->cap >= (S.gm == 1 ? 4 : 8)) { b->t = 118; add_score(200, b->x, b->y - ((s32)20 << FX), HC_7); sparks(b->x, b->y - ((s32)8 << FX), 8, HC_CC); sfx(SFX_FIZZ); }
      }
      if (b->t == 50) { sfx(SFX_THUD); if (S.shake < 3) S.shake = 3; sparks(b->x, b->y - ((s32)2 << FX), 6, HC_9); }
      if (b->t >= 52 && b->t <= 118 && !C.inv && S.mode == M_PLAY) {
        s16 hh = (b->t - 50) * 3; if (hh > 16) hh = 16; s16 cx = PX(C.x), cy = PX(C.y);
        if (cx + 16 > bx - 5 && cx - 14 < bx + 5 && cy - 2 > by - hh && cy - 26 < by) { die(1); return; }
      }
      if (b->t > 126 || bx < PX(cam_x) - 30) b->k = 0;
      break;
    }
  }
}


void shots_step(void) { step_shots(beam_on); }

#pragma clang attribute pop
