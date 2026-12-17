/* GHOST TRAIN (PC Engine): the stage card's ticket and its line taken away (from 90, cardC.c; the rest at once at 130,
   card2.c): the world's columns under them made again from the right, a column at a time and only their rows
   (bg_redo_rows; bg_idle does the work), the masks on what is left (tk_cr, LN.lw). Overlay bank 19. */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank19" rodata=".rom_bank19.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
extern u8 tk_vr, om[], o0[]; extern u16 tk_mcell;
#define TRC CD.x0
void card_redo1(void) {                  /* the next column, from the right: the rows of the two on it */
  u8 i = --TRC, r = LN.tr0, inT = i >= LN.tlo && i < LN.thi, inL = i >= LN.llo && i < LN.lhi;
  u8 r0 = inT ? r : r + 5, r1 = inL ? r + 8 : r + 5;
  if (r1 > r0) bg_redo_rows(LN.u0 + i, r0, r1);
  tk_cr = ((s16)i - LN.tlo) << 3;   /* (the masks on what is left of the two, not on the column being made: its sky would show them; ≤ 0 none) */
  LN.lw = ((s16)(i < LN.lhi ? i : LN.lhi) - LN.llo) << 3;
}
void card_away(void) {
  /* (the overlay zero again: the ticket's drawing used it; the columns' drawing reads it and leaves it zero, fast.s) */
  volatile u8 *pa = om, *pb = o0, *pc = o0 + 256, *pd = o1;   /* (volatile: stores by x, not memset's slow pointers) */
  u8 k = 0; do { pa[k] = 0; pb[k] = 0; pc[k] = 0; pd[k] = 0; } while (++k);
  s16 u = LN.lc0 < LN.tc0 ? LN.lc0 : LN.tc0; LN.u0 = u;
  u8 a = (u8)(LN.tc0 - u), b = (u8)(LN.lc0 - u);
  LN.tlo = a; LN.thi = a + (u8)((tk_tw + 9) >> 3); LN.llo = b; LN.lhi = b + (LN.ls ? LN.lnc : 0);
  TRC = LN.thi > LN.lhi ? LN.thi : LN.lhi; tk_rows = 0xFF; tk_vr = 0;
}
#pragma clang attribute pop
