/* GHOST TRAIN (PC Engine): the flashlight's light (game.js drawBeam, beamPix). The PC Engine has no translucency, so
   the light is laid into the background itself: each 8 × 8 tile the cone covers is shown with a brighter copy of its
   palette (game.js lays the light over the scene with 'screen'), in two steps: the cone's rim and its bright core.
   Bare sky (the backdrop colour, which no palette changes) is lit by the sprite cone behind the background (cone.c).
   The world's palettes are 0 .. P-1 (P ≤ 4: tools/world.py), the rim's copies P .. 2P-1, the core's 2P .. 3P-1;
   Runs from overlay bank 12 (far()). */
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
extern u8 bm_pals;                                       /* main.c: the world's palettes */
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

void cone_reset(void);   /* cone.c (bank 14) */
static s16 ck_a = 0x7FFF; static u8 ck_h, ck_l;   /* (the cone's: cone_setup) */
__attribute__((section(".rom_bank14"))) void beam_init(void) {   /* (bank 14, with cone_reset: far(14)) */
  far(13, beam_pal_init); cone_reset(); ck_a = 0x7FFF;
  o_r0 = o_r1 = 0; n_r0 = n_r1 = 0;
}

/* the cone's rows (cone12.s): columns + CB relative to n_base */
#define CB 8
extern u8 scratch[]; void cone_rows(void);   /* (cone12.s cr_*: scratch's tail) */
#define CRV(t, o) (*(t *)(scratch + (o)))
#define cr_k CRV(u8, 140)
#define cr_dy CRV(s16, 141)
#define cr_lxr CRV(s16, 143)
#define cr_n CRV(u8, 145)
#define cr_pa CRV(u8 *, 146)
#define cr_pb CRV(u8 *, 148)
extern u8 bd_ca, bd_cb, bd_o[4], bd_nn[4], bd_wo[4], bd_wn[4], bd_ncr, bd_ncr2, bd_n, bd_c[48], bd_l[48]; void beam_diff(void);
extern u16 ba_adr; extern u8 ba_wb, ba_k0, ba_p1, ba_p2; void beam_apply(void);

/* (the tiles themselves: beamr.s beam_apply) */


__attribute__((noinline)) static void beam_cone(void); __attribute__((noinline)) static void beam_tiles(void);
__attribute__((noinline)) static u8 cone_setup(void);
static inline u8 ready(void) { return S.mode == M_PLAY && bm_pals && S.bat; }
__attribute__((noinline)) static u8 light_on(void) { return beam_on && S.mode == M_PLAY && !(S.bat < (15 << 8) && frame % 7 < 2) && bm_pals; }
#ifndef BM_PLANT
#define BM_PLANT 40
#endif
extern u8 cn_on, cz_kb[2];   /* conea.s (bank 12) */
void beam_step(void) {
  far(13, beam_pal_step);
  /* at 30 Hz, in two halves: the cone on even frames, its tiles on odd ones (the HUD's work is on odd frames too,
     the background's columns on any) */
  static u8 ph;
  if (spent() > (ph ? 52 : 44)) return;   /* (no time this frame: the light waits a frame) */
  if (!ph) beam_cone();
  else {
    /* (the cone anew on the odd frames, the tiles after it when there is time) */
    static u8 waited;
    /* (the cone also while the light is off and can come on: conea.s makes its dots meanwhile, to show them at once) */
    if (ready() && cone_setup() && light_on() && spent() > BM_PLANT && !waited) { waited = 1; return; }   /* (its tiles the next frame, not twice running) */
    waited = 0;
    beam_tiles();
  }
  ph ^= 1;
}

void dark_holes(void);   /* dark.c (bank 30): the dark stages' holes, into the spans below */

/* ---- the light on the sky (cone.c, conea.s): the cone's planes, for its aim and the battery's width and length steps ---- */
extern u8 cn_dl[24], cn_dh[24], cn_xl[24], cn_xm[24], cn_xh[24], cn_up[24];   /* (the background's 12, then the sky's: conea.s) */
static const u8 CPH[30] TABSEC = {   /* [half-angle step][level]: φ1, φ2 (1/4 byte-turns; tools/tables.py) */
#include "../build/coneph.inc"
};
extern s16 cs_px[3], cs_py[3], cs_vx[4], cs_vy[4], cs_a4, cs_ln; extern const void *cs_ph, *cs_sin, *cs_cot; void cone_plan(void);   /* cone12.s */
/* the cone for the light's aim, its width's step (the battery: 10, 12 … 18°) and its length's (8 px): each level's
   tip and planes, the first level's corners (cone12.s) */
static u8 cone_setup(void) {
  s16 a4 = (s16)(S.aim + 32) >> 6;
  u8 b = (u8)(S.bat >> 8), hq = b < 13 ? 0 : b < 38 ? 1 : b < 63 ? 2 : b < 88 ? 3 : 4, lq = (u8)((beam_len + 4) >> 3);
  if (a4 == ck_a && hq == ck_h && lq == ck_l) return 0;
  ck_a = a4; ck_h = hq; ck_l = lq;
  cs_a4 = a4; cs_ln = (s16)lq << 3; cs_ph = CPH + hq * 6; cs_sin = QSIN; cs_cot = COT;
  cone_plan();
  cn_on |= 4; cz_kb[1] |= 0x40;   /* (its outline anew too: outline.c) */
  return 1;
}

static void beam_cone(void) {
  n_r0 = n_r1 = 0;
  u8 on = light_on();
  n_base = (s16)(PX(cam_x) + XOFF + bg_toff) >> 3;
  cn_on = (on ? 3 : ready() ? 8 : 0) | (cn_on & 4);   /* (bit 1: new spans; bit 2: a new cone, soon; bit 3: off, to come on) */
  if (on) {
    if (ck_a == 0x7FFF) cone_setup();   /* (its planes made on the odd frames: the first here) */
    /* the background's tiles: the rows the cone reaches (its first level's corners), on the screen */
    s16 ly = lamp_y, y0 = 0, y1 = 0;
    for (u8 v = 0; v < 3; v++) { if (cs_vy[v] < y0) y0 = cs_vy[v]; if (cs_vy[v] > y1) y1 = cs_vy[v]; }
    s16 vr0 = PX(cam_y) >> 3, rtop = (ly + y0) >> 3, rbot = ((ly + y1) >> 3) + 1;
    if (rtop < vr0) rtop = vr0; if (rbot > vr0 + 28) rbot = vr0 + 28;
    if (rtop < 0) rtop = 0; if (rbot > bg_rows) rbot = bg_rows; if (rbot > NR) rbot = NR;
    if (rtop < rbot) {
      n_r0 = (u8)rtop; n_r1 = (u8)rbot;
      cr_dy = rtop * 8 + 4 - ly; cr_lxr = lamp_x + XOFF + bg_toff - (n_base << 3); cr_n = n_r1 - n_r0;
      for (u8 k = 0; k < 2; k++) { cr_k = k; cr_pa = (k ? n_a2 : n_a1) + n_r0; cr_pb = (k ? n_b2 : n_b1) + n_r0; cone_rows(); }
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
  if (r0 < bg_rtop) r0 = bg_rtop;   /* (bare sky above the world: the sprite cone's) */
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
    ba_adr = (u16)r * 64;
    for (u8 i = 0; i < ns; i += 2) {
      u8 ca = SG[i], cb = SG[i + 1];
      if (ca < lim0) ca = lim0; if (cb > lim1) cb = lim1;
      if (ca >= cb) continue;
      bd_ca = ca; bd_cb = cb;
      beam_diff();
      if (bd_n) beam_apply();
    }
  }
  /* this frame's spans become last frame's */
  o_base = n_base; o_r0 = n_r0; o_r1 = n_r1; o_win = n_win;
  for (u8 r = n_r0; r < n_r1; r++) { o_a1[r] = n_a1[r]; o_b1[r] = n_b1[r]; o_a2[r] = n_a2[r]; o_b2[r] = n_b2[r]; }
}


