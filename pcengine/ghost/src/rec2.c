/* GHOST TRAIN (PC Engine): the records' BEST 10 rows for the title's round (front2.c far(18, rec_rows)). Bank 18 (rec.c's
   bank is full). claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank7" rodata=".rom_bank7.rodata"
#include "rec.h"
#include "hw.h"
#include "../build/front.h"
void far(u8 bank, void (*f)(void));
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
/* BEST 10's rows (front3.c: o0 + 32, 14 bytes each: rank, name, score (13 letters), colour) of board om[103] (0 ARCADE,
   1 EASY, 2 NORMAL); row om[105] the new entry's (colour 8, blinking: front2.c), 255 none */
extern u8 o0[], om[];
/* a score (u24 at e) as 7 digits at w (no u32: the compiler's is long) */
#define P3(v) ((v) & 255), (((v) >> 8) & 255), ((long)(v) >> 16)
__attribute__((section(".rom_bank7.rodata"))) static const u8 P10[21] = { P3(1000000), P3(100000), P3(10000), P3(1000), P3(100), P3(10), P3(1) };
__attribute__((noinline)) static void dec7(u8 *w, const u8 *e) {
  u16 lo = e[0] | (e[1] << 8); u8 hi = e[2]; const u8 *p = P10;
  for (u8 d = 0; d < 7; d++, p += 3) { u8 n = '0'; u16 pl = p[0] | (p[1] << 8);
    for (;;) { u8 br = lo < pl, ph = p[2] + br; if (hi < ph) break; hi -= ph; lo -= pl; n++; }
    w[d] = n; }
}
/* S.score's 7 digits at om + 200 (entry.c) */
void score_dec(void) { dec7(om + 200, (const u8 *)&S.score); }
void rec_rows(void) {
  far(16, rec_load);
  u8 k = om[103];
  for (u8 i = 0; i < 10; i++) {
    const u8 *p = REC_ROW(2 - k, i); u8 *w = o0 + 32 + i * 14;
    w[0] = i < 9 ? ' ' : '1'; w[1] = '0' + (i < 9 ? i + 1 : 0); w[2] = '.';
    w[3] = p[0]; w[4] = p[1]; w[5] = p[2];
    dec7(w + 6, p + 3);   /* (u24: its 7 digits, as the browser's up to 9999999) */
    w[13] = i == om[105] ? 8 : i < 3 ? 4 + i : 3;
  }
}

/* the title's high scores (NORMAL's, ARCADE's: 6 digits from x 105, 225, lines 138-146 with the shadow): their 28 tiles
   (front.js TI_HI_T: columns 13-19, 28-34, a column's row 17 then 18), the lines the text covers (17: 2-7, 18: 0-2). A
   digit's dots 1-7 of its column, its shadow 2-8: the next column's dot 0 */
__attribute__((section(".rom_bank7.rodata"))) static const u8 DIG[88] = {
#include "../build/fontdig.inc"
, 0, 0, 0, 0, 0, 0, 0, 0 };   /* (10: none) */
#if TI_HI_CX != 7 || TI_HI_CS != 1
#error "the high score's colours: the text 7, its shadow 1 (planes 0-2: text | shadow, text, text)"
#endif
void hi_digits(void) {
  far(16, rec_load);
  u8 *w = om + 200, *L = om + 208;   /* (the digits; a column's lines 138-146: text, then shadow) */
  u16 t = TI_HI_T << 4;
  for (u8 b = 0; b < 4; b += 2) {
    dec7(w, REC_ROW(b, 0) + 3);
    u8 o = 10;
    for (u8 k = 0; k < 7; k++, t += 32) { u8 d = k == 6 ? 10 : w[0] != '0' ? 9 : w[k + 1] - '0';   /* (6 digits: over 999999, 999999) */
      const u8 *f = DIG + d * 8, *q = DIG + o * 8; o = d;
      for (u8 l = 0; l < 9; l++) { u8 g = l < 8 ? f[l] >> 1 : 0, s = l ? (f[l - 1] >> 2) | (q[l - 1] << 6) : 0; L[l] = g; L[9 + l] = g | s; }
      vaddr(t + 2);  for (u8 l = 0; l < 6; l++) vw(L[9 + l] | (L[l] << 8));
      vaddr(t + 10); for (u8 l = 0; l < 6; l++) vw(L[l]);
      vaddr(t + 16); for (u8 l = 6; l < 9; l++) vw(L[9 + l] | (L[l] << 8));
      vaddr(t + 24); for (u8 l = 6; l < 9; l++) vw(L[l]);
    }
  }
}

#pragma clang attribute pop
