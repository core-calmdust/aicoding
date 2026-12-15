/* GHOST TRAIN (PC Engine): the world background (bg.c). */
#pragma once
#include "hw.h"
#define NCOL 43             /* tile slots: columns (41 on screen, the one the last frame showed, one ahead) */
#define NROW 38             /* the most rows a world has (H 300): 43 · 38 slot tiles */
#define SLOT0 256u          /* the first slot's tile number */
#define HUDROW 60           /* the HUD's BAT rows */
extern u8 bg_rows; extern s16 bg_gy; extern u16 bg_H;
void bg_init(u16 camx, u16 camy);
void bg_update(u16 camx, u16 camy);
