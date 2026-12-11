/* PETTANTAN! (Mega Drive) — software-drawn overlays (see canvas.h). */
#include "canvas.h"
#include "gfx.h"
#include "texts.h"

Canvas cv_hud, cv_ov;
u16 planeA_shadow[40 * 28];
static u8 lut[4][N_LETTERS];       /* letter -> palette index (nearest) */
static u8 exact[4][N_LETTERS];     /* the palette has that very colour */

static u16 cdist(u16 a, u16 b) {
  s16 r = ((a >> 1) & 7) - ((b >> 1) & 7), g = ((a >> 5) & 7) - ((b >> 5) & 7), bl = ((a >> 9) & 7) - ((b >> 9) & 7);
  return (u16)(3 * r * r + 4 * g * g + 2 * bl * bl);
}
void cv_setup_luts(void) {
  u8 p, l, i;
  for (p = 0; p < 4; p++) for (l = 0; l < N_LETTERS; l++) {
    u16 want = LETTER_MD[l], best = 0xFFFF; u8 bi = 1;
    for (i = 1; i < 16; i++) { u16 c = pal_buf[p * 16 + i]; u16 d; if (!c && i > 1 && want) continue; d = cdist(c, want); if (d < best) { best = d; bi = i; } }
    lut[p][l] = bi; exact[p][l] = best == 0;
  }
}
void cv_init(Canvas *c, u16 plane, u8 cx, u8 cy, u8 cw, u8 ch, u16 vbase, u8 *ram, u8 palmask, u8 pri) {
  u16 n = (u16)cw * ch;
  c->plane = plane; c->cx = cx; c->cy = cy; c->cw = cw; c->ch = ch; c->vbase = vbase;
  c->tiles = ram; c->tpal = ram + n * 32; c->dirty = c->tpal + n;
  c->palmask = palmask; c->pri = pri; c->ox = cx * 8; c->oy = cy * 8; c->shown = 0;
  cv_clear(c);
}
void cv_clear(Canvas *c) {
  u16 n = (u16)c->cw * c->ch;
  memset(c->tiles, 0, (u32)n * 32); memset(c->tpal, 0xFF, n); memset(c->dirty, 1, n);
}
/* choose / switch the palette of tile i for letter l; returns the palette */
static u8 tile_pal(Canvas *c, u16 i, u8 l) {
  u8 tp = c->tpal[i], p, best = 0xFF, neutral = 1;
  for (p = 0; p < 4; p++) if ((c->palmask >> p) & 1) { if (!exact[p][l]) neutral = 0; }
  if (tp != 0xFF && ((tp & 0x80) || neutral)) return tp & 3;
  if (tp != 0xFF && exact[tp & 3][l]) { if (!neutral) c->tpal[i] = (tp & 3) | 0x80; return tp & 3; }
  for (p = 0; p < 4; p++) if (((c->palmask >> p) & 1) && exact[p][l]) { best = p; break; }
  if (best == 0xFF) for (p = 0; p < 4; p++) if ((c->palmask >> p) & 1) { best = p; break; }
  if (tp != 0xFF && (tp & 3) != best) {   /* only neutral colours so far: move them to the new palette */
    u8 *t = c->tiles + i * 32; u8 k, old = tp & 3;
    for (k = 0; k < 32; k++) {
      u8 v = t[k], hi = v >> 4, lo = v & 15, nh = 0, nl = 0, j;
      if (hi) { u16 col = pal_buf[old * 16 + hi]; for (j = 1; j < 16; j++) if (pal_buf[best * 16 + j] == col) { nh = j; break; } if (!nh) nh = 1; }
      if (lo) { u16 col = pal_buf[old * 16 + lo]; for (j = 1; j < 16; j++) if (pal_buf[best * 16 + j] == col) { nl = j; break; } if (!nl) nl = 1; }
      t[k] = (nh << 4) | nl;
    }
  }
  c->tpal[i] = best | (neutral ? 0 : 0x80);
  return best;
}
void cv_px(Canvas *c, s16 x, s16 y, u8 l) {
  s16 lx = x - c->ox, ly = y - c->oy; u16 tx, ty, i; u8 p, v, *b;
  if (lx < 0 || ly < 0 || lx >= c->cw * 8 || ly >= c->ch * 8) return;
  tx = lx >> 3; ty = ly >> 3; i = ty * c->cw + tx;
  if (l == CV_TR) v = 0; else { p = tile_pal(c, i, l); v = lut[p][l]; }
  b = c->tiles + i * 32 + (ly & 7) * 4 + ((lx & 7) >> 1);
  if (lx & 1) *b = (*b & 0xF0) | v; else *b = (*b & 0x0F) | (v << 4);
  c->dirty[i] = 1;
}
void cv_rect(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l) {
  s16 xx, yy;
  if (x < c->ox) { w -= c->ox - x; x = c->ox; } if (y < c->oy) { h -= c->oy - y; y = c->oy; }
  if (x + w > c->ox + c->cw * 8) w = c->ox + c->cw * 8 - x; if (y + h > c->oy + c->ch * 8) h = c->oy + c->ch * 8 - y;
  for (yy = y; yy < y + h; yy++) for (xx = x; xx < x + w; xx++) cv_px(c, xx, yy, l);
}
void cv_frame(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l) { cv_rect(c, x, y, w, 1, l); cv_rect(c, x, y + h - 1, w, 1, l); cv_rect(c, x, y, 1, h, l); cv_rect(c, x + w - 1, y, 1, h, l); }
void cv_dither(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 l) { s16 xx, yy; for (yy = y; yy < y + h; yy++) for (xx = x + ((yy ^ x) & 1); xx < x + w; xx += 2) cv_px(c, xx, yy, l); }

static void glyph7(Canvas *c, u8 fi, s16 x, s16 y, u8 l, u8 sc) {
  const u8 *g = FONT_BITS + fi * 7; u8 r, q;
  for (r = 0; r < 7; r++) { u8 bits = g[r]; if (!bits) continue; for (q = 0; q < 7; q++) if (bits & (64 >> q)) { if (sc == 1) cv_px(c, x + q, y + r, l); else cv_rect(c, x + q * sc, y + r * sc, sc, sc, l); } }
}
s16 cv_tw(const char *s, u8 sc) { s16 n = 0; while (s[n]) n++; return n * 8 * sc - sc; }
s16 cv_text(Canvas *c, const char *s, s16 x, s16 y, u8 l, u8 align, u8 sc, u8 shadow) {
  s16 w = cv_tw(s, sc), x0 = align == 1 ? x - w / 2 : align == 2 ? x - w : x, xx; const char *p;
  if (shadow) for (p = s, xx = x0; *p; p++, xx += 8 * sc) glyph7(c, FONT_IDX[(u8)*p & 127], xx + sc, y + sc, LC('0'), sc);
  for (p = s, xx = x0; *p; p++, xx += 8 * sc) glyph7(c, FONT_IDX[(u8)*p & 127], xx, y, l, sc);
  return w;
}
void cv_glyph16(Canvas *c, u16 gi, s16 x, s16 y, u8 l, u8 sc) {
  const u16 *g = JP_GLYPH + gi * 16; u8 r, b;
  for (r = 0; r < 16; r++) { u16 bits = g[r]; if (!bits) continue; for (b = 0; b < 16; b++) if (bits & (0x8000 >> b)) { if (sc == 1) cv_px(c, x + b, y + r, l); else cv_rect(c, x + b * sc, y + r * sc, sc, sc, l); } }
}
s16 cv_wtw(const u16 *s) { s16 w = 0; while (*s) { w += *s < 0x100 ? 8 : 16; s++; } return w; }
/* a mixed line: Japanese glyphs 16×16, ASCII in the 8×8 font centred in the 16 px row; drop shadow then face */
s16 cv_wtext(Canvas *c, const u16 *s, s16 x, s16 y, u8 l, u8 align, s16 maxch) {
  s16 w = cv_wtw(s), x0 = align == 1 ? x - w / 2 : align == 2 ? x - w : x, xx, n; const u16 *p; u8 pass;
  for (pass = 0; pass < 2; pass++) {
    u8 col = pass ? l : LC('0'); s16 d = pass ? 0 : 1;
    for (p = s, xx = x0, n = 0; *p && (maxch < 0 || n < maxch); p++, n++) {
      if (*p < 0x100) { glyph7(c, FONT_IDX[*p & 127], xx + d, y + 4 + d, col, 1); xx += 8; }
      else { cv_glyph16(c, *p - 0x100, xx + d, y + d, col, 1); xx += 16; }
    }
  }
  return w;
}
void cv_flush(Canvas *c) {
  u16 i, n = (u16)c->cw * c->ch;
  /* runs of dirty tiles go up in one DMA each */
  for (i = 0; i < n; ) {
    u16 j;
    if (!c->dirty[i]) { i++; continue; }
    j = i; while (j < n && c->dirty[j]) { c->dirty[j] = 0; j++; }
    vdp_dma_vram((c->vbase + i) * 32, c->tiles + i * 32, (j - i) * 16);
    i = j;
  }
  /* the map: palette per tile can change, so write it each flush (cheap: plane rows) */
  {
    static u16 row[64]; u8 x, y;
    for (y = 0; y < c->ch; y++) {
      for (x = 0; x < c->cw; x++) { u16 k = y * c->cw + x; u8 tp = c->tpal[k]; row[x] = tp == 0xFF ? TILE_ATTR(0, c->pri, 0, 0, 0) : TILE_ATTR(tp & 3, c->pri, 0, 0, c->vbase + k); }
      /* the map write goes straight to VRAM: we are called between frames with the display running, so queue it */
      vdp_dma_vram(c->plane + ((u16)(c->cy + y) * PLANE_W + c->cx) * 2, 0, 0);   /* placeholder to keep order */
      {
        extern void map_queue(u16 addr, const u16 *src, u8 n);
        map_queue(c->plane + ((u16)(c->cy + y) * PLANE_W + c->cx) * 2, row, c->cw);
      }
    }
  }
  c->shown = 1;
}
void planeA_restore(u8 cx, u8 cy, u8 cw, u8 ch) {
  extern void map_queue(u16 addr, const u16 *src, u8 n);
  u8 y;
  for (y = cy; y < cy + ch && y < 28; y++) map_queue(VR_PLANEA + ((u16)y * PLANE_W + cx) * 2, planeA_shadow + y * 40 + cx, cw);
}
void cv_hide(Canvas *c) {
  if (!c->shown) return;
  if (c->plane == VR_PLANEA) planeA_restore(c->cx, c->cy, c->cw, c->ch);
  c->shown = 0;
}
