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
u8 o_a1[NR] NOZP, o_b1[NR] NOZP, o_a2[NR] NOZP, o_b2[NR] NOZP;   /* last frame's (also beamr.s) */
u8 n_a1[NR] NOZP, n_b1[NR] NOZP, n_a2[NR] NOZP, n_b2[NR] NOZP;   /* this frame's */
static s16 o_base; s16 n_base; u8 o_r0, o_r1, n_r0, n_r1;             /* the rows [r0, r1) that have spans */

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
extern u8 bt_r0, bt_r1, bt_lim0, bt_lim1, bd_ncr, bd_ncr2, bt_nw, bt_ow, bt_nwn, ba_wb, ba_p1, ba_p2; extern s8 bt_sh;
extern u16 bd_wx[2]; void bt_rows(void);   /* beamr.s */

/* (the tiles themselves: beamr.s beam_apply) */


__attribute__((noinline)) static void beam_cone(void);
__attribute__((noinline)) static u8 cone_setup(void);
static inline u8 ready(void) { return S.mode == M_PLAY && bm_pals && S.bat; }
__attribute__((noinline)) static u8 light_on(void) { return beam_on && S.mode == M_PLAY && !(S.bat < (15 << 8) && frame % 7 < 2) && bm_pals; }
extern u8 cn_on, cz_kb[2];   /* conea.s (bank 12) */
/* each frame, after the game's step: the lit palettes, whether the light shows (conea.s, outline.s, fill.s), and the
   cone's planes on odd frames (its outline anew when they change) */
void beam_step(void) {
  far(13, beam_pal_step);
  cn_on = (light_on() ? 3 : ready() ? 8 : 0) | (cn_on & 4);   /* (bit 1: new spans; bit 2: a new cone, soon; bit 3: off, to come on) */
  static u8 ph;
  if ((ph ^= 1) && ready()) cone_setup();   /* (also while the light is off and can come on: conea.s makes its outline meanwhile) */
}
static void beam_begin(void), beam_done(void), beam_cone(void), bc_level(u8 k);
void dark_holes(void);
/* at the frame's end (main.c, before the light on the sky: cone_end), in what is left of it: the background's lit tiles
   (2026-12-18: they were at a fixed place in the frame, 10k .. 30k every other frame, the most of the frames that ran
   over). A pass: the cone's spans for this frame's camera (beam_cone), then its rows' tiles (beamr.s bt_rows) till the
   frame is spent, the rest in the next frames; one begun BT_AGE frames ago goes on whatever the time. */
#ifndef BT_TH0
#define BT_TH0 98   /* (a step only when its last measured cost ends below it) */
#endif
#ifndef BT_TH
#define BT_TH 100   /* (spent(): the tiles, a row at a time, only below it; the first row of a frame always) */
#endif
#ifndef BT_AGE
#define BT_AGE 8    /* (a pass begun so many frames ago: a step a frame whatever the time) */
#endif
#ifndef BT_FR
#define BT_FR 7
#endif
extern u8 bt_th, bt_min;
/* (bt_st: 0 .. 2 the next pass's spans' steps, 3 its tiles; bt_age: the frames since the pass began; bt_c: each step's last cost,
   k-cycles: a step only when it would end below BT_TH0) */
static u8 bt_st, bt_age, bt_c[3] = { 8, 8, 12 };
void beam_end(void) {
  u8 force = ++bt_age > BT_AGE, done = 0;   /* (a pass too long under way: a step of it, or BT_FR + 1 of its tiles' rows, whatever the time) */
  for (;;) {
    u8 t = spent();
    if (bt_st == 3) {
      if (done || (t > BT_TH && !force)) return;
      bt_th = BT_TH; bt_min = force ? BT_FR : 0;
      bt_rows();
      if (bt_r0 < bt_r1) return;
      beam_done(); bt_st = 0; bt_age = 0; done = 1; force = 0; continue;   /* (one pass's tiles a frame; the next's spans when there is time) */
    }
    if (t + bt_c[bt_st] > BT_TH0 && !force) return;
    u8 st = bt_st; force = 0;
    if (st == 0) { beam_cone(); bt_st = 1; bt_age = 1; }
    else if (st == 1) { bc_level(1); bt_st = (LV(LH_FLAGS) & 1) && S.mode != M_CLEAR && bm_pals ? 2 : 3; }
    else { far(30, dark_holes); bt_st = 3; }
    bt_c[st] = spent() - t;
    if (bt_st == 3) beam_begin();
  }
}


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

/* a pass's spans, in steps (beam_end): 0 the rows the cone reaches and its rim's spans, 1 its core's, 2 the dark
   stages' holes */
static s16 bc_dy, bc_lxr;   /* (the pass's: cone12.s cr_dy, cr_lxr) */
static void bc_level(u8 k) {
  if (n_r0 >= n_r1) return;
  cr_dy = bc_dy; cr_lxr = bc_lxr; cr_n = n_r1 - n_r0;
  cr_k = k; cr_pa = (k ? n_a2 : n_a1) + n_r0; cr_pb = (k ? n_b2 : n_b1) + n_r0; cone_rows();
  if (k) for (u8 r = n_r0; r < n_r1; r++) { if (n_a2[r] < n_a1[r]) n_a2[r] = n_a1[r]; if (n_b2[r] > n_b1[r]) n_b2[r] = n_b1[r]; }
}
static void beam_cone(void) {
  n_r0 = n_r1 = 0;
  n_base = (s16)(PX(cam_x) + XOFF + bg_toff) >> 3;
  if (cn_on & 1) {
    if (ck_a == 0x7FFF) cone_setup();   /* (its planes made on the odd frames: the first here) */
    /* the background's tiles: the rows the cone reaches (its first level's corners), on the screen */
    s16 ly = lamp_y, y0 = 0, y1 = 0;
    for (u8 v = 0; v < 3; v++) { if (cs_vy[v] < y0) y0 = cs_vy[v]; if (cs_vy[v] > y1) y1 = cs_vy[v]; }
    s16 vr0 = PX(cam_y) >> 3, rtop = (ly + y0) >> 3, rbot = ((ly + y1) >> 3) + 1;
    if (rtop < vr0) rtop = vr0; if (rbot > vr0 + 28) rbot = vr0 + 28;
    if (rtop < 0) rtop = 0; if (rbot > bg_rows) rbot = bg_rows; if (rbot > NR) rbot = NR;
    if (rtop < rbot) {
      n_r0 = (u8)rtop; n_r1 = (u8)rbot;
      bc_dy = rtop * 8 + 4 - ly; bc_lxr = lamp_x + XOFF + bg_toff - (n_base << 3);
    }
  }
  bc_level(0);
}

/* the tiles whose level changed (and all of a column the background has just written again) */
#pragma clang attribute pop

/* (not minsize: its row loop is the light's and the dark's main cost) */
/* the dark attic's round windows (game.js drawDark: holes of 22 px at x 120 and 440 of its far strip, which
   tools/world.py lays into the world, 640 px round, at y 66): rows 5-10 (beamr.s WW: their half widths there) */
#define WROW 5
static u8 o_win;
#define WX bd_wx
static void beam_begin(void) {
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
  bt_sh = sh16 < -CB ? -CB : sh16 > CB ? CB : (s8)sh16;
  bt_lim0 = (u8)(colL - n_base + CB); bt_lim1 = (u8)(colR + 1 - n_base + CB);
  bd_ncr = nc < 0 || nc < n_base - CB || nc > n_base + 60 ? 255 : (u8)(nc - n_base + CB);
  bd_ncr2 = nc2 < 0 || nc2 < n_base - CB || nc2 > n_base + 60 ? 255 : (u8)(nc2 - n_base + CB);
  if (r0 < bg_rtop) r0 = bg_rtop;   /* (bare sky above the world: the sprite cone's) */
  ba_wb = (u8)(n_base - CB) & 63; ba_p1 = bm_pals; ba_p2 = bm_pals << 1;
  bt_r0 = r0; bt_r1 = r1; bt_nw = nw; bt_ow = o_win; bt_nwn = n_win;
}
/* the pass's spans become the last */
static void beam_done(void) {
  u8 n_win = bt_nwn;
  o_base = n_base; o_r0 = n_r0; o_r1 = n_r1; o_win = n_win;
  for (u8 r = n_r0; r < n_r1; r++) { o_a1[r] = n_a1[r]; o_b1[r] = n_b1[r]; o_a2[r] = n_a2[r]; o_b2[r] = n_b2[r]; }
}


