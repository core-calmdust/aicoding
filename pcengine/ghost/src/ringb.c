/* GHOST TRAIN (PC Engine): MR. MIDNIGHT's juggling balls in flight — game.js stepShots 'ball': lit long enough they
   fizzle; one that reaches the rail unlit bounces back along it towards the cart in low hops. Overlay bank 21 (ring.c
   calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank21" rodata=".rom_bank21.rodata"
#define TABSEC __attribute__((section(".rom_bank21.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
void ring_balls(void) {
  if (!(sh_kinds & SHK(SK_BALL))) return;
  u8 on = beam_on, seen = 0;
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    if (b->k != SK_BALL) continue;
    seen = 1;
    if (++b->t <= 0) continue;                            /* still in his hand */
    s16 bx = PX(b->x), by = PX(b->y);
    if (on && in_beam(bx, by, 10) && ++b->cap >= (easy() ? 3 : 8)) { b->k = 0; add_score(50, b->x, b->y - V(8), HC_7); sparks(b->x, b->y, 6, HC_M); sfx(SFX_FIZZ); continue; }
    /* (one that reaches the rail unlit bounces back along it towards the cart in low hops) */
    if (b->vy > 0) {
      s16 ry = rb(bx, by - 10);
      if (ry != 0x7FFF && by >= ry - 4 && PX(b->y - b->vy) <= ry + 2) { b->y = (s32)(ry - 4) << FX; b->a = 0x7FFF; b->vy = -V(1.7); b->vx = -V(0.7); b->c |= 0x80; sfx(SFX_BOING); }
    }
    b->x += b->vx; b->y += b->vy; b->vy += b->c & 0x80 ? V(0.12) : V(0.03);   /* (c bit 7: bounced) */
    bx = PX(b->x); by = PX(b->y);
    if (!C.inv && S.mode == M_PLAY && hits_cart(bx, by, 3)) { die(1); return; }
    s16 cx = PX(cam_x);
    if (by > PX(cam_y) + PH + 30 || bx < cx - 30 || bx > cx + 360) b->k = 0;
  }
  if (!seen) sh_kinds &= ~SHK(SK_BALL);
}

#pragma clang attribute pop
