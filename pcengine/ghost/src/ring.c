/* GHOST TRAIN (PC Engine): MR. MIDNIGHT, the boss of stage 4 — game.js stepRing, ringFlight. He floats in the upper
   right keeping pace with the cart; hat down he juggles, lobs balls at the cart (each timed, from a ride ahead of the
   cart, pred.c, to come down while it is on whole rail, and marked where it will land) or lets popcorn out of his cape;
   hat up his face is the weak point. Overlay bank 20 (boss.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "spr.h"
#include "../build/spr.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank20" rodata=".rom_bank20.rodata"
#define TABSEC __attribute__((section(".rom_bank20.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
static Shot *shot_new(void) { for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) { b->cap = 0; b->t = 0; return b; } return 0; }
/* v eased toward to by k/256 a frame (16.16; |to − v| under 512 px) */
static void ease(s32 *v, s32 to, u8 k) { *v += muls16((s16)((to - *v) >> 10), k) << 2; }

/* ---------------- MR. MIDNIGHT ---------------- */
/* the ride ahead (pred.c): its samples covering frames [a, b] from its start all on whole rail */
extern u8 scratch[];
#define PSUM scratch          /* (the bad samples before each: psum(), when the ride is read; scratch is free in the step) */
static void psum(void) { u8 n = 0; for (u8 k = 0; k < PN; k++) { PSUM[k] = n; n += PBAD(k) & 1; } PSUM[PN] = n; }
static u8 pclear(s16 a, s16 b) {
  if (a < 0) a = 0;
  u8 k0 = (u8)(a >> 2), k1 = (u8)((b + 3) >> 2); if (k1 >= PN) return 0;
  return PSUM[k1 + 1] == PSUM[k0];
}
/* game.js ringFlight: a flight time near tt for a ball thrown after `wait` frames that comes down while the cart is on
   whole rail from 30 frames before till 12 after (d: the ride ahead's frames already gone); 0: none */
static s16 ring_flight(s16 tt, s16 wait, u16 d) {
  s16 b0 = (s16)d + wait - 30;   /* (pclear(b0 + t, b0 + t + 42), inline) */
  for (u8 dd = 0; dd <= 48; dd += 2)
    for (u8 j = 0; j < 2; j++) {
      s16 t = j ? tt - dd : tt + dd; if (t < 56 || t > 118) continue;
      s16 a = b0 + t; u8 k1 = (u8)((a + 45) >> 2); if (k1 >= PN) continue;
      u8 k0 = a < 0 ? 0 : (u8)(a >> 2);
      if (PSUM[k1 + 1] == PSUM[k0]) return t;
    }
  return 0;
}
static const u16 RCP_TT[63] TABSEC = {37449, 36792, 36158, 35545, 34953, 34380, 33825, 33288, 32768, 32264, 31775, 31301, 30840, 30394, 29959, 29537, 29127, 28728, 28340, 27962, 27594, 27236, 26887, 26546, 26214, 25891, 25575, 25267, 24966, 24672, 24385, 24105, 23831, 23564, 23302, 23046, 22795, 22550, 22310, 22075, 21845, 21620, 21400, 21183, 20972, 20764, 20560, 20361, 20165, 19973, 19784, 19600, 19418, 19240, 19065, 18893, 18725, 18559, 18396, 18236, 18079, 17924, 17772};   /* 2^21 / tt, tt 56 .. 118 */
/* (dx << 16) / tt without a division */
static s32 per_tt(s16 dx, s16 tt) { u16 a = (u16)(dx < 0 ? -dx : dx); s32 p = (s32)(mulu16(a, RCP_TT[tt - 56]) >> 5); return dx < 0 ? -p : p; }
static const u8 LX_AHEAD[3] = { 8, 56, 100 };
/* ball i of a throw (game.js throws them all at once, each after i · 24 frames: here one a frame, its wait one frame
   shorter for each frame later, so that each comes down when it would have; d: the ride ahead's frames gone) */
static void ring_throw(u16 d, u8 i) {
  s16 w = (s16)(i * 23);
  s16 tt = ring_flight(70 + i * 8, w, d); if (!tt) return;
  s32 bx = cam_x + BS.sx - V(30), by = cam_y + BS.sy + V(30);
  u16 f = d + (u16)tt + (u16)w; u8 k = (u8)(f >> 2), r = (u8)(f & 3);
  s16 ax = PXK(k) + (s16)(((s16)(PXK(k + 1) - PXK(k)) * r) >> 2), ay = (s16)PY_(k) + (s16)(((s16)(PY_(k + 1) - PY_(k)) * r) >> 2);
  s16 lx = ax + LX_AHEAD[i], dx = lx - PX(bx), dy = (ay - 16) - PX(by);
  Shot *b = shot_new(); if (!b) return;
  b->k = SK_BALL; sh_kinds |= SHK(SK_BALL); b->x = bx; b->y = by; b->vx = per_tt(dx, tt); b->vy = per_tt(dy, tt) - (s32)mulu16(983, (u16)tt);
  b->t = -w; b->c = i; b->a = lx; b->b = ay;   /* (the mark where it comes down) */
  if (!(BS.tq & 8)) { BS.tq |= 8; sfx(SFX_TOSS); }
}
static void ring_pop(void) {
  u8 fast = BS.hp < (BS.max >> 1), n = fast && !easy() ? 5 : 4;
  s32 wx = cam_x + BS.sx, wy = cam_y + BS.sy;
  S.packs++; S.pack_caught[S.packs & 7] = 0;
  u8 i = 0;
  for (Ghost *g = gh; g < gh + MAXGH && i < n; g++) {
    if (g->st) continue;
    g->k = G_POP; g->cap = 0; g->lit = 0; g->gi = 255; g->ct = 0; g->vx = g->vy = 0; g->e = 1;
    g->x = wx - V(10) + ((s32)(i * 6) << FX); g->y = wy + V(30); g->by = wy + ((s32)(40 + i * 6) << FX);
    g->t = -(s16)(i * 6); g->st = GS_FREE; g->pack = S.packs & 7; g->n = n; i++;
  }
  sfx(SFX_CAPE);
}
static void ring_moves(void) {
  s16 csy = PX(C.y - cam_y);
  u8 open = BS.st == BS_OPEN;
  u16 t = (u16)BS.t;
  s16 s1 = sin8((u8)(t + ((t * 19) >> 10)));                     /* sin(t / 40) */
  s16 ty = csy - (open ? 86 : 108); if (ty < -6) ty = -6;
  s32 tys = ((s32)ty << FX) + (open ? ((s32)s1 << 8) + ((s32)s1 << 9) : (s32)s1 << 11);   /* + sin × 3 or 8 */
  s32 tx = open ? V(178) : V(220);
  if (BS.st == BS_ENTER) { ease(&BS.sx, tx, 10); BS.sy = tys; if (BS.t > 90) { BS.st = BS_CLOSED; BS.t = 0; } return; }
  { s16 s2 = sin8((u8)(mulu16(t, 149) >> 8));                     /* sin(t / 70) */
    ease(&BS.sx, tx + (open ? (s32)s2 * 6 : (s32)s2 * 24) * 256, 15); ease(&BS.sy, tys, 20); }
  u8 fast = BS.hp < (BS.max >> 1), hard = !easy();
  s32 wx = cam_x + BS.sx, wy = cam_y + BS.sy;
  if (BS.st == BS_CLOSED) {
    /* tricks: juggling balls lobbed at the cart (a wind-up of 26 frames first), or a cape full of popcorn */
    s16 bt = BS.t;
    if (bt == 40 - 26 || ((fast || hard) && bt == (fast ? 92 : 125) - 26) || (fast && hard && bt == 145 - 26)) { BS.wind = 26; BS.thr = 0; BS.nth = bt < 60 ? 0 : bt < 130 ? 1 : 2; sfx(SFX_HAT); }
    if (BS.wind > 1) BS.wind--;
    if (bt == (fast ? 128 : hard ? 165 : 120) && ((BS.cyc & 1) || fast || hard)) BS.pend = 1;
    /* (the throw and the popcorn wait for a ride ahead: the wind-up's last frame held until it is made, the popcorn
        until the cart has a long run of whole rail ahead; pred.c) */
    if (((BS.wind && BS.wind <= 14) || BS.pend) && !pkind) pred_req = 1;
    if (BS.wind == 1 && ++BS.thr > 40) BS.wind = 0;   /* (no ride ahead made in time: no throw) */
    if (pkind == 4) {
      u16 d = frame - pf0; u8 used = 0;
      psum();
      if (BS.wind == 1) { u8 n = fast || (hard && BS.nth >= 1) ? 3 : 2; BS.tq = 0x80 | (n << 4); BS.wind = 0; }
      if (BS.tq) {   /* (a ball a frame: the ride ahead is kept till the last) */
        u8 i = BS.tq & 3; ring_throw(d, i);
        if (++i < ((BS.tq >> 4) & 3)) BS.tq = (BS.tq & 0xFC) | i; else { BS.tq = 0; used = 1; }
      }
      if (BS.pend) { used = 1; if (pclear((s16)d + 10, (s16)d + 120)) { BS.pend = 0; ring_pop(); } }
      if (used || (d > 40 && !BS.tq)) pkind = 0;
    }
    if (bt > (fast ? 150 : 190) + (BS.pend ? 30 : 0) && !BS.tq) { BS.st = BS_OPEN; BS.t = 0; BS.pend = 0; sfx(SFX_HAT); }
  } else {
    /* hat raised: his face is the weak point */
    s16 fx_ = PX(wx), fy = PX(wy) + 18;
    if (in_beam(fx_, fy, 12)) {
      BS.hp -= easy() ? 12 : 10; BS.hit = 4;
      if (frame % 6 == 0) sfx(SFX_BOSSHIT);
      if ((frame & 3) == 0) sparks(wx + ((s32)((s16)((rnd8() * 20) >> 8) - 10) << FX), (s32)fy << FX, 2, HC_L);
    }
    if (BS.hp <= 0) { BS.kill = 1; BS.cf_x = fx_; BS.cf_y = fy; return; }   /* (boss.c: bossDie) */
    /* (2026-12-18 eased from 110 / 64 / 78; t stays under 256 here, and the 8-bit compare keeps bank 20 in its 8 KB) */
    if ((u8)BS.t > (u8)(easy() ? 116 : fast ? 72 : 88)) { BS.st = BS_CLOSED; BS.t = 0; BS.cyc++; }
  }
}

void ring_step(void) { ring_moves(); }   /* (the balls: ringb.c, boss.c calls it) */
/* his juggling while the hat is down, faster and higher in the wind-up, with a "!" over his hand */
void ring_juggle(void) {
  s16 x = PX(BS.sx + FX_HALF), y = PX(BS.sy + FX_HALF) + PY; u8 any = scratch[0];   /* (bossv.c: a shot of his drawn) */
  u8 wind = BS.wind > 0;
  if (!any) {
    u8 a0 = wind ? (u8)(mulu16(frame, 3477) >> 8) : (u8)(mulu16(frame, 1490) >> 8);   /* f / 3, f / 7 (radians) */
    for (u8 k = 0; k < 3; k++) {
      u8 a = a0 + (u8)(k * 85);
      s16 bx = x - 32 + (s16)((cos8(a) * (wind ? 9 : 7)) >> 8), by = y + (wind ? 20 : 28) + (s16)((sin8(a) * (wind ? 16 : 12)) >> 8);
      spr_put(SP_JBALLP + k, bx - 4, by - 4, SA_FRONT);
      if (wind) spr_put((frame >> 1) & 1 ? SP_JGLOWL : SP_JGLOWM, bx - 6, by - 6, SA_FRONT);
    }
  }
  if (wind) spr_put(SP_JWIND0 + ((frame >> 2) & 1), x - 32 - 8, y - 6 - ((frame >> 2) & 1) - 8, SA_FRONT);
}

#pragma clang attribute pop
