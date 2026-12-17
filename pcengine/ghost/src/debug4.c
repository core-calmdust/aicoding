/* GHOST TRAIN (PC Engine): a row of the debug mode's page (debug.c): D[8] = k, its cursor, name and value. Page code bank 66
   (the card's page 0). */
#include "play.h"
#pragma clang section text=".rom_bank66" rodata=".rom_bank66.rodata"
#define SEC __attribute__((section(".rom_bank66.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern u8 o0[];
#define D o0
static const char RS[] SEC = "STAGE     MODE      ROUND     LIVES     NO MISS   MUSIC     SOUND     START GAMEEXIT      ";
static const char VS[] SEC = "NORMALEASY  ARCADEOFF   ON    BONUS ";
static void put(u16 a, u8 p, const char *s, u8 n) { vaddr(a); p <<= 4; do vw(((u16)p << 8) | (u8)(*s++ + 96)); while (--n); }
void dbg_row(void) {
  u8 k = D[8];
  u16 a = (u16)(6 + k * 2) << 6; u8 p = D[0] == k;
  put(a + 9, p, " >" + p, 1); put(a + 11, p, RS + k * 10, 10);
  if (k >= 7) return;
  u8 v = D[1 + k]; const char *s = VS + 30;
  if (k == 1) s = VS + v * 6;
  else if (k == 4) s = VS + 18 + v * 6;
  else if (k || v < 16) { char *b = (char *)D + 9; v++; b[0] = v >= 10 ? '1' : ' '; if (v >= 10) v -= 10; b[1] = '0' + v; b[2] = b[3] = b[4] = b[5] = ' '; s = b; }
  put(a + 25, p, s, 6);
}
#pragma clang attribute pop
