/* GHOST TRAIN (PC Engine): the screens outside the game, part 3 (overlay bank 23): the ROM's own text over a movie
   (front2.c), BEST 10's rows. claude/pce-ghost-spec.md §6.7. */
#pragma clang section text=".rom_bank23" rodata=".rom_bank23.rodata"
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/front.h"
extern u8 o0[], om[];
static const u8 FONT[] __attribute__((section(".rom_bank23.rodata"))) = {   /* (its own section: LTO would merge the copies) */
#include "../build/font.inc"
};

#define FB(b) (FRONT_BANK + (b))
#define AT(o) ((const u8 *)(0x6000 + (o)))
static const u8 *at3(u8 b, u16 o) { map3(FB(b)); return AT(o); }

/* ---- the ROM's text over a movie: the canvas (cells CV_C0.. × CV_R0.., palette 15, its tiles from cv_tc, one each), its
   stars (front.js: tile, line, bit, colour, group) and BEST 10's rows: rank, name, score (13 letters) and colour ---- */
typedef struct { u8 s[13]; u8 c; } Row;
#define ROWS ((Row *)(o0 + 32))
#define CVS (om + 96)            /* (the stars: their table's bank, offset; the tiles' first) */
#define cv_tc (*(u16 *)(om + 100))
#define cv_k om[102]   /* (the stars' phase: (t >> 4) % 7) */
static const u8 SEGX[3] __attribute__((section(".rom_bank23.rodata"))) = { 76, 116, 189 }, SEGI[3] __attribute__((section(".rom_bank23.rodata"))) = { 0, 3, 6 }, SEGN[3] __attribute__((section(".rom_bank23.rodata"))) = { 3, 3, 7 };
/* a text row's dots over the canvas: TR[line 0-7][column 0-21] (o0 + 192 ..), made a row at a time. The strings' places
   are the same in every row: dots 4 (rank, name) or 5 (score) into a column (constant shifts: noinline each) */
#define TR (o0 + 192)
#define STI 104                  /* (om: the stars' count so far in cv_all; from STC each one's "covered") */
#define STC 170
__attribute__((noinline)) static void put4(u8 *t, const u8 *f) { for (u8 l = 0; l < 8; l++, t += CV_W) { u8 g = f[l]; t[0] |= g >> 4; t[1] |= g << 4; } }
__attribute__((noinline)) static void put5(u8 *t, const u8 *f) { for (u8 l = 0; l < 8; l++, t += CV_W) { u8 g = f[l]; t[0] |= g >> 5; t[1] |= g << 3; } }
static u8 tr_row = 0xFF;   /* (the row in TR) */
static const u8 TRO[8] __attribute__((section(".rom_bank23.rodata"))) = { 0, CV_W, 2 * CV_W, 3 * CV_W, 4 * CV_W, 5 * CV_W, 6 * CV_W, 7 * CV_W };   /* (no multiplying) */
static void tr_make(u8 r) {
  if (tr_row == r) return;
  tr_row = r;
  for (u8 i = 0; i < 8 * CV_W; i++) TR[i] = 0;
  const u8 *s = ROWS[r].s;
  for (u8 k = 0; k < 3; k++) put4(TR + ((76 - CV_C0 * 8) >> 3) + k, FONT + ((u16)(u8)(s[k] - 32) << 3));
  for (u8 k = 0; k < 3; k++) put4(TR + ((116 - CV_C0 * 8) >> 3) + k, FONT + ((u16)(u8)(s[3 + k] - 32) << 3));
  for (u8 k = 0; k < 7; k++) put5(TR + ((189 - CV_C0 * 8) >> 3) + k, FONT + ((u16)(u8)(s[6 + k] - 32) << 3));
}
/* the canvas's tile (cx, cy) to VRAM at the write address set; its stars: n entries from st (front.js: by tile) */
static void cv_tile(u8 cx, u8 cy, const u8 *st, u8 n) {
  u8 *b = om + 128, *cov = om + 160; u8 Y = (CV_R0 + cy) << 3;
  for (u8 i = 0; i < 40; i++) b[i] = 0;   /* (the tile, then what covers each line) */
  /* the text row at the tile's lines (rows 17 apart from 44, 9 lines each with the shadow: one at most) */
  u8 r = 0, y0 = 44;
  if (Y + 8 > 44) {
    while ((u8)(y0 + 8) < Y) { y0 += 17; r++; }   /* (the first row not ended above the tile) */
    if (r < 10 && y0 < Y + 8) {
      tr_make(r); u8 c = ROWS[r].c;
      for (u8 l = 0; l < 8; l++) {
        u8 yy = Y + l - y0; if (Y + l < y0 || yy > 8) continue;
        u8 tb = 0, sb = 0;
        if (yy < 8) tb = TR[TRO[yy] + cx];
        if (yy) { const u8 *p = TR + TRO[yy - 1] + cx; sb = p[0] >> 1; if (cx) sb |= p[-1] << 7; }
        if (c & 1) b[l * 2] = tb;
        if (c & 2) b[l * 2 + 1] = tb;
        if (c & 4) b[16 + l * 2] = tb;
        if (c & 8) b[17 + l * 2] = tb;
        cov[l] = tb | sb;
      }
    }
  }
  /* the stars under it (hidden: group (7 − k) % 7) */
  { u8 h = cv_k ? 7 - cv_k : 0;
    for (u8 i = 0; i < n; i++, st += 6) {
      u8 l = st[2], m = st[3]; if ((om[STC + om[STI]++] = cov[l] & m) || st[5] == h) continue;   /* (covered: cv_stars leaves it) */
      if (st[4] & 1) b[l * 2] |= m; if (st[4] & 2) b[l * 2 + 1] |= m; } }
  for (u8 i = 0; i < 32; i += 2) vw(b[i] | (b[i + 1] << 8));
}
void cv_all(void) {
  tr_row = 0xFF; om[STI] = 0;
  vaddr(cv_tc << 4);
  const u8 *st = at3(CVS[0], CVS[1] | (CVS[2] << 8)); u8 n = *st++; u16 k = 0, nt = n ? st[0] | (st[1] << 8) : 0xFFFF;
  for (u8 y = 0; y < CV_H; y++) for (u8 x = 0; x < CV_W; x++, k++) {
    const u8 *s0 = st; u8 m = 0;
    while (n && nt == k) { st += 6; n--; m++; nt = n ? st[0] | (st[1] << 8) : 0xFFFF; }
    cv_tile(x, y, s0, m);
  }
}
/* the stars' phase changed: the dots of those hidden now (group h) and shown again (h + 1), where no text covers them */
void cv_stars(void) {
  const u8 *st = at3(CVS[0], CVS[1] | (CVS[2] << 8)); u8 n = *st++, h = cv_k ? 7 - cv_k : 0, h1 = h == 6 ? 0 : h + 1;
  for (u8 i = 0; i < n; i++, st += 6) {
    u8 g = st[5]; if ((g != h && g != h1) || om[STC + i]) continue;
    u16 w = ((cv_tc + (st[0] | (st[1] << 8))) << 4) + st[2]; u8 m = st[3], c = st[4];
    vreg(1, w); vsel(2); u8 lo = VDC_LO, hi = VDC_HI;
    if (g == h) { if (c & 1) lo &= ~m; if (c & 2) hi &= ~m; } else { if (c & 1) lo |= m; if (c & 2) hi |= m; }
    vaddr(w); vw(lo | (hi << 8));
  }
}
/* BEST 10 of board om[103] (0 ARCADE, 1 EASY, 2 NORMAL): the rows from the table (now the defaults; BRAM: later) */
void rows_make(void) {
  u8 k = om[103];
  u8 sb = k == 0 ? SC_ROWS0_B : k == 1 ? SC_ROWS1_B : SC_ROWS2_B; u16 so = k == 0 ? SC_ROWS0_O : k == 1 ? SC_ROWS1_O : SC_ROWS2_O;
  for (u8 i = 0; i < 10; i++) {
    const u8 *p = at3(sb, so + i * 7); Row *w = &ROWS[i];
    w->s[0] = i < 9 ? ' ' : '1'; w->s[1] = '0' + (i < 9 ? i + 1 : 0); w->s[2] = '.';
    w->s[3] = p[0]; w->s[4] = p[1]; w->s[5] = p[2];
    u32 v = p[3] | ((u32)p[4] << 8) | ((u32)p[5] << 16) | ((u32)p[6] << 24);
    for (s8 j = 6; j >= 0; j--) { w->s[6 + j] = '0' + (u8)(v % 10); v /= 10; }
    w->c = i < 3 ? 4 + i : 3;
  }
}
