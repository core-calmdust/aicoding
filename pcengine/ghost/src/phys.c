/* GHOST TRAIN (PC Engine): the cart on its rails — bitbox/games/ghost/physics.js in fixed point (positions px·4096,
   speeds 4.12). A rail is a list of cosine-eased segments (tools/level.js); the cart rides one, flies off the end of a
   broken one, takes ↑/↓/neither at a fork, jumps (held: higher), lands on whatever rail it comes down on. */
#include "game.h"
#include "../build/tab.h"

u8 lvl[LVL_MAX] NOZP;

/* the constants (physics.js K) */
#define K_PULL F(0.03)
#define K_SLOPE F(0.05)
#define K_AIRPULL F(0.008)
#define K_JUMP V(4.0)
#define K_GHOLD V(0.17)
#define K_GREL V(0.45)
#define K_GFALL V(0.28)
#define K_VFALL V(5)
#define K_VMIN V(0.7)
#define K_VMAX V(3.2)
#define K_COYOTE 6
#define K_BUFFER 8

s32 sp_cruise, sp_fast, sp_slow;
/* the speeds by loop (stages.js setSpeeds): ×1.1 on the 2nd loop, ×1.2 from the 3rd; EASY cruises at 1.45 */
void lvl_speeds(u8 round, u8 easy) {
  u8 k = easy || round <= 1 ? 10 : round == 2 ? 11 : 12;
  sp_cruise = easy ? V(1.45) : V(1.6) / 10 * k;
  sp_fast = V(2.4) / 10 * k;
  sp_slow = V(1.0) / 10 * k;
}

/* the rail's height at x (16.16) and its slope (rail_s, 4.12) */
s16 rail_s;
static u8 ry_ri = 255, ry_si;   /* (the last rail and segment) */
s32 rail_y(u8 ri, s32 x) {
  const LRail *r = &RAILS[ri];
  s16 px = PX(x);
  if (px < r->x0) { rail_s = 0; return (s32)r->y0 << FX; }
  if (px >= r->x1) { rail_s = 0; return (s32)r->y1 << FX; }
  const LSeg *s = SEGS(r->seg);
  /* (its segment: the last one found on this rail, or the next, as a ride goes; else looked for) */
  u8 lo, n = r->nseg, c = ry_ri == ri ? ry_si : 255;
  if (c < n && s[c].xa <= px && (c + 1 == n || s[c + 1].xa > px)) lo = c;
  else if (c + 1 < n && s[c + 1].xa <= px && (c + 2 == n || s[c + 2].xa > px)) lo = c + 1;
  else { u8 hi = n - 1; lo = 0; while (lo < hi) { u8 m = (u8)(lo + hi + 1) >> 1; if (s[m].xa <= px) lo = m; else hi = m - 1; } }
  ry_ri = ri; ry_si = lo;
  s += lo;
  u32 dx = (u32)(x - ((s32)s->xa << FX)) >> 8;         /* px · 256 */
  u32 p = mulu16((u16)dx, s->inv); u8 dh = (u8)(dx >> 16);
  if (dh) p += (u32)(dh * s->inv) << 16;                /* (segments wider than 255 px) */
  u16 t = (u16)(p >> 8);                                /* 0 .. 65535 over the segment */
  u8 i = t >> 8, f = (u8)t;
  u16 e0 = EASE[i], s0 = EASES[i];
  u16 e = e0 + (mulu8((u8)(EASE[i + 1] - e0), f) >> 8);
  s16 sd = (s16)(EASES[i + 1] - s0);
  u16 sn = sd >= 0 ? s0 + (mulu8((u8)sd, f) >> 8) : s0 - ((mulu8((u8)-sd, f) + 255) >> 8);
  rail_s = (s16)(muls16(s->k, (s16)sn) >> 12);
  return ((s32)s->ya << FX) + (muls16(s->dy, (s16)e) << 4);
}

/* the rail under x nearest below y (its height ≥ y - 1), from the track's per-column heights (px); 0x7FFF if none */
typedef struct { s16 x0, x1; u16 yofs, pofs, npost; s16 ex, ey, sx, sy; } TRail;
#define TRK ((const u8 *)0x4000)
s16 rail_below(s16 x, s16 y) {
  const u8 *T = TRK;
  const u16 *bt = (const u16 *)(T + *(const u16 *)(T + 4));
  s16 k = x >> 6; if (k < 0) k = 0; if ((u16)k > bt[0]) k = (s16)bt[0];
  const u8 *bl = T + bt[1 + k];
  const TRail *R = (const TRail *)(T + 6);
  s16 best = 0x7FFF;
  for (u8 n = *bl++; n; n--) {
    const TRail *r = &R[*bl++];
    if (x < r->x0 || x >= r->x1) continue;
    s16 ry = T[r->yofs + (x - r->x0)];
    if (ry >= y - 1 && ry < best) best = ry;
  }
  return best;
}
