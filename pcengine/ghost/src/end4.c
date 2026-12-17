/* GHOST TRAIN (PC Engine): THE END's ticket's score (game.js drawTheEnd: 'SCORE ' + D.num(S.score): 6 digits, 7 past
   999999, centred at the ticket's x 122) into its sprite cells (end3.c). Bank 26. claude/pce-ghost-spec.md §6.13. */
#pragma clang section text=".rom_bank26" rodata=".rom_bank26.rodata"
#define TABSEC __attribute__((section(".rom_bank26.rodata")))
#include "end.h"
#include "play.h"
#include "../build/end.h"

/* a dot of the ticket (224 × 32: 7 sprites of 32 × 32 from TE_TKC) in its colour 'F' */
static __attribute__((noinline)) void tdot(u8 X, u8 Y) {
  u16 a = (TE_TKC + ((X >> 5) << 2) + ((Y >> 4) << 1) + ((X >> 4) & 1)) * 64 + (Y & 15);
  u16 bit = 0x8000 >> (X & 15);
  for (u8 p = 0; p < 4; p++, a += 16) {
    vreg(1, a); vsel(2); u16 w = VDC_LO; w |= VDC_HI << 8;
    if ((TE_TKF >> p) & 1) w |= bit; else w &= ~bit;
    vaddr(a); vw(w);
  }
}
static __attribute__((noinline)) void tchar(u8 g, u8 x) { const u8 *f = TE_FONT + g * 8; for (u8 y = 0; y < 8; y++) for (u8 i = 0; i < 8; i++) if ((f[y] >> (7 - i)) & 1) tdot(x + i, TE_TKY + y); }
static const u32 P10[7] TABSEC = { 1000000ul, 100000ul, 10000ul, 1000ul, 100ul, 10ul, 1ul };

void te_score(void) {
  u32 v = S.score; u8 d[7], n = 7, x;
    for (u8 k = 0; k < 7; k++) { u8 q = 0; while (v >= P10[k]) { v -= P10[k]; q++; } d[k] = q; }
    if (!d[0]) n = 6;
    x = n == 6 ? TE_TKX6 - 48 : TE_TKX7 - 48;
    for (u8 k = 0; k < 5; k++) tchar(10 + k, x + 8 * k);
    for (u8 k = 7 - n; k < 7; k++) tchar(d[k], x + 48 + 8 * (k - (7 - n)));
}
