/* GHOST TRAIN (PC Engine): the debug mode's choices (debug.c) into the game, and its NO MISS (svc.c die: front_res
   bit 7, until the title again): ghosts and hazards do nothing, a fall puts the cart down past the gap (as -DNODIE,
   svc8.c). Overlay bank 15 (dbg_nodie: 34). */
#include "play.h"
#pragma clang section text=".rom_bank15" rodata=".rom_bank15.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern u8 o0[], front_res; extern u16 a_n;
#define D o0
void dbg_start(void) {                   /* (D[1 + k]: row k's value, from 0) */
  u8 st = D[1];
  S.tut = 0; S.gm = D[2]; S.round = D[3] + 1; S.lives = D[4] + 1; S.next_life = EXT1; S.score = 0; S.cont = 2;
  S.bonus = st == 16; S.caught0 = 0; S.stage = st == 16 ? 15 : st;
  front_res = D[5] ? 0x81 : 1;
}
__attribute__((section(".rom_bank34"))) void dbg_nodie(void) {
  if (S.mode != M_PLAY || a_n) return;
  s16 x = PX(C.x); const LGap *g = GAPS;
  for (u8 i = (u8)LV(LH_NGAPS); i; i--, g++) if ((s16)g->x - 40 < x && (s16)(g->x + g->w) + 40 > x) x = (s16)(g->x + g->w) + 16;
  cart_new(&C, x + 8);
}
#pragma clang attribute pop
