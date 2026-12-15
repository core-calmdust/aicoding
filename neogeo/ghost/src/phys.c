/* GHOST TRAIN (NEOGEO) — the cart and its rails (bitbox/games/ghost/physics.js, in 16.16 fixed point).
   A rail is a list of control points joined by cosine ease; a rail whose end has no rail starting at it is broken. */
#include "gt.h"
#define K_VMIN FX(0.7)
#define K_VMAX FX(3.2)
#define K_PULL FX(0.03)
#define K_SLOPE FX(0.05)
#define K_JUMP FX(4.0)
#define K_G_HOLD FX(0.17)
#define K_G_REL FX(0.45)
#define K_G_FALL FX(0.28)
#define K_VFALL FX(5)
#define K_COYOTE 6
#define K_BUFFER 8
#define K_AIR_PULL FX(0.008)
/* fmul(a, k) for a constant k in 0..1 (no call, the same result) */
static inline fx fmulk(fx a, u16 k) { u8 neg = a < 0; u32 u = neg ? -(u32)a : (u32)a; u32 r = (mulu16((u16)u, k) >> 16) + mulu16((u16)(u >> 16), k); return neg ? -(fx)r : (fx)r; }
fx spd_cruise = FX(1.6), spd_fast = FX(2.4), spd_slow = FX(1.0);

static u8 seg(const Rail *r, s16 xi) {   /* the segment holding x (binary search on the points' x) */
  const s16 *p = r->p; u8 lo = 0, hi = r->n - 2;
  while (lo < hi) { u8 m = (lo + hi + 1) >> 1; if (p[m * 2] <= xi) lo = m; else hi = m - 1; }
  return lo;
}
/* height (and with ws, the slope dy/dx) of a rail at x */
static RailAt at(const Rail *r, fx x, u8 ws) {
  RailAt o; const s16 *a, *b; s16 w, dy; u16 t, i, f; u8 k;
  o.s = 0;
  if (x <= FXI(r->x0)) { o.y = FXI(r->y0); return o; }
  if (x >= FXI(r->x1)) { o.y = FXI(r->y1); return o; }
  k = seg(r, FINT(x)); a = r->p + k * 2; b = a + 2; w = b[0] - a[0]; dy = b[1] - a[1];
  t = udiv16((u32)(x - FXI(a[0])), (u16)w);          /* 0 .. 65535 */
  i = t >> 8; f = t & 255;
  { u32 e0 = EASE_Q[i], e1 = EASE_Q[i + 1]; u32 e = e0 + (mulu16((u16)(e1 - e0), f) >> 8);   /* (1 - cos πt) / 2, Q16 */
    u16 ad = dy >= 0 ? dy : -dy; u32 m = mulu16((u16)e, ad) + ((e >> 16) ? (u32)ad << 16 : 0);   /* (e ≤ 65536: no __mulsi3) */
    o.y = FXI(a[1]) + (dy >= 0 ? (fx)m : -(fx)m); }
  if (ws && dy) {   /* s = dy π/2 sin(πt) / w */
    s16 s0 = ESIN_Q[i], s1 = ESIN_Q[i + 1]; s16 sn = s0 + (s16)(muls16(s1 - s0, f) >> 8);   /* sin πt, Q14 */
    s32 v = muls16(sn, dy) << 2;                 /* dy sin πt, Q16 */
    v = v < 0 ? -(s32)udiv32_16((u32)-v, (u16)w) : (s32)udiv32_16((u32)v, (u16)w);
    o.s = v + fmulk(v, (u16)(FX(1.5707963267948966) - 65536));   /* (v · π/2) */
  }
  return o;
}
RailAt rail_at(const Rail *r, fx x) { return at(r, x, 1); }
fx rail_y(const Rail *r, fx x) { return at(r, x, 0).y; }

static const Rail *pick(const Course *L, const Rail *r, const Inp *in, s8 *ix) {
  s8 a = r->nx[0], b = r->nx[1];
  if (b < 0) { *ix = a; return &L->rails[a]; }
  if (in->u) { *ix = L->rails[b].rise < L->rails[a].rise ? b : a; }
  else if (in->d) { *ix = L->rails[b].rise > L->rails[a].rise ? b : a; }
  else *ix = L->rails[b].main && !L->rails[a].main ? b : a;
  return &L->rails[*ix];
}
void phys_new_cart(Cart *C, const Course *L, fx x) {
  /* the rail under x (the main one at a fork); at a broken rail's end, step back onto the rail before it */
  s8 i, best = -1; s16 xi = FINT(x);
  for (i = 0; i < L->nrail; i++) { const Rail *q = &L->rails[i]; if (q->x0 <= xi && q->x1 > xi + 24) { if (best < 0 || (q->main && !L->rails[best].main)) best = i; } }
  if (best < 0) {
    for (i = 0; i < L->nrail; i++) { const Rail *q = &L->rails[i]; if (q->x0 <= xi - 64 && q->x1 > xi - 40) { if (best < 0 || (q->main && !L->rails[best].main)) best = i; } }
    if (best < 0) best = 0;
    { const Rail *q = &L->rails[best]; fx hi = FXI(q->x1 - 40); if (x > hi) x = hi; if (x < FXI(q->x0)) x = FXI(q->x0); }
  }
  if (x < FXI(L->rails[best].x0)) x = FXI(L->rails[best].x0);
  memset(C, 0, sizeof *C);
  C->x = x; C->y = rail_y(&L->rails[best], x); C->vx = spd_cruise; C->rail = best;
}
/* one 60 Hz step; returns EV_* */
u8 phys_step(Cart *C, const Inp *in, const Course *L) {
  u8 ev = 0; fx want = in->r ? spd_fast : in->l ? spd_slow : spd_cruise, nx, ny;
  if (in->jp) C->buf = K_BUFFER;
  if (C->rail >= 0) {
    const Rail *r = &L->rails[C->rail]; RailAt a; fx ox;
    if (C->sok) a.s = C->s; else a = rail_at(r, C->x);   /* (the slope here, kept from the last step's move) */
    C->vx += fmulk(want - C->vx, K_PULL) + fmulk(a.s, K_SLOPE);
    if (C->vx < K_VMIN) C->vx = K_VMIN; if (C->vx > K_VMAX) C->vx = K_VMAX;
    C->sok = 0;
    if (C->buf) { C->buf = 0; C->vy = fmul(C->vx, a.s) - K_JUMP; C->rail = -1; C->jumping = 1; C->air = 0; C->coy = 0; C->y += C->vy; C->x += C->vx; return EV_JUMP; }
    nx = C->x + C->vx;
    while (nx >= FXI(r->x1)) {
      s8 ix;
      if (r->nx[0] < 0) {   /* the rail is broken here: fly off with the rail's own motion */
        RailAt e = rail_at(r, FXI(r->x1) - FX(0.01));
        C->rail = -1; C->jumping = 0; C->air = 0; C->coy = K_COYOTE; C->vy = fmul(C->vx, e.s);
        C->x = nx; C->y = FXI(r->y1) + fdiv(fmul(C->vy, nx - FXI(r->x1)), C->vx); return ev | EV_OFF;
      }
      if (r->nx[1] >= 0) ev |= EV_FORK;
      r = pick(L, r, in, &ix); C->rail = ix;
    }
    ox = C->x; C->x = nx; { RailAt e = rail_at(r, nx); C->y = e.y; C->s = e.s; C->sok = 1; }
    if ((nx >> 20) != (ox >> 20)) ev |= EV_CLACK;   /* (every 16 px) */
    return ev;
  }
  /* in the air */
  C->air++;
  if (C->coy) { C->coy--; if (C->buf) { C->buf = 0; C->coy = 0; C->vy = (C->vy < 0 ? C->vy : 0) - K_JUMP; C->jumping = 1; ev |= EV_JUMP; } }
  if (C->buf) C->buf--;
  C->vy += C->vy < 0 ? (C->jumping && in->jh ? K_G_HOLD : K_G_REL) : K_G_FALL;
  if (C->vy > K_VFALL) C->vy = K_VFALL;
  C->vx += fmulk(want - C->vx, K_AIR_PULL);
  if (C->vx < K_VMIN) C->vx = K_VMIN; if (C->vx > K_VMAX) C->vx = K_VMAX;
  nx = C->x + C->vx; ny = C->y + C->vy;
  if (C->vy >= 0) {
    s8 i, best = -1; fx by = 0x7FFFFFFF; s16 xi = FINT(nx);
    for (i = 0; i < L->nrail; i++) {
      const Rail *r = &L->rails[i]; fx ry;
      if (xi < r->x0 || nx >= FXI(r->x1)) continue;
      if (nx < FXI(r->x0)) continue;
      ry = rail_y(r, nx);
      if (C->y <= ry + FXI(2) && ny >= ry && ry < by) { best = i; by = ry; }
    }
    if (best >= 0) {
      C->x = nx; C->y = by; C->rail = best; C->vy = 0; C->jumping = 0; C->coy = 0; ev |= EV_LAND;
      if (C->buf) { RailAt a = rail_at(&L->rails[best], nx); C->buf = 0; C->vy = fmul(C->vx, a.s) - K_JUMP; C->rail = -1; C->jumping = 1; C->air = 0; ev |= EV_JUMP; }
      return ev;
    }
  }
  C->x = nx; C->y = ny;
  return ev;
}
/* the rail under x nearest below y (for shadows, placing things) */
s8 rail_below(const Course *L, fx x, fx y, fx *ry) {
  s8 i, best = -1; fx by = 0x7FFFFFFF;
  for (i = 0; i < L->nrail; i++) {
    const Rail *r = &L->rails[i]; fx yy;
    if (x < FXI(r->x0) || x >= FXI(r->x1)) continue;
    yy = rail_y(r, x);
    if (yy >= y - FXI(1) && yy < by) { by = yy; best = i; }
  }
  if (ry) *ry = by;
  return best;
}
