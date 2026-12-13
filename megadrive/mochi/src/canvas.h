/* PETTANTAN! (Mega Drive) — software-drawn overlays: a block of plane cells backed by 4bpp tiles in RAM, drawn with the
   browser version's primitives (rect, frame, text in the 7×7 arcade font, 16×16 Japanese glyphs) at its pixel positions.
   Colours are "pc" codes: palette << 4 | index (index 0 = transparent). Each tile takes the palette of the last coloured
   pixel drawn into it; index 1 (the near-black outline colour, the same in every palette) never forces a palette. */
#ifndef CANVAS_H
#define CANVAS_H
#include "md.h"
typedef struct {
  u16 plane; u8 cx, cy, cw, ch;      /* where on the plane, in cells */
  u16 vbase;                         /* first VRAM tile */
  u32 *tiles;                        /* cw*ch*8 words */
  u8 *tpal;                          /* per tile: palette 0..3, 0xFF = nothing drawn yet */
  u8 *dirty;
  u8 pri, shown, mapdirty, used;
  u32 maprows;                       /* rows whose map needs rewriting (when mapdirty is 0) */
  s16 ox, oy;                        /* pixel origin of the canvas on screen */
  u8 anyd;                           /* some tile is dirty (cv_flush skips the scan otherwise) */
} Canvas;
extern u8 PCL[64];                   /* letter -> pc for the current screen (cv_setup) */
#define PC(ch) (PCL[LIDX[(u8)(ch)]])
#define PC_BLACK 0x01                /* index 1: '1', the dark outline colour, in every palette */
void cv_setup(u8 palmask);           /* build PCL from pal_buf, preferring exact colours in the palettes of palmask */
void cv_init(Canvas *c, u16 plane, u8 cx, u8 cy, u8 cw, u8 ch, u16 vbase, u32 *ram, u8 pri);
void cv_clear(Canvas *c);
void cv_flushb(Canvas *c, u16 *bud);
void cv_upload(Canvas *c, u16 max);   /* DMA up to max dirty tiles, map untouched */
void cv_rect(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 pc);
void cv_frame(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 pc);
void cv_px(Canvas *c, s16 x, s16 y, u8 pc);
void cv_star(Canvas *c, s16 x, s16 y, u8 pc, u8 on);   /* behind what is drawn, in the tile's palette */
void cv_alt_reset(void);
void cv_bits(Canvas *c, s16 x, s16 y, u32 bits, u8 n, u8 pc);   /* n ≤ 24 pixels, bit (n-1) leftmost */
void cv_blit16(Canvas *c, s16 x, s16 y, const u16 *rows, u8 n, u8 rep, u8 pc);   /* rows ≤ 16 px, bit 15 leftmost, each rep× tall */
s16 cv_tw(const char *s, u8 sc);
s16 cv_text(Canvas *c, const char *s, s16 x, s16 y, u8 pc, u8 align, u8 sc, u8 shadow);  /* align 0 left 1 centre 2 right */
u8 cv_celltext(Canvas *c, const char *s, const char *old, s16 x, s16 y, u8 pc, u8 align, u8 bg);   /* fast: cell-aligned rows only */
void cv_fillcells(Canvas *c, u8 cx, u8 cy, u8 w, u8 pc);
void cv_hbar(Canvas *c, s16 x, s16 y, s16 w, s16 h, s16 fw, u8 pcFill, u8 pcBg);
s16 cv_wtw(const u16 *s);
s16 cv_wtext(Canvas *c, const u16 *s, s16 x, s16 y, u8 pc, u8 align, s16 maxch);         /* Japanese 16 px + ASCII */
s16 cv_wtexts(Canvas *c, const u16 *s, s16 x, s16 y, u8 pc, u8 sh);                    /* the same from x, its shadow in sh */
void cv_wbig(Canvas *c, const u16 *s, s16 x, s16 y, u8 rows, u8 pc);   /* the JP title: 2× glyphs, first rows rows */
s16 cv_wlen(const u16 *s);
void cv_tile(Canvas *c, u8 x, u8 y, const u32 *src, u8 pal);   /* a whole prepared tile into cell (x, y); src NULL: back to empty */
void cv_flush(Canvas *c);            /* queue dirty tiles (DMA) and, if needed, the plane map */
void cv_hide(Canvas *c);             /* give the cells back to what was under them */
void cv_tilepal(Canvas *c, u8 cx, u8 cy, u8 cw, u8 ch, u8 pal);
void cv_setpri(Canvas *c, u8 pri);
extern u16 planeA_shadow[40 * 28];
void planeA_restore(u8 cx, u8 cy, u8 cw, u8 ch);
#endif
