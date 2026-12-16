/* GHOST TRAIN (PC Engine): sprites (spr.c). */
#pragma once
#include "hw.h"
#include "../build/spr.h"
#define SA_FRONT 0x0080     /* in front of the scenery (without it: behind its colours 1-15) */
#define SA_FLIPX 0x0800
#define SA_FLIPY 0x8000
extern u8 spr_bank0, spr_up_max;
void spr_init(u16 t0);
void spr_flush(void);
void spr_cell(u16 k, s16 x, s16 y, u8 p, u16 a);
void spr_put(u16 id, s16 x, s16 y, u16 a);
void spr_end(void);
extern u8 spr_fresh;
u16 spr_dyn(u16 k);
u16 cell_of(u16 k);   /* the VRAM cell (address / 64) of ROM cell k, brought in if need be (0xFFFF: no room this frame) */
void spr_forget(u16 k);
void spr_raw(u16 c, s16 x, s16 y, u8 p, u16 a);
#define SPAL_TEXT 15         /* the sprite palette of the words and sparks (the HUD's colours) */
