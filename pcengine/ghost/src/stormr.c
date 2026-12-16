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
#define E 26                  /* the frames from the rides' start to the call, at the least (they ride the held pace that long, and 22 more) */
#define REACT (22 + E)
#define NS 25                 /* samples a ride: frames 0, 8, … 192 (E + 150 + 14, and some frames' wait for the call) */
#define SPF 1                 /* samples a frame (each ride's; the rides are one until REACT) */
#define K_PULL F(0.03)        /* (cart.c) */
#define K_SLOPE F(0.05)
#define K_VMIN V(0.7)
#define K_VMAX V(3.2)
typedef struct { s32 x, vx; s16 sl; s8 rail; u8 gi, si; } Ride;   /* (si: its segment on its rail, phys.c rail_y's) */
#define RD ((Ride *)pxo)                    /* (3 × 13 bytes of pred.c's 52) */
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
/* the ease's slope (phys.c EASES) / 32, for the rides' slope: 8 bits, so a short multiply */
TABSEC static const u8 ESL[257] = { 0, 2, 3, 5, 6, 8, 9, 11, 13, 14, 16, 17, 19, 20, 22, 23, 25, 27, 28, 30, 31, 33, 34, 36, 37, 39, 40, 42, 43, 45, 46, 48, 49, 50, 52, 53, 55, 56, 58, 59, 60, 62, 63, 64, 66, 67, 68, 70, 71, 72, 74, 75, 76, 78, 79, 80, 81, 82, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 106, 107, 108, 109, 110, 111, 111, 112, 113, 114, 114, 115, 116, 116, 117, 118, 118, 119, 119, 120, 121, 121, 122, 122, 123, 123, 123, 124, 124, 125, 125, 125, 126, 126, 126, 126, 127, 127, 127, 127, 127, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 128, 127, 127, 127, 127, 127, 126, 126, 126, 126, 125, 125, 125, 124, 124, 123, 123, 123, 122, 122, 121, 121, 120, 119, 119, 118, 118, 117, 116, 116, 115, 114, 114, 113, 112, 111, 111, 110, 109, 108, 107, 106, 106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95, 94, 93, 92, 91, 89, 88, 87, 86, 85, 84, 82, 81, 80, 79, 78, 76, 75, 74, 72, 71, 70, 68, 67, 66, 64, 63, 62, 60, 59, 58, 56, 55, 53, 52, 50, 49, 48, 46, 45, 43, 42, 40, 39, 37, 36, 34, 33, 31, 30, 28, 27, 25, 23, 22, 20, 19, 17, 16, 14, 13, 11, 9, 8, 6, 5, 3, 2, 0 };
/* the rail's slope at x (4.12) for a ride: phys.c rail_y's, without the height, by the ease's step below x and its
   slope / 32 (its segment kept in the ride: a ride only goes forward) */
static s16 ride_slope(Ride *r, u8 ri, s32 x) {
  const LRail *q = &RAILS[ri]; s16 px = PX(x);
  if (px < q->x0 || px >= q->x1) return 0;
  const LSeg *s = SEGS(q->seg); u8 n = q->nseg, c = r->si;
  if (c >= n || s[c].xa > px) c = 0;
  while ((u8)(c + 1) < n && s[c + 1].xa <= px) c++;
  r->si = c; s += c;
  u16 dx = (u16)(px - s->xa);
  u16 t = dx < 256 ? (u16)(mulu16(dx, s->inv) >> 8) : (u16)(((u32)dx * s->inv) >> 8);   /* (the step: 0 … 255) */
  return (s16)(muls16(s->k, ESL[t > 256 ? 256 : t]) >> 7);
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
  if ((s8)ri != r->rail) r->si = 0;
  r->rail = (s8)ri; r->x = nx; r->sl = ride_slope(r, ri, nx);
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
  for (u8 p = 0; p < 3; p++) { Ride *r = &RD[p]; r->x = C.x; r->vx = C.vx; r->sl = rail_s; r->rail = C.rail; r->gi = 0; r->si = 0; SMP(p, 0) = near_gap(r, PX(C.x)) << 7; }
  pkind = 5; BS.th_k = 1; BS.th_f0 = frame; BS.th_ride = 1;
  return 1;
}
/* SPF samples of each ride (8 frames on each); until REACT the three are one (the held pace), so ride 0 alone, copied.
   0: the held pace runs into broken rail or the air where every call would need it whole (no call from this start) */
static u8 ride_sample(void) {
  for (u8 j = 0; j < SPF && BS.th_k < NS; j++) {
    u8 k = BS.th_k, one = ((u16)(k - 1) << 3) < REACT;
    for (u8 p = 0; p < 3; p++) {
      Ride *r = &RD[p];
      if (one && p) { *r = RD[0]; SMP(p, k) = SMP(0, k); continue; }
      s16 x0 = PX(r->x);
      u8 ok = rstep(r, pace(one || !p ? BS.th_in : other(BS.th_in, p - 1)));
      s16 x = PX(r->x);
      SMP(p, k) = (u8)(x - x0) | (!ok || near_gap(r, x) ? 0x80 : 0);
    }
    BS.th_k = k + 1;
    /* (call() looks at ride 0 from frame 10 + e to T + e + 14, T ≥ 90: bad anywhere in there for the least wait, none fits) */
    if ((SMP(0, k) & 0x80) && (u16)(k << 3) >= 10 + E + 8 && (u16)(k << 3) <= 90 + E + 14) return 0;
  }
  return 1;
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
  u8 any = 0, far45 = 0, farE = 0;
  FOR_STRIKES(b) { any = 1; if (b->t > 45) { far45 = 1; if (b->t > 45 + E) farE = 1; } }
  /* the browser's: a call may be made when n && t > 20 && t − callT > 50 && no strike to fall in more than 45 frames;
     the rides start E frames before that can first be so, to call as soon as it is */
  if (!BS.th_n || farE || t <= 20 - E || t - BS.th_callt <= 50 - E) { if (BS.th_ride) { BS.th_ride = 0; pkind = 0; } return; }
  if (!BS.th_ride) { if (ride_start()) { BS.th_pair = fast && !(BS.th_n & 1) && !any; BS.th_x0 = PX(C.x); } return; }
  if (BS.th_k < NS) { if (!ride_sample()) { BS.th_ride = 0; pkind = 0; } return; }
  u16 e = (u16)(frame - BS.th_f0);
  if (e > 40) { BS.th_ride = 0; pkind = 0; return; }   /* (waited too long: the rides cover too little ahead) */
  if (e < E || t <= 20 || t - BS.th_callt <= 50 || far45) return;
  u8 k = call(BS.th_pair && !any);
  BS.th_ride = 0; pkind = 0;
  if (k) { BS.th_n--; BS.th_callt = t; sfx(SFX_SPIT); }
}
#pragma clang attribute pop
