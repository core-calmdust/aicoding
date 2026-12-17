/* GHOST TRAIN (PC Engine): the tutorial's shared names (tut.c bank 18, tut2.c bank 31, tuta.s). */
#pragma once
#include "play.h"
#include "snd.h"
#include "spr.h"
#include "bg.h"
#include "boss.h"
extern u8 o0[];
extern const u8 FONT4[];          /* (view.c, bank 4) */
extern volatile u8 spl_n; extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern u8 nslot, sc_nt, play_result, cur_page;
extern u16 slot_key[];
u16 spr_reserve(u8 n);

#define TR0 45                    /* the box's BAT rows: 45-51 (the sprite tables from 52) */
#define CY 20                     /* its first line on the screen (game.js drawTutCap y) */
#define PAL_N 13                  /* its BG palette: 1 the fill, 2 the border '4', 3 the words '7' (the goal met: 2, 3 'm') */
#define SPAL_GOLD 13              /* the card's gold blink: the words' sprite palette (15) with 4 'm' (the lake's road's, none here) */
#define NCL 45                    /* TUTORIAL CLEAR!'s cells: the banner's 32, the line's 13 (tut3.c) */
/* the state in the boss's fields */
#define TU_L BS.cur[0]            /* the lesson's lines (1-3) */
#define TU_S(i) BS.cur[1 + (i)]   /* each line's band's scroll (0-7) */
#define TU_NB BS.cur[4]           /* the cells taken (from TU_BASE: the box's tiles, the card's 8 last) */
#define TU_SHOW BS.ky[0]          /* the box is up */
#define TU_UNDER BS.ky[1]         /* the cart is under it: seen every other frame (the browser's: see-through) */
#define TU_G BS.cur[5]            /* the goal (0 the station, 1 catch, 2 chain, 3 battery, 4 up: tut2.c from TUT_DEF) */
#define TU_N BS.cur[6]            /* … its number */
#define TU_K BS.cur[7]            /* the kind to catch (G_*, 255 any: ghost.c) */
#define TU_BASE BS.kx[0]          /* the first cell taken */
#define TDP(p) ((const u8 *)(p) - 0x2000)   /* (a table of bank TD, or the font of bank 4, through 0x6000) */

_Static_assert(__builtin_offsetof(Boss, cur) == 37 && __builtin_offsetof(Boss, ky) == 63, "tuta.s: BS + 37, BS + 63");
