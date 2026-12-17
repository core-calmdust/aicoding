/* GHOST TRAIN (PC Engine): the stage card's chains and the ghost peeking round it (card3.c draws the sign at the height card_peek keeps in CD.sy): from the
   board's top up to the play area's, their top link cut there. Overlay bank 11 (view.c calls card_chains after
   card_sprites). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank11" rodata=".rom_bank11.rodata"
#define CARDSEC __attribute__((section(".rom_bank11.rodata")))
#include "../build/cardg.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define T (S.t)
void card_peek(void) {                   /* (before card_sprites: in front of the sign) the ghost peeking round its right edge */
  u8 t = (u8)T;
  CD.sy = -128; if (CD.on != 1 || t > 110) return;
  s16 sy = CD.sy = CARD_Y[t], px = 160 - (pw >> 1);
  if (t > 30) spr_put((t >> 4) & 1 ? SP_USHEET1 : SP_USHEET0, px + pw - 12 + (t < 45 ? PEEK_DX[t - 31] : 10), sy - 10 + PEEK_DY[t % 50], SA_FRONT | SA_FLIPX);
}
void card_chains(void) {
  s8 sy = CD.sy; if (sy == -128) return;
  u8 a = 177 - (pw >> 1), b = 140 + (pw >> 1);   /* (px + 17, px + pw - 20) */
  for (s8 top = sy - 16; top > PY - 16; top -= 16) {
    u16 id = top < PY ? SP_CHAINC0 + (u8)(PY - top) : SP_CHAINC0;
    spr_put(id, a, top, SA_FRONT); spr_put(id, b, top, SA_FRONT);
  }
}

#pragma clang attribute pop
