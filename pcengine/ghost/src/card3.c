/* GHOST TRAIN (PC Engine): the stage card's sprites (card.c): the sign's strips and the ghost peeking round
   it, in front of everything (the ghost and the chains: card4.c, bank 11). Overlay bank 14 (view.c calls card_sprites in M_INTRO). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank14" rodata=".rom_bank14.rodata"
#include "../build/sign.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define T (S.t)
static u16 pair_c(u8 i) { return GRP[i >> 1] + (i & 1); }

/* ---- the sprites (in front of everything) ---- */
extern u16 sr_c, sr_a; extern s16 sr_x, sr_y; void spr_rawa(void);   /* spra.s */
void card_sprites(void) {
  u8 t = (u8)T;
  if (CD.sy == -128) return;
  s16 sy = CD.sy, px = 160 - (pw >> 1);
  /* the strips: a letter's palette its state (dim until it lights, hot for 3 frames, then lit; a hot sweep from 50) */
  u8 sw = t > 50 ? (u8)((t - 50) / 3) % 24 : 255;
  for (u8 i = 0; i < CD.n; i++) {
    u8 pal = SIGN_PAL, l = i - 1;
    if (l < CD.len) {
      s8 d = CD.again ? 9 : (s8)(t - 18 - 4 * l);
      pal = d < 0 ? SIGN_PAL + 1 : d < 3 || sw == l ? SIGN_PAL + 2 : SIGN_PAL;
    }
    u16 c = pair_c(i); sr_x = px + ((s16)i << 4);   /* (spr_rawa moves sr_x) */
    if (sy >= 8) { sr_c = c; sr_y = sy; sr_a = SA_FRONT | 0x1000 | pal; spr_rawa(); }
    else if (sy >= 0) { sr_c = c + 2; sr_y = sy + 16; sr_a = SA_FRONT | pal; spr_rawa(); }   /* (its top half would show over the HUD's row) */
  }
}

#pragma clang attribute pop
