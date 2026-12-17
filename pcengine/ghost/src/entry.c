/* GHOST TRAIN (PC Engine): the name's entry, its background (page code bank 68; the font entry3.c FONTX, bank 25 read through MPR3): the
   night's stars (game.js nightBack) under the texts with their shadows (D.text), drawn into tiles a cell at a time, each
   cell's tile its own. The screen: entry2.c. claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank68" rodata=".rom_bank68.rodata"
#include "entry.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern const u8 FONTX[];   /* entry3.c (bank 25: read through MPR3, mapped in cell) */
#define FONTX_BANK 25

__attribute__((section(".rom_bank68.rodata"))) static const u8 DBL[16] = { 0x00, 0x03, 0x0C, 0x0F, 0x30, 0x33, 0x3C, 0x3F, 0xC0, 0xC3, 0xCC, 0xCF, 0xF0, 0xF3, 0xFC, 0xFF };   /* (a nibble's dots doubled) */
/* a text's dots at x X .. X + 7, by row: the two letters' rows under it (their font rows, 0 none), how (0 the byte, 1
   its left half doubled, 2 its right), the shift (prep once a cell, wrow a line) */
typedef struct { const u8 *g0, *g1; u8 m0, m1, sh; } Win;
#define WG ((Win *)(o0 + 368))
#define WS ((Win *)(o0 + 376))
__attribute__((noinline)) static const u8 *glyph(const Txt *t, s16 k, u8 *m) {
  if (k < 0) return 0;
  u8 j = (u8)k; *m = 0; if (t->s == 2) { j >>= 1; *m = (k & 1) + 1; }
  if (j >= t->n) return 0;
  return FONTX - 0x2000 + ((u16)(u8)(EC[t->at + j] - 32) << 3);
}
__attribute__((noinline)) static void prep(const Txt *t, s16 X, Win *w) {
  s16 dx = X - t->x, k = dx >> 3; w->sh = dx & 7;
  w->g0 = glyph(t, k, &w->m0); w->g1 = w->sh ? glyph(t, k + 1, &w->m1) : 0;
}
__attribute__((noinline)) static u8 half(const u8 *g, u8 m, u8 r) { u8 v = g[r]; return m == 0 ? v : DBL[m == 1 ? v >> 4 : v & 15]; }
__attribute__((noinline)) static u8 wrow(const Win *w, u8 r) {
  u8 a = w->g0 ? half(w->g0, w->m0, r) : 0;
  if (!w->sh) return a;
  u16 v = ((u16)a << 8) | (w->g1 ? half(w->g1, w->m1, r) : 0);
  return (u8)((v << w->sh) >> 8);
}
static void setc(u8 l, u8 m, u8 c) {   /* the dots m of line l to colour c */
  u8 *p = TB + l * 2;
  if (c & 1) p[0] |= m; else p[0] &= ~m;
  if (c & 2) p[1] |= m; else p[1] &= ~m;
  if (c & 4) p[16] |= m; else p[16] &= ~m;
  if (c & 8) p[17] |= m; else p[17] &= ~m;
}
static u16 bat_read(u16 a) { vreg(1, a); vsel(2); u8 lo = VDC_LO, hi = VDC_HI; return lo | (hi << 8); }

/* cell (cx, cy) made anew: its stars, then each text's shadow and dots, the bars; its tile (a new one the first time) */
static void cell(u8 cx, u8 cy) {
  u8 m3 = get3(); map3(FONTX_BANK);
  for (u8 i = 0; i < 40; i++) TB[i] = 0;   /* (TB 32, TM 8) */
  s16 X = cx << 3; u8 Y0 = cy << 3, ns = 0;
  for (u8 o = RS[cy], oe = RS[cy + 1]; o < oe; o += 4) { u8 *s = ST + o; if (s[0] != cx) continue;
    TL[ns++] = o; if ((s[3] & 15) != E_HID) setc(s[2] >> 3, 0x80 >> (s[2] & 7), (s[3] >> 4) & 3); }
  for (const Txt *t = ET; t < ET + NT; t++) { u8 sc = t->s, h = sc << 3;
    if (Y0 + 8 <= t->y || Y0 >= t->y + h || cx < t->c0 || cx > t->c1) continue;
    prep(t, X, WG); prep(t, X - sc, WS);
    for (u8 l = 0; l < 8; l++) { u8 d = Y0 + l - t->y, e = d - sc, m;
      if (e < h - sc && d >= sc) { m = wrow(WS, e >> (sc - 1)); if (m) { setc(l, m, 0); TM[l] |= m; } }
      if (d < h) { m = wrow(WG, d >> (sc - 1)); if (m) { setc(l, m, t->c); TM[l] |= m; } } }
  }
  if (cy == 16) for (u8 i = 0; i < 3; i++) {   /* (the bars: x 136 + 20i, lines 134-135, 14 wide) */
    s16 a = 136 + i * 20 - X, b = a + 14; if (a >= 8 || b <= 0) continue;
    u8 m = 0xFF; if (a > 0) m >>= a; if (b < 8) m &= 0xFF << (8 - b);
    for (u8 l = 6; l < 8; l++) { setc(l, m, C_U0 + i); TM[l] |= m; }
  }
  for (u8 j = 0; j < ns; j++) { u8 *s = ST + TL[j]; s[3] &= 0x7F; if (TM[s[2] >> 3] & (0x80 >> (s[2] & 7))) s[3] |= 0x80; }
  u16 a = ((u16)cy << 6) | cx, w = bat_read(a) & 0x0FFF;
  if (w == BLANK) { w = E_TILE++; vaddr(a); vw(w); }
  vaddr(w << 4); for (u8 i = 0; i < 32; i += 2) vw(TB[i] | (TB[i + 1] << 8));
  map3(m3);
}
static void text_cells(const Txt *t) {
  u8 r0 = t->y >> 3, r1 = (t->y + (t->s << 3) - 1) >> 3;
  for (u8 r = r0; r <= r1; r++) for (u8 c = t->c0; c <= t->c1; c++) cell(c, r);
}
/* the letter chosen's cells (game.js drawEntry: x 136 + 20i, y 116, 2× with its bar under) */
void en_name(void) { text_cells(ET + 5 + E_NI); }
/* everything (the screen off): the stars' cells, the texts' */
void en_all(void) {
  for (u8 o = 0; o < 240; o += 4) cell(ST[o], ST[o + 1]);
  for (const Txt *t = ET; t < ET + NT; t++) text_cells(t);
}
#pragma clang attribute pop
