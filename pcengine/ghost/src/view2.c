/* GHOST TRAIN (PC Engine): the stage hazards' sprites (game.js drawShot): the hand from the grave, the cog, the firework
   shell and its embers. Overlay bank 13 (view.c calls it through far(), the camera in vw_cx, vw_cy). */
#include "play.h"
#include "spr.h"
#pragma clang section text=".rom_bank13" rodata=".rom_bank13.rodata"
#define TABSEC __attribute__((section(".rom_bank13.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern s16 vw_cx, vw_cy;
#define cx vw_cx
#define cy vw_cy
#define SX(x) (PX((x) + FX_HALF) - cx)
#define SY(y) (PX((y) + FX_HALF) - cy + PY)
extern u8 scratch[];
#define cellbuf ((u16 *)scratch)
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
static void cell_up(u16 c) { vaddr(c << 6); blk_src = (const u8 *)cellbuf; blk_len = 128; vdc_copy(); }
static void cell_clear(void) { for (u8 i = 0; i < 64; i++) cellbuf[i] = 0; }

/* the wheels' sparks (game.js drawCart): ten dots a frame from a 40-frame table (tools/tables.py), drawn by spra.s
   wsk_puta in five cells of their own (wsk_init, at the stage's start: 2 px white, 2 px light, light, mid, dim) */
static const s8 WSPK[40 * 20] TABSEC = {
#include "../build/wspk.inc"
};
u16 wsk_c0; s16 wsk_x, wsk_y;
extern const s8 *sp_p; extern s16 sp_x, sp_y; extern u16 sp_a, sp_k; extern u8 sp_t; void wsk_puta(void);
static u16 ws_f; static u8 ws_m;   /* (the frame mod 40, kept by steps) */
void wheel_sparks(void) {
  u16 d = frame - ws_f; ws_f = frame; if (d > 40) d = 0;
  ws_m += (u8)d; if (ws_m >= 40) ws_m -= 40;
  u8 a = ws_m; while (a >= 10) a -= 10;
  sp_p = WSPK + mulu8(ws_m, 20); sp_x = wsk_x + 32; sp_y = wsk_y + 64; sp_a = SA_FRONT | SPAL_TEXT; sp_k = wsk_c0; sp_t = a;
  wsk_puta();
}
void wsk_init(void) {
  static const u8 C[5] = { HC_7, HC_L, HC_L, HC_M, HC_N };
  for (u8 k = 0; k < 5; k++) {
    cell_clear(); u16 px = k < 2 ? 0xC000 : 0x8000;
    for (u8 p = 0; p < 4; p++) cellbuf[p * 16] = (C[k] >> p) & 1 ? px : 0;
    cell_up(wsk_c0 + k);
  }
}

/* ---------------- the shots (game.js drawShot) ---------------- */
/* a little bar of w px (colour 1), its first v lit (colour l): a cell of its own for each (w, v) */
static void bar(s16 x, s16 y, u8 w, u8 v) {
  u16 cl = spr_dyn(0x8200 | ((u16)w << 5) | v); if (cl == 0xFFFF) return;
  if (spr_fresh) {
    cell_clear();
    u16 a = (u16)(0xFFFF0000UL >> w), b = (u16)(0xFFFF0000UL >> v);
    for (u8 r = 0; r < 2; r++) for (u8 p = 0; p < 4; p++) cellbuf[p * 16 + r] = ((HC_1 >> p) & 1 ? a & ~b : 0) | ((HC_L >> p) & 1 ? b : 0);
    cell_up(cl);
  }
  spr_raw(cl, x, y, SPAL_TEXT, SA_FRONT);
}
/* the "!" over the grave (the arcade font's, with its shadow) */
static void bang(s16 x, s16 y) {
  u16 cl = spr_dyn(0x8184); if (cl == 0xFFFF) return;
  if (spr_fresh) {
    cell_clear();
    static const u8 G[8] = { 0x60, 0x60, 0x60, 0x60, 0x00, 0x60, 0x60, 0x00 };   /* ("!" in 8 × 8, 2 px wide) */
    for (u8 r = 0; r < 9; r++) { u16 g = r < 8 ? (u16)G[r] << 8 : 0, sh = r ? ((u16)G[r - 1] << 7) & ~g : 0;
      for (u8 p = 0; p < 4; p++) cellbuf[p * 16 + r] = ((HC_CC >> p) & 1 ? g : 0) | ((HC_0 >> p) & 1 ? sh : 0); }
    cell_up(cl);
  }
  spr_raw(cl, x, y, SPAL_TEXT, SA_FRONT);
}
/* the cell of a 2 × 2 dot of colour c (0xFFFF: none this frame) */
static u16 dot2(u8 c) {
  u16 cl = spr_dyn(0x8140 | c); if (cl == 0xFFFF) return cl;
  if (spr_fresh) { cell_clear(); for (u8 p = 0; p < 4; p++) if ((c >> p) & 1) cellbuf[p * 16] = cellbuf[p * 16 + 1] = 0xC000; cell_up(cl); }
  return cl;
}
/* the green glow over the grave before the hand comes up (game.js glow: translucent; here a dotted disc shown every
   other frame) */
static void grave_glow(s16 x, s16 y) {
  u16 cl = spr_dyn(0x8183); if (cl == 0xFFFF) return;
  if (spr_fresh) {
    /* (dx² + dy² < 56 about (8, 8), every other pixel: made once, as computing it took 140k cycles, a dropped frame) */
    static const u16 GLOW[16] TABSEC = { 0x0000, 0x02A0, 0x0550, 0x0AA8, 0x1554, 0x2AAA, 0x5555, 0x2AAA, 0x5555, 0x2AAA, 0x5555, 0x2AAA, 0x1554, 0x0AA8, 0x0550, 0x02A0 };
    cell_clear();
    for (u8 r = 0; r < 16; r++) for (u8 p = 0; p < 4; p++) if ((HC_CC >> p) & 1) cellbuf[p * 16 + r] = GLOW[r];
    cell_up(cl);
  }
  spr_raw(cl, x - 8, y - 8, SPAL_TEXT, SA_FRONT);
}
static const char EMBER_C[4] = { 0, 1, 2, 3 };
static void draw_shot(Shot *b) {
  s16 x = SX(b->x), y = SY(b->y);
  switch (b->k) {
  case SK_HAND: {
    s16 t = b->t; u8 hot = b->cap && (frame & 2);
    if (t < 52) {
      spr_put(SP_CRACK1 + (t < 15 ? 0 : t < 25 ? 1 : 2), x - 8, y - 6, 0);
      if (frame & 1) grave_glow(x, y - 3);
      if (t > 26 && ((t >> 2) & 1)) bang(x - 3, y - 22);
      return;
    }
    s16 hh = (t - 50) * 3, dn = (126 - t) * 2; if (dn < hh) hh = dn; if (hh > 16) hh = 16;
    if (t >= 126) return;
    if (hh <= 0) { spr_put(SP_CRACK3, x - 8, y - 6, 0); return; }
    u16 id;
    if (hh >= 14) { s16 sn = sin8((u8)(((u16)frame * 2086 >> 8) + (u8)(b->a * 41))); u8 w = sn >= 128 ? 1 : sn <= -128 ? 2 : 0; id = (hot ? SP_HAND16H0 : SP_HAND160) + w; }
    else id = (hh < 6 ? SP_HAND4 : hh < 10 ? SP_HAND8 : SP_HAND12) + hot;
    spr_put(id, x - 12, y - 30, 0);
    return; }
  case SK_COG: {
    u8 i = (u8)((u16)((b->a - PX(b->x)) * 186) >> 8) & 7;
    spr_put(SP_COG0 + i, x - 16, y - 25, SA_FRONT);
    if (b->cap) bar(x - 5, y - 20, 10, (u8)((10 * b->cap) / (S.gm == 1 ? 3 : 6)));
    return; }
  case SK_SHELL: {
    s16 ry = b->b - cy + PY;
    if (b->t < 140) spr_put(SP_SHRING0 + ((frame >> 2) & 1), x - 48, ry - 7, 0);
    if (b->t <= 40) spr_put(SP_SHELL, x - 3, y - 2, SA_FRONT);
    else if (b->t < 52) {
      s16 r = (b->t - 40) * 2, by = b->a - cy + PY; u8 c = EMBER_C[b->c];
      static const u8 HCC[4] = { HC_P, HC_M, HC_X, HC_CC };
      u16 cl = dot2(HCC[c]); if (cl == 0xFFFF) return;
      for (u8 a = 0; a < 16; a++) spr_raw(cl, x + (s16)((cos8(a << 4) * r) >> 8), by + (s16)((sin8(a << 4) * r) >> 8), SPAL_TEXT, SA_FRONT);
    }
    return; }
  case SK_EMBER: {
    if (b->cap) { spr_put(SP_EMBERLIT, x - 4, y - 5, SA_FRONT); return; }
    s16 v8 = (s16)(b->vx >> 8);   /* (8.8, |vx| < 1) */
    s16 v100 = (s16)(muls16(v8, 100) >> 8); u8 tail = ((frame + v100) & 3) < 2;
    u8 oi = v8 >= 32 ? 0 : v8 <= -32 ? 2 : 1;   /* the spark at -round(vx · 4): -2 (vx ≥ 0.125 … ), 0, 2 */
    spr_put(SP_EMBERP10 + b->c * 6 + (tail ? 0 : 3) + oi, x - 4, y - 5, SA_FRONT);
    return; }
  }
}

/* ---------------- the track's marks (game.js drawWorld: gap lamps, signs, checkpoints) ---------------- */
#define MAXMK 24
static s16 cp_y[MAXMK] NOZP, gp_y[MAXMK] NOZP;   /* the top rail's height at each (looked up once a stage) */
void marks_init(void) {
  const s16 *cp = CPS; u8 n = (u8)LV(LH_NCPS); for (u8 i = 0; i < n && i < MAXMK; i++) cp_y[i] = rb(cp[i], -999);
  const LGap *g = GAPS; n = (u8)LV(LH_NGAPS); for (u8 i = 0; i < n && i < MAXMK; i++, g++) gp_y[i] = rb((s16)g->x - 6, -999);
}
static u8 dash_ph = 255;   /* the BIG JUMP bulbs' phase in the VCE */
/* (the VCE: no interrupt between the address and the words, as the raster interrupt writes it too) */
#define VCE_A(a) do { VCE_ALO = (u8)(a); VCE_AHI = (u8)((a) >> 8); } while (0)
static void vce_w(u16 c) { VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }
void marks_draw(void) {
  { const LGap *G = GAPS; u8 n = (u8)LV(LH_NGAPS); if (n > MAXMK) n = MAXMK;
    /* (in x order, tools/level.js: from the first one not left of the screen, till one right of it) */
    u8 i = 0; { u8 hi = n; s16 x0 = cx + 4; while (i < hi) { u8 m = (u8)(i + hi) >> 1; if ((s16)G[m].x < x0) i = m + 1; else hi = m; } }
    for (const LGap *g = G + i; i < n; i++, g++) {
      s16 x = (s16)g->x - 6 - cx; if (x > 330) break; if (gp_y[i] == 0x7FFF) continue;
      spr_put((frame & 31) < 16 ? SP_LAMP1 : SP_LAMP0, x - 1, gp_y[i] - cy + PY - 30, SA_FRONT);
    } }
  /* the BIG JUMP signs (drawWorld L.dashes): the board and its posts, the lit one of its three chevrons (every 8 frames)
     over it; its bulbs, each 5th lit running every 4 frames, by the colours of their palette (tools/sprites.py). Its glow
     is left out */
  { const s16 *sg = DASHES; u8 n = (u8)LV(LH_NDASH);
    for (u8 i = 0; i < n; i++, sg += 2) {
      s16 x = sg[0] - cx; if (x < -50 || x > 370) continue;
      s16 y = sg[1] - cy + PY;
      u8 ph = (u8)(frame >> 2) % 5;                     /* (bulb i lit when (ph + i) % 5 == 0: entry DASH_BULB + i % 5) */
      if (ph != dash_ph) {
        dash_ph = ph; u8 lit = (u8)(5 - ph) % 5;
        __asm__ volatile("sei"); VCE_A(256 + (DASH_PAL << 4) + DASH_BULB);
        for (u8 k = 0; k < 5; k++) vce_w(k == lit ? DASH_ON : DASH_OFF);
        __asm__ volatile("cli");
      }
      spr_put(SP_DASHCHEV, x - 28 + (s16)(((u8)(frame >> 3) % 3) * 7), y - 45, SA_FRONT);
      spr_put(SP_DASH, x - 36, y - 60, SA_FRONT);
      spr_put(SP_DASHPOST, x - 24, y - 29, SA_FRONT);
    } }
  { const s16 *sg = SIGNS; u8 n = (u8)LV(LH_NSIGNS);
    for (u8 i = 0; i < n; i++, sg += 2) { s16 x = sg[0] - cx; if (x < -30 || x > 350) continue; spr_put(SP_SIGN, x - 13, sg[1] - cy + PY - 47, SA_FRONT); } }
  { const s16 *cp = CPS; u8 n = (u8)LV(LH_NCPS), ph = (u8)(((u8)(mulu8((u8)frame, 47) >> 8) + (u8)mulu8((u8)(frame >> 8), 47)) & 7);   /* ((frame · 47) >> 8) & 7 */
    for (u8 i = 0; i < n && i < MAXMK; i++) {
      s16 x = cp[i] - cx; if (x < -24 || x > 344 || cp_y[i] == 0x7FFF) continue;
      u8 done = S.cpi > i; s16 y = cp_y[i] - cy + PY;
      spr_put(SP_CPPLATE0 + (done ? 2 : (frame >> 4) & 1), x - 22, y - 30, SA_FRONT);
      spr_put(SP_CP00 + (done ? 8 : 0) + ph, x - 22, y - 62, SA_FRONT);
    } }
}

void shots_draw(void) { if (sh_kinds & SHK_STAGE) for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k) draw_shot(b); }

#pragma clang attribute pop
