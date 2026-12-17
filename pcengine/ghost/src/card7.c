/* GHOST TRAIN (PC Engine): the stage card's ticket's things (game.js drawIntro; card5.c draws it), listed once for
   ticket.c (tkitems.c items leaves them be in the intro): the fixed ones from tools/cardsign.py's template (the paper
   and its shadow, frames, punched corners, the stub's tear line and holes, the rule, ADMIT ONE), the conductor's hole once
   punched; card9.c adds the words. Overlay bank 23 (card5.c calls tki_list, tki_hole). */
#include "play.h"
#include "station.h"
#pragma clang section text=".rom_bank23" rodata=".rom_bank23.rodata"
#define CARDSEC __attribute__((section(".rom_bank23.rodata")))
#include "../build/cardg.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"

#define SX 44
#define TK_K 1
__attribute__((noinline)) static Item *add(u8 k, s16 x, u8 y, u8 c) { Item *i = &IT[nit++]; i->k = k; i->x = x; i->y = y; i->c = c; return i; }
void tki_hole(void) { add(K_MASK, tk_tw - 14, 8, TK_K)->a = MKI_DISC3; }   /* (the conductor's punch: card5.c draws its tiles again) */
void tki_list(void) {
  u8 w = tk_tw, *d = o1;
  for (u8 i = 0; i < sizeof TKI_T; i++) om[i] = TKI_T[i];
  Item *it = IT;
  for (u8 k = 0; k < TKI_N; k++, it++) { u8 f = TKI_F[k]; if (f & 1) it->x += w; if (f & 2) it->a += w; if (f & 4) it->a += (u16)d; }
  nit = TKI_N;
  if (S.bonus || CD.again) tki_hole();   /* (punched already) */
}

#pragma clang attribute pop
