/* GHOST TRAIN (PC Engine): the cart's step on its rails — bitbox/games/ghost/physics.js step and newCart — in fixed
   point (positions and speeds 16.16). Overlay bank 10: cart_step and cart_new are called through far() with the cart
   in phys_c, phys_in (phys_ev comes back). */
#include "game.h"
#pragma clang section text=".rom_bank10" rodata=".rom_bank10.rodata"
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

/* the slope under the cart where the last step left it on a rail (the next step starts there: one rail_y less) */
static s32 cs_x; static s16 cs_s; static s8 cs_r = -1;
/* one 60 Hz step; returns the events (EV_*) */
static u8 cart_step_(Cart *c, u8 in) {
  u8 ev = 0;
  s32 want = (in & IN_R) ? sp_fast : (in & IN_L) ? sp_slow : sp_cruise;
  if (in & IN_JP) c->buf = K_BUFFER;
  if (c->rail >= 0) {
    u8 ri = (u8)c->rail;
    s16 sl;
    if (cs_r == c->rail && cs_x == c->x) sl = cs_s; else { rail_y(ri, c->x); sl = rail_s; }
    cs_r = -1;
    c->vx += mulfx(want - c->vx, K_PULL) + (muls16(K_SLOPE, sl) >> 8);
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
    s32 ox = c->x; c->x = nx; c->y = rail_y(ri, nx); cs_r = (s8)ri; cs_x = nx; cs_s = rail_s;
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
static void cart_new_(Cart *c, s16 x) {
  s8 ri = under(x);
  if (ri < 0) { ri = under(x - 64); if (ri < 0) ri = 0; const LRail *r = &RAILS[ri]; if (x > r->x1 - 40) x = r->x1 - 40; if (x < r->x0) x = r->x0; }
  if (x < RAILS[ri].x0) x = RAILS[ri].x0;
  c->x = (s32)x << FX; c->y = rail_y((u8)ri, c->x); c->vx = sp_cruise; c->vy = 0; c->rail = ri;
  c->coy = 0; c->buf = 0; c->jumping = 0; c->air = 0;
}


Cart *phys_c; u8 phys_in, phys_ev; s16 phys_x;
void phys_step(void) { phys_ev = cart_step_(phys_c, phys_in); }
void phys_new(void) { cart_new_(phys_c, phys_x); }
