/* GHOST TRAIN (PC Engine): the ghosts, part two — game.js spawnWave and the ghosts that leap, swoop, dangle and hop
   (splash, frame, spider, imp). Overlay bank 9; ghost.c calls in with cg set. */
#include "play.h"
#include "snd.h"
#pragma clang section text=".rom_bank9" rodata=".rom_bank9.rodata"
#define TABSEC __attribute__((section(".rom_bank9.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
static s32 sp(s32 v) { return ((v >> 4) * gspd) >> 8; }        /* v × the ghosts' speed */
static Ghost *gnew(u8 k) {
  for (u8 i = 0; i < MAXGH; i++) if (!gh[i].st) { Ghost *g = &gh[i]; g->k = k; g->t = 0; g->cap = 0; g->lit = 0; g->gi = 255; g->ct = 0; g->vx = g->vy = 0; return g; }
  return 0;
}
static s16 rail_at_max(s16 x, u8 lowest) {   /* the highest (or lowest) rail at x; 0x7FFF none */
  s16 best = 0x7FFF; u8 n = (u8)LV(LH_NRAILS);
  for (u8 i = 0; i < n; i++) {
    const LRail *r = &RAILS[i]; if (x < r->x0 || x >= r->x1) continue;
    s16 y = PX(rail_y(i, (s32)x << FX) + FX_HALF);
    if (best == 0x7FFF || (lowest ? y > best : y < best)) best = y;
  }
  return best;
}
static u8 gap_near(s16 x0, s16 x1) {   /* a broken rail overlapping (x0, x1) */
  const LGap *g = GAPS; for (u8 i = (u8)LV(LH_NGAPS); i; i--, g++) if ((s16)(g->x + g->w) > x0 && (s16)g->x < x1) return 1;
  return 0;
}
static void imp_land(Ghost *g) {
  if (g->vy < 0) return;
  s16 x = PX(g->x), y = PX(g->y);
  s16 r = rb(x, y - 6);
  if (r != 0x7FFF && y >= r) { g->y = (s32)r << FX; g->vy = -(V(2.4) + (s32)(g->t % 3) * V(0.3)); if (x - PX(cam_x) < 330) sfx(SFX_BOING); }
  if (r == 0x7FFF && y > PX(cam_y) + PH + 40) g->st = GS_NONE;
}


/* a splash waiting under the water: leaps when the cart comes into reach */
void ghost_wait2(void) {
  Ghost *g = cg; s16 cy = PX(C.y);
  {
      u8 go = g->t >= 70;
      if (!go && g->t >= 24) {
        /* g.x - C.x <= (C.vx + 0.55) · sqrt(2 (g.y - peak) / 0.1) */
        s32 h = g->y - ((s32)g->a << FX); if (h < 0) h = 0;
        u16 tt = isqrt32((u32)(h >> 8) * 20 << 8) >> 4;                 /* sqrt(20 h) frames, 8.8 → ×16 */
        s32 reach = (((C.vx + V(0.55)) >> 8) * tt) << 4;
        if (g->x - C.x <= reach) go = 1;
      }
      if (go) {
        g->st = GS_AIR;
        if (C.rail >= 0) { s16 pk = cy - (PX(g->by) - 40 - g->a); if (pk < g->a) g->a = pk; }
        s32 h = g->y - ((s32)g->a << FX); if (h < 0) h = 0;
        g->vy = -((s32)isqrt32((u32)(h >> 8) * 51) << 8);         /* -sqrt(0.2 h): sqrt(h·256 · 0.2·256) = 8.8 */
        s32 tu = ((-g->vy) * 10) >> 16;                             /* -vy / 0.1 frames */
        if (tu < 1) tu = 1;
        s32 vx = (C.x + V(2) + C.vx * tu - g->x) / tu;
        if (vx < -V(2)) vx = -V(2); if (vx > V(0.4)) vx = V(0.4);
        g->vx = vx; sfx(SFX_BOING); sparks(g->x, g->y - ((s32)30 << FX), 8, HC_X);
      }
  }
}
/* an imp frozen in mid-hop drops on */
void ghost_lit2(void) { Ghost *g = cg; g->vy += V(0.3); g->y += g->vy; imp_land(g); }
/* one frame of a splash, frame, spider or imp */
void ghost_move2(void) {
  Ghost *g = cg; s16 cx = PX(C.x), gx = PX(g->x);
  switch (g->k) {
    case G_SPLASH:
      g->x += g->vx; g->y += g->vy; g->vy += V(0.1);
      if (g->vy > 0 && g->y > g->by - ((s32)30 << FX)) { g->st = GS_NONE; sparks(g->x, g->y, 8, HC_X); }
      break;
    case G_FRAME:
      if (g->st == GS_FRAME) {
        if (g->t >= 50) {
          g->st = GS_FLY; g->c = 0; g->d = PX(g->y);
          s16 bx = gx - (s16)((40 * sp(V(1.05))) >> 16); s16 r = rb(bx, PX(g->y));
          s16 yd = r != 0x7FFF ? r - 44 : PX(g->y) + 40;
          /* (the browser looks at the cart's next 90 frames for a jump or a broken rail: here the stretch it will ride) */
          s16 px0 = cx + (s16)((C.vx * 10) >> 16), px1 = cx + (s16)((C.vx * 90) >> 16);
          if (gap_near(bx - 70, bx + 70) || C.rail < 0 || gap_near(px0 - 40, px1 + 40)) yd = PX(g->y) + (s16)(((s32)(yd - PX(g->y)) * 90) >> 8);
          g->e = yd > PX(g->y) ? yd : PX(g->y);
          sfx(SFX_SPIT);
        }
      } else {
        g->c++; g->x -= sp(V(1.05));
        s32 y;
        if (g->c < 80) y = ((s32)g->d << FX) + (s32)(g->e - g->d) * sin8((u8)(g->c * 128 / 80)) * 256;
        else y = ((s32)g->d << FX) - (s32)(g->c - 80) * V(0.4);
        if (gx - cx < 44 && cx - gx < 44) { s32 lim = C.y - ((s32)40 << FX); if (y > lim) y = lim; }
        g->y = y;
      }
      break;
    case G_SPIDER: {
      s16 hy = g->b - 62, lo = g->b - 13;
      if (g->st == GS_DROP) { s16 y = PX(g->y) + 2; if (y >= hy) { y = hy; g->st = GS_YO; g->d = g->t - g->e; } g->y = (s32)y << FX; }
      else {
        u8 c = (u8)((u16)(g->t - g->d) % 140); s32 y;
        if (c < 50) y = ((s32)hy << FX) + (s32)sin8((u8)(((u16)c * 1304) >> 8)) * 2 * 256;   /* sin(c / 8) · 2 */
        else if (c < 68) { u16 q = (u16)(c - 50) * 256 / 18; y = ((s32)hy << FX) + (((s32)(lo - hy) * (u16)((q * q) >> 8)) << 8); }
        else if (c < 104) y = (s32)lo << FX;
        else y = ((s32)lo << FX) + (((s32)(hy - lo) * ((u16)(c - 104) * 256 / 36)) << 8);
        g->y = y;
      }
      break; }
    case G_IMP:
      if (g->st == GS_SIT) { if (gx - cx < 150) { g->st = GS_HOP; g->vy = -V(2.6); sfx(SFX_BOING); } }
      else { g->x -= sp(V(0.7)); g->vy += V(0.18); g->y += g->vy; imp_land(g); }
      break;
  }
}
#pragma clang attribute pop
