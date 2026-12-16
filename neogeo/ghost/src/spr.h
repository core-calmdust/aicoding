/* GHOST TRAIN (NEOGEO) — the sprites. A frame (data/gfx.c NG_FRAME) is a few 16 px columns; each column is one hardware
   sprite. The frame's list is built during the frame in draw order (the first drawn is in front, as on the Mega Drive)
   and goes up in the V-blank (ngsys.c). The stage's layers go into the same list, last (spr_layer). */
#ifndef SPR_H
#define SPR_H
#include "md.h"
#define SF_H   1     /* mirror left-right */
#define SF_V   2     /* mirror top-bottom */
#define SF_PRI 4     /* (Mega Drive priority: nothing to do here) */
#define SPR_BG0  1
#define SPR_AMB0 85   /* sprites 85..132: the backdrop's own movers (spr_amb), between the near strip and the rails */
#define SPR_NAMB 48
#define SPR_RAIL0 133 /* sprites 1..84: the far strip, the moon, the near strip, the set pieces; 133..153: the rails (layer.c) */
#define SPR_DYN0 154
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
void spr_frame_zoom(u16 f, s16 x, s16 y, u8 v);            /* shrunk by the chip: v + 1 of 256 (a frame of whole columns) */
void spr_tile(u16 tile, s16 x, s16 y, u8 pal);               /* one 16×16 tile */
/* text in the 8×8 arcade font: sc 1 (shadow or not) or 2 (with its shadow); align 0 left 1 centre 2 right; returns the width */
s16 spr_text(const char *s, s16 x, s16 y, u8 pal, u8 align, u8 sc, u8 shadow);
u16 spr_count(void);
void spr_pad(u16 n);
void spr_hold_reset(u8 id0);       /* forget what blocks id0.. held (a new screen) */
void spr_hold(u8 id, u16 b);       /* pad columns b.. to the most this block (id 0..7) held lately */              /* blank columns up to n (keeps the sprite numbers of what is drawn next) */
void spr_amb(u16 b);               /* the list's columns b.. go behind the rails instead (the backdrop's movers) */
void spr_upload(void);            /* in the V-blank */
void spr_col(const u16 *e, u8 n, s16 x, s16 y);   /* a layer's column: always one sprite (blank when empty) */
#endif
