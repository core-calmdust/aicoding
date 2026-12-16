/* GHOST TRAIN (PC Engine): THE MANOR's shots — game.js stepShots 'furn' (its furniture: thrown, down on the rail, lit
   to pieces; manor.c throws it) and 'orb' (the eye's). Overlay bank 29 (boss.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank29" rodata=".rom_bank29.rodata"
#define TABSEC __attribute__((section(".rom_bank29.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
#define FL 44                 /* a piece's flight (manor.c) */
#define G_FURN V(0.12)

/* ---------------- its shots: the furniture and the orbs (game.js stepShots) ---------------- */
void manor_shots(void) {
  if (!(sh_kinds & (SHK(SK_FURN) | SHK(SK_ORB)))) return;
  u8 on = beam_on, seen = 0; s16 cxo = PX(cam_x);
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    u8 k = b->k;
    if (k == SK_FURN) {
      seen |= 1;
      if (b->c & 0x80) continue;   /* (still in the house's mouth) */
      /* in the air it follows its throw; once down it sits on the rail. Light it to smash it; touch it and the cart
         is wrecked (a jump must clear it) */
      b->t++;
      u8 robe = b->c & 1, W2 = robe ? 8 : 6, H = robe ? 24 : 12, need = robe ? (easy() ? 10 : 18) : (easy() ? 5 : 10);
      if (!(b->c & 2)) {
        b->x += b->vx; b->vy += G_FURN; b->y += b->vy;
        if (b->t >= FL) { b->c |= 2 | (6 << 2); b->x = (s32)b->a << FX; b->y = (s32)b->b << FX; if (S.shake < 4) S.shake = 4; sfx(SFX_THUD); sparks(b->x, b->y - V(2), 6, HC_9); }
      } else if (b->c & 0x1C) b->c -= 4;
      s16 bx = PX(b->x), by = PX(b->y);
      if (on && in_beam(bx, by - (H >> 1), W2 + 3)) {
        if (frame % 6 == 0) sfx(SFX_BOSSHIT);
        if (++b->cap >= need) { b->k = 0; add_score(robe ? 500 : 200, b->x, (s32)(by - H - 6) << FX, HC_7); sparks(b->x, (s32)(by - (H >> 1)) << FX, robe ? 18 : 10, HC_9); sfx(SFX_GLASS); continue; }
      }
      if ((b->c & 2) && !C.inv && S.mode == M_PLAY) {
        s16 cx = PX(C.x), cy = PX(C.y);
        if (cx + 16 > bx - W2 && cx - 14 < bx + W2 && cy - 2 > by - H && cy - 26 < by) { die(1); return; }
      }
      if (bx < cxo - 40) b->k = 0;
    } else if (k == SK_ORB) {
      seen |= 2;
      b->t++;
      s16 bx = PX(b->x), by = PX(b->y);
      if (on && in_beam(bx, by, 5) && ++b->cap >= 4) { b->k = 0; add_score(50, b->x, b->y - V(8), HC_7); sparks(b->x, b->y, 6, HC_X); sfx(SFX_FIZZ); continue; }
      b->x += b->vx + C.vx; b->y += b->vy;   /* (it drifts at its own pace, carried along with the house and the cart) */
      bx = PX(b->x); by = PX(b->y);
      if (!C.inv && S.mode == M_PLAY && hits_cart(bx, by, 3)) { die(1); return; }
      if (by > PX(cam_y) + PH + 30 || bx < cxo - 30 || bx > cxo + 360) b->k = 0;
    }
  }
  if (!(seen & 1)) sh_kinds &= ~SHK(SK_FURN);
  if (!(seen & 2)) sh_kinds &= ~SHK(SK_ORB);
}
#pragma clang attribute pop
