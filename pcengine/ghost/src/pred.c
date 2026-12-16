/* GHOST TRAIN (PC Engine): where to throw the stage's cogs and shells (game.js cogLaunch, shellLaunch). The browser
   version rides a copy of the cart 150-170 frames ahead every frame one is waiting; here the ride is coarse (4 frames
   a step, on the rails as the player would ride without touching anything) and spread over a few frames (as many
   steps as the frame has time for), and the throw is chosen from it when it is done, for the frame it is done in.
   Overlay bank 8 (shots.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank8" rodata=".rom_bank8.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#define PN 46                 /* samples: frames 0, 4, … 180 from the start */
#define K_PULL F(0.03)        /* (cart.c) */
#define K_SLOPE F(0.05)
#define K_VMIN V(0.7)
#define K_VMAX V(3.2)
static Cart pc;               /* the copy */
static s16 psl;               /* its rail's slope where it is (rail_s) */
static u8 pk, pkind;          /* the samples made; what it is for (1 a cog, 2 a shell; 0: none) */
static u16 pf0;               /* the frame it started on */
static s16 ppx[PN] NOZP, ppy[PN] NOZP;
static u8 pbad[PN] NOZP;      /* bit 0: off the rail, or broken rail within 28 px; bit 1: … within 40 px */

/* 4 frames of riding on the rails (0: the rail ends: a gap) */
static u8 pstep(void) {
  if (pc.rail < 0) return 0;
  u8 ri = (u8)pc.rail;
  s32 dv = mulfx(sp_cruise - pc.vx, K_PULL) + (muls16(K_SLOPE, psl) >> 8);
  pc.vx += dv << 2; if (pc.vx < K_VMIN) pc.vx = K_VMIN; else if (pc.vx > K_VMAX) pc.vx = K_VMAX;
  s32 nx = pc.x + (pc.vx << 2);
  for (;;) {
    const LRail *r = &RAILS[ri];
    if (nx < ((s32)r->x1 << FX)) break;
    if (!r->nnext) { pc.rail = -1; return 0; }
    ri = r->def;
  }
  pc.rail = (s8)ri; pc.x = nx; pc.y = rail_y(ri, nx); psl = rail_s;
  return 1;
}
/* broken rail near x: bit 0 within 28 px, bit 1 within 40 */
static u8 near_gap(s16 x) {
  const LGap *g = GAPS; u8 n = (u8)LV(LH_NGAPS), m = 0;
  for (u8 i = 0; i < n; i++, g++) {
    s16 a = (s16)g->x - x, b = (s16)(g->x + g->w) - x;   /* the gap from x */
    if (b > -40 && a < 40) { m |= 2; if (b > -28 && a < 28) return 3; }
  }
  return m;
}
static void sample(void) {
  u8 ok = pk == 0 || pstep();
  s16 x = PX(pc.x);
  ppx[pk] = x; ppy[pk] = PX(pc.y);
  pbad[pk] = !ok ? 3 : near_gap(x);
  pk++;
  if (!ok) for (; pk < PN; pk++) { ppx[pk] = x; ppy[pk] = ppy[pk - 1]; pbad[pk] = 3; }
}
/* the samples covering frames [a, b] (from the start) are all free of bit m */
static u8 clear(s16 a, s16 b, u8 m) {
  if (a < 0) a = 0;
  u8 k0 = (u8)(a >> 2), k1 = (u8)((b + 3) >> 2); if (k1 >= PN) return 0;
  for (u8 k = k0; k <= k1; k++) if (pbad[k] & m) return 0;
  return 1;
}

/* a cog: rolling in from the right at 0.9 px a frame, to meet the cart 50-140 frames on, on whole rail from 30
   frames before till 12 after, no broken rail between, no hopping bolton near */
static u8 try_cog(u16 d) {
  s16 cx = PX(cam_x), cy = PX(cam_y);
  for (s16 t = 50; t <= 140; t++) {
    s16 f = (s16)d + t; if (f & 3) continue;
    u8 k = (u8)(f >> 2); if (k + 3 >= PN) break;
    s16 sx = ppx[k] + (s16)((t * 230) >> 8);   /* where it starts so that it is there then (0.9 t) */
    if (sx < cx + 322 || sx > cx + 338) continue;
    if (!clear(f - 30, f + 12, 1)) continue;
    s16 meet = ppx[k];
    { const LGap *g = GAPS; u8 n = (u8)LV(LH_NGAPS), bad = 0;
      for (u8 i = 0; i < n; i++, g++) if ((s16)(g->x + g->w) > meet - 20 && (s16)g->x < sx + 10) bad = 1;
      if (bad) continue; }
    { u8 bad = 0; for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st && g->k == G_IMP && g->st != GS_CAUGHT) { s16 dx = PX(g->x) - meet; if (dx < 120 && dx > -120) bad = 1; }
      if (bad) continue; }
    s16 ry = rb(sx, cy - 40); if (ry == 0x7FFF) continue;
    for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) {
      b->k = SK_COG; b->x = (s32)sx << FX; b->y = (s32)ry << FX; b->vx = -V(0.9); b->vy = 0; b->t = 0; b->cap = 0; b->a = sx;
      return 1;
    }
    return 0;
  }
  return 0;
}
/* a shell: up from below where the cart will be 130-160 frames on, on whole rail from 30 frames before till 20 after */
static u8 try_shell(u16 d) {
  for (s16 T = 130; T <= 160; T++) {
    s16 f = (s16)d + T; if (f & 3) continue;
    if (!clear(f - 30, f + 20, 2)) continue;
    u8 k = (u8)(f >> 2);
    s16 qx = ppx[k], ry = rb(qx, ppy[k] - 4); if (ry == 0x7FFF) continue;
    for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) {
      s16 y0 = PX(cam_y) + PH + 10;
      b->k = SK_SHELL; b->x = (s32)qx << FX; b->y = (s32)y0 << FX; b->vy = (s32)y0 << FX; b->vx = 0; b->t = 0; b->cap = 0;
      b->a = ry - 84; b->b = ry; b->c = (u8)(frame & 3);
      return 1;
    }
    return 0;
  }
  return 0;
}

/* a frame's part of the work (shots_step) */
void pred_tick(void) {
  if (S.mode != M_PLAY) { pkind = 0; return; }
  if (!pkind) {
    if (S.shell_q) pkind = 2; else if (S.cog_q) pkind = 1; else return;
    pc = C; pk = 0; pf0 = frame; if (pc.rail >= 0) { rail_y((u8)pc.rail, pc.x); psl = rail_s; }
  }
  for (u8 n = 0; pk < PN && (n < 2 || (n < 10 && spent() < 24)); n++) sample();   /* (early in the frame: the rest of it is still to come) */
  if (pk < PN) return;
  u16 d = frame - pf0;
  if (pkind == 2) {
    if (try_shell(d)) { S.shell_q--; S.shell_qt = 0; sfx(SFX_SPIT); }
    else if ((S.shell_qt += d) > 240) S.shell_q = 0;
  } else {
    if (try_cog(d)) { S.cog_q--; S.cog_qt = 0; sfx(SFX_TOSS); }
    else if ((S.cog_qt += d) > 240) S.cog_q = 0;
  }
  pkind = 0;
}

#pragma clang attribute pop
