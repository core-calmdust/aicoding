/* GHOST TRAIN (PC Engine): where THUNDERHEAD calls his bolts down — game.js stormCall. The spot where the cart would be
   T frames on at the pace it is held at, so it has to change pace: only if speeding up or braking (begun REACT frames
   late) takes it CLR px clear of the spot at T on whole rail, and the rail round the spot is whole; a pair, when asked
   for: one where speeding up would take the cart and one where braking would. The browser rides three copies of the
   cart ahead on the spot; here they ride together over the frames after the call is wanted (8 frames a sample, as the
   frame has time: pred.c's buffers, pkind 5 while they are ours), and the call is made E frames after they started,
   from where they were then (the player held the pace those frames too).
   Overlay bank 26 (storm.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank26" rodata=".rom_bank26.rodata"
#define TABSEC __attribute__((section(".rom_bank26.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u8 scratch[];
STRIKE_TAB(TABSEC);

/* ---------------- the rides ahead (stormCall's run) ---------------- */
#define E 28                  /* the frames from the rides' start to the call (they ride the held pace that long, and 22 more) */
#define REACT (22 + E)
#define NS 25                 /* samples a ride: frames 0, 8, … 192 (E + 150 + 14) */
#define K_PULL F(0.03)        /* (cart.c) */
#define K_SLOPE F(0.05)
#define K_VMIN V(0.7)
#define K_VMAX V(3.2)
typedef struct { s32 x, vx; s16 sl; s8 rail; u8 gi; } Ride;
#define RD ((Ride *)pxo)                    /* (3 × 12 bytes of pred.c's 52) */
#define SMP(p, k) (((u8 *)ppy)[(p) * NS + (k)])   /* (a sample: bits 0-4 px on since the last, bit 7 off the rail or near broken rail) */
#define GAPR 43               /* (stormCall's 30 px, and the 13 a sample can step over) */

/* broken rail within GAPR of x (the gaps in x order: tools/level.js; a ride only goes forward) */
static u8 near_gap(Ride *r, s16 x) {
  u8 n = (u8)LV(LH_NGAPS);
  const LGap *g = GAPS + r->gi;
  while (r->gi < n && (s16)(g->x + g->w) <= x - GAPR) { r->gi++; g++; }
  for (u8 i = r->gi; i < n && (s16)g->x < x + GAPR; i++, g++) if ((s16)(g->x + g->w) > x - GAPR) return 1;
  return 0;
}
/* 8 frames of a ride at the pace want, in one step (0: the rail ends) */
static u8 rstep(Ride *r, s32 want) {
  if (r->rail < 0) return 0;
  u8 ri = (u8)r->rail;
  s32 dv = mulfx(want - r->vx, K_PULL) + (muls16(K_SLOPE, r->sl) >> 8);
  r->vx += dv << 3; if (r->vx < K_VMIN) r->vx = K_VMIN; else if (r->vx > K_VMAX) r->vx = K_VMAX;
  s32 nx = r->x + (r->vx << 3);
  for (;;) {
    const LRail *q = &RAILS[ri];
    if (nx < ((s32)q->x1 << FX)) break;
    if (!q->nnext) { r->rail = -1; return 0; }
    ri = q->def;
  }
  r->rail = (s8)ri; r->x = nx; rail_y(ri, nx); r->sl = rail_s;
  return 1;
}
static s32 pace(u8 k) { return k == 1 ? sp_fast : k == 2 ? sp_slow : sp_cruise; }
/* the other two paces than the held one (0 cruise, 1 fast, 2 slow) */
static u8 other(u8 cur, u8 i) { return cur == 1 ? (i ? 2 : 0) : cur == 2 ? (i ? 0 : 1) : (i ? 2 : 1); }
/* the rides from the cart as it is (none while it is in the air) */
static u8 ride_start(void) {
  if (C.rail < 0 || pkind) return 0;
  BS.th_in = (pad & P_R) ? 1 : (pad & P_L) ? 2 : 0;
  rail_y((u8)C.rail, C.x);
  for (u8 p = 0; p < 3; p++) { Ride *r = &RD[p]; r->x = C.x; r->vx = C.vx; r->sl = rail_s; r->rail = C.rail; r->gi = 0; SMP(p, 0) = near_gap(r, PX(C.x)) << 7; }
  pkind = 5; BS.th_k = 1; BS.th_f0 = frame; BS.th_ride = 1;
  return 1;
}
/* a sample of each ride (8 frames on) */
static void ride_sample(void) {
  u8 k = BS.th_k;
  for (u8 p = 0; p < 3; p++) {
    Ride *r = &RD[p]; s16 x0 = PX(r->x);
    u8 ok = rstep(r, pace(((u16)(k - 1) << 3) < REACT || !p ? BS.th_in : other(BS.th_in, p - 1)));
    s16 x = PX(r->x);
    SMP(p, k) = (u8)(x - x0) | (!ok || near_gap(r, x) ? 0x80 : 0);
  }
  BS.th_k = k + 1;
}
/* the rides' samples as x (scratch: s16 [3][NS], the course's px) */
#define RX(p, k) (((s16 *)scratch)[(p) * NS + (k)])
static s16 x_at(u8 p, s16 f) { u8 k = (u8)(f >> 3), r = (u8)f & 7; s16 a = RX(p, k); return a + (s16)(mulu8((u8)(RX(p, k + 1) - a), r) >> 3); }   /* (a sample to the next: under 26 px) */
/* broken rail or the air on a ride over frames 10 + e … b (fb: each ride's first such sample from 10 + e, call) */
#define bad(p, b) (fb[p] <= (u8)(((b) + 7) >> 3))
/* a ride into a bolt already called (frames t − 2 … t + 12 of it, within 20 px) */
static u8 hit(u8 p, s16 e) {
  FOR_STRIKES(b) {
    s16 f0 = b->t + e - 2, f1 = b->t + e + 12; if (f0 < 0) f0 = 0; if (f1 > (NS - 1) * 8 - 1) f1 = (NS - 1) * 8 - 1;
    s16 kx = PX(b->x), a = x_at(p, f0), c = x_at(p, f1);   /* (a ride only goes forward) */
    if (c > kx - 20 && a < kx + 20) return 1;
  }
  return 0;
}
/* a spot to strike: no broken rail within 40 px, rail under it (its y; 0x7FFF: none) */
static s16 spot(s16 x) {
  const LGap *g = GAPS; u8 n = (u8)LV(LH_NGAPS);
  for (u8 i = 0; i < n && (s16)g->x < x + 40; i++, g++) if ((s16)(g->x + g->w) > x - 40) return 0x7FFF;   /* (in x order) */
  return rb(x, PX(cam_y) - 60);
}
static Shot *strike(s16 x, s16 y, u8 T) {
  if (!(sh_kinds & SHK(SK_BOLT))) th_mask = 0;
  for (u8 i = 0; i < MAXSH; i++) { Shot *b = (Shot *)((u8 *)sh + SHO[i]); if (b->k) continue; th_mask |= 1u << i; b->k = SK_BOLT; sh_kinds |= SHK(SK_BOLT); b->x = (s32)x << FX; b->y = (s32)y << FX; b->t = T; b->a = T; b->vy = 0xFFFF / T; b->c = 0; b->b = 0; b->cap = 0; return b; }
  return 0;
}
static u8 nfree(void) { u8 n = 0; for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) n++; return n; }
/* the call, E (or more) frames after the rides started: the bolts it calls (0: none fair) */
TABSEC static const u8 TS[7] = { 110, 100, 120, 90, 130, 140, 150 };
#define CLR 26
static u8 call(u8 pair) {
  s16 e = (s16)(frame - BS.th_f0);
  u8 fb[3], k0 = (u8)((10 + e) >> 3);
  for (u8 p = 0; p < 3; p++) { s16 x = 0; fb[p] = 255; for (u8 k = 0; k < NS; k++) { u8 v = SMP(p, k); if (k) x += v & 0x1F; RX(p, k) = x; if ((v & 0x80) && k >= k0 && fb[p] == 255) fb[p] = k; } }
  s16 base = BS.th_x0;   /* (the samples from where the rides started) */
  for (u8 i = 0; i < 7; i++) {
    s16 T = TS[i], f = T + e; if (f + 14 > (NS - 1) * 8) continue;
    s16 x = x_at(0, f), a = x_at(1, f), b = x_at(2, f); u8 fp = a > b ? 1 : 2, sp = a > b ? 2 : 1;
    s16 fx = a > b ? a : b, bx = a > b ? b : a;
    if (bad(0, f + 14)) continue;
    if (pair) {
      if (fx - x < CLR + 6 || x - bx < CLR + 6) continue;
      s16 ya = spot(base + fx), yb = spot(base + bx); if (ya == 0x7FFF || yb == 0x7FFF || spot(base + x) == 0x7FFF) continue;
      if (nfree() < 2) return 0;
      strike(base + fx, ya, (u8)T); strike(base + bx, yb, (u8)T); return 2;
    }
    u8 fok = fx - x > CLR && !bad(fp, f + 14) && !hit(fp, e), sok = x - bx > CLR && !bad(sp, f + 14) && !hit(sp, e);
    if (!fok && !sok) continue;
    s16 y = spot(base + x); if (y == 0x7FFF) continue;
    return strike(base + x, y, (u8)T) ? 1 : 0;
  }
  return 0;
}

/* a frame of the charge (storm.c): the strikes called, one at a time, each when it can be dodged fairly (the next may
   be called while one is still to fall, once that one is close) */
void storm_ride(void) {
  u8 fast = BS.hp < (BS.max >> 1); s16 t = BS.t;
  u8 any = 0, far45 = 0;
  FOR_STRIKES(b) { any = 1; if (b->t > 45) far45 = 1; }
  if (BS.th_n && t > 20 && t - BS.th_callt > 50 && !far45) {
    if (!BS.th_ride) { if (ride_start()) { BS.th_pair = fast && !(BS.th_n & 1) && !any; BS.th_x0 = PX(C.x); } }
    else {
      if (BS.th_k < NS) ride_sample();   /* (a sample a frame: NS in E frames) */
      if (BS.th_k >= NS && (u16)(frame - BS.th_f0) >= E) {
        u8 k = call(BS.th_pair && !any);
        BS.th_ride = 0; pkind = 0;
        if (k) { BS.th_n--; BS.th_callt = t; sfx(SFX_SPIT); }
      }
    }
  } else if (BS.th_ride) { BS.th_ride = 0; pkind = 0; }
}
#pragma clang attribute pop
