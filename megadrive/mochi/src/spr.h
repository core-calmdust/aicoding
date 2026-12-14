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
/* the same through registers (spr68k.s spr_frame_r): no argument pushes, no register saves inside */
static inline u8 spr_frame_i(u16 f, s16 x, s16 y, u8 flags) {
  register u32 r0 __asm__("d0") = f; register u32 r1 __asm__("d1") = (u16)x; register u32 r2 __asm__("d2") = (u16)y; register u32 r3 __asm__("d3") = flags;
  __asm__ volatile("jsr spr_frame_r" : "+d"(r0), "+d"(r1), "+d"(r2), "+d"(r3) : : "d4", "d5", "d6", "d7", "a0", "a1", "a2", "a3", "a4", "memory", "cc");
  return (u8)r0;
}
#define spr_frame(f, x, y, fl) spr_frame_i((f), (x), (y), (fl))
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip);   /* a rotatable 16×16 sprite: rot in 1/256 rad */
void spr_parts(const u8 *p, u8 np, u16 v, s16 x, s16 y);   /* the opening's movers (story.c) */
void spr_tile(u16 tile, s16 x, s16 y, u8 w, u8 h, u16 attr);   /* raw: tile index, size in cells, attribute bits */
void spr_char(char ch, s16 x, s16 y, u8 col);  /* one font glyph: col 0..3 = white yellow pink cyan */
s16 spr_text(const char *s, s16 x, s16 y, u8 col, u8 align);
u8 spr_count(void);
extern s16 spr_dx, spr_dy;        /* added to every sprite (screen shake) */
extern u16 sat[80 * 4]; extern u8 nspr;
/* one 8×8 sprite, inline: a C call costs the 68000 about as much as the work itself */
static inline void spr_put8(u16 attr_tile, s16 x, s16 y) {
  s16 hx = x + spr_dx + 128, hy = y + spr_dy + 128;
  if (nspr >= 80 || hx <= 120 || hx >= 448 || hy <= 120 || hy >= 352) return;
  { u16 *e = sat + ((u16)nspr << 2); e[0] = hy; e[1] = nspr + 1; e[2] = attr_tile; e[3] = hx; nspr++; }
}
void spr_flush_cache(void);
void spr_preload(u16 f);
void spr_reserve(u16 n);
void spr_reserve_end(u16 n);
#define SPR_STREAM_N 64   /* cells at the end of the sprite pool for spr_stream */
void spr_stream_begin(void);      /* each frame, before the first spr_stream */
u8 spr_stream(u16 f);             /* put frame f in the stream for this frame (0 = no room: don't draw it) */
void spr_stream_end(void);        /* after the frame's sprites: forget the streamed frames */
void spr_slots(u8 n, u8 cells);   /* after spr_init: n fixed slots of `cells` cells (at most 4) */
void spr_slot_frame(u8 s, u16 f, s16 x, s16 y, u8 fl);   /* frame f in slot s (loaded only when it changes) */
#endif
