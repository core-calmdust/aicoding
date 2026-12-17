/* GHOST TRAIN (PC Engine): the stage card's conductor (card5.c draws the ticket she punches): Fuwarin in a peaked cap
   swoops in from the right, punches the ticket at 64 and flies off up to the right, in front of everything. Overlay
   bank 32 (view.c calls card_cond in M_INTRO). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank32" rodata=".rom_bank32.rodata"
#define CARDSEC __attribute__((section(".rom_bank32.rodata")))
#include "../build/cardg.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define T (S.t)

/* the conductor (in front of everything): Fuwarin in a peaked cap, facing left, from the right; her punch shut at 62-67 */
void card_cond(void) {
  u8 t = (u8)T;
  if (CD.on != 1 || !tk_rows || tk_rows == 0xFF || t < 47 || t > 93 || S.bonus || CD.again) return;
  u8 i = t - 47; s16 gx = tk_x + tk_tw - 14 + 14 + COND_IX[i], gy = tk_y + 8 + COND_IY[i]; s8 b = COND_IB[i];
  spr_put(SP_CCAP, gx - 9, gy - 12 + b, SA_FRONT | SA_FLIPX);
  spr_put(t >= 62 && t < 68 ? SP_CPUNCH1 : SP_CPUNCH0, gx - 14, gy - 2, SA_FRONT | SA_FLIPX);
  spr_put(((t + 15) >> 4) & 1 ? SP_USHEET1 : SP_USHEET0, gx - 8, gy - 8 + b, SA_FRONT | SA_FLIPX);
}

#pragma clang attribute pop
