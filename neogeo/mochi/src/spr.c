/* PETTANTAN! (NEOGEO) — the sprites (see spr.h). */
#include "spr.h"
#include "gfx.h"

/* two lists: the frame builds one while the V-blank uploads the other */
static SprCol cols_a[MAX_COLS], cols_b[MAX_COLS];
SprCol *spr_cols = cols_a; u16 spr_ncol;
s16 spr_dx, spr_dy;
static u16 up_n, up_last;   /* columns of the list being shown, and how many the screen held before */
static SprCol *up_cols = cols_b;
static volatile u8 up_ready;

void spr_init(void) { spr_ncol = 0; up_ready = 0; }
static s16 cu_x0, cu_y0, cu_x1, cu_y1; u8 cu_on;   /* (cu_on: spra.s reads it) */
void spr_begin(void) { spr_ncol = 0; cu_on = 0; }
void spr_cull(s16 x0, s16 y0, s16 x1, s16 y1) { cu_x0 = x0; cu_y0 = y0; cu_x1 = x1; cu_y1 = y1; cu_on = 1; }
u16 spr_count(void) { return spr_ncol; }
/* blank columns (below the screen) up to n: the layers after keep their sprite numbers while what is in front of them
   comes and goes, so the V-blank rewrites only the columns that changed (between.c: its big layers behind) */
void spr_pad(u16 n) {
  if (n > MAX_COLS) n = MAX_COLS;
  while (spr_ncol < n) { SprCol *o = &spr_cols[spr_ncol++]; o->e = 0; o->t0 = 0; o->x = 0; o->y = 240; o->n = 1; o->fl = 0; o->pal = 0; }
}
/* the frame is done: hand its list to the V-blank and build the next one in the other */
void spr_end(void) {
  SprCol *t;
  while (up_ready) { }   /* (the last list has not gone up yet: wait_vblank does this anyway) */
  t = up_cols; up_cols = spr_cols; spr_cols = t;
  up_n = spr_ncol; spr_ncol = 0; up_ready = 1;
}
static inline SprCol *col_new(void) { return spr_ncol < MAX_COLS ? &spr_cols[spr_ncol++] : 0; }
/* a frame's columns into the list: spra.s does the plain case (unmirrored, no cut-out) and comes here for the rest */
void spr_frame_slow(u16 f, s16 x, s16 y, u8 fl, u8 pal) {
  const NgFrame *F = &NG_FRAME[f]; const NgCol *c = &NG_COL[F->c0]; u8 k = F->nc;
  SprCol *o = spr_cols + spr_ncol, *const oe = spr_cols + MAX_COLS;
  x += F->ox + spr_dx; y += F->oy + spr_dy;
  for (; k; k--, c++) {
    s16 sx = (fl & SF_H) ? x + (s16)F->w - 16 - c->dx : x + c->dx;
    s16 sy = (fl & SF_V) ? y + (s16)F->h - c->dy - (s16)(c->n << 4) : y + c->dy;
    if (sx <= -16 || sx >= 320 || sy <= -(s16)(c->n << 4) || sy >= 224) continue;
    if (cu_on && sx >= cu_x0 && sx + 16 <= cu_x1 && sy >= cu_y0 && sy + (s16)(c->n << 4) <= cu_y1) continue;
    if (o == oe) break;
    o->e = c->e; o->x = sx; o->y = sy; o->n = (u8)c->n; o->fl = fl & 3; o->pal = pal; o++;
  }
  spr_ncol = (u16)(o - spr_cols);
}

/* only the columns that lie wholly inside x0..x1 (the stage card's content as the scroll rolls) / the first n columns */
static void frame_some(u16 f, s16 x, s16 y, s16 x0, s16 x1, u16 nmax) {
  const NgFrame *F = &NG_FRAME[f]; const NgCol *c = &NG_COL[F->c0]; u8 k;
  x += F->ox + spr_dx; y += F->oy + spr_dy; x0 += spr_dx; x1 += spr_dx;
  for (k = 0; k < F->nc && k < nmax; k++, c++) {
    s16 sx = x + c->dx, sy = y + c->dy; SprCol *o;
    if (sx < x0 || sx + 16 > x1 || sx <= -16 || sx >= 320 || sy <= -(s16)(c->n << 4) || sy >= 224) continue;
    if (!(o = col_new())) return;
    o->e = c->e; o->x = sx; o->y = sy; o->n = c->n; o->fl = 0; o->pal = 0;
  }
}
void spr_frame_clip(u16 f, s16 x, s16 y, s16 x0, s16 x1) { frame_some(f, x, y, x0, x1, 0xFFFF); }
void spr_frame_cols(u16 f, s16 x, s16 y, u16 n) { frame_some(f, x, y, -32, 352, n); }
void spr_reveal(u16 rv, u16 k, s16 x, s16 y) {
  const NgReveal *R = &NG_RV[rv];
  if (!k) return;
  if (k >= R->n) { spr_frame(R->full, x, y, 0); return; }
  { const u16 *st = R->st + (k - 1) * 2; if (st[1] != 0xFFFF) spr_frame(st[1], x, y, 0); spr_frame_cols(R->full, x, y, st[0]); }
}
/* a frame shrunk by the chip (the opening's king zooming in, tools/ngopen.js): v + 1 of every 256 lines and dots kept.
   The frame's columns are whole (no tiles left out), so each shrinks from the same top; column k spans the dots
   (16k·(v+1) >> 8) .. (16(k+1)·(v+1) >> 8) of the picture. fl bit 7 tells spr_put to write SCB2 (h << 8 | v from pad, pal) */
void spr_frame_zoom(u16 f, s16 x, s16 y, u8 v) {
  const NgFrame *F = &NG_FRAME[f]; const NgCol *c = &NG_COL[F->c0]; u8 k; u16 vv = (u16)v + 1;
  x += F->ox + spr_dx; y += F->oy + spr_dy;
  for (k = 0; k < F->nc; k++, c++) {
    u16 a = (u16)(c->dx * vv) >> 8, b = (u16)((c->dx + 16) * vv) >> 8; s16 sx = x + (s16)a; SprCol *o;
    if (b == a || sx <= -16 || sx >= 320 || y >= 224 || y + (s16)((c->n * 16 * vv) >> 8) <= 0) continue;
    if (!(o = col_new())) return;
    o->e = c->e; o->x = sx; o->y = y; o->n = (u8)c->n; o->fl = 0x80; o->pal = v; o->pad = (u8)(b - a - 1);
  }
}
/* spr_tile: spra.s */
/* rot: 16 steps of 22.5 degrees; frames base (0°) and base@1..7; half a turn = both mirrors (as the Mega Drive's) */
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip) {
  s32 n = rot * 16 + 804; s16 k = n > -52690000 && n < 52690000 ? sdiv16(n, 1608) : (s16)(n / 1608);
  u8 st = (u8)(k & 15), fl = 0; u16 f;
  if (flip) { st = (16 - st) & 15; fl = SF_H; }
  if (st >= 8) { st -= 8; fl ^= SF_H | SF_V; }
  f = st == 0 ? base : ROT_BASE[base] + st - 1;
  spr_frame(f, x, y, fl);
}
s16 spr_text(const char *s, s16 x, s16 y, u8 pal, u8 align, u8 sc, u8 shadow) {
  s16 n = 0, w, pitch = sc == 2 ? 16 : 8; const u16 *gl = sc == 2 ? GL_G2S : shadow ? GL_G1S : GL_G1;
  while (s[n]) n++;
  w = n ? n * pitch - sc : 0; x = align == 1 ? x - w / 2 : align == 2 ? x - w : x;
  for (; *s; s++, x += pitch) { u8 ch = (u8)*s; if (ch == ' ') continue; spr_tile(gl[FONT_IDX[ch & 127]], x, y, pal); }
  return w;
}
s16 spr_text3(char ch, s16 x, s16 y, u8 pal) {   /* GL_G3S: four tiles a digit (left top, left bottom, right top, right bottom) */
  u8 d = (u8)(ch - '0'); const u16 *g; if (d > 9) return 0; g = GL_G3S + d * 4;
  spr_tile(g[0], x, y, pal); spr_tile(g[1], x, y + 16, pal); spr_tile(g[2], x + 16, y, pal); spr_tile(g[3], x + 16, y + 16, pal); return 20; }

/* ---- the V-blank: the list into SCB1 (tiles), SCB3 (y, size) and SCB4 (x). The first column drawn gets the highest
   sprite number (drawn last by the chip: in front). Sprites the last list had and this one has not are hidden. ---- */
/* Columns go from the top sprite number down (the first drawn is in front and keeps the same sprite from frame to frame
   while the columns before it do not change), and a sprite's tiles are written only when its column differs from what
   it held the frame before: most of the screen (the HUD, the stage's actors standing still or walking the same frame)
   costs only its position. */
const u16 *spr_ce[MAX_COLS]; u32 spr_ck[MAX_COLS], spr_cp[MAX_COLS];   /* what each sprite holds, and where (spra.s) */
void spr_put(const SprCol *cols, u16 n, u16 m);
void spr_upload(void) {
  u16 n;
  if (!up_ready) return;
  n = up_n;
  spr_put(up_cols, n, up_last > n ? up_last : n);
  up_last = n; up_ready = 0;
}

/* ---- the backdrop layer ---- */
static s16 bg_x, bg_y; static u8 bg_on;
#define BGQ_N 256
static struct { u16 addr, t, a; } bgq[BGQ_N]; static volatile u16 bgq_n;
static const u16 *bg_dir; static volatile u16 bg_dirn;   /* (address, tile, attr) × n straight from ROM: the next V-blank copies them */
void bg_direct(const u16 *p, u16 n) { bg_dir = p; bg_dirn = n; }
void bg_show(const u16 *e, u8 on) {
  u8 c, r;
  REG_VRAMMOD = 1;
  for (c = 0; c < 20; c++) {
    REG_VRAMADDR = (u16)((SPR_BG0 + c) << 6);
    for (r = 0; r < 14; r++) { const u16 *p = e + (r * 20 + c) * 2; REG_VRAMRW = p[0]; REG_VRAMRW = p[1]; }
  }
  REG_VRAMADDR = SCB2 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = 0x0FFF;
  bg_x = bg_y = 0; bg_on = on; bgq_n = 0; bg_dirn = 0;
  REG_VRAMADDR = SCB3 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = on ? (496 << 7) | 14 : 0;
  REG_VRAMADDR = SCB4 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = (u16)((c * 16) << 7);
}
void bg_hide(void) { u8 c; bg_on = 0; bgq_n = 0; REG_VRAMMOD = 1; REG_VRAMADDR = SCB3 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = 0; }
void bg_cell(u8 col, u8 row, u16 t, u16 a) {
  u16 n = bgq_n;
  if (n >= BGQ_N) { wait_vblank(); n = bgq_n; }
  bgq[n].addr = (u16)(((SPR_BG0 + col) << 6) + row * 2); bgq[n].t = t; bgq[n].a = a; bgq_n = n + 1;
}
static s16 bgs_x, bgs_y; static u8 bgs_dirty;
void bg_shake(s16 dx, s16 dy) { if (dx != bgs_x || dy != bgs_y) { bgs_x = dx; bgs_y = dy; bgs_dirty = 1; } }
void bg_upload(void) {
  u16 i, n = bgq_n;
  REG_VRAMMOD = 1;
  for (i = 0; i < n; i++) { REG_VRAMADDR = bgq[i].addr; REG_VRAMRW = bgq[i].t; REG_VRAMRW = bgq[i].a; }
  bgq_n = 0;
  if (bg_dirn) { const u16 *p = bg_dir; for (n = bg_dirn; n; n--, p += 3) { REG_VRAMADDR = p[0]; REG_VRAMRW = p[1]; REG_VRAMRW = p[2]; } bg_dirn = 0; }
  if (bgs_dirty && bg_on) { u8 c; bgs_dirty = 0;
    REG_VRAMADDR = SCB3 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = (u16)(((496 - bgs_y) & 511) << 7) | 14;
    REG_VRAMADDR = SCB4 + SPR_BG0; for (c = 0; c < 20; c++) REG_VRAMRW = (u16)(((c * 16 + bgs_x) & 511) << 7); }
  (void)bg_x; (void)bg_y;
}
