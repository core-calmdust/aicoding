/* GHOST TRAIN (NEOGEO) — the backdrop's movers (game.js drawAmbient): the fireworks over the bay and the parade, the
   shooting stars, the crows, the swan boats and the fireflies on the lake, the will-o'-the-wisps, the lightning, the
   portraits' eyes and the attic's windows. What turns on its own clock in the strips is in the layers (tools/ngamb.js);
   these go where the browser's lines put them, as sprites of their own between the near strip and the rails
   (spr_amb: sprites SPR_AMB0..). Their pictures are the browser's own lines (tools/ngact.js 'amb'). */
#include "gt.h"
#include "gfx.h"
#include "spr.h"
#include "layer.h"

#define FWPAL0 TXPAL0   /* the fireworks' colours sit in the text palettes' slots 3-5 (tools/ngart.js) */
u8 amb_flash;           /* the manor's lightning: the lifted palette bank (draw.c) */

static s16 sinm(u16 a, s16 amp) { return (s16)((muls16(fsin(a), amp) + 8192) >> 14); }   /* round(sin × amp) */
static s16 pmod(s32 v, u16 m) { if (v >= 0) return (s16)umod32_16((u32)v, m); { u16 r = umod32_16((u32)-v, m); return r ? (s16)(m - r) : 0; } }
static s16 parx(s16 x, s16 k) { return sdiv16(muls16(x, k), 100); }            /* x × k% as the layers have it (floor) */
static s16 pary(s16 y, s16 k) { return sdiv16(muls16(y, k) + 50, 100); }       /* round(y × k%) */

/* fireworks over the bay: four, each a rocket going up and a burst that blooms and droops, mirrored in the sea */
static void fw_pier(u16 f, s16 cy) {
  s16 sy = -pary(cy, 5); u8 k;
  for (k = 0; k < 4; k++) {
    u16 per = 120 + k * 29, ff = f + k * 47, t = umod32_16(ff, per), n = udiv16(ff, per);
    s16 x = 30 + (s16)umod32_16(mulu16(n, 97) + k * 71, 260), y = 28 + (s16)umod32_16(mulu16(n, 41) + k * 23, 60) + sy;
    u8 col = umod32_16(n + k, 7), big = !umod32_16(n + k, 3);
    if (t < 26) {
      s16 d = 150 + sy - y, vi = d < 65 ? 0 : d < 91 ? 1 : 2;
      s16 hy = 150 + sy - sdiv16(muls16((s16)t, d), 26), hx = sinm((u16)mulu16(t, 3477), 1);
      spr_frame(F_FWR0 + vi * 26 + t, x + hx, hy + VY0, 0);
    } else if (t < 90) {
      u16 fr = ((t - 26) >> 1) << 1, b = big ? F_FW1 - F_FW0 : 0;
      spr_frame_pal(F_FW0 + b + fr, x, y + VY0, 0, FWPAL0 + col);
      spr_frame_pal(F_FWM0 + b + fr, x, 154 + sy + ((150 + sy - y + 1) >> 1) + VY0, 0, FWPAL0 + col);
    }
  }
}
/* the parade's fireworks (the bonus run): three, a line of sparks going up, then the burst */
static void fw_parade(u16 f) {
  static const u8 PC[6] = { 0, 1, 2, 3, 4, 6 };   /* 'pmxlCt' in the palettes' 'pmxlCwt' */
  u8 k;
  for (k = 0; k < 3; k++) {
    u16 per = 150 + k * 37, ff = f + k * 61, t = umod32_16(ff, per), n = udiv16(ff, per);
    s16 x = 40 + (s16)umod32_16(mulu16(n, 97) + k * 83, 240), y = 30 + (s16)umod32_16(mulu16(n, 53) + k * 29, 50);
    if (t < 24) spr_frame(F_FBR + t, x, y + 70 + VY0, 0);
    else if (t < 80) spr_frame_pal(F_FB + ((t - 24) >> 1), x, y + VY0, 0, FWPAL0 + PC[umod32_16(n + k, 6)]);
  }
}
/* shooting stars now and then */
static void shooting(u16 f) {
  u8 k;
  for (k = 0; k < 2; k++) {
    u16 per = 170 + k * 90, ff = f + k * 77, t = umod32_16(ff, per), n = udiv16(ff, per);
    if (t < 26) {
      s16 x0 = 40 + (s16)umod32_16(mulu16(n, 131) + k * 70, 260), y0 = 14 + (s16)umod32_16(mulu16(n, 47), 70);
      spr_frame(F_SST + t, x0 + (s16)udiv16(mulu16(t, 42) + 5, 10), y0 + (s16)udiv16(mulu16(t, 16) + 5, 10) + VY0, 0);
    }
  }
}
/* the graveyard: will-o'-the-wisps bobbing over the graves, crows crossing the moon */
static void grave(u16 f, s16 cx, s16 cy) {
  s16 sy = -pary(cy, 35), x35 = parx(cx, 35), sy5 = pary(cy, 5); u8 i;
  { /* (the moduli once a frame, then stepped by adding: divu is dear) */
    static const u8 WY[7] = { 0, 17, 4, 21, 8, 25, 12 };   /* i × 17 mod 30 */
    u16 a1 = (u16)mulu16(f, 174), a2 = (u16)mulu16(f, 549), ph = umod32_16(f, 9); s16 bx = pmod(-x35, 380);
    for (i = 0; i < 7; i++, a1 += 10430, a2 += 20861, ph += 5, bx += 113) {
      s16 s, wx, wy; u8 fl, ln;
      if (ph >= 9) ph -= 9;
      if (bx >= 380) bx -= 380;
      s = fsin(a1);   /* sin(f / 60 + i) */
      wx = bx + (s16)((muls16(s, 14) + 8192) >> 14); if (wx >= 380) wx -= 380; else if (wx < 0) wx += 380; wx -= 30;
      wy = 176 + WY[i] + sinm(a2, 5) + sy;
      fl = ph < 5; ln = (u8)((muls16(s, 2) + 32768 + 8192) >> 14);   /* round((s + 1) × 2) */
      spr_frame(F_WISP + fl * 5 + (ln > 4 ? 4 : ln), wx, wy + VY0, 0);
    }
  }
  for (i = 0; i < 3; i++) {
    u16 per = 520 + i * 130, t = umod32_16(f + i * 190, per);
    s16 x = 340 - (s16)((mulu16(t, 58982) + 32768) >> 16), y;
    if (x < -20) continue;
    y = 40 + i * 14 + sinm((u16)(mulu16(t, 348) + mulu16(i, 10430)), 4) - sy5;
    spr_frame(F_CROWG + (((f >> 3) + i) & 1), x, y + VY0, 0);
  }
}
/* the lake: swan boats gliding across with their lanterns lit, fireflies over the reeds */
static void lake(u16 f, s16 cx, s16 cy) {
  s16 sy = -pary(cy, 5), x22 = parx(cx, 22), y15 = pary(cy, 15), x35 = parx(cx, 35), y35 = pary(cy, 35); u8 k, i;
  for (k = 0; k < 3; k++) {
    s16 x = pmod((s32)k * 270 + (s32)(mulu16(f, 7864 + k * 1966) >> 16) - x22, 760) - 120, y = 168 + k * 9 + sy - y15;
    if (x < -40 || x > 360) continue;
    spr_frame(F_SWAN0 + k * (F_SWAN1 - F_SWAN0) + (umod32_16(f, 160) >> 1), x, y + VY0, 0);
  }
  { /* (the moduli worked out once a frame and stepped by adding: divu is dear, ten fireflies a frame) */
    static const u8 FY[10] = { 0, 23, 46, 19, 42, 15, 38, 11, 34, 7 };   /* i × 23 mod 50 */
    u16 ph = umod32_16(f, 90), a1 = (u16)mulu16(f, 209), a2 = (u16)mulu16(f, 453);
    s16 bx = pmod(-x35, 360);
    for (i = 0; i < 10; i++, ph += 13, a1 += 10430, a2 += 20861, bx += 97) {
      s16 q, x, y; u8 lv;
      if (ph >= 90) ph -= 90;
      if (bx >= 360) bx -= 360;
      q = fsin((u16)(mulu16(ph, 546)));   /* sin(phase × 1.5π) */
      if (q <= 819) continue;
      lv = (u8)((muls16(q, 8) + 16383) >> 14); if (lv > 8) lv = 8;
      x = bx + sinm(a1, 20); if (x >= 360) x -= 360; else if (x < 0) x += 360; x -= 20;
      y = 150 + FY[i] + sinm(a2, 6) - y35;
      spr_frame(F_FFLY + lv - 1, x, y + VY0, 0);
    }
  }
}
/* the gallery's portraits: their eyes follow the cart */
static void halls(s16 cx, s16 cy) {
  static const s16 P[4][3] = { { 53, 130, 8 }, { 223, 129, 8 }, { 431, 131, 8 }, { 570, 131, 0 } };
  s16 mo = -pmod(parx(cx, 35), 640), my = -12 - pary(cy, 35), ccx = FINT(S.C.x - S.camx), ccy = FINT(S.C.y) - cy - 14; u8 b, j;
  for (b = 0; b < 2; b++) for (j = 0; j < 4; j++) {
    s16 x = mo + (b ? 640 : 0) + P[j][0], y = P[j][1] + my, dx, dy;
    if (x < -20 || x > 340) continue;
    dx = ccx - x >= 25 ? 1 : ccx - x < -25 ? -1 : 0; dy = ccy - y >= 30 ? 1 : 0;
    spr_frame((P[j][2] ? F_PEYE0 : F_PEYE1) + dy * 3 + dx + 1, x, y + VY0, 0);
  }
}
/* the attic's round windows: rain streaming down the glass, the lightning now and then (game.js atticFlash) */
u8 attic_flash(void);   /* (draw.c) */
static void attic(u16 f, s16 cx, s16 cy) {
  s16 fo = -pmod(parx(cx, 15), 640), fy = -14 - pary(cy, 15); u8 b, j, fl = attic_flash();
  for (b = 0; b < 2; b++) for (j = 0; j < 2; j++) {
    s16 x = fo + (b ? 640 : 0) + (j ? 440 : 120), y = 80 + fy + VY0;
    if (x < -48 || x > 368) continue;
    spr_frame(F_ARAIN + umod32_16(f, 14), x, y, 0);
    if (fl) spr_frame(F_AFLASH + (fl > 2), x, y, 0);
  }
}
/* lightning: deep in the storm's far clouds; over the manor a forked bolt and a flash, and crows */
static void storm(u16 f) {
  u16 ln = umod32_16(f, 211), lx = 40 + umod32_16(mulu16(udiv16(f, 211), 113), 240);
  if (ln < 10 && (ln & 3) < 2) spr_frame(F_BOLTS + umod32_16(lx, 11), lx, VY0, 0);
}
static void manor(u16 f, s16 cy) {
  u16 lf = umod32_16(f, 400), n = udiv16(f, 400); s16 sy = -pary(cy, 5); u8 k;
  if (lf < 10 && umod32_16(lf, 4) < 3) spr_frame((lf < 3 ? F_BOLTM0 : F_BOLTM1) + (n & 7), 40 + umod32_16(mulu16(n, 97), 240), 20 + sy + VY0, 0);
  amb_flash = lf < 6 && umod32_16(lf, 3) < 2;
  for (k = 0; k < 2; k++) {
    u16 per = 700 + k * 230, t = umod32_16(f + k * 300, per); s16 x, y;
    if (t > 260) continue;
    x = 330 - (s16)udiv16(mulu16(t, 14) + 5, 10); y = 46 + k * 22 + sinm((u16)mulu16(t, 522), 6) + sy;
    spr_frame(F_CROWM + ((t >> 3) & 1), x, y + VY0, 0);
  }
}
/* the funhouse mirrors: their panes show Stella and her cart, flipped and stretched tall (cut to the pane) */
static void mirror(u16 f, s16 cx, s16 cy) {
  s16 ox = -pmod(parx(cx, 15), 640), oy = -14 - pary(cy, 15), px = FINT(S.C.x - S.camx); s8 k;
  if (S.mode == M_DYING) return;
  for (k = -1; k < 9; k++) {
    s16 gx = ox + k * 80 + 16, xa = gx - px, ci; u8 sl;
    if (px + 18 < gx || px - 18 > gx + 48) continue;
    if (xa > -16) ci = 1 + ((xa + 15) >> 1) - 0;        /* its left edge cuts her: xa -14..18 */
    else if (xa + 48 < 16) ci = 18 + ((xa + 48 + 19) >> 1);   /* its right edge: -18..14 */
    else ci = 0;
    if (ci < 0) ci = 0; if (ci > 34) ci = 34;
    sl = (u8)((muls16(fsin((u16)(mulu16(f, 522) + (u16)muls16(k, 10430))), 3) + 16384 * 3 + 16384) >> 15);   /* round((sin + 1) × 1.5) */
    spr_frame(F_MREF0 + sl * (F_MREF1 - F_MREF0) + ci, px, oy + 54 + 92 + VY0, 0);
  }
}
/* the circus: two spotlights sweep the ring */
static void circus(u16 f) {
  u8 k;
  for (k = 0; k < 2; k++) {
    s16 q = fsin((u16)(mulu16(f, 116) + mulu16(k, 20861)));
    spr_frame(F_SPOT + (u8)((muls16(q, 31) + 16384 * 31 + 16384) >> 15), k ? 280 : 40, VY0, 0);
  }
}
void amb_draw(void) {
  u16 f = S.frame; s16 cx = FINT(S.camx - S.wrapx), cy = FINT(S.camy);
  amb_flash = 0;
  if (S.bonusRun) fw_parade(f);
  switch (L->theme) {
  case TH_PIER: fw_pier(f, cy); break;
  case TH_STARS: shooting(f); break;
  case TH_GRAVE: grave(f, cx, cy); break;
  case TH_LAKE: lake(f, cx, cy); break;
  case TH_HALLS: halls(cx, cy); break;
  case TH_ATTIC: attic(f, cx, cy); break;
  case TH_STORM: storm(f); break;
  case TH_MANOR: manor(f, cy); break;
  case TH_MIRROR: mirror(f, cx, cy); break;
  case TH_CIRCUS: circus(f); break;
  }
}
