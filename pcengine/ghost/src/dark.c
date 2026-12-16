/* GHOST TRAIN (PC Engine): the dark stages (game.js drawDark: TUNNEL OF TERROR, THE ATTIC). The browser lays 0.86 of
   black over the play area and cuts holes in it (the cart's headlamp, the flashlight's cone, the attic's round
   windows). The PC Engine has no translucency: the world's background palettes themselves are blended toward the
   dark (main.c dim_col: dim_lv 14/16, and the backdrop's bands with them), the flashlight's lit copies of them stay
   as they are (beam2.c makes them from the palettes as loaded), so the cone shows the scene lit; the holes are laid
   as the cone's rim (beam.c dark_holes). The world's sprites are dimmed less (7/16: the browser's holes round the
   ghosts, shots and the cart let them show through), the HUD's not at all. The attic: a lightning flash outside
   thins the dark for a moment (game.js atticFlash: 0.6, 0.35, 0.1 of black).
   Overlay banks 26 (dark_step, beside flash16) and 30 (the holes): far(). */
#include "play.h"
#include "bg.h"
#include "../build/data.h"
#include "../build/spr.h"
#pragma clang section text=".rom_bank30" rodata=".rom_bank30.rodata"
// (no minsize: run every other frame)
extern u8 dim_lv, cur_pal_b, bm_pals; extern u16 cur_pal_o; u16 dim_col(u16 c);
void flash16(u16 at, const u16 *src);   /* flasha.s */

__attribute__((section(".rom_bank26"))) void dark_step(void) {   /* (beside flasha.s flash16) */
  u8 want = 14;
  if (LV(LH_FLAGS) & 2) {   /* (the attic's lightning: 420 frames round) */
    u16 t = frame % 420;
    want = t < 4 ? 2 : t < 8 ? 10 : t > 14 && t < 18 ? 6 : t >= 18 && t < 26 ? 10 : 14;
  }
  if (dim_lv == (0x20 | want)) return;
  /* the world's sprites at half the level, then its background palettes (not the light's copies, not the HUD's) */
  dim_lv = 0x20 | (want >> 1); dim_col(0);
  map3(D_SPAL_BANK); const u16 *w = (const u16 *)(0x6000 + D_SPAL_OFS);
  for (u8 p = 0; p < SPR_WPALS; p++) flash16(256 + ((u16)p << 4), w + ((u16)p << 4));
  dim_lv = 0x20 | want; dim_col(0);
  map3(cur_pal_b); w = (const u16 *)(0x6000 + (cur_pal_o & 0x1FFF));
  for (u8 p = 0; p < bm_pals; p++) flash16((u16)p << 4, w + ((u16)p << 4));
  map3(bg_trk_bank + 1);
}
/* ---- the dark stages' holes (game.js drawDark): laid as the rim, whose palettes there are the world's own (beam2.c) ---- */
static u8 rlo, rhi;   /* (the rows on the screen, [rlo, rhi)) */
static s16 xb0;       /* (BG px of the spans' column 0) */
#define NR 40
#define CB 8
extern u8 n_a1[NR], n_b1[NR], n_a2[NR], n_b2[NR], n_r0, n_r1; extern s16 n_base;
/* the rim over the columns [a, b) of row k (rlo <= k < rhi): joined to the cone's there if it meets it, else the cone's kept */
__attribute__((noinline)) static void span8(u8 k, u8 a, u8 b) {
  if (n_r0 >= n_r1) { n_r0 = k; n_r1 = k + 1; n_a1[k] = n_b1[k] = 0; }
  while (k < n_r0) { n_r0--; n_a1[n_r0] = n_b1[n_r0] = 0; }
  while (k >= n_r1) { n_a1[n_r1] = n_b1[n_r1] = 0; n_r1++; }
  u8 na = n_a1[k], nb = n_b1[k];
  if (na >= nb) { n_a1[k] = a; n_b1[k] = b; n_a2[k] = n_b2[k] = 0; }
  else if (a <= nb && b >= na) { if (a < na) n_a1[k] = a; if (b > nb) n_b1[k] = b; }
}
/* BG px [xa, xb) (relative to xb0: 0 .. 511) on row k */
static void span(u8 k, s16 xa, s16 xb) {
  if (xa < 0) xa = 0; if (xb > 511) xb = 511; if (xb <= xa) return;
  u8 a = (u8)((u16)xa >> 3), b = (u8)((u16)(xb + 7) >> 3);
  if (a < b) span8(k, a, b);
}
/* the half widths of the round holes, by |dy| (radii 14, 22, 24, 26) */
__attribute__((section(".rom_bank30.rodata"))) static const u8 HW[] = { 14,13,13,13,13,13,12,12,11,10,9,8,7,5,0,22,21,21,21,21,21,21,20,20,20,19,19,18,17,16,16,15,13,12,11,9,6,0,24,23,23,23,23,23,23,22,22,22,21,21,20,20,19,18,17,16,15,14,13,11,9,6,0,26,25,25,25,25,25,25,25,24,24,24,23,23,22,21,21,20,19,18,17,16,15,13,12,10,7,0 };
enum { HW14 = 0, HW22 = 15, HW24 = 38, HW26 = 63 };
__attribute__((noinline)) static void hole(s16 x, s16 y, u8 r, u8 t) {   /* a round hole of radius r (its HW row at t) about BG px (x, y): the tiles whose centres are in it */
  x -= xb0; if (x < -32 || x > 540) return;
  s16 q0 = (y - r) >> 3, q1 = ((y + r) >> 3) + 1;
  if (q0 < rlo) q0 = rlo; if (q1 > rhi) q1 = rhi;
  if (q0 >= q1) return;
  s16 dy = q0 * 8 + 4 - y;
  for (u8 k = (u8)q0; k < (u8)q1; k++, dy += 8) {
    u8 ad = (u8)(dy < 0 ? -dy : dy); if (ad > r) continue;
    u8 w = HW[t + ad];
    span(k, x - w + 4, x + w - 3);
  }
}
extern s16 cp_y[], gp_y[];   /* view2.c: the top rail's height at each checkpoint and gap */
void dark_holes(void) {
  { s16 v0 = PX(cam_y) >> 3, v1 = v0 + 28; if (v0 < 0) v0 = 0; if (v1 > (s16)bg_rows) v1 = bg_rows; if (v1 > NR) v1 = NR; if (v0 >= v1) return; rlo = (u8)v0; rhi = (u8)v1; }
  xb0 = (n_base - CB) << 3;
  s16 ox = XOFF + bg_toff, hx = PX(C.x) + ox, hy = PX(C.y);
  if (S.mode != M_DYING || !S.why) {
    hole(hx, hy - 14, 22, HW22);                                  /* the headlamp's pool */
    /* its beam ahead (the wedges: the near, brighter part) from (hx + 16, hy - 6): up 0.14, down 0.22 of the way */
    s16 wy = hy - 6;
    s16 q0 = (wy - 9) >> 3, q1 = ((wy + 13) >> 3) + 1, lx = hx + 16 - xb0;
    if (q0 < rlo) q0 = rlo; if (q1 > rhi) q1 = rhi;
    for (s16 q = q0; q < q1; q++) {
      s16 dy = q * 8 + 4 - wy, st = dy < 0 ? -dy * 7 : (dy * 9) >> 1;
      if (st < 56) span((u8)q, lx + st, lx + 64);
    }
  }
  s16 cl = (s16)PX(cam_x) - 40, cr = cl + 400;
  { const s16 *cp = CPS; u8 n = (u8)LV(LH_NCPS); if (n > 24) n = 24;
    for (u8 i = 0; i < n; i++) { s16 x = cp[i]; if (x < cl || x > cr || cp_y[i] == 0x7FFF) continue; hole(x + 1 + ox, cp_y[i] - 34, 26, HW26); } }
  if ((frame & 31) < 16) { const LGap *g = GAPS; u8 n = (u8)LV(LH_NGAPS); if (n > 24) n = 24;
    for (u8 i = 0; i < n; i++, g++) { s16 x = (s16)g->x - 6; if (x < cl || x > cr || gp_y[i] == 0x7FFF) continue; hole(x + 1 + ox, gp_y[i] - 24, 14, HW14); } }
  /* (the attic's round windows: beam.c beam_tiles, a span of their own) */
}


