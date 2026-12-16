/* GHOST TRAIN (PC Engine): the flashlight's light (game.js drawBeam, beamPix). The PC Engine has no translucency, so
   the light is laid into the background itself: each 8 × 8 tile the cone covers is shown with a brighter copy of its
   palette (game.js lays the light over the scene with 'screen'), in two steps: the cone's rim and its bright core.
   Tiles of bare sky (the backdrop colour, which no palette changes) take a dotted tile of the light's colour instead.
   The world's palettes are 0 .. P-1 (P ≤ 4: tools/world.py), the rim's copies P .. 2P-1, the core's 2P .. 3P-1;
   palette 14 is the light's own (the sky's dots). Runs from overlay bank 12 (far()). */
#include "play.h"
#include "bg.h"
#pragma clang section text=".rom_bank12" rodata=".rom_bank12.rodata"
#define TABSEC __attribute__((section(".rom_bank12.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#define LPAL 14
extern u8 bm_pals; extern u16 bm_tile0;                 /* main.c: the world's palettes; the sky's dotted tiles (2) */
extern u16 bm_vce[8 * 16] NOZP; extern u8 bm_dirty;     /* the lit palettes, for the VCE at the next blank (main.c) */
void beam_pal_init(void); void beam_pal_step(void);   /* beam2.c (bank 13) */

/* cot(φ) for φ = i / 4 byte-turns (i = 1 .. 256: 0 .. 90°), 8.8, capped */
static const u16 COT[257] = {
#include "../build/cot.inc"
};
/* the cone's spans, by BAT row: the rim's columns [a1, b1), the core's [a2, b2), relative to the frame's base column */
#define NR 40
static u8 o_a1[NR] NOZP, o_b1[NR] NOZP, o_a2[NR] NOZP, o_b2[NR] NOZP;   /* last frame's */
static u8 n_a1[NR] NOZP, n_b1[NR] NOZP, n_a2[NR] NOZP, n_b2[NR] NOZP;   /* this frame's */
static s16 o_base, n_base; static u8 o_r0, o_r1, n_r0, n_r1;              /* the rows [r0, r1) that have spans */

void beam_init(void) {
  far(13, beam_pal_init);
  o_r0 = o_r1 = 0; n_r0 = n_r1 = 0;
}

/* ---- the cone, row by row ---- */
/* dy · cot(φ) (8.8 cot, φ in 1/4 byte-turns, signed), in px · 256 */
static s16 edge(s16 dy, s16 ph) {   /* in px · 4 */
  u8 i = (u8)(ph < 0 ? (ph < -256 ? 256 : -ph) : (ph > 256 ? 256 : ph)); if (!i) i = 1;
  u16 ct = COT[i]; if (ct > 32 * 256) ct = 32 * 256;   /* (≥ 1.8°: the edge's x stays in range) */
  s16 v = (s16)(mulu16((u16)(dy < 0 ? -dy : dy), ct) >> 6);
  return (dy < 0) != (ph < 0) ? -v : v;
}
/* the cones' rows (beamr.s): columns + CB relative to n_base */
#define CB 8
extern s16 bc_e1, bc_e2, bc_s1, bc_s2, bc_x1, bc_x2, br_dy, br_lxr; extern u8 bc_f, bc_r, bc_ov, br_n; extern u16 bc_r2;
extern u8 *br_pa, *br_pb; void beam_rows(void);
extern u8 bd_ca, bd_cb, bd_o[4], bd_nn[4], bd_ncr, bd_ncr2, bd_n, bd_c[64], bd_l[64]; void beam_diff(void);
extern u16 ba_adr, ba_t0; extern u8 ba_wb, ba_k0, ba_allsky, ba_sb, ba_sm, ba_roff, ba_p1, ba_p2; void beam_apply(void);

/* (the tiles themselves: beamr.s beam_apply) */


static void beam_cone(void); static void beam_tiles(void);
void beam_step(void) {
  far(13, beam_pal_step);
  /* at 30 Hz, in two halves: the cone on even frames, its tiles on odd ones (the HUD's work is on odd frames too,
     the background's columns on any) */
  static u8 ph;
  if (spent() > (ph ? 52 : 44)) return;   /* (no time this frame: the light waits a frame) */
  if (!ph) beam_cone(); else beam_tiles();
  ph ^= 1;
}

static void beam_cone(void) {
  n_r0 = n_r1 = 0;
  u8 on = beam_on && S.mode == M_PLAY && !(S.bat < (15 << 8) && frame % 7 < 2);
  if (on && bm_pals) {
    s16 lx = lamp_x + XOFF + bg_toff, ly = lamp_y;
    n_base = (s16)(PX(cam_x) + XOFF + bg_toff) >> 3;
    s16 a = S.aim >> 6;                                     /* 1/4 byte-turns */
    s16 h = (s16)(beam_half >> 6);
    s16 hk[2] = { (s16)((h * 35) >> 5), (s16)((h * 18) >> 5) };   /* tile centres inside: the body ×1.1, the hotspot ×0.55 */
    s16 Rk[2] = { (s16)((beam_len * 34) >> 5), (s16)((beam_len * 26) >> 5) };   /* ×1.05, ×0.8 */
    /* the rows the rim can reach: from the lamp to its edges' far ends */
    s16 ya = (s16)((sin8((u8)((a - hk[0]) >> 2)) * Rk[0]) >> 8), yb = (s16)((sin8((u8)((a + hk[0] + 3) >> 2)) * Rk[0]) >> 8);
    if (ya > 0) ya = 0; if (yb < 0) yb = 0;
    s16 rtop = (ly + ya - 4) >> 3, rbot = ((ly + yb + 4) >> 3) + 1;
    s16 vr0 = PX(cam_y) >> 3, vr1 = vr0 + 28;
    if (rtop < vr0) rtop = vr0; if (rbot > vr1) rbot = vr1;
    if (rtop < 0) rtop = 0; if (rbot > bg_rows) rbot = bg_rows; if (rbot > NR) rbot = NR;
    if (rtop < rbot) {
      s16 dy0 = rtop * 8 + 4 - ly;
      n_r0 = (u8)rtop; n_r1 = (u8)rbot;
      for (u8 k = 0; k < 2; k++) {
        s16 p1 = a - hk[k], p2 = a + hk[k];
        bc_e1 = edge(dy0, p1); bc_e2 = edge(dy0, p2); bc_s1 = edge(8, p1); bc_s2 = edge(8, p2);
        bc_x1 = (bc_s1 < 0 ? -bc_s1 : bc_s1) >> 1; bc_x2 = (bc_s2 < 0 ? -bc_s2 : bc_s2) >> 1;
        bc_f = (p1 > 0 ? 1 : 0) | (p1 < 0 ? 2 : 0) | (p2 > 0 ? 4 : 0) | (p2 < 0 ? 8 : 0);
        bc_r = (u8)Rk[k]; bc_r2 = mulu8(bc_r, bc_r); bc_ov = 0;
        br_dy = dy0; br_lxr = lx - (n_base << 3); br_n = n_r1 - n_r0;
        br_pa = (k ? n_a2 : n_a1) + n_r0; br_pb = (k ? n_b2 : n_b1) + n_r0;
        beam_rows();
      }
      for (u8 r = n_r0; r < n_r1; r++) { if (n_a2[r] < n_a1[r]) n_a2[r] = n_a1[r]; if (n_b2[r] > n_b1[r]) n_b2[r] = n_b1[r]; }
    }
  }
}

/* the tiles whose level changed (and all of a column the background has just written again) */
static void beam_tiles(void) {
  s16 nc = bg_newcol, nc2 = bg_newcol2; bg_newcol = bg_newcol2 = -1;
  u8 r0 = 255, r1 = 0;
  if (o_r0 < o_r1) { r0 = o_r0; r1 = o_r1; }
  if (n_r0 < n_r1) { if (n_r0 < r0) r0 = n_r0; if (n_r1 > r1) r1 = n_r1; }
  s16 sh16 = o_base - n_base;   /* last frame's columns in this frame's base (a small step: the camera) */
  s8 sh = sh16 < -CB ? -CB : sh16 > CB ? CB : (s8)sh16;
  u8 lim0 = (u8)(colL - n_base + CB), lim1 = (u8)(colR + 1 - n_base + CB);
  u8 ncr = nc < 0 || nc < n_base - CB || nc > n_base + 60 ? 255 : (u8)(nc - n_base + CB);
  u8 ncr2 = nc2 < 0 || nc2 < n_base - CB || nc2 > n_base + 60 ? 255 : (u8)(nc2 - n_base + CB);
  ba_wb = (u8)(n_base - CB) & 63; ba_k0 = slL - lim0; ba_p1 = bm_pals; ba_p2 = bm_pals << 1; ba_t0 = bm_tile0;
  for (u8 r = r0; r < r1; r++) {
    u8 oa1 = 0, ob1 = 0, oa2 = 0, ob2 = 0, na1 = 0, nb1 = 0, na2 = 0, nb2 = 0;
    if (r >= o_r0 && r < o_r1 && o_a1[r] < o_b1[r]) { oa1 = o_a1[r] + sh; ob1 = o_b1[r] + sh; oa2 = o_a2[r] + sh; ob2 = o_b2[r] + sh; }
    if (r >= n_r0 && r < n_r1) { na1 = n_a1[r]; nb1 = n_b1[r]; na2 = n_a2[r]; nb2 = n_b2[r]; }
    u8 hasn = na1 < nb1;
    if (oa1 == na1 && ob1 == nb1 && (oa2 >= ob2 ? na2 >= nb2 : oa2 == na2 && ob2 == nb2) && !(hasn && ((ncr >= na1 && ncr < nb1) || (ncr2 >= na1 && ncr2 < nb1)))) continue;   /* (as it was) */
    u8 ca = oa1 < ob1 ? oa1 : 255, cb = oa1 < ob1 ? ob1 : 0;
    if (hasn) { if (na1 < ca) ca = na1; if (nb1 > cb) cb = nb1; }
    if (ca < lim0) ca = lim0; if (cb > lim1) cb = lim1;
    u16 adr = (u16)r * 64;
    bd_ca = ca; bd_cb = cb; bd_o[0] = oa1; bd_o[1] = ob1; bd_o[2] = oa2; bd_o[3] = ob2;
    bd_nn[0] = na1; bd_nn[1] = nb1; bd_nn[2] = na2; bd_nn[3] = nb2; bd_ncr = ncr; bd_ncr2 = ncr2;
    beam_diff();
    if (bd_n) {
      ba_adr = adr; ba_roff = r - bg_rtop; ba_allsky = r < bg_rtop; ba_sb = r >> 3; ba_sm = SKYBIT[r & 7];
      beam_apply();
    }
  }
  /* this frame's spans become last frame's */
  o_base = n_base; o_r0 = n_r0; o_r1 = n_r1;
  for (u8 r = n_r0; r < n_r1; r++) { o_a1[r] = n_a1[r]; o_b1[r] = n_b1[r]; o_a2[r] = n_a2[r]; o_b2[r] = n_b2[r]; }
}

#pragma clang attribute pop
