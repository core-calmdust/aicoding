/* GHOST TRAIN (PC Engine): EASY's THE END (game.js drawTheEnd): the parts' shared state and RAM (src/end.c bank 30: the
   frame; enda.s bank 8 / endd.s bank 7: the fireworks; end3.c bank 9: the loading). Nothing of the game runs meanwhile: its RAM
   is borrowed (the stage's load makes it all again). claude/pce-ghost-spec.md §6.13. */
#pragma once
#include "hw.h"
extern u8 o0[], o1[], om[], lvl[];
extern u16 bm_vce[], base_pal[];
extern u8 cur_page;
void far(u8 bank, void (*f)(void));

typedef struct {
  u16 t;                   /* the frame (0-900) */
  u8 st;                   /* the stream's frame (0-180, then 149-180 again) */
  u8 pc; u16 po;           /* the stream: its piece, the place in it (from 0x6000) */
  u8 bb; u16 bo;           /* this frame's BAT changes (bank of end.bin, offset) */
  u8 ns, gi;               /* the stream's sprites; the riders in the list (first << 4 | how many) */
  u16 sat; u8 nspr;        /* the sprite table being filled, its entries */
  u32 bob, wacc; u8 wcar;  /* the riders' bob's phase; the wheel's (its carries) */
  u8 hot, hot1;            /* the sweep's hot letter shown, this frame's (255: none) */
  u8 chase;                /* the bulbs' chase shown (255: none yet) */
  u8 set, hc, hh;          /* the fireworks: the set made this frame (0, 1); the sweep's hot letter ((t − 50) / 3 % 17: its rest, it) */
  u8 ph[5], ym[5], col[5]; u16 xm[5]; u32 kacc[5];   /* each burst's phase, place, colour, k · 2^24 */
  u8 phase;                /* ende.s te_words: 0 the shadow, 1 the BAT */
  u8 quit;
  u8 spl[6];               /* end.bin's banks: page (0xFF: shared), bank */
} TheEnd;
#define TE (*(TheEnd *)o0)
/* (the asm's offsets: endk.inc) */
_Static_assert(__builtin_offsetof(TheEnd, nspr) == 13 && __builtin_offsetof(TheEnd, bob) == 14 && __builtin_offsetof(TheEnd, hot) == 23
  && __builtin_offsetof(TheEnd, ph) == 29 && __builtin_offsetof(TheEnd, xm) == 44 && __builtin_offsetof(TheEnd, kacc) == 54
  && __builtin_offsetof(TheEnd, phase) == 74 && __builtin_offsetof(TheEnd, spl) == 76 && sizeof(TheEnd) == 82, "TheEnd: ende.s");
#define TE_PREV (o0 + 96)       /* the stream's sprites last frame: x (2), y, look (16 of them) */
#define TE_LOOKS lvl            /* the looks (318 bytes) */
/* the bursts' tables for the rockets (o0 + 360, o0 + 434, o1, o1 + 74, base_pal; enda.s); the sparks: endk.inc FW_* (pops .. sh, bm_vce) */
#define BT_ON 0
#define BT_X 1
#define BT_Y 3
#define BT_C 4
#define BT_FL 5
#define BT_R0 6
#define BT_R1 7
#define BT_RING 8
void fw_init(void), te_load(void), te_score(void);   /* endd.s (bank 7), end3.c (bank 9), end4.c (bank 26) */
