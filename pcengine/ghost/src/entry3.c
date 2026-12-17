/* GHOST TRAIN (PC Engine): the name's entry, its start (bank 29: the texts, the name; 22: the stars). claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank29" rodata=".rom_bank29.rodata"
#include "hw.h"
#include "play.h"
#include "rec.h"
#include "entry.h"
#define SEC __attribute__((section(".rom_bank29.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
void far(u8 bank, void (*f)(void));
void score_dec(void);   /* rec2.c: S.score's 7 digits at om + 200 */
/* the font (tools/font.js) for story.c's text and entry.c's: in this shared bank, mapped at 0x6000 (MPR3) to read */
__attribute__((section(".rom_bank25.rodata"))) const u8 FONTX[] = {
#include "../build/font.inc"
};
static void zero(u8 *p, u16 n) { while (n--) *p++ = 0; }
/* the five lines (game.js drawEntry): length (0: the score's), y, scale, colour; their letters one after another
   (↑ ↓: the font's codes 130, 131, tools/font.js EXTRA) */
SEC static const u8 TXD[5][4] = { { 16, 38, 2, C_X }, { 15, 66, 1, C_7 }, { 0, 84, 1, C_M }, { 28, 164, 1, C_8 }, { 10, 176, 1, C_8 } };
SEC static const char TXS[] = "CONGRATULATIONS!" "ENTER YOUR NAME" "\x82\x83 SELECT   I NEXT   II BACK" "RUN = DONE"   /* (the PC Engine's buttons: I, II, RUN) */;

/* the screen's start (entry2.c): RAM cleared, the texts (game.js drawEntry), the name (the last one, game.js afterGame),
   the stars (nightBack) */
void en_setup(void) {
  zero(o0, 512); zero(om, 256); zero(o1, 256);
  /* the texts */
  far(7, score_dec);
  u8 *d = om + 200, nd = d[0] == '0' ? 6 : 7; if (nd == 6) d++;
  u8 *sc = EC + 90; sc[0] = 'S'; sc[1] = 'C'; sc[2] = 'O'; sc[3] = 'R'; sc[4] = 'E'; sc[5] = ' '; for (u8 i = 0; i < nd; i++) sc[6 + i] = d[i];
  u8 *at = EC; const char *q = TXS;
  for (u8 k = 0; k < 5; k++) {   /* (centred on 160: D.text 'c', x = Math.round(160 − w / 2), .5 up) */
    const u8 *e = TXD[k]; u8 n = e[0], sc2 = e[2]; const char *src = q;
    if (!n) { n = 6 + nd; src = (const char *)sc; } else q += n;
    Txt *t = &ET[k]; u16 w = (u16)n * 8 * sc2 - sc2;
    t->x = (s16)(160 - (w >> 1)); t->y = e[1]; t->s = sc2; t->c = e[3]; t->n = n; t->at = (u8)(at - EC);
    for (u8 i = 0; i < n; i++) *at++ = src[i];   /* (the score's copied down from EC + 90) */
  }
  for (u8 i = 0; i < 3; i++) { Txt *t = &ET[5 + i]; t->x = 136 + i * 20; t->y = 116; t->s = 2; t->c = C_L0 + i; t->n = 1; t->at = (u8)(at - EC) + i; }
  E_NI = 0; for (u8 i = 0; i < 3; i++) { u8 c = REC[1 + i]; E_NAME[i] = (u8)(c - 'A') < 26 || c == '.' || c == '-' || c == 128 || c == 129 ? c : 'A'; }   /* (entry2.c AL's) */
  for (u8 i = 0; i < 3; i++) EC[ET[5 + i].at] = E_NAME[i];
}
/* the stars (nightBack): x = (97i + 13) % 320, y = (61i + 7) % 240, '2' unless i % 3 = 0 ('4') */
__attribute__((section(".rom_bank22"))) void en_stars(void) {
  { u16 x = 13; u8 y = 7, g = 0, m3 = 0;
    for (u8 i = 0; i < 60; i++) { u8 *s = ST + i * 4; s[0] = (u8)(x >> 3); s[1] = y >> 3; s[2] = ((y & 7) << 3) | (x & 7); s[3] = g | (m3 ? 0x10 : 0x20);
      x += 97; if (x >= 320) x -= 320; y += 61; if (y >= 240) y -= 240; if (++g == 7) g = 0; if (++m3 == 3) m3 = 0; } }
  /* (sorted by row, then column: cell() looks at its row's only) */
  for (u8 i = 4; i < 240; i += 4) {
    u8 k = i; while (k && (ST[k - 4 + 1] > ST[k + 1] || (ST[k - 4 + 1] == ST[k + 1] && ST[k - 4] > ST[k]))) {
      for (u8 q = 0; q < 4; q++) { u8 v = ST[k + q]; ST[k + q] = ST[k - 4 + q]; ST[k - 4 + q] = v; }
      k -= 4; } }
  { u8 o = 0; for (u8 r = 0; r <= 30; r++) { while (o < 240 && ST[o + 1] < r) o += 4; RS[r] = o; } }
  /* (each text's cells' columns, its shadow's in) */
  for (Txt *t = ET; t < ET + NT; t++) { s16 x1 = t->x + (s16)t->n * 8 * t->s; t->c0 = (u8)(t->x >> 3); t->c1 = (u8)((x1 - 1) >> 3); }
}
#pragma clang attribute pop
