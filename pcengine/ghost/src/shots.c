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
u16 sh_kinds;
static const u8 SHELL_C[4] = { HC_P, HC_M, HC_X, HC_CC };   /* (the colours game.js picks from: p m x C) */
static void step_shots(u8 on) {
  if (!(sh_kinds & SHK_STAGE)) return;
  u16 seen = 0;
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    u16 m = SHK(b->k); if (!(m & SHK_STAGE)) continue;   /* (none, or a boss's: boss.c and its banks move those) */
    seen |= m;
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
    case SK_COG:
      if (on && in_beam(bx, by - 9, 9)) {
        if (++b->cap >= (S.gm == 1 ? 3 : 6)) { b->k = 0; add_score(100, b->x, b->y - ((s32)16 << FX), HC_7); sparks(b->x, b->y - ((s32)7 << FX), 8, HC_N); sfx(SFX_FIZZ); break; }
      }
      b->x += b->vx; bx = PX(b->x);
      { s16 ry = rb(bx, by - 12);
        if (ry != 0x7FFF && ry - by < 10) { b->y = (s32)ry << FX; b->vy = 0; } else { b->vy += V(0.2); b->y += b->vy; } }
      by = PX(b->y);
      if (!C.inv && S.mode == M_PLAY && hits_cart(bx, by - 9, 6)) { die(1); return; }
      if (bx < PX(cam_x) - 30 || by > PX(cam_y) + PH + 30) b->k = 0;
      break;
    case SK_SHELL:
      if (b->t <= 40) {   /* y0 + (by - y0)(1 - (1 - t/40)^2) */
        s16 y0 = PX(b->vy), u = 40 - b->t; s16 k = 1600 - u * u;   /* (x 1600) */
        b->y = (s32)(y0 + (s16)((s32)(b->a - y0) * k / 1600)) << FX;
      }
      if (b->t == 40) {
        S.flash = 3; sfx(SFX_THUD); sparks(b->x, (s32)b->a << FX, 16, SHELL_C[b->c]);
        for (u8 i = 0; i < 7; i++) for (Shot *e = sh; e < sh + MAXSH; e++) if (!e->k) {
          e->k = SK_EMBER; seen |= SHK(SK_EMBER); e->x = b->x; e->y = (s32)b->a << FX; e->t = 0; e->cap = 0; e->c = b->c; e->b = 0x7FFF;
          e->vx = (s32)((s16)i - 3) * V(0.16) + (s32)((s16)rnd8() - 128) * 15;   /* +- 0.03 */
          e->vy = -V(0.55) + (s32)rnd8() * 25;                                  /* + 0 .. 0.1 */
          break;
        }
      }
      if (b->t > 150 || bx < PX(cam_x) - 30) b->k = 0;
      break;
    case SK_EMBER:
      if (on && in_beam(bx, by, 5) && ++b->cap >= (S.gm == 1 ? 2 : 3)) { b->k = 0; add_score(50, b->x, b->y - ((s32)8 << FX), HC_7); sparks(b->x, b->y, 4, SHELL_C[b->c]); sfx(SFX_FIZZ); break; }
      b->x += b->vx; b->vy += V(0.022); if (b->vy > V(0.8)) b->vy = V(0.8); b->y += b->vy;
      bx = PX(b->x); by = PX(b->y);
      /* (the rail under it: looked up every 8 frames, it drifts slowly) */
      if (!(b->t & 7) || b->b == 0x7FFF) b->b = rb(bx, by - 2);
      { s16 ry = b->b; if (ry != 0x7FFF && by >= ry - 1) { ry = rb(bx, by - 2); if (ry != 0x7FFF && by >= ry - 1) { b->k = 0; sparks(b->x, (s32)(ry - 1) << FX, 3, SHELL_C[b->c]); break; } b->b = ry; } }
      if (!C.inv && S.mode == M_PLAY && hits_cart(bx, by, 2)) { die(1); return; }
      if (by > PX(cam_y) + PH + 20 || bx < PX(cam_x) - 30) b->k = 0;
      break;
    }
  }
  sh_kinds &= ~SHK_STAGE | seen;
}


void pred_tick(void);   /* pred.c */
void shots_step(void) { step_shots(beam_on); if (S.mode == M_PLAY) far(8, pred_tick); }

#pragma clang attribute pop
