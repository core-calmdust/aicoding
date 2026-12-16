/* GHOST TRAIN (PC Engine): the world background (bg.c). */
#pragma once
#include "hw.h"
#define NCOL 43             /* tile slots: columns (41 on screen, the one the last frame showed, one ahead) */
#define NROW 38             /* the most rows a world has (H 300): 43 · 38 slot tiles */
#define SLOT0 256u          /* the first slot's tile number */
#define HUDROW 60           /* the HUD's BAT rows */
extern u8 bg_rows, bg_rtop, bg_blank_top; extern s16 bg_gy; extern u16 bg_H;
extern u8 bg_trk_bank, bg_map_bank; extern u16 bg_map_ofs; extern u8 wt_bank, st_bank;
extern u8 bg_st_b, bg_st_n, bg_st_r0, bg_st_nr, bg_st_tb; extern u16 bg_st_o, bg_st_c0;   /* the station's patch of the map */
#ifndef NPC
#define NPC 3   /* (build/data.h) */
#endif
extern u8 bg_pc_n, bg_pc_tb, bg_pc_mb, bg_pc_w[], bg_pc_r0[], bg_pc_nr[]; extern u16 bg_pc_c0[], bg_pc_o[];   /* the set pieces' patches */
void bg_init(u16 camx, u16 camy);
void bg_update(u16 camx, u16 camy);
u16 bg_tiles_end(void);    /* the first tile after the column slots */
/* for the flashlight (beam.c): the columns in VRAM, their slots, the bare-sky rows, the column streamed last */
extern s16 colL, colR; extern u8 slL; extern u16 colbase[NCOL]; extern u8 bg_sky[NCOL][5]; extern const u8 SKYBIT[8]; extern s16 bg_newcol, bg_newcol2;

void bg_settle(void);
