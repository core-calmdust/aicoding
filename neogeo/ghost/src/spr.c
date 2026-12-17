/* GHOST TRAIN (NEOGEO) — the sprites (see spr.h). */
#include "spr.h"
#include "gfx.h"

/* two lists: the frame builds one while the V-blank uploads the other */
static SprCol cols_a[MAX_COLS], cols_b[MAX_COLS];
SprCol *spr_cols = cols_a; u16 spr_ncol;
s16 spr_dx, spr_dy;
static u16 up_n, up_last;   /* columns of the list being shown, and how many the screen held before */
static SprCol *up_cols = cols_b;
static volatile u8 up_ready;
/* the backdrop's movers (spr_amb): a short list of their own, in sprites SPR_AMB0.. behind the rails */
static SprCol amb_a[SPR_NAMB], amb_b[SPR_NAMB], *amb_cols = amb_a, *amb_up = amb_b;
static u16 amb_n, amb_upn, amb_last;

void spr_init(void) { spr_ncol = 0; up_ready = 0; }
void *spr_scratch(void) { return cols_b; }   /* (the test mode's screen copy, svc.c: 3.6 KB the sprites don't use while it runs) */
static s16 cu_x0, cu_y0, cu_x1, cu_y1; u8 cu_on;   /* (cu_on: spra.s reads it) */
u16 spr_frames;   /* (the lists built: scr.c's memos take a buffer's columns only from the list two before) */
void spr_begin(void) { spr_ncol = 0; amb_n = 0; cu_on = 0; spr_frames++; }
void spr_cull(s16 x0, s16 y0, s16 x1, s16 y1) { cu_x0 = x0; cu_y0 = y0; cu_x1 = x1; cu_y1 = y1; cu_on = 1; }
u16 spr_count(void) { return spr_ncol; }
/* blank columns (below the screen) up to n: the layers after keep their sprite numbers while what is in front of them
   comes and goes, so the V-blank rewrites only the columns that changed (between.c: its big layers behind) */
void spr_pad(u16 n) {
  if (n > MAX_COLS) n = MAX_COLS;
  if (spr_ncol < n) {   /* (four long words a column: e; t0, x; y = 240, n = 1, fl; pal, pads) */
    u32 *o = (u32 *)(spr_cols + spr_ncol); u16 k = n - spr_ncol;
    spr_ncol = n;
    while (k--) { *o++ = 0; *o++ = 0; *o++ = 0x00F00100UL; *o++ = 0; }
  }
}
/* a block of the list (from column b to here) padded to the most columns it held lately (the last two windows of
   64 frames): what follows keeps its sprite numbers while the block's count wobbles, at the cost of a few blank columns */
#define NHOLD 8
static u8 hold_n[NHOLD], hold_m[NHOLD], hold_w[NHOLD];
void spr_hold(u8 id, u16 b) {
  u16 n = spr_ncol - b; u8 w = (u8)(spr_frames >> 6);
  if (n > 255) n = 255;
  if (w != hold_w[id]) { hold_w[id] = w; hold_n[id] = hold_m[id]; hold_m[id] = 0; }
  if (n > hold_m[id]) hold_m[id] = n;
  if (n > hold_n[id]) hold_n[id] = n;
  spr_pad(b + hold_n[id]);
}
/* the frame is done: hand its list to the V-blank and build the next one in the other */
void spr_hold_reset(u8 id0) { u8 i; for (i = id0; i < NHOLD; i++) hold_n[i] = hold_m[i] = 0; }
void spr_end(void) {
  SprCol *t;
  while (up_ready) { }   /* (the last list has not gone up yet: wait_vblank does this anyway) */
  t = up_cols; up_cols = spr_cols; spr_cols = t;
  up_n = spr_ncol; spr_ncol = 0;
  t = amb_up; amb_up = amb_cols; amb_cols = t; amb_upn = amb_n; amb_n = 0;
  up_ready = 1;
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
s16 spr_text(const char *s, s16 x, s16 y, u8 pal, u8 align, u8 sc, u8 shadow) {
  s16 n = 0, w, pitch = sc == 2 ? 16 : 8; const u16 *gl = sc == 2 ? GL_G2S : shadow ? GL_G1S : GL_G1;
  while (s[n]) n++;
  w = n ? n * pitch - sc : 0; x = align == 1 ? x - w / 2 : align == 2 ? x - w : x;
  for (; *s; s++, x += pitch) { u8 ch = (u8)*s; if (ch == ' ') continue; spr_tile(gl[FONT_IDX[ch & 127]], x, y, pal); }
  return w;
}

/* ---- the V-blank: the list into SCB1 (tiles), SCB3 (y, size) and SCB4 (x). The first column drawn gets the highest
   sprite number (drawn last by the chip: in front). Sprites the last list had and this one has not are hidden. ---- */
/* Columns go from the top sprite number down (the first drawn is in front and keeps the same sprite from frame to frame
   while the columns before it do not change), and a sprite's tiles are written only when its column differs from what
   it held the frame before: most of the screen (the HUD, the stage's actors standing still or walking the same frame)
   costs only its position. */
const u16 *spr_ce[MAX_COLS]; u32 spr_ck[MAX_COLS], spr_cp[MAX_COLS];   /* what each sprite holds, and where (spra.s) */
const u16 *amb_ce[SPR_NAMB]; u32 amb_ck[SPR_NAMB], amb_cp[SPR_NAMB];
typedef struct { u16 top, pad; const void *ce, *ck, *cp; } PutCtx;   /* the list's front sprite, its caches (spra.s) */
static const PutCtx put_main = { SPR_TOP, 0, spr_ce, spr_ck, spr_cp }, put_amb = { SPR_AMB0 + SPR_NAMB - 1, 0, amb_ce, amb_ck, amb_cp };
void spr_put(const SprCol *cols, u16 n, u16 m, const PutCtx *c);
void spr_amb(u16 b) {
  u16 n = spr_ncol - b; u32 *o, *i;
  if (n > SPR_NAMB - amb_n) n = SPR_NAMB - amb_n;
  o = (u32 *)(amb_cols + amb_n); i = (u32 *)(spr_cols + b); amb_n += n; spr_ncol = b;
  n <<= 2; while (n--) *o++ = *i++;
}
void spr_upload(void) {
  u16 n;
  if (!up_ready) return;
  n = up_n;
  spr_put(up_cols, n, up_last > n ? up_last : n, &put_main);
  up_last = n;
  n = amb_upn; spr_put(amb_up, n, amb_last > n ? amb_last : n, &put_amb); amb_last = n;
  up_ready = 0;
}


/* a column of a layer (draw.c): always one sprite, blank when empty or off the screen, so that every layer keeps its
   sprite numbers from frame to frame (the V-blank then rewrites a column's tiles only when it scrolls round) */
void spr_col(const u16 *e, u8 n, s16 x, s16 y) {
  SprCol *o;
  if (spr_ncol >= MAX_COLS) return;
  o = &spr_cols[spr_ncol++];
  if (!n || !e || x <= -16 || x >= 320 || y >= 224 || y + (s16)(n << 4) <= 0) { o->e = 0; o->t0 = 0; o->x = 0; o->y = 240; o->n = 1; o->fl = 0; o->pal = 0; return; }
  o->e = e; o->t0 = 0; o->x = x; o->y = y; o->n = n; o->fl = 0; o->pal = 0;
}
