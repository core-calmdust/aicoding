/* PETTANTAN! (Mega Drive) — software-drawn overlays (see canvas.h). */
#include "canvas.h"
#include "gfx.h"
#include "texts.h"

u8 PCL[64];
u16 planeA_shadow[40 * 28];
static u32 EXP[256];   /* 8 bits -> 8 nibble masks */
static const u32 COLW[16] = { 0, 0x11111111, 0x22222222, 0x33333333, 0x44444444, 0x55555555, 0x66666666, 0x77777777,
  0x88888888, 0x99999999, 0xAAAAAAAA, 0xBBBBBBBB, 0xCCCCCCCC, 0xDDDDDDDD, 0xEEEEEEEE, 0xFFFFFFFF };
static void tmark(Canvas *c, u16 t, u8 pc) {
  u8 idx = pc & 15;
  if (idx > 1) { u8 p = pc >> 4; if (c->tpal[t] != p) { c->tpal[t] = p; c->mapdirty = 1; } }
  else if (idx && c->tpal[t] == 0xFF) { c->tpal[t] = 2; c->mapdirty = 1; }
  c->dirty[t] = 1; c->anyd = 1;
}

static u16 cdist(u16 a, u16 b) {
  s16 r = ((a >> 1) & 7) - ((b >> 1) & 7), g = ((a >> 5) & 7) - ((b >> 5) & 7), bl = ((a >> 9) & 7) - ((b >> 9) & 7);
  return (u16)(3 * r * r + 4 * g * g + 2 * bl * bl);
}
void cv_setup(u8 palmask) {
  u8 p, l, i;
  if (!EXP[1]) { u16 b; for (b = 0; b < 256; b++) { u32 m = 0; for (i = 0; i < 8; i++) if (b & (0x80 >> i)) m |= 0xF0000000UL >> (i * 4); EXP[b] = m; } }
  for (l = 0; l < N_LETTERS; l++) {
    u16 want = LETTER_MD[l], best = 0xFFFF; u8 bp = 0x01;
    for (p = 0; p < 4; p++) if ((palmask >> p) & 1) for (i = 1; i < 16; i++) {
      u16 d = cdist(pal_buf[p * 16 + i], want);
      if (d < best) { best = d; bp = (p << 4) | i; }
    }
    if (want == pal_buf[16 * 2 + 1] && (palmask & 12)) bp = 0x21;   /* the outline colour: neutral */
    PCL[l] = bp;
  }
  PCL[LIDX['0']] = PC_BLACK; PCL[LIDX['1']] = PC_BLACK;
}
void cv_init(Canvas *c, u16 plane, u8 cx, u8 cy, u8 cw, u8 ch, u16 vbase, u32 *ram, u8 pri) {
  u16 n = (u16)cw * ch;
  c->plane = plane; c->cx = cx; c->cy = cy; c->cw = cw; c->ch = ch; c->vbase = vbase;
  c->tiles = ram; c->tpal = (u8 *)(ram + n * 8); c->dirty = c->tpal + n;
  c->pri = pri; c->maprows = 0; c->ox = cx * 8; c->oy = cy * 8; c->shown = 0; c->used = 1;
  cv_clear(c);
}
void cv_clear(Canvas *c) {
  u16 n = (u16)c->cw * c->ch;
  memset(c->tiles, 0, (u32)n * 32); memset(c->tpal, 0xFF, n); memset(c->dirty, 1, n); c->anyd = 1; c->mapdirty = 1;
}
/* one row of one tile: set the pixels of mask to pc */
static void put(Canvas *c, u16 t, u8 row, u32 mask, u8 pc) {
  u32 *w = c->tiles + (t << 3) + row; u8 idx = pc & 15;
  *w = (*w & ~mask) | (COLW[idx] & mask);
  if (idx > 1) { u8 p = pc >> 4; if (c->tpal[t] != p) { c->tpal[t] = p; c->mapdirty = 1; } }
  else if (c->tpal[t] == 0xFF) { c->tpal[t] = 2; c->mapdirty = 1; }
  c->dirty[t] = 1; c->anyd = 1;
}
/* rows of up to 16 pixels (bit 15 leftmost), each drawn rep times downwards: the fast path for all glyphs.
   The clipped rows go to blit_core (lib68k.s), which walks the tile rows; the touched tiles are marked at the end. */
extern void blit_core(u32 *p, const u16 *rows, int n, int rep, int shift, u32 col, int phase, int skip, u16 *used, const u32 *exp);
void cv_blit16(Canvas *c, s16 x, s16 y, const u16 *rows, u8 n, u8 rep, u8 pc) {
  s16 lx = x - c->ox, ly = y - c->oy, tx, H = c->ch * 8, ty0, room; u8 s, k, cw = c->cw, ncol;
  u16 tmp[32], used[3] = { 0, 0, 0 }, keep = 0xFFFF; u8 lxw = 0;
  if (lx < 0) { if (lx <= -16) return; lxw = -lx; lx = 0; }
  if (lx >= cw * 8 || n > 32) return;
  s = lx & 7; tx = lx >> 3; ncol = cw - tx > 3 ? 3 : cw - tx;
  room = ncol * 8 - s; if (room < 16) keep = (u16)~(0xFFFF >> room);
  while (ly < 0 && n) { if (rep > -ly) break; ly += rep; rows++; n--; }   /* whole rows above the top */
  if (!n || ly >= H) return;
  if (ly < 0) return;                                                     /* (a row cut through by the top edge: never happens) */
  if (ly + n * rep > H) n = (H - ly + rep - 1) / rep;
  for (k = 0; k < n; k++) tmp[k] = (u16)(rows[k] << lxw) & keep;
  if (ly + n * rep > H) { /* the last row's repeats run off the bottom: draw it with rep 1 as many times as fit */ }
  ty0 = ly >> 3;
  blit_core(c->tiles + (((u16)ty0 * cw + tx) << 3) + (ly & 7), tmp, ly + n * rep > H ? n - 1 : n, rep, 16 - s, COLW[pc & 15], ly & 7, ((u16)cw << 5) - 32, used, EXP);
  if (ly + n * rep > H) { s16 yy = ly + (n - 1) * rep; while (yy < H) { cv_blit16(c, x, yy + c->oy, rows + n - 1, 1, 1, pc); yy++; } }
  for (k = 0; k < 3; k++) { u16 u = used[k]; u16 t = (u16)ty0 * cw + tx + k; while (u) { if (u & 1) tmark(c, t, pc); u >>= 1; t += cw; } }
}
void cv_bits(Canvas *c, s16 x, s16 y, u32 bits, u8 n, u8 pc) {
  s16 lx = x - c->ox, ly = y - c->oy, tx; u8 s, k, nt; u32 W; u16 trow;
  if (!bits || ly < 0 || ly >= c->ch * 8) return;
  if (lx < 0) { if (lx <= -(s16)n) return; bits &= (1UL << (n + lx)) - 1; n += lx; lx = 0; }
  s = lx & 7; tx = lx >> 3;
  W = (bits << (32 - n)) >> s;
  nt = (s + n + 7) >> 3;
  trow = (ly >> 3) * c->cw;
  for (k = 0; k < nt && k < 4; k++, tx++) {
    u8 b = (u8)(W >> (24 - 8 * k));
    if (!b || tx >= c->cw) continue;
    put(c, trow + tx, ly & 7, EXP[b], pc);
  }
  if (nt > 4) {   /* the bits that fell off the 32-bit window (only when s + n > 32) */
    u8 b = (u8)(bits << (8 - ((s + n) & 7)));
    if (b && tx < c->cw) put(c, trow + tx, ly & 7, EXP[b], pc);
  }
}
/* a star: drawn only on empty pixels (so it stays behind what is there), in the colour nearest to pc in the tile's own
   palette; off clears it again only if the pixel still holds that star */
static u8 alt_pc[8], alt_res[8], alt_n;
static u8 pc_in(u8 pc, u8 pal) {
  u8 i, key = (pc & 0x3F) | (pal << 6), bi = 1; u16 want = pal_buf[(pc >> 4) * 16 + (pc & 15)], be = 0xFFFF;
  for (i = 0; i < alt_n; i++) if (alt_pc[i] == key) return alt_res[i];
  for (i = 1; i < 16; i++) { u16 d = cdist(pal_buf[pal * 16 + i], want); if (d < be) { be = d; bi = i; } }
  i = alt_n < 8 ? alt_n++ : (u8)(key & 7); alt_pc[i] = key; alt_res[i] = (pal << 4) | bi;
  return alt_res[i];
}
void cv_alt_reset(void) { alt_n = 0; }
void cv_star(Canvas *c, s16 x, s16 y, u8 pc, u8 on) {
  s16 lx = x - c->ox, ly = y - c->oy; u16 t; u32 *p, m; u8 sh, cur, tp;
  if (lx < 0 || ly < 0 || lx >= c->cw * 8 || ly >= c->ch * 8) return;
  t = (u16)(ly >> 3) * c->cw + (lx >> 3); p = c->tiles + (t << 3) + (ly & 7); sh = 28 - (lx & 7) * 4; m = 0xFUL << sh;
  cur = (u8)((*p >> sh) & 15); tp = c->tpal[t];
  if (tp != 0xFF && tp != (pc >> 4)) pc = pc_in(pc, tp);
  if (on) { if (cur) return; *p |= (u32)(pc & 15) << sh; tmark(c, t, pc); }
  else if (cur == (pc & 15)) { *p &= ~m; c->dirty[t] = 1; c->anyd = 1; }
}
void cv_px(Canvas *c, s16 x, s16 y, u8 pc) {
  s16 lx = x - c->ox, ly = y - c->oy; u16 t; u32 *p, m;
  if (lx < 0 || ly < 0 || lx >= c->cw * 8 || ly >= c->ch * 8) return;
  t = (u16)(ly >> 3) * c->cw + (lx >> 3); p = c->tiles + (t << 3) + (ly & 7); m = 0xF0000000UL >> ((lx & 7) * 4);
  *p = (*p & ~m) | (COLW[pc & 15] & m); tmark(c, t, pc);
}
void cv_rect(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 pc) {   /* tile by tile: one mask per tile column */
  s16 lx, ly, x1, y1, ty, tx; u32 col = COLW[pc & 15];
  if (x < c->ox) { w -= c->ox - x; x = c->ox; } if (y < c->oy) { h -= c->oy - y; y = c->oy; }
  if (x + w > c->ox + c->cw * 8) w = c->ox + c->cw * 8 - x;
  if (y + h > c->oy + c->ch * 8) h = c->oy + c->ch * 8 - y;
  if (w <= 0 || h <= 0) return;
  lx = x - c->ox; ly = y - c->oy; x1 = lx + w; y1 = ly + h;
  for (ty = ly >> 3; ty <= (y1 - 1) >> 3; ty++) {
    s16 r0 = ty * 8 < ly ? ly - ty * 8 : 0, r1 = ty * 8 + 8 > y1 ? y1 - ty * 8 : 8;
    u16 trow = ty * c->cw;
    for (tx = lx >> 3; tx <= (x1 - 1) >> 3; tx++) {
      s16 a = tx * 8 < lx ? lx - tx * 8 : 0, b = tx * 8 + 8 > x1 ? x1 - tx * 8 : 8;
      u32 mask = (0xFFFFFFFFUL >> (a * 4)) & ~(b >= 8 ? 0 : 0xFFFFFFFFUL >> (b * 4));
      u16 t = trow + tx; u32 *p = c->tiles + (t << 3) + r0; s16 r;
      if (mask == 0xFFFFFFFFUL && r0 == 0 && r1 == 8) {   /* a run of whole tiles: one fill */
        s16 te = tx; while (te + 1 <= (x1 - 1) >> 3 && te * 8 + 16 <= x1) te++;
        fill32(p, col, (u32)(te - tx + 1) * 8);
        for (; tx <= te; tx++) tmark(c, trow + tx, pc);
        tx--; continue;
      }
      if (mask == 0xFFFFFFFFUL) for (r = r0; r < r1; r++) *p++ = col;
      else { u32 cm = col & mask, nm = ~mask; for (r = r0; r < r1; r++, p++) *p = (*p & nm) | cm; }
      tmark(c, t, pc);
    }
  }
}
void cv_frame(Canvas *c, s16 x, s16 y, s16 w, s16 h, u8 pc) { cv_rect(c, x, y, w, 1, pc); cv_rect(c, x, y + h - 1, w, 1, pc); cv_rect(c, x, y, 1, h, pc); cv_rect(c, x + w - 1, y, 1, h, pc); }

static u16 W2[128];   /* 7 bits -> 14 bits, each doubled */
static void glyph7(Canvas *c, u8 fi, s16 x, s16 y, u8 pc, u8 sc) {   /* sc 3 only (the EN title) */
  const u8 *g = FONT_BITS + fi * 7; u8 r;
  u16 a[7], b2[7]; for (r = 0; r < 7; r++) { u32 o = 0; u8 i; for (i = 0; i < 7; i++) o = (o << 3) | ((g[r] & (64 >> i)) ? 7 : 0); a[r] = (u16)(o >> 5); b2[r] = (u16)((o & 31) << 11); }
  cv_blit16(c, x, y, a, 7, sc, pc); cv_blit16(c, x + 16, y, b2, 7, sc, pc);
}

/* ---- strings: every glyph row of the whole string goes into one byte stream, drawn by blit_stream (lib68k.s) ---- */
extern void blit_stream(u32 *p, const u8 *sb, int stride, int ncols, int nrows, int rep, int s, u32 col, int phase, int skip, u8 *used, const u32 *exp);
#define SB_W 100
static u8 SB[16 * SB_W];
static u8 sb_m, sb_rows;
static void sb_begin(u8 rows) { sb_m = 0; sb_rows = rows; }
static void sb_put(const u8 *col, u8 n, u8 r0) {   /* one byte column: n rows starting at row r0 (others 0) */
  u8 r; u8 *q = SB + 1 + sb_m;
  for (r = 0; r < r0; r++, q += SB_W) *q = 0;
  for (r = 0; r < n; r++, q += SB_W) *q = col[r];
  for (r = r0 + n; r < sb_rows; r++, q += SB_W) *q = 0;
  sb_m++;
}
static void sb_put7(const u8 *g, u8 r0) {          /* a 7×7 glyph column (bits 6..0), shifted to bits 7..1 */
  u8 *q = SB + 1 + sb_m, r;
  for (r = 0; r < r0; r++, q += SB_W) *q = 0;
  q[0] = g[0] << 1; q[SB_W] = g[1] << 1; q[2 * SB_W] = g[2] << 1; q[3 * SB_W] = g[3] << 1; q[4 * SB_W] = g[4] << 1; q[5 * SB_W] = g[5] << 1; q[6 * SB_W] = g[6] << 1;
  q += 7 * SB_W;
  for (r = r0 + 7; r < sb_rows; r++, q += SB_W) *q = 0;
  sb_m++;
}
static void sb_draw(Canvas *c, s16 x, s16 y, u8 rep, u8 pc) {
  s16 lx = x - c->ox, ly = y - c->oy, tx, H = c->ch * 8; u8 s, cw = c->cw, rows = sb_rows, r; s16 m0, m1; u8 used[SB_W]; const u8 *sb = SB;
  u8 *q;
  if (!sb_m) return;
  for (r = 0, q = SB; r < rows; r++, q += SB_W) { q[0] = 0; q[sb_m + 1] = 0; }
  while (ly < 0 && rows) { ly += rep; sb += SB_W; rows--; }
  while (rows && ly + rows * rep > H) rows--;
  if (!rows) return;
  s = lx & 7; tx = lx >> 3;   /* arithmetic shift: floor */
  m0 = tx < 0 ? -tx : 0; m1 = sb_m; if (tx + m1 > cw - 1) m1 = cw - 1 - tx;
  if (m1 < m0) return;
  memset(used + m0, 0, m1 - m0 + 1);
  blit_stream(c->tiles + (((u16)(ly >> 3) * cw + tx + m0) << 3) + (ly & 7), sb + m0, SB_W, m1 - m0 + 1, rows, rep, s, COLW[pc & 15], ly & 7,
              ((u16)cw << 5) - 32, used + m0, EXP);
  { s16 m; u8 idx = pc & 15, pal = pc >> 4; u16 t0 = (u16)(ly >> 3) * cw + tx;
    /* (a cell that takes a palette marks its row only: a whole map rebuilt for each letter typed cost ~100 lines — the story) */
    for (m = m0; m <= m1; m++) { u8 u = used[m], r = ly >> 3; u16 t = t0 + m;
      while (u) { if (u & 1) { c->dirty[t] = 1; c->anyd = 1; if (idx > 1) { if (c->tpal[t] != pal) { c->tpal[t] = pal; c->maprows |= 1UL << r; } } else if (c->tpal[t] == 0xFF) { c->tpal[t] = 2; c->maprows |= 1UL << r; } } u >>= 1; t += cw; r++; } } }
}
static void sb_text7(const char *s, u8 sc) {   /* the 7×7 font, 8 px pitch (sc 1) or 16 (sc 2) */
  for (; *s && sb_m < SB_W - 4; s++) {
    const u8 *g = FONT_BITS + FONT_IDX[(u8)*s & 127] * 7; u8 hi[7], lo[7], r;
    if (sc == 1) { sb_put7(g, 0); continue; }
    else { for (r = 0; r < 7; r++) { u16 w = W2[g[r] & 127]; hi[r] = w >> 8; lo[r] = (u8)w; } sb_put(hi, 7, 0); sb_put(lo, 7, 0); }
  }
}
s16 cv_tw(const char *s, u8 sc) { s16 n = 0; while (s[n]) n++; return n ? n * 8 * sc - sc : 0; }
s16 cv_text(Canvas *c, const char *s, s16 x, s16 y, u8 pc, u8 align, u8 sc, u8 shadow) {
  s16 w = cv_tw(s, sc), x0 = align == 1 ? x - w / 2 : align == 2 ? x - w : x, xx; const char *p;
  if (sc >= 3) {
    if (shadow) for (p = s, xx = x0; *p; p++, xx += 8 * sc) glyph7(c, FONT_IDX[(u8)*p & 127], xx + sc, y + sc, PC_BLACK, sc);
    for (p = s, xx = x0; *p; p++, xx += 8 * sc) glyph7(c, FONT_IDX[(u8)*p & 127], xx, y, pc, sc);
    return w;
  }
  if (sc == 2 && !W2[1]) { u8 b, i; for (b = 1; b < 128; b++) { u16 o = 0; for (i = 0; i < 7; i++) if (b & (64 >> i)) o |= 0xC000 >> (i * 2); W2[b] = o; } }
  sb_begin(7); sb_text7(s, sc);
  if (shadow) sb_draw(c, x0 + sc, y + sc, sc, PC_BLACK);
  sb_draw(c, x0, y, sc, pc);
  return w;
}
static void glyph16(Canvas *c, u16 gi, s16 x, s16 y, u8 pc) {
  cv_blit16(c, x, y, JP_GLYPH + gi * 16, 16, 1, pc);
}
s16 cv_wtw(const u16 *s) { s16 w = 0; while (*s) { w += *s < 0x100 ? 8 : 16; s++; } return w; }
s16 cv_wlen(const u16 *s) { s16 n = 0; while (s[n]) n++; return n; }
static u16 D8[256];
void cv_wbig(Canvas *c, const u16 *s, s16 x, s16 y, u8 rows, u8 pc) {   /* JP glyphs at 2×: only the first rows rows */
  const u16 *p;
  if (!D8[1]) { u16 v; u8 i; for (v = 1; v < 256; v++) { u16 o = 0; for (i = 0; i < 8; i++) if (v & (0x80 >> i)) o |= 0xC000 >> (i * 2); D8[v] = o; } }
  sb_begin(rows);
  for (p = s; *p && sb_m < SB_W - 4; p++) {
    const u16 *g = JP_GLYPH + (*p - 0x100) * 16; u8 a[16], b[16], c2[16], d[16], r;
    if (*p < 0x100) continue;
    for (r = 0; r < rows; r++) { u16 h = D8[g[r] >> 8], l = D8[g[r] & 0xFF]; a[r] = h >> 8; b[r] = (u8)h; c2[r] = l >> 8; d[r] = (u8)l; }
    sb_put(a, rows, 0); sb_put(b, rows, 0); sb_put(c2, rows, 0); sb_put(d, rows, 0);
  }
  sb_draw(c, x, y, 2, pc);
}
s16 cv_wtext(Canvas *c, const u16 *s, s16 x, s16 y, u8 pc, u8 align, s16 maxch) {
  s16 w = cv_wtw(s), x0 = align == 1 ? x - w / 2 : align == 2 ? x - w : x, n; const u16 *p;
  sb_begin(16);
  for (p = s, n = 0; *p && (maxch < 0 || n < maxch) && sb_m < SB_W - 4; p++, n++) {
    if (*p < 0x100) sb_put7(FONT_BITS + FONT_IDX[*p & 127] * 7, 4);
    else { const u16 *g = JP_GLYPH + (*p - 0x100) * 16; u8 hi[16], lo[16], r; for (r = 0; r < 16; r++) { hi[r] = g[r] >> 8; lo[r] = (u8)g[r]; } sb_put(hi, 16, 0); sb_put(lo, 16, 0); }
  }
  sb_draw(c, x0 + 1, y + 1, 1, PC_BLACK);
  sb_draw(c, x0, y, 1, pc);
  return w;
}
s16 cv_wtexts(Canvas *c, const u16 *s, s16 x, s16 y, u8 pc, u8 sh) {   /* cv_wtext from x, its shadow in sh: returns the width */
  s16 w = cv_wtw(s); const u16 *p;
  sb_begin(16);
  for (p = s; *p && sb_m < SB_W - 4; p++) {
    if (*p < 0x100) sb_put7(FONT_BITS + FONT_IDX[*p & 127] * 7, 4);
    else { const u16 *g = JP_GLYPH + (*p - 0x100) * 16; u8 hi[16], lo[16], r; for (r = 0; r < 16; r++) { hi[r] = g[r] >> 8; lo[r] = (u8)g[r]; } sb_put(hi, 16, 0); sb_put(lo, 16, 0); }
  }
  sb_draw(c, x + 1, y + 1, 1, sh);
  sb_draw(c, x, y, 1, pc);
  return w;
}
extern void map_queue(u16 addr, const u16 *src, u8 n);
extern void cv_maprow(u16 *o, const u8 *tp, const u16 *sh, u16 a, u16 n, u8 pa);
void cv_flush(Canvas *c) {
  u16 i, n = (u16)c->cw * c->ch;
  if (c->anyd) for (i = 0; i < n; ) {   /* runs of dirty tiles go up in one DMA each */
    u16 j;
    if (!c->dirty[i]) { if (!(((u16)(u32)(c->dirty + i)) & 3)) { while (i + 4 <= n && !*(const u32 *)(c->dirty + i)) i += 4; if (i < n && !c->dirty[i]) i++; } else i++; continue; }   /* (clean ones four at a time: the scan of a big canvas a byte at a time cost ~20 lines) */
    j = i; for (;;) { u16 k; while (j < n && c->dirty[j]) { c->dirty[j] = 0; j++; } for (k = j; k < n && k < j + 4 && !c->dirty[k]; k++) {} if (k < n && k < j + 4) j = k; else break; }   /* (gaps of up to 3 clean tiles go along: the DMA queue is 48 long, and a full one is sent at once, in the display, at a fraction of the speed) */
    vdp_dma_vram((c->vbase + i) * 32, c->tiles + i * 8, (j - i) * 16);
    i = j;
  }
  c->anyd = 0;
  if (c->mapdirty || !c->shown || c->maprows) {
    u16 row[40]; u8 x, y; u32 rows = (c->mapdirty || !c->shown) ? 0xFFFFFFFFUL : c->maprows;
    u16 base = TILE_ATTR(0, c->pri, 0, 0, c->vbase), k = 0; u8 pa = c->plane == VR_PLANEA;
    for (y = 0; y < c->ch; y++, k += c->cw) {
      const u8 *tp = c->tpal + k; u16 a = base + k, *o = row; const u16 *sh = planeA_shadow + (c->cy + y) * 40 + c->cx;
      if (!((rows >> y) & 1)) continue;
      cv_maprow(o, tp, sh, a, c->cw, pa);   /* (lib68k.s) */
      map_queue(c->plane + ((u16)(c->cy + y) * PLANE_W + c->cx) * 2, row, c->cw);
    }
    c->mapdirty = 0; c->maprows = 0;
  }
  c->shown = 1;
}
/* a prepared 8×8 tile (4bpp, colours of one palette) straight into a cell, or NULL to empty the cell again (the plane
   under the canvas shows through): the stage card copies its pre-made art in like this (draw.c draw_intro) */
void cv_tile(Canvas *c, u8 x, u8 y, const u32 *src, u8 pal) {
  u16 t; if (x >= c->cw || y >= c->ch) return; t = (u16)y * c->cw + x;
  if (!src) { if (c->tpal[t] != 0xFF) { memset(c->tiles + (t << 3), 0, 32); c->tpal[t] = 0xFF; c->maprows |= 1UL << y; } return; }
  memcpy(c->tiles + (t << 3), src, 32); c->dirty[t] = 1; c->anyd = 1;
  if (c->tpal[t] != pal) { c->tpal[t] = pal; c->maprows |= 1UL << y; }
}
/* the dirty tiles' DMA only, at most max of them (the map stays as it is): a canvas not shown yet can be filled ahead
   over a few frames and then shown at once by cv_flush (draw.c: the screens between stages) */
void cv_upload(Canvas *c, u16 max) {
  u16 i, n = (u16)c->cw * c->ch, left = 0;
  if (!c->anyd) return;
  for (i = 0; i < n; ) {
    u16 j;
    if (!c->dirty[i]) { if (!(((u16)(u32)(c->dirty + i)) & 3)) { while (i + 4 <= n && !*(const u32 *)(c->dirty + i)) i += 4; if (i < n && !c->dirty[i]) i++; } else i++; continue; }   /* (clean ones four at a time: the scan of a big canvas a byte at a time cost ~20 lines) */
    if (!max) { left = 1; break; }
    j = i; for (;;) { u16 k; while (j < n && c->dirty[j] && max) { c->dirty[j] = 0; j++; max--; } if (!max) break; for (k = j; k < n && k < j + 4 && !c->dirty[k]; k++) {} if (k < n && k < j + 4) j = k; else break; }
    vdp_dma_vram((c->vbase + i) * 32, c->tiles + i * 8, (j - i) * 16);
    i = j;
  }
  c->anyd = left;
}
/* cv_flush within a budget of tiles shared by the canvases of a frame (*bud, lowered by what went): what does not fit
   goes the next frame, and the map of a row changes only once all its tiles are up (a cell never shows a tile half
   new, or in the palette of the next one). V-blank carries only ~2.5 KB of DMA: more runs on into the display. */
void cv_flushb(Canvas *c, u16 *bud) {   /* (pointers, not indices: with combine off gcc is slow at both) */
  static const u16 PALW[4] = {0x0000, 0x2000, 0x4000, 0x6000};
  u16 n = (u16)mulu16(c->cw, c->ch), stop = n, max = *bud;
  if (c->anyd) {   /* a row at a time, and a row whole (its map changes with it): the budget may be overrun by a row */
    u8 *d0 = c->dirty, *rp = d0, *e = d0 + n, cw = c->cw;
    for (; rp < e; rp += cw) {
      u8 *p = rp, *re = rp + cw;
      while (p < re && !*p) p++;
      if (p == re) continue;
      if (!max) { stop = (u16)(rp - d0); break; }
      while (p < re) {
        u8 *q = p;
        for (;;) {
          while (q < re && *q) { *q++ = 0; if (max) max--; }
          { u8 *r = q, *lim = re - q > 4 ? q + 4 : re; while (r < lim && !*r) r++;   /* (gaps of up to 3 clean tiles go along: fewer DMAs) */
            if (r < lim) q = r; else break; }
        }
        { u16 i = (u16)(p - d0); vdp_dma_vram((c->vbase + i) << 5, c->tiles + ((u32)i << 3), (u16)(q - p) << 4); }
        p = q; while (p < re && !*p) p++;
      }
    }
    c->anyd = stop < n; *bud = max;
  }
  if (c->mapdirty || !c->shown) { if (stop < n) return; c->maprows = 0xFFFFFFFFUL; c->mapdirty = 0; }
  if (c->maprows) {
    u32 ok = stop < n ? (1UL << udiv16(stop, c->cw)) - 1 : 0xFFFFFFFFUL, rows = c->maprows & ok;   /* (stop is a row's start) */
    u8 y, cw = c->cw, pa = c->plane == VR_PLANEA; u16 a0 = TILE_ATTR(0, c->pri, 0, 0, c->vbase), k = 0, addr = c->plane + ((u16)(c->cy * PLANE_W + c->cx) << 1);
    const u16 *sh0 = planeA_shadow + (u16)mulu16(c->cy, 40) + c->cx;
    for (y = 0; y < c->ch; y++, k += cw, addr += PLANE_W * 2, sh0 += 40) {
      const u8 *tp; const u16 *sh; u16 a, *o; u8 x;
      if (!((rows >> y) & 1)) continue;
      tp = c->tpal + k; sh = sh0; a = a0 + k; o = map_queue_n(addr, cw); x = cw;
      do { u8 t = *tp++; *o++ = t == 0xFF ? (pa ? *sh : 0) : a | PALW[t & 3]; sh++; a++; } while (--x);
    }
    c->maprows &= ~rows;
  }
  c->shown = 1;
}
void cv_setpri(Canvas *c, u8 pri) { if (c->pri != pri) { c->pri = pri; c->mapdirty = 1; } }
void planeA_restore(u8 cx, u8 cy, u8 cw, u8 ch) {
  u8 y;
  for (y = cy; y < cy + ch && y < 28; y++) map_queue(VR_PLANEA + ((u16)y * PLANE_W + cx) * 2, planeA_shadow + y * 40 + cx, cw);
}
void cv_hide(Canvas *c) {
  if (!c->shown) return;
  if (c->plane == VR_PLANEA) planeA_restore(c->cx, c->cy, c->cw, c->ch);
  else { u16 z[40]; u8 y; memset(z, 0, sizeof z); for (y = 0; y < c->ch; y++) map_queue(c->plane + ((u16)(c->cy + y) * PLANE_W + c->cx) * 2, z, c->cw); }
  c->shown = 0;
}
void cv_tilepal(Canvas *c, u8 cx, u8 cy, u8 cw, u8 ch, u8 pal) {   /* re-colour cells (canvas cells) by their palette */
  u8 x, y;
  for (y = cy; y < cy + ch && y < c->ch; y++) for (x = cx; x < cx + cw && x < c->cw; x++) { u16 t = (u16)y * c->cw + x; if (c->tpal[t] != 0xFF && c->tpal[t] != pal) { c->tpal[t] = pal; c->maprows |= 1UL << y; } }
}


/* ---- fast cell text: whole 8×8 cells (background + 7×7 glyphs), for the play HUD that redraws numbers often.
   The text's tile row must be cell aligned (y on a multiple of 8); x may sit anywhere. Same pixels as cv_rect over
   the cells the text spans followed by cv_text (sc 1, no shadow), at a fraction of the cost. When the glyphs sit in
   their cells (x offset 0 or 1) and old is given, cells whose character is unchanged are left alone.
   Returns 0 (and draws nothing) when the text does not fit that form. */
static u8 DIGR[2][10][7], digr_ok;   /* digit glyph rows at x offset 0 and 1 */
static void cell_put(Canvas *c, u16 t, const u8 *a, u32 col, u32 bw, u8 pc) {
  u32 *p = c->tiles + ((u32)t << 3); u8 r;
  for (r = 0; r < 7; r++) { u32 m = EXP[a[r]]; *p++ = (bw & ~m) | (col & m); }
  *p = bw;
  { u8 idx = pc & 15;   /* tmark, inline */
    if (idx > 1) { u8 pl = pc >> 4; if (c->tpal[t] != pl) { c->tpal[t] = pl; c->mapdirty = 1; } }
    else if (idx && c->tpal[t] == 0xFF) { c->tpal[t] = 2; c->mapdirty = 1; }
    c->dirty[t] = 1; c->anyd = 1; }
}
u8 cv_celltext(Canvas *c, const char *s, const char *old, s16 x, s16 y, u8 pc, u8 align, u8 bg) {
  u8 n = 0, k, r, sh, ncell; s16 lx, ly, tx; u16 t; u32 col = COLW[pc & 15], bw = COLW[bg & 15];
  while (s[n]) n++;
  if (!n || n > 22) return 0;
  if (align == 1) x -= (n * 8 - 1) / 2; else if (align == 2) x -= n * 8 - 1;
  lx = x - c->ox; ly = y - c->oy;
  if ((ly & 7) || ly < 0 || ly + 8 > c->ch * 8 || lx < 0) return 0;
  sh = lx & 7; tx = lx >> 3; ncell = sh > 1 ? n + 1 : n;
  if (tx + ncell > c->cw) return 0;
  t = (u16)(ly >> 3) * c->cw + tx;
  if (old) { u8 m = 0; while (m <= n && old[m]) m++; if (m != n) old = 0; }   /* old counts only if it is a string of the same length: its characters past its end are leftovers, not what the cells hold (こあ「スコア表示に桁抜け」) */
  if (sh <= 1) {   /* one cell per glyph */
    if (!digr_ok) { u8 d, o; for (o = 0; o < 2; o++) for (d = 0; d < 10; d++) for (r = 0; r < 7; r++) DIGR[o][d][r] = (u8)(FONT_BITS[FONT_IDX['0' + d] * 7 + r] << 1) >> o; digr_ok = 1; }
    for (k = 0; k < n; k++, t++) {
      u8 ch = (u8)s[k], a[7];
      if (old && old[k] == ch) continue;
      if (ch >= '0' && ch <= '9') { cell_put(c, t, DIGR[sh][ch - '0'], col, bw, pc); continue; }
      { const u8 *g = FONT_BITS + FONT_IDX[ch & 127] * 7; for (r = 0; r < 7; r++) a[r] = (u8)(g[r] << 1) >> sh; }
      cell_put(c, t, a, col, bw, pc);
    }
    return 1;
  }
  { u8 rb[23 * 7];
    memset(rb, 0, ncell * 7);
    for (k = 0; k < n; k++) {
      const u8 *g = FONT_BITS + FONT_IDX[(u8)s[k] & 127] * 7; u8 *a = rb + k * 7;
      for (r = 0; r < 7; r++) { u16 v = (u16)((u8)(g[r] << 1)) << (8 - sh); a[r] |= v >> 8; a[7 + r] |= (u8)v; }
    }
    for (k = 0; k < ncell; k++, t++) cell_put(c, t, rb + k * 7, col, bw, pc); }
  return 1;
}
/* whole cells to one colour (cx, cy, w in cells of the canvas) */
void cv_fillcells(Canvas *c, u8 cx, u8 cy, u8 w, u8 pc) {
  u16 t = (u16)cy * c->cw + cx; u32 col = COLW[pc & 15];
  if (cx + w > c->cw || cy >= c->ch) return;
  fill32(c->tiles + ((u32)t << 3), col, (u32)w * 8);
  while (w--) tmark(c, t++, pc);
}
/* a horizontal bar in one tile row: [x, x+w) × [y, y+h) in pcBg, its first fw pixels in pcFill (the HUD fan meter) */
static u32 nib_mask(s16 a, s16 b) { u32 m = a <= 0 ? 0xFFFFFFFFUL : a >= 8 ? 0 : 0xFFFFFFFFUL >> (a * 4); if (b < 8) m &= b <= 0 ? 0 : ~(0xFFFFFFFFUL >> (b * 4)); return m; }
void cv_hbar(Canvas *c, s16 x, s16 y, s16 w, s16 h, s16 fw, u8 pcFill, u8 pcBg) {
  s16 lx = x - c->ox, ly = y - c->oy, cx, r0 = ly & 7; u32 cf = COLW[pcFill & 15], cb = COLW[pcBg & 15];
  if (lx < 0 || ly < 0 || r0 + h > 8 || ((lx + w - 1) >> 3) >= c->cw || (ly >> 3) >= c->ch) { cv_rect(c, x, y, w, h, pcBg); if (fw > 0) cv_rect(c, x, y, fw, h, pcFill); return; }
  for (cx = lx >> 3; cx <= (lx + w - 1) >> 3; cx++) {
    s16 b0 = cx * 8; u32 ma = nib_mask(lx - b0, lx + w - b0), mf = nib_mask(lx - b0, lx + fw - b0) & ma, mb = ma & ~mf, v;
    u16 t = (u16)(ly >> 3) * c->cw + cx; u32 *p = c->tiles + ((u32)t << 3) + r0; s16 r;
    for (r = 0; r < h; r++, p++) { v = *p; *p = (v & ~ma) | (cf & mf) | (cb & mb); }
    if (mf) tmark(c, t, pcFill); if (mb) tmark(c, t, pcBg);
  }
}
