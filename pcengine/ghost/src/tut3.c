/* GHOST TRAIN (PC Engine): the tutorial's sprite words (tut.c): the LESSON n card's cells, and the TUTORIAL CLEAR!
   screen (game.js: the banner, then the line). Their cells: tuta.s tu_cell. Overlay bank 28 (far()). */
#include "tutor.h"
#pragma clang section text=".rom_bank28" rodata=".rom_bank28.rodata"
#define TUTSEC __attribute__((section(".rom_bank24.rodata")))
#define TUTSEC18 __attribute__((section(".rom_bank28.rodata")))
#include "../build/tut.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
void tu_cell(u8 kind, u8 j);      /* (tuta.s: a 16 × 16 cell to the VDC, its address set; the font mapped at 0x6000) */
enum { CL_CARD, CL_PICK, CL_BANNER };
static const u8 CARD_M[9] = { 0, 1, 2, 255, 3, 4, 255, 5, 6 };   /* (tut.c CARD_C: each cell once) */

/* the card's cells: LESSON n (9: LESSON 10), a cell for each letter (its first frame, the screen still off) */
void tut_card(void) {
  u8 li = S.tut_i, m3 = get3(); map3(4);
  for (u8 k = 0; k < (li < 9 ? 8 : 9); k++) {
    u8 c = CARD_M[k]; if (c == 255) continue;
    vaddr((TU_BASE + TU_NB - 8 + c) << 6);
    tu_cell(CL_CARD, k == 7 && li < 9 ? (u8)(TUT_CARD[7] + li) : TUT_CARD[k]);   /* ('1' + the lesson − 1) */
  }
  map3(m3);
}

#define BN_X 32                   /* the banner: 8 sprites of 32 × 32 at 32, 88 (the box 256 wide: the browser's 262 at 29 is */
#define BN_Y 88                   /* … 17 cells, and a line shows 16) */
#define PK_X 61                   /* the line: 6 of 32 × 16 and one of 16 × 16 at 61, 136 (D.text centred: round(160 − 199 / 2)) */
#define PK_Y 136
static u16 cl_base(void) { return (TU_BASE + 3) & ~3u; }
static void clear_cell(u8 i) {
  vaddr((cl_base() + i) << 6);
  if (i < 32) tu_cell(CL_BANNER, (i >> 1 & 0x7E) | (i & 1) | (i & 2 ? 0x80 : 0));
  else tu_cell(CL_PICK, i - 32);
}
/* each frame of TUTORIAL CLEAR! (play_result 4: the tutorial over) */
void tut_clear(void) {
  /* (the cells, two a frame from the third: the box's tiles out of sight by then) */
  if (S.t >= 2 && S.t < 2 + (NCL + 1) / 2) { u8 m3 = get3(); map3(4); u8 i = (u8)(S.t - 2) << 1; clear_cell(i); if (i + 1 < NCL) clear_cell(i + 1); map3(m3); }
  u16 c = cl_base();
  if (S.t > 30) for (u8 k = 0; k < 8; k++) spr_raw(c + k * 4, BN_X + k * 32, BN_Y, SPAL_TEXT, SA_FRONT | 0x1100);   /* (32 × 32) */
  if (S.t > 90) {
    for (u8 k = 0; k < 6; k++) spr_raw(c + 32 + k * 2, PK_X + k * 32, PK_Y, SPAL_TEXT, SA_FRONT | 0x0100);   /* (32 × 16) */
    spr_raw(c + 44, PK_X + 192, PK_Y, SPAL_TEXT, SA_FRONT);                                                   /* (16 × 16) */
  }
  if (S.t > 260 || (S.t > 90 && (pad_new & (P_I | P_RUN)))) {
    play_result = 4; S.tut = 2; music(MUS_TITLE);   /* (game.js endTutorial: the select, NORMAL picked, its music) */
    *(volatile u8 *)0xFFF0 = 0; cur_page = 0;   /* (the select's code: the card's page 0, as the title's leaving sets it) */
  }
}

#pragma clang attribute pop
