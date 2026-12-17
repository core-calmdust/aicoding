/* GHOST TRAIN (PC Engine): the stage card's line under the ticket (drawIntro's: the stage's words, TRY AGAIN! after a
   miss, the parade's), its things for ticket.c (cardsign.py's template TLI_T): a dark bar 17 high with its words in the
   middle, its ends dithered (dots on a slant: ticket.c has no dither), the words at o1 + 64 (from their page:
   build/cardq.bin, spilled). Its place: centred on the screen, rows 5 .. 7 of the ticket's (card8.c keeps 8 rows on the
   world). Overlay bank 24 (cardC.c card_line). */
#include "play.h"
#include "station.h"
#pragma clang section text=".rom_bank24" rodata=".rom_bank24.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define CARDSEC __attribute__((section(".rom_bank24.rodata")))
#include "../build/cardg.h"
void card_quote(void);
void tki_litems(void) {
  far(20, card_quote); u8 n = o1[63];
  /* its place: the bar the words and 8 each side, 4 of dither each side of it */
  u16 qw = (u16)n * 8 + 15, wx = camx + 164 - 4 - (qw >> 1);
  u8 dx = (u8)wx & 7;
  LN.lc0 = (s16)(wx >> 3); LN.lnc = (u8)((dx + qw + 8 + 7) >> 3);
  for (u8 i = 0; i < sizeof TLI_T; i++) om[i] = TLI_T[i];
  Item *it = IT;
  for (u8 j = 0; j < TLI_N; j++, it++) {
    u8 f = TLI_F[j]; it->x += dx; if (f & 1) it->x += qw; if (f & 2) it->a += qw; if (f & 4) it->a += (u16)o1; if (f & 8) it->b = n;
  }
  nit = TLI_N;
}

#pragma clang attribute pop
