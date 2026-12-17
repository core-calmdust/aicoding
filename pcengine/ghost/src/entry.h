/* GHOST TRAIN (PC Engine): the name's entry (entry.c: the background's tiles, bank 68 with the font; entry2.c: the screen,
   bank 65). Its RAM: o0 (the select's Z for the clock and Stella, the texts), om, o1 (the stars). */
#pragma once
#include "hw.h"
extern u8 o0[], om[], o1[];
/* the background's palette 0: 1-2 the stars ('2', '4'), 3 'x', 4 '7', 5 'm', 6 '8', 7-9 the letters, 10-12 their bars */
enum { C_X = 3, C_7, C_M, C_8, C_L0, C_U0 = 10 };
#define BLANK 128                      /* (the empty tile: the BAT is 64 × 32 at 0, the tiles from 129) */
/* the texts (game.js drawEntry): x, y, scale, colour, length, their letters' place in EC */
typedef struct { s16 x; u8 y, s, c, n, at, c0, c1; } Txt;   /* (c0, c1: its cells' columns, en_all) */
#define ET ((Txt *)(o0 + 128))         /* (8: the five lines, the three letters) */
#define EC (o0 + 208)                  /* (their letters, 100; ET 8 × 9 to o0 + 200) */
#define TB (o0 + 320)                  /* (a tile's 32 bytes) */
#define TM (o0 + 352)                  /* (what the texts cover in a tile's lines: 8) */
#define TL (o0 + 360)                  /* (the stars in the tile: their offsets in ST, 8 at most) */
#define ST o1                          /* the stars: cell column, row, line << 3 | dot, group | colour << 4 | covered 0x80 */
#define NT 8
#define RS (o0 + 384)                  /* (the stars by row (en_stars sorts them): row r's from offset RS[r] to RS[r + 1]) */
#define EZ (om + 180)                  /* (om + 48 .. 175: the clock's and the fade's work, select4.c ZBM) */
#define E_NI EZ[0]                     /* the letter being chosen (game.js S.ni) */
#define E_NAME (EZ + 1)                /* (3) */
#define E_T (*(u16 *)(EZ + 4))
#define E_HID EZ[6]                    /* the stars' group hidden now */
#define E_TILE (*(u16 *)(EZ + 7))      /* the next tile */
#define E_PAL EZ[9]                    /* the letters' colours as set (ni << 1 | blink; 255 anew) */
#define E_OLD EZ[10]                   /* (en_twinkle: the group hidden before) */
#define E_RD EZ[11]                    /* the letters whose cells are to be made anew (bits) */
#define E_TW EZ[12]                    /* the stars' turn due */
#define E_RI EZ[13]                    /* the letter en_name makes */
void en_all(void), en_name(void);   /* entry.c (bank 68) */
void en_setup(void), en_stars(void);   /* entry3.c (29, 22) */
void en_start(void), en_end(void), en_twinkle(void);   /* entry4.c (67; 66) */
