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
s32 rail_y(u8 ri, s32 x) {
  const LRail *r = &RAILS[ri];
  s16 px = PX(x);
  if (px < r->x0) { rail_s = 0; return (s32)r->y0 << FX; }
  if (px >= r->x1) { rail_s = 0; return (s32)r->y1 << FX; }
  const LSeg *s = SEGS(r->seg);
  u8 lo = 0, hi = r->nseg - 1;
  while (lo < hi) { u8 m = (u8)(lo + hi + 1) >> 1; if (s[m].xa <= px) lo = m; else hi = m - 1; }
  s += lo;
  u32 dx = (u32)(x - ((s32)s->xa << FX)) >> 8;         /* px · 256 */
  u16 t = (u16)((dx * s->inv) >> 8);                    /* 0 .. 65535 over the segment */
  u8 i = t >> 8, f = (u8)t;
  u16 e0 = EASE[i], s0 = EASES[i];
  u16 e = e0 + (u16)(((u16)(EASE[i + 1] - e0) * f) >> 8);
  s16 sd = (s16)(EASES[i + 1] - s0);
  u16 sn = (u16)((s16)s0 + (s16)(((s32)sd * f) >> 8));
  rail_s = (s16)(((s32)s->k * sn) >> 12);
  return ((s32)s->ya << FX) + (((s32)s->dy * e) << 4);
}

/* one 60 Hz step; returns the events (EV_*) */
u8 cart_step(Cart *c, u8 in) {
  u8 ev = 0;
  s32 want = (in & IN_R) ? sp_fast : (in & IN_L) ? sp_slow : sp_cruise;
  if (in & IN_JP) c->buf = K_BUFFER;
  if (c->rail >= 0) {
    u8 ri = (u8)c->rail;
    rail_y(ri, c->x);
    s16 sl = rail_s;
    c->vx += mulfx(want - c->vx, K_PULL) + (((s32)K_SLOPE * sl) >> 8);
    if (c->vx < K_VMIN) c->vx = K_VMIN; else if (c->vx > K_VMAX) c->vx = K_VMAX;
    if (c->buf) {
      c->buf = 0; c->vy = mulfx(c->vx, sl) - K_JUMP; c->rail = -1; c->jumping = 1; c->air = 0; c->coy = 0;
      c->y += c->vy; c->x += c->vx; return EV_JUMP;
    }
    s32 nx = c->x + c->vx;
    for (;;) {
      const LRail *r = &RAILS[ri];
      s32 x1 = (s32)r->x1 << FX;
      if (nx < x1) break;
      if (!r->nnext) {   /* the rail is broken here: fly off with the rail's own motion */
        rail_y(ri, x1 - 1);
        c->rail = -1; c->jumping = 0; c->air = 0; c->coy = K_COYOTE; c->vy = mulfx(c->vx, rail_s);
        c->x = nx; c->y = ((s32)r->y1 << FX) + (((s32)(s16)(c->vy >> 4) * (s16)((nx - x1) >> 4) / (s16)(c->vx >> 4)) << 4);
        return EV_OFF;
      }
      u8 q = (in & IN_U) ? r->up : (in & IN_D) ? r->down : r->def;
      if (r->nnext > 1) ev |= EV_FORK;
      ri = q; c->rail = (s8)q;
    }
    s32 ox = c->x; c->x = nx; c->y = rail_y(ri, nx);
    if ((s16)(nx >> (FX + 4)) != (s16)(ox >> (FX + 4))) ev |= EV_CLACK;
    return ev;
  }
  /* in the air */
  c->air++;
  if (c->coy) { c->coy--; if (c->buf) { c->buf = 0; c->coy = 0; c->vy = (c->vy < 0 ? c->vy : 0) - K_JUMP; c->jumping = 1; ev |= EV_JUMP; } }
  if (c->buf) c->buf--;
  c->vy += c->vy < 0 ? (c->jumping && (in & IN_JH) ? K_GHOLD : K_GREL) : K_GFALL;
  if (c->vy > K_VFALL) c->vy = K_VFALL;
  c->vx += mulfx(want - c->vx, K_AIRPULL);
  if (c->vx < K_VMIN) c->vx = K_VMIN; else if (c->vx > K_VMAX) c->vx = K_VMAX;
  s32 nx = c->x + c->vx, ny = c->y + c->vy;
  if (c->vy >= 0) {
    s8 best = -1; s32 by = 0x7FFFFFFF; s16 px = PX(nx);
    u8 n = (u8)LV(LH_NRAILS);
    for (u8 i = 0; i < n; i++) {
      const LRail *r = &RAILS[i];
      if (px < r->x0 || px >= r->x1) continue;
      s32 ry = rail_y(i, nx);
      if (c->y <= ry + (2L << FX) && ny >= ry && ry < by) { best = (s8)i; by = ry; }
    }
    if (best >= 0) {
      c->x = nx; c->y = by; c->rail = best; c->vy = 0; c->jumping = 0; c->coy = 0; ev |= EV_LAND;
      if (c->buf) { rail_y((u8)best, nx); c->buf = 0; c->vy = mulfx(c->vx, rail_s) - K_JUMP; c->rail = -1; c->jumping = 1; c->air = 0; ev |= EV_JUMP; }
      return ev;
    }
  }
  c->x = nx; c->y = ny;
  return ev;
}

/* a cart at x (the start or a checkpoint): on the rail under x (the main one at a fork); at a broken rail's end, back
   on the rail before it */
static s8 under(s16 x) {
  s8 best = -1; u8 n = (u8)LV(LH_NRAILS);
  for (u8 i = 0; i < n; i++) { const LRail *r = &RAILS[i]; if (r->x0 <= x && r->x1 > x + 24) { if (best < 0 || (r->main && !RAILS[best].main)) best = (s8)i; } }
  return best;
}
void cart_new(Cart *c, s16 x) {
  s8 ri = under(x);
  if (ri < 0) { ri = under(x - 64); if (ri < 0) ri = 0; const LRail *r = &RAILS[ri]; if (x > r->x1 - 40) x = r->x1 - 40; if (x < r->x0) x = r->x0; }
  if (x < RAILS[ri].x0) x = RAILS[ri].x0;
  c->x = (s32)x << FX; c->y = rail_y((u8)ri, c->x); c->vx = sp_cruise; c->vy = 0; c->rail = ri;
  c->coy = 0; c->buf = 0; c->jumping = 0; c->air = 0;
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
