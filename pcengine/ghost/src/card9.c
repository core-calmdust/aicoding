/* GHOST TRAIN (PC Engine): the stage card's ticket's words (card7.c lists its other things; ADMIT and ONE are in its
   template): its number, the stage's name (tkitems.c tk_name: o1 + 16), TIME PAR m:ss (cardA.c writes it at o1 + 32:
   its time in the frame's colour; MOONLIGHT LAND on the parade), their strings in o1. Overlay bank 17 (card5.c calls
   tki_words after tki_list). */
#include "play.h"
#include "station.h"
#pragma clang section text=".rom_bank17" rodata=".rom_bank17.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"

void tki_par(void);
#define SX 44
#define TK_Q 3
#define TK_FU 5
#define TK_R 7
/* a word centred on x: its string at o1 + o, n letters */
__attribute__((noinline)) static void word(s16 x, u8 y, u8 c, u8 o, u8 n) { Item *i = &IT[nit++]; i->k = K_TXT; i->x = x - ((n * 8 - 1) >> 1); i->y = y; i->c = c; i->a = (u16)(o1 + o); i->b = n; }
void tki_words(void) {
  u8 w = tk_tw, cx = SX + ((w - SX) >> 1), *d = o1;
  far(4, tki_par);
  word(23, 27, TK_FU, 8, d[14]);
  word(cx, 9, TK_R, 16, d[15]);
  /* o1[48]: TIME PAR's (or MOONLIGHT LAND's) letters, o1[49]: its time's (0 on the parade); centred as one */
  u8 a = d[48], n = d[49]; s16 x0 = cx - (((a + n) * 8 - 1) >> 1);
  word(x0 + ((a * 8 - 1) >> 1), 25, TK_FU, 32, a);
  if (n) word(x0 + a * 8 + ((n * 8 - 1) >> 1), 25, TK_Q, 32 + a, n);
}

#pragma clang attribute pop
