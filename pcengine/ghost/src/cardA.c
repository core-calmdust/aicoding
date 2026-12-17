/* GHOST TRAIN (PC Engine): the stage card's ticket's its number NO.n at o1 + 8 (its letters at o1[14]), TIME PAR m:ss (MOONLIGHT LAND on the parade) at o1 + 32, its
   letters at o1[48] (the words) and o1[49] (the time). ADMIT ONE at o1. Overlay bank 4 (card9.c tki_words calls it). */
#include "play.h"
extern u8 o1[];
#pragma clang section text=".rom_bank4" rodata=".rom_bank4.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

static const char W_8[] __attribute__((section(".rom_bank4.rodata"))) = "ADMITONE", W_PAR[] __attribute__((section(".rom_bank4.rodata"))) = "TIME PAR ", W_ML[] __attribute__((section(".rom_bank4.rodata"))) = "MOONLIGHT LAND";
void tki_par(void) {
  for (u8 i = 0; i < 8; i++) o1[i] = W_8[i];   /* (ADMIT and ONE: card7.c's template's words) */
  /* its number: NO.n at o1 + 8, its letters at o1[14] */
  u8 *e = o1 + 8, k = S.bonus ? 7 : S.stage + 1; e[0] = 'N'; e[1] = 'O'; e[2] = '.'; e += 3; if (k >= 10) { *e++ = '1'; k -= 10; } *e++ = '0' + k;
  o1[14] = (u8)(e - o1) - 8;
  e = o1 + 32;
  if (S.bonus) { for (u8 i = 0; i < 14; i++) e[i] = W_ML[i]; o1[48] = 14; o1[49] = 0; return; }
  for (u8 i = 0; i < 9; i++) e[i] = W_PAR[i];
  u16 p = S.par; u8 mi = 0; while (p >= 60) { p -= 60; mi++; } u8 se = (u8)p, te = 0; while (se >= 10) { se -= 10; te++; }
  u8 *t = e + 9; if (mi >= 10) { *t++ = '1'; mi -= 10; } *t++ = '0' + mi; *t++ = ':'; *t++ = '0' + te; *t++ = '0' + se;
  o1[48] = 9; o1[49] = (u8)(t - e) - 9;
}

#pragma clang attribute pop
