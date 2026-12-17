/* GHOST TRAIN (PC Engine): the mode select's sprites (page code bank 66): the ride in the peep-show (select.js ride),
   Stella the cursor, the conductor's punch, the falling stub, the clock (modesel.js clock), the curtains' masks, the
   wheel. Their looks go into slots (select2.c slots_upload, in the blank); the table into the hidden SATB.
   claude/pce-ghost-spec.md §6.8. */
#pragma clang section text=".rom_bank66" rodata=".rom_bank66.rodata"
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "sel.h"
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);   /* fast.s */
#define SEC __attribute__((section(".rom_bank66.rodata")))
#define RY (VW_Y + VW_H - 10)
#define X1 (VW_X + VW_W)

/* ---- sines: a quarter wave (×255, 257 steps); a phase of 65536 a turn ---- */
SEC static const u8 QS[257] = {
  0, 2, 3, 5, 6, 8, 9, 11, 13, 14, 16, 17, 19, 20, 22, 23, 25, 27, 28, 30, 31, 33, 34, 36, 37, 39, 41, 42, 44, 45, 47, 48,
  50, 51, 53, 54, 56, 57, 59, 60, 62, 63, 65, 67, 68, 70, 71, 73, 74, 76, 77, 79, 80, 81, 83, 84, 86, 87, 89, 90, 92, 93, 95, 96,
  98, 99, 100, 102, 103, 105, 106, 108, 109, 110, 112, 113, 115, 116, 117, 119, 120, 122, 123, 124, 126, 127, 128, 130, 131, 132, 134, 135, 136, 138, 139, 140,
  142, 143, 144, 146, 147, 148, 149, 151, 152, 153, 154, 156, 157, 158, 159, 161, 162, 163, 164, 165, 167, 168, 169, 170, 171, 172, 174, 175, 176, 177, 178, 179,
  180, 181, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 208, 209, 210, 211,
  212, 213, 214, 215, 215, 216, 217, 218, 219, 220, 220, 221, 222, 223, 223, 224, 225, 226, 226, 227, 228, 228, 229, 230, 231, 231, 232, 232, 233, 234, 234, 235,
  236, 236, 237, 237, 238, 238, 239, 240, 240, 241, 241, 242, 242, 243, 243, 244, 244, 244, 245, 245, 246, 246, 247, 247, 247, 248, 248, 248, 249, 249, 249, 250,
  250, 250, 251, 251, 251, 252, 252, 252, 252, 252, 253, 253, 253, 253, 253, 254, 254, 254, 254, 254, 254, 254, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255,
  255
};
static s16 isin(u16 ph) {   /* sin × 255 */
  u16 i = ph >> 6; u8 q = (u8)(i >> 8), j = (u8)i;
  s16 v = (q & 1) ? QS[256 - j] : QS[j];
  return (q & 2) ? -v : v;
}
/* round(sin(t / P + c) × a): the phase t × (65536 / 2πP) + c, its step as an integer i and 256ths f */
static s8 wave(u16 i, u8 f, u16 c, u8 a) {
  u16 ph = (u16)mulu16(Z.t, i) + (u16)(mulu16(Z.t, f) >> 8) + c;
  s16 v = isin(ph) * a;   /* round(v / 255) = floor((2v + 255) / 510): (|v| ≤ 255 × 12) from 13 × 510 up, without dividing */
  u16 x = (u16)(v * 2 + 255 + 13 * 510); s8 q = -13;
  while (x >= 510) { x -= 510; q++; }
  return q;
}
#define W30(a) wave(347, 172, 0, a)
#define W40(a) wave(260, 193, 0, a)
#define W50(a) wave(208, 154, 0, a)
#define W22(a) wave(474, 25, 0, a)
#define W15(c, a) wave(695, 88, c, a)
#define W9(c, a) wave(1158, 233, c, a)
#define W16(a) wave(651, 230, 0, a)
#define C51 53194   /* 5.1 rad */

/* ---- the table ---- */
static void ent(s16 x, s16 y, u16 cell, u16 attr) {
  if (Z.nspr >= 64) return;
  vw((u16)(y + 64)); vw((u16)(x + 32)); vw(cell << 1); vw(attr); Z.nspr++;
}
__attribute__((section(".rom_bank66.rodata"))) static const u16 SLOT_CELL[NSLOT] = {
  SC_STELLA, SC_RIDE, SC_RIDE + 4, SC_RIDE + 6, SC_RIDE + 7, SC_RIDE + 8, SC_RIDE + 9, SC_RIDE + 10, SC_RIDE + 11, SC_RIDE + 12,
  SC_RIDE + 7, SC_RIDE + 11, SC_RIDE + 13, SC_PUNCH, SC_STUB, SC_COND, SC_COND + 4 };
/* a look in a slot at (x, y): its cells asked for when another look had it; its parts into the table */
static void put(u8 s, u8 l, s16 x, s16 y) {
  if (Z.slot[s] != l) { Z.slot[s] = l; u8 n = ZP[0]; ZP[1 + n * 2] = s; ZP[2 + n * 2] = l; ZP[0] = n + 1; }
  const u8 *e = at3(SL_LOOK_B, SL_LOOK_O) + l * 3; const u8 *p = at3(e[0], R16(e + 1));
  u8 n = *p++; u16 c = SLOT_CELL[s];
  for (u8 i = 0; i < n; i++, p += 3) ent(x + (s8)p[0], y + (s8)p[1], c + i, 0x80 | p[2]);
}

/* ---- the ride shown: the cart's place and the lamp's aim (before the beam is made) ---- */
static s16 cart_x(void) {
  switch (Z.show) {
  case 0: return VW_X + 26;
  case 1: return VW_X + 30 + W50(6);
  case 2: return VW_X + 34;
  default: return VW_X + 30;
  }
}
void ride_step(void) {
  u8 m = Z.show;
  /* (the targets: the ride takes them when its beam is made, win_prepare) */
  Z.cx_t = cart_x();
  if (m == 0) Z.aim_t = 0;
  else if (m == 1) Z.aim_t = (u8)(8 - W22(8));
  else if (m == 2) Z.aim_t = (u8)(12 + W16(12));
  else { u8 ph = (u8)(Z.t % 80); Z.aim_t = ph < 40 ? 0 : 1; }
  if (ZA[8] != m + 1) { ZA[8] = m + 1; for (u8 s = SL_CLUMI; s <= SL_PROMPT; s++) Z.slot[s] = 255; }   /* (another ride: its slots anew) */
}
static u8 fr16(void) { return (Z.t >> 4) & 1; }
static void ghost(u8 s, u8 base, s16 x, s16 y, u8 lit, u8 flip) {   /* select.js ride's ghost(): base the look's sheet0 etc */
  u8 l = lit ? base + 2 : flip ? (base == LK_SHEET0 ? LK_SHEET0_F : LK_PEEK0_F) + fr16() : base + fr16();
  put(s, l, x - 8, y - 8);
}
static void cart(void) {   /* game.js storyCart: lumi, the lamp at its aim, the cart (front first: cart, lamp, lumi) */
  s16 x = Z.cart_x; u8 m = Z.show;
  put(SL_CART, (m == 1 || m == 2) && ((Z.t >> 2) & 1) ? LK_CART1 : LK_CART0, x - 16, RY - 14);
  put(SL_LAMP, (m == 0 ? LK_LAMP0 : m == 1 ? LK_LAMP1 : m == 2 ? LK_LAMP2 : LK_LAMP3) + Z.aim, x, RY);
  put(SL_CLUMI, LK_LUMI, x - 15, RY - 28);
}
static void ride(void) {
  u16 t = Z.t; u8 m = Z.show;
  if (m == 0) {
    /* EASY: a sheet drifts in and bursts into sparkles in the beam; another bobs, turned */
    ghost(SL_G1, LK_SHEET0, (s16)(VW_X + 66 + W40(6)), VW_Y + 16, 0, 1);
    u8 u = (u8)(t % 160);   /* (u / 160 of the way) */
    if (u < 132) { s16 gx = (s16)((X1 + 8) * 16 - u * 7 + 8) >> 4; ghost(SL_G0, LK_SHEET0, gx, VW_Y + 30 + W30(4), u > 96 && (t & 4), 0); }
    else put(SL_G0, LK_SPARK, 263, VW_Y + 30);
  } else if (m == 1) {
    /* NORMAL: popcorn, imp, sheet come from the right (q × 30720 / per as q × (30720 × 64 / per) / 64) */
    for (s8 k = 2; k >= 0; k--) {
      u16 per = 110 + 23 * k, q = t % per;
      u32 a = (mulu16(q, k == 0 ? 17873 : k == 1 ? 14783 : 12603) >> 6) + (k == 1 ? 10138 : k == 2 ? 20275 : 0); if (a >= 30720) a -= 30720;
      s16 gx = (s16)(((u32)(X1 + 10) * 256 - a + 128) >> 8);
      s16 gy = VW_Y + 18 + 14 * k + W15(k == 1 ? 10430 : k == 2 ? 20861 : 0, 3);
      ghost(SL_G0 + k, k == 0 ? LK_POP0 : k == 1 ? LK_IMP0 : LK_SHEET0, gx, gy, (((t >> 3) + k) % 5) == 0, 0);
    }
  } else if (m == 2) {
    /* ARCADE: peekaboos rise from the stones, an imp above, '!' */
    if ((t >> 3) & 1) put(SL_G5, LK_BANG, Z.cart_x + 2, RY - 42);
    ghost(SL_G4, LK_IMP0, X1 - 16 + W9(0, 4), VW_Y + 14, (t & 8) != 0, 0);
    /* (y = round(((sy + 4) × 10 − rise) / 10): the rise 6 a frame up to 60, held, then down; R6[p] = round(6p / 10)) */
    __attribute__((section(".rom_bank66.rodata"))) static const u8 R6[10] = { 0, 1, 1, 2, 2, 3, 4, 4, 5, 5 };
    u8 t96 = (u8)(t % 96);
    for (s8 k = 3; k >= 0; k--) {
      u8 ph = t96 + (k == 3 ? 93 : k == 2 ? 62 : k == 1 ? 31 : 0); if (ph >= 96) ph -= 96;   /* (t + 31k) mod 96 */
      s16 sy = RY - 16 - (k & 1) * 3, y;
      if (ph == 0 || ph >= 58) continue;
      if (ph < 10) y = sy + 4 - R6[ph]; else if (ph < 48) y = sy - 2; else y = sy - 2 + R6[ph - 48];
      ghost(SL_G0 + k, LK_PEEK0, VW_X + 12 + 26 * k + 5, y, 0, k & 1);
    }
  } else {
    /* TUTORIAL: the conductor beside the cart, a lit sheet up or ahead, the prompt UP / A */
    u8 ph = (u8)(t % 80), up = ph < 40;
    put(SL_PROMPT, LK_PROMPT + (up ? 0 : 2) + (((t >> 3) & 1) ? 0 : 1), VW_X + 39, VW_Y + 9);
    put(SL_G5, LK_SHEET_LIT, VW_X + 40 + (up ? 6 : 50) - 8, (up ? VW_Y + 14 : VW_Y + 44) - 8);
    s8 b = W9(C51, 2);
    u8 pp = (up ? ph : ph - 40) < 6;
    put(SL_CAP, LK_CAP + (b + 2) * 2 + pp, X1 - 26, VW_Y + 34);
    put(SL_CG, ((t + 15) >> 4) & 1 ? LK_CG1 : LK_CG0, X1 - 26, VW_Y + 34 + b);
  }
  cart();
}

/* the curtains' masks (behind the background, before the ride: the ride shows only where the window is clear) */
SEC static const u8 CW[18] = { 10, 17, 24, 30, 36, 41, 45, 48, 49, 50, 49, 48, 45, 41, 36, 30, 24, 17 };
static void masks(void) {
  u8 cw = Z.wstate < 18 ? CW[Z.wstate] : 10, nc = (cw + 31) >> 5;
  for (u8 j = 0; j < nc; j++) {
    s16 xl = VW_X + cw - 32 * (j + 1), xr = VW_X + VW_W - cw + 32 * j;
    ent(xl, VW_Y, SC_MASK, 0x3100); ent(xl, VW_Y + VW_H - 64, SC_MASK, 0x3100);
    ent(xr, VW_Y, SC_MASK, 0x3100); ent(xr, VW_Y + VW_H - 64, SC_MASK, 0x3100);
  }
  for (u8 i = 0; i < 4; i++) { s16 x = VW_X + 32 * i; if (x + 32 > VW_X + cw && x < VW_X + VW_W - cw) ent(x, VW_Y, SC_VAL, 0x0100); }
}

/* ---- the clock (modesel.js clock): its state; its cells when that changes (clock_cells, in the blank) ---- */
SEC static const u16 SEC60[20] = { 0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140 };
SEC static const u16 BAR1200[32] = { 0, 1200, 2400, 3600, 4800, 6000, 7200, 8400, 9600, 10800, 12000, 13200, 14400, 15600, 16800, 18000, 19200, 20400, 21600, 22800, 24000, 25200, 26400, 27600, 28800, 30000, 31200, 32400, 33600, 34800, 36000, 37200 };
static void clock(void) {
  if (Z.go && !Z.forced) return;
  u16 f = Z.clk < 1200 ? 1200 - Z.clk : 0;
  /* (f only goes down: the seconds and the bar from where they were, without dividing) */
  u8 sec = Z.ck_sec == 255 ? 20 : Z.ck_sec; while (sec && SEC60[sec - 1] >= f) sec--;
  volatile u16 f32 = f << 5; u16 v = f32 - f + 600;
  u8 bar = Z.ck_bar == 255 ? 31 : Z.ck_bar; while (bar && BAR1200[bar] > v) bar--;
  u8 red = sec <= 5;
  u8 sh = 0; if (red && f) { u16 q = f; while (q >= 60) q -= 60; sh = q > 50; }
  if (sec != Z.ck_sec) Z.ck_do |= 1;
  if (bar != Z.ck_bar) Z.ck_do |= 2;
  if (red != Z.ck_red) Z.ck_do |= 7;
  Z.ck_sec = sec; Z.ck_bar = bar; Z.ck_red = red;
  /* (the cells: the box's 32 × 32 at +0, its 16 × 32 at +5 (+5, +7: a sprite 32 tall takes the cell and the cell | 2),
     the number's 32 × 16 at +8, the bar's two 16 × 16 at +4, +6) */
  ent(CK_NX + sh, CK_NY, SC_CLOCK + 8, 0x0180 | CK_PAL);
  if (bar) { ent(CK_BX, CK_BY, SC_CLOCK + 4, 0x0080 | CK_PAL); if (bar > 16) ent(CK_BX + 16, CK_BY, SC_CLOCK + 6, 0x0080 | CK_PAL); }
  ent(CK_X, CK_Y, SC_CLOCK, 0x1180 | CK_PAL);
  ent(CK_X + 32, CK_Y, SC_CLOCK + 5, 0x1080 | CK_PAL);
}
static void cell_words(u16 cell, const u8 *fgp, const u8 *shp, u8 rows, u8 fi, u8 si, u8 right) {   /* 32-bit masks, big-endian, 8 bytes a row */
  /* (each row's fg and shadow words first (ZBM: free in the blank), then the planes) */
  u16 *FG = (u16 *)ZBM, *SH = (u16 *)(ZBM + 32);
  u8 o = right ? 2 : 0;
  for (u8 y = 0; y < 16; y++, o += 8) {
    if (y < rows) { u16 f = (fgp[o] << 8) | fgp[o + 1]; FG[y] = f; SH[y] = ((shp[o] << 8) | shp[o + 1]) & ~f; } else FG[y] = SH[y] = 0;
  }
  vaddr(cell << 6);
  for (u8 p = 0; p < 4; p++) {
    u8 a = (fi >> p) & 1, b = (si >> p) & 1;
    if (a && b) for (u8 y = 0; y < 16; y++) vw(FG[y] | SH[y]);
    else if (a) for (u8 y = 0; y < 16; y++) vw(FG[y]);
    else if (b) for (u8 y = 0; y < 16; y++) vw(SH[y]);
    else for (u8 y = 0; y < 16; y++) vw(0);
  }
}
void clock_cells(void) {
  u8 red = Z.ck_red;
  if (Z.ck_do & 4) {   /* the box: its 48 × 32 as 32 × 32 and 16 × 32 */
    const u8 *b = at3(SL_CKBOX_B, SL_CKBOX_O + red * 768);
    __attribute__((section(".rom_bank66.rodata"))) static const u8 AT[6] = { 0, 1, 5, 2, 3, 7 };   /* (the 48 × 32's cells k → +AT[k]) */
    for (u8 k = 0; k < 6; k++) { vaddr((SC_CLOCK + AT[k]) * 64); blk_src = b + k * 128; blk_len = 128; vdc_copy(); }
  }
  if (Z.ck_do & 1) {
    const u8 *n = at3(SL_CKNUM_B, SL_CKNUM_O + (u16)Z.ck_sec * 128);
    for (u8 c = 0; c < 2; c++) cell_words(SC_CLOCK + 8 + c, n, n + 4, 16, red ? CK_P : CK_M, CK_1, c);
  }
  if (Z.ck_do & 2) {
    u8 w = Z.ck_bar, m[8]; u32 v = w ? 0xFFFFFFFFul << (32 - w) : 0;
    m[0] = v >> 24; m[1] = v >> 16; m[2] = v >> 8; m[3] = v; m[4] = m[5] = m[6] = m[7] = 0;
    for (u8 c = 0; c < 2; c++) cell_words(SC_CLOCK + 4 + c * 2, m, m + 4, 1, red ? CK_Q : CK_N, 0, c);
  }
  Z.ck_do = 0;
}

/* ---- the frame's table ---- */
SEC static const u16 E1024[9] = { 0, 338, 592, 774, 896, 970, 1008, 1022, 1024 };   /* out(k(since, 0, 8)) × 1024 */
SEC static const u8 HOP[8] = { 0, 3, 6, 7, 8, 7, 6, 3 };                               /* round(sin(since / 8 π) × 8) */
SEC static const u8 BOUNCE[8] = { 0, 2, 4, 6, 6, 6, 4, 2 };                            /* round(|sin(gf / 8 π)| × 6) */
SEC static const u8 CONDX[9] = { 102, 102, 89, 79, 72, 67, 64, 63, 62 };              /* round(TX + 30 + 40 (1 − out(k(gf, 0, 8)))) */
void spr_frame(void) {
  vaddr(Z.sat); Z.nspr = 0;
  u8 gf = Z.go;
  clock();
  /* the go: the conductor punches the ticket, PUNCH!, the stub falls */
  if (gf) {
    s16 y = TK_Y + Z.sel * (TK_H + TK_G) + 20;
    if (gf > 5 && gf < 16) put(SL_PUNCH, LK_PUNCH + ((Z.t >> 1) & 1 ? 0 : 1), TK_X + 44, y - 30);
    s16 x = CONDX[gf < 8 ? gf : 8]; s8 b = W9(C51, 2);
    put(SL_BCAP, LK_CAP + (b + 2) * 2 + (gf > 5 && gf < 12), x, y - 8);
    put(SL_BCG, ((Z.t + 15) >> 4) & 1 ? LK_CG1 : LK_CG0, x, y - 8 + b);
    if (gf > 16) { const u8 *p = at3(SL_STUB_B, SL_STUB_O + ((u16)Z.sel * 36 + (gf - 17)) * 5); u8 l = p[0]; s16 sx = (s16)R16(p + 2); u8 sy = p[4]; put(SL_STUB, l, sx, sy); }
  }
  /* Stella, the cursor */
  { u8 s = Z.since < 8 ? Z.since : 8;
    u16 cur = Z.from + (s16)(((s32)((s16)((Z.sel << 8) - Z.from)) * E1024[s]) >> 10); Z.cur = cur;
    s16 y = (s16)((((u16)(TK_Y + 6) << 8) + (u16)cur * (TK_H + TK_G) + 128) >> 8);
    u8 l = Z.since < 8 ? LK_LUMI_JUMP : LK_LUMI;
    if (Z.since < 8) y -= HOP[Z.since];
    if (gf) { l = (gf >> 3) & 1 ? LK_LUMI_CHEER : LK_LUMI_JUMP; y -= BOUNCE[gf & 7]; }
    put(SL_STELLA, l, 6, y); }
  masks();
  ride();
  /* the wheel: its step's entries (behind the background) */
  { const u8 *w = at3(SL_WSHOW_B, SL_WSHOW_O) + Z.wh_shown * 4; u8 wb = w[0], n = w[3]; u16 wo = R16(w + 1);
    if (n > 64 - Z.nspr) n = 64 - Z.nspr;
    map3(SB(wb)); blk_src = SAT3(wo); blk_len = n * 8; vdc_copy(); Z.nspr += n; }
  while (Z.nspr < 64) { vw(0); vw(0); vw(0); vw(0); Z.nspr++; }
  vreg(0x13, Z.sat); Z.sat ^= SATB0 ^ SATB1;
}
