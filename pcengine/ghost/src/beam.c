/* GHOST TRAIN (PC Engine): the flashlight's light (game.js drawBeam, beamPix). The PC Engine has no translucency, so
   the light is laid into the background itself: each 8 × 8 tile the cone covers is shown with a brighter copy of its
   palette (game.js lays the light over the scene with 'screen'), in two steps: the cone's rim and its bright core.
   Tiles of bare sky (the backdrop colour, which no palette changes) take a solid tile of the light in its band's colour instead (beamsky.c).
   The world's palettes are 0 .. P-1 (P ≤ 4: tools/world.py), the rim's copies P .. 2P-1, the core's 2P .. 3P-1;
   palette 14 is the light's own (its sky tiles, two entries a band slot). Runs from overlay bank 12 (far()). */
#include "play.h"
#include "bg.h"
#pragma clang section text=".rom_bank12" rodata=".rom_bank12.rodata"
#define TABSEC __attribute__((section(".rom_bank12.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
/* the light (play.c far(12, lamp)): the lamp's place by the aim, the beam's length and half-angle by the battery */
void lamp(void) {
  u8 a = (u8)((S.aim + 128) >> 8);
  s16 c = cos8(a), s = sin8(a); c = (c << 3) + c + c; s = (s << 3) + s + s;   /* (× 10) */
  lamp_x = PX(C.x) + 3 + (c >> 8);
  lamp_y = PX(C.y) - 18 + (s >> 8);
  u8 b = (u8)(S.bat >> 8);                                     /* 0 .. 100 */
  beam_len = 40 + (s16)(mulu8(b, 230) >> 8);                   /* 40 + bat × 0.9 */
  beam_half = (u16)(10 * 182) + (mulu8(b, 233) >> 4);          /* (10 + bat × 0.08)° in 8.8 byte-turns (3728 / 256 = 233 / 16) */
}

#define LPAL 14
extern u8 bm_pals; extern u16 bm_tile0;                 /* main.c: the world's palettes; the light's sky tiles (14: beam2.c) */
extern u16 bm_vce[8 * 16] NOZP; extern u8 bm_dirty;     /* the lit palettes, for the VCE at the next blank (main.c) */
void beam_pal_init(void); void beam_pal_step(void);   /* beam2.c (bank 13) */

/* cot(φ) for φ = i / 4 byte-turns (i = 1 .. 256: 0 .. 90°), 8.8, capped */
static const u16 COT[257] = {
#include "../build/cot.inc"
};
/* the cone's spans, by BAT row: the rim's columns [a1, b1), the core's [a2, b2), relative to the frame's base column */
#define NR 40
static u8 o_a1[NR] NOZP, o_b1[NR] NOZP, o_a2[NR] NOZP, o_b2[NR] NOZP;   /* last frame's */
u8 n_a1[NR] NOZP, n_b1[NR] NOZP, n_a2[NR] NOZP, n_b2[NR] NOZP;   /* this frame's */
static s16 o_base; s16 n_base; static u8 o_r0, o_r1; u8 n_r0, n_r1;              /* the rows [r0, r1) that have spans */

void beam_init(void) {
  far(13, beam_pal_init);
  __asm__ volatile("sei"); VCE_ALO = 14 << 4; VCE_AHI = 0; VCE_DLO = 0; VCE_DHI = 0; __asm__ volatile("cli");   /* (beamsky.c's key: none) */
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
extern u8 bd_ca, bd_cb, bd_o[4], bd_nn[4], bd_wo[4], bd_wn[4], bd_ncr, bd_ncr2, bd_n, bd_c[48], bd_l[48]; void beam_diff(void);
extern u16 ba_adr, ba_t0; extern u8 ba_wb, ba_k0, ba_allsky, ba_sb, ba_sm, ba_roff, ba_p1, ba_p2; void beam_apply(void);

/* (the tiles themselves: beamr.s beam_apply) */


__attribute__((noinline)) static void beam_cone(void); __attribute__((noinline)) static void beam_tiles(void);
void beam_step(void) {
  far(13, beam_pal_step);
  /* at 30 Hz, in two halves: the cone on even frames, its tiles on odd ones (the HUD's work is on odd frames too,
     the background's columns on any) */
  static u8 ph;
  if (spent() > (ph ? 52 : 44)) return;   /* (no time this frame: the light waits a frame) */
  if (!ph) beam_cone(); else beam_tiles();
  ph ^= 1;
}

void dark_holes(void), beam_sky(void);   /* dark.c (bank 30): the dark stages' holes, into the spans below */

static void beam_cone(void) {
  n_r0 = n_r1 = 0;
  u8 on = beam_on && S.mode == M_PLAY && !(S.bat < (15 << 8) && frame % 7 < 2);
  n_base = (s16)(PX(cam_x) + XOFF + bg_toff) >> 3;
  s16 vr0 = PX(cam_y) >> 3, vr1 = vr0 + 28;
  if (on && bm_pals) {
    s16 lx = lamp_x + XOFF + bg_toff, ly = lamp_y;
    s16 a = S.aim >> 6;                                     /* 1/4 byte-turns */
    s16 h = (s16)(beam_half >> 6);
    s16 hk[2] = { (s16)((h * 35) >> 5), (s16)((h * 18) >> 5) };   /* tile centres inside: the body ×1.1, the hotspot ×0.55 */
    s16 Rk[2] = { (s16)((beam_len * 34) >> 5), (s16)((beam_len * 26) >> 5) };   /* ×1.05, ×0.8 */
    /* the rows the rim can reach: from the lamp to its edges' far ends */
    s16 ya = (s16)((sin8((u8)((a - hk[0]) >> 2)) * Rk[0]) >> 8), yb = (s16)((sin8((u8)((a + hk[0] + 3) >> 2)) * Rk[0]) >> 8);
    if (ya > 0) ya = 0; if (yb < 0) yb = 0;
    s16 rtop = (ly + ya - 4) >> 3, rbot = ((ly + yb + 4) >> 3) + 1;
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
  if ((LV(LH_FLAGS) & 1) && S.mode != M_CLEAR && bm_pals) far(30, dark_holes);
}

/* the tiles whose level changed (and all of a column the background has just written again) */
#pragma clang attribute pop

/* (not minsize: its row loop is the light's and the dark's main cost) */
/* the dark attic's round windows (game.js drawDark: holes of 22 px at x 120 and 440 of its far strip, which
   tools/world.py lays into the world, 640 px round, at y 66): rows 5-10, their half widths there */
#define WROW 5
static const u8 WW[6] = { 9, 19, 23, 23, 21, 15 };
static u8 o_win;
extern u8 bd_sg[6]; extern u16 bd_wx[2];   /* (beamr.s: the column runs to look at; the windows' centres) */
#define WX bd_wx
#define SG bd_sg
/* the band slot (0 .. 6) of BAT row r: the stage's band there (main.c bands: the next frame's, band_k0 at the top)
   mod 7, palette 14's entries 2j + 1, 2j + 2 (beamsky.c) */
extern volatile u8 spl_n; extern u16 spl_by[16]; extern u8 band_k0;
static u8 sky_slot(u8 r) {
  u16 y = (u16)r << 3; u8 i = 2, n = spl_n;
  while (i + 4 < n && spl_by[i + 1] + 1 <= y) i++;
  u8 s = band_k0 + i - 2; if (s >= 7) s -= 7; if (s >= 7) s -= 7;
  return s;
}
static void beam_tiles(void) {
  s16 nc = bg_newcol, nc2 = bg_newcol2; bg_newcol = bg_newcol2 = -1;
  u8 r0 = 255, r1 = 0;
  if (o_r0 < o_r1) { r0 = o_r0; r1 = o_r1; }
  if (n_r0 < n_r1) { if (n_r0 < r0) r0 = n_r0; if (n_r1 > r1) r1 = n_r1; }
  u8 n_win = (LV(LH_FLAGS) & 2) && S.mode != M_CLEAR && bm_pals;
  u8 nw = 0;   /* (the windows near the screen: WX their centres + 4, px from the spans' column 0) */
  if (o_win | n_win) {
    s16 bx = (n_base << 3) - 40, b = bx - (s16)((u16)bx % 640u);
    for (; b < bx + 420 && nw < 2; b += 320) if (b + 120 > bx && b + 120 < bx + 420) WX[nw++] = (u16)(b + 120 + 4 - ((n_base - CB) << 3));
    /* (120 and 440: 320 apart) */
    if (nw) { if (r0 > WROW) r0 = WROW; if (r1 < WROW + 6) r1 = WROW + 6; }
  }
  s16 sh16 = o_base - n_base;   /* last frame's columns in this frame's base (a small step: the camera) */
  s8 sh = sh16 < -CB ? -CB : sh16 > CB ? CB : (s8)sh16;
  u8 lim0 = (u8)(colL - n_base + CB), lim1 = (u8)(colR + 1 - n_base + CB);
  u8 ncr = nc < 0 || nc < n_base - CB || nc > n_base + 60 ? 255 : (u8)(nc - n_base + CB);
  u8 ncr2 = nc2 < 0 || nc2 < n_base - CB || nc2 > n_base + 60 ? 255 : (u8)(nc2 - n_base + CB);
  ba_wb = (u8)(n_base - CB) & 63; ba_k0 = slL - lim0; ba_p1 = bm_pals; ba_p2 = bm_pals << 1;
  for (u8 r = r0; r < r1; r++) {
    u8 ino = r >= o_r0 && r < o_r1 && o_a1[r] < o_b1[r], inn = r >= n_r0 && r < n_r1 && n_a1[r] < n_b1[r];
    u8 wr = nw && r >= WROW && r < WROW + 6;
    if (!(ino | inn | wr)) continue;
    u8 oa1 = 0, ob1 = 0, oa2 = 0, ob2 = 0, na1 = 0, nb1 = 0, na2 = 0, nb2 = 0;
    if (ino) { oa1 = o_a1[r] + sh; ob1 = o_b1[r] + sh; oa2 = o_a2[r] + sh; ob2 = o_b2[r] + sh; }
    if (inn) { na1 = n_a1[r]; nb1 = n_b1[r]; na2 = n_a2[r]; nb2 = n_b2[r]; }
    /* the columns to look at: the spans' if they changed (or the background wrote one of theirs again), each window's
       if its tiles are to do (the attic's dark came or went, or the background wrote one of its columns again) */
    u8 ns = 0;
    if (!(oa1 == na1 && ob1 == nb1 && (oa2 >= ob2 ? na2 >= nb2 : oa2 == na2 && ob2 == nb2) && !(inn && ((ncr >= na1 && ncr < nb1) || (ncr2 >= na1 && ncr2 < nb1))))) {
      u8 ca = ino ? oa1 : 255, cb = ino ? ob1 : 0; if (inn) { if (na1 < ca) ca = na1; if (nb1 > cb) cb = nb1; }
      SG[0] = ca; SG[1] = cb; ns = 2;
    }
    for (u8 k = 0; k < 4; k++) bd_wo[k] = bd_wn[k] = 0;
    if (wr) {
      u8 w = WW[r - WROW];
      for (u8 k = 0; k < nw; k++) {
        u8 a = (u8)((WX[k] - w) >> 3), e = (u8)((WX[k] + w) >> 3); if (o_win) { bd_wo[k * 2] = a; bd_wo[k * 2 + 1] = e; } if (n_win) { bd_wn[k * 2] = a; bd_wn[k * 2 + 1] = e; }
        if (o_win != n_win || (ncr >= a && ncr < e) || (ncr2 >= a && ncr2 < e)) { SG[ns] = a; SG[ns + 1] = e; ns += 2; }
      }
    }
    if (!ns) continue;   /* (as it was) */
    bd_o[0] = oa1; bd_o[1] = ob1; bd_o[2] = oa2; bd_o[3] = ob2;
    bd_nn[0] = na1; bd_nn[1] = nb1; bd_nn[2] = na2; bd_nn[3] = nb2; bd_ncr = ncr; bd_ncr2 = ncr2;
    ba_t0 = bm_tile0; //   /* (the light on bare sky: its band's tiles) */
    ba_adr = (u16)r * 64; ba_roff = r - bg_rtop; ba_allsky = r < bg_rtop; ba_sb = r >> 3; ba_sm = SKYBIT[r & 7];
    for (u8 i = 0; i < ns; i += 2) {
      u8 ca = SG[i], cb = SG[i + 1];
      if (ca < lim0) ca = lim0; if (cb > lim1) cb = lim1;
      if (ca >= cb) continue;
      bd_ca = ca; bd_cb = cb;
      beam_diff();
      if (bd_n) beam_apply();
    }
  }
  if (n_r0 < n_r1) far(34, beam_sky);   /* (the light's colours on bare sky: the band's under it, beamsky.c) */
  /* this frame's spans become last frame's */
  o_base = n_base; o_r0 = n_r0; o_r1 = n_r1; o_win = n_win;
  for (u8 r = n_r0; r < n_r1; r++) { o_a1[r] = n_a1[r]; o_b1[r] = n_b1[r]; o_a2[r] = n_a2[r]; o_b2[r] = n_b2[r]; }
}


