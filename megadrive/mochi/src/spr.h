/* PETTANTAN! (Mega Drive) — hardware sprites: a sprite table built each frame, and a VRAM cache of sprite frames. */
#ifndef SPR_H
#define SPR_H
#include "md.h"
#define SF_H   1     /* mirror left-right */
#define SF_V   2     /* mirror top-bottom */
#define SF_PRI 4     /* high priority (above high-priority plane cells) */
#define SF_P3  8     /* (tiles) palette 3 instead of 2 */
void spr_init(u16 pool, u16 n);   /* VRAM tiles for the frame cache */
void spr_begin(void);
void spr_end(void);               /* queue the table for the V-blank */
u8 spr_frame(u16 f, s16 x, s16 y, u8 flags);   /* a frame of SPR_FRAMES with its top-left at x,y (browser coordinates) */
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip);   /* a rotatable 16×16 sprite: rot in 1/256 rad */
void spr_tile(u16 tile, s16 x, s16 y, u8 w, u8 h, u16 attr);   /* raw: tile index, size in cells, attribute bits */
void spr_char(char ch, s16 x, s16 y, u8 col);  /* one font glyph: col 0..3 = white yellow pink cyan */
s16 spr_text(const char *s, s16 x, s16 y, u8 col, u8 align);
u8 spr_count(void);
extern s16 spr_dx, spr_dy;        /* added to every sprite (screen shake) */
void spr_flush_cache(void);
#endif
