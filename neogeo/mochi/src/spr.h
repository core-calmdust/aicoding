/* PETTANTAN! (NEOGEO) — the sprites. A frame (data/gfx.c NG_FRAME) is a few 16 px columns; each column is one hardware
   sprite. The frame's list is built during the frame in draw order (the first drawn is in front, as on the Mega Drive)
   and goes up in the V-blank (ngsys.c). Sprites 1-20 are the backdrop layer (one 320×224 picture, bg_*). */
#ifndef SPR_H
#define SPR_H
#include "md.h"
#define SF_H   1     /* mirror left-right */
#define SF_V   2     /* mirror top-bottom */
#define SF_PRI 4     /* (Mega Drive priority: nothing to do here) */
#define SPR_BG0  1
#define SPR_DYN0 21
#define SPR_TOP  380
#define MAX_COLS (SPR_TOP - SPR_DYN0 + 1)
typedef struct { const u16 *e; u16 t0; s16 x, y; u8 n, fl, pal, pad; u16 pad2; } SprCol;   /* e NULL: one tile t0 */
extern SprCol *spr_cols; extern u16 spr_ncol;
extern s16 spr_dx, spr_dy;        /* added to every sprite (screen shake) */
void spr_init(void);
void spr_begin(void);
void spr_cull(s16 x0, s16 y0, s16 x1, s16 y1);   /* from now until spr_begin, spr_frame leaves out columns wholly inside */
void spr_end(void);
void spr_frame(u16 f, s16 x, s16 y, u8 flags);
void spr_frame_pal(u16 f, s16 x, s16 y, u8 flags, u8 pal);   /* a text frame (raw indices) in a palette */
void spr_frame_slow(u16 f, s16 x, s16 y, u8 flags, u8 pal);  /* (spra.s: mirrored or cut out) */
void spr_frame_clip(u16 f, s16 x, s16 y, s16 x0, s16 x1);   /* only the columns wholly inside x0..x1 */
void spr_frame_cols(u16 f, s16 x, s16 y, u16 n);            /* only the first n columns */
void spr_reveal(u16 rv, u16 k, s16 x, s16 y);              /* NG_RV[rv] with its first k characters */
void spr_frame_zoom(u16 f, s16 x, s16 y, u8 v);            /* shrunk by the chip: v + 1 of 256 (a frame of whole columns) */
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip);
void spr_tile(u16 tile, s16 x, s16 y, u8 pal);               /* one 16×16 tile */
/* text in the 8×8 arcade font: sc 1 (shadow or not) or 2 (with its shadow); align 0 left 1 centre 2 right; returns the width */
s16 spr_text(const char *s, s16 x, s16 y, u8 pal, u8 align, u8 sc, u8 shadow);
s16 spr_text3(char ch, s16 x, s16 y, u8 pal);                 /* one digit at 3× with its shadow */
u16 spr_count(void);
void spr_pad(u16 n);              /* blank columns up to n (keeps the sprite numbers of what is drawn next) */
void spr_upload(void);            /* in the V-blank */
/* the backdrop layer */
void bg_show(const u16 *ents280, u8 on);   /* 20 columns × 14 tiles, (tile, attr) pairs, row by row: now */
void bg_cell(u8 col, u8 row, u16 tile, u16 attr);   /* one tile, at the next V-blank */
void bg_direct(const u16 *p, u16 n);   /* (address, tile, attr) × n from ROM, at the next V-blank (draw.c: the sway) */
void bg_shake(s16 dx, s16 dy);
void bg_hide(void);
#endif
