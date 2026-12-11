/* PETTANTAN! (Mega Drive) — software-drawn overlays: a block of plane cells backed by 4bpp tiles in RAM, drawn with the
   browser version's primitives (rect, frame, text in the 7×7 arcade font, 16×16 Japanese glyphs) at its pixel positions.
   Each tile picks its palette from the colours drawn into it. */
#ifndef CANVAS_H
#define CANVAS_H
#include "md.h"
typedef struct {
  u16 plane; u8 cx, cy, cw, ch;      /* where on the plane, in cells */
  u16 vbase;                         /* first VRAM tile */
  u8 *tiles;                         /* cw*ch*32 bytes */
  u8 *tpal;                          /* per tile: palette 0..3, bit 7 = locked by a coloured pixel, 0xFF = empty */
  u8 *dirty;
  u8 palmask, pri;
  s16 ox, oy;                        /* pixel origin of the canvas on screen (cx*8, cy*8) */
  u8 shown;
} Canvas;
extern Canvas cv_hud, cv_ov;
void cv_setup_luts(void);                              /* call after the palettes change */
void cv_init(Canvas *c, u16 plane, u8 cx, u8 cy, u8 cw, u8 ch, u16 vbase, u8 *ram, u8 palmask, u8 pri);
void cv_clear(Canvas *c);
void cv_px(Canvas *c, s16 x, s16 y, u8 l);           /* x,y in screen pixels; l = letter index (LC('m')) */
void cv_rect(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l);
void cv_frame(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l);
void cv_dither(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l);   /* a checkerboard (stands in for the browser's translucency) */
s16 cv_tw(const char *s, u8 sc);
s16 cv_text(Canvas *c, const char *s, s16 x, s16 y, u8 l, u8 align, u8 sc, u8 shadow);   /* align 0 left 1 centre 2 right */
s16 cv_wtw(const u16 *s);                                                               /* width of a u16 text line */
s16 cv_wtext(Canvas *c, const u16 *s, s16 x, s16 y, u8 l, u8 align, s16 maxch);         /* u16 line (Japanese 16 px + ASCII) */
void cv_glyph16(Canvas *c, u16 gi, s16 x, s16 y, u8 l, u8 sc);
void cv_flush(Canvas *c);        /* DMA dirty tiles and (first time) write the plane map */
void cv_hide(Canvas *c);         /* give the cells back to what was under them (plane A shadow) */
extern u16 planeA_shadow[40 * 28];
void planeA_restore(u8 cx, u8 cy, u8 cw, u8 ch);
#define CV_TR 0xFE   /* pseudo letter: transparent */
#endif
