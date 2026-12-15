/* GHOST TRAIN (NEOGEO) — the dark of the dark stages (game.js drawDark) on the fix layer, in front of everything in
   the play: each 8×8 cell is one of 17 ordered dithers of black (ngart.js FIX_DARK). The lights are stamps
   (tools/ngdark.js: what each light lets through, cell by cell, as -log2 × 32): a frame adds the stamps of its
   lights into acc, and a cell's level is DK_LVL[the dark's strength][its sum]. Only the cells some light touched
   this frame or the last are worked out; the rest stay at the plain dark. */
#include "gt.h"
#include "gfx.h"
#include "dkdata.h"
#include "layer.h"
void fix_put(u8 col, u8 row, u16 w);
#define DW 40
#define DH 24                    /* fix rows 2..25 (the screen's 16..207) */
#define NT 640
static u16 acc[DH * DW];
static u8 lv[DH * DW];           /* the level each cell has on the screen */
static u16 tl[2][NT], tn[2];     /* the cells touched, this frame and the last */
static u8 cur, on, base;         /* which list is this frame's; the dark is up; its strength (0 the plain dark) */

void dark_stamp(u16 id, s16 ax, s16 ay) {   /* a light at screen ax, ay: stamp id + the 4 px place in its cell */
  const u8 *p; u8 nr; s16 c0, r0; u16 *T = tl[cur], n = tn[cur];
  ax += 2; ay += 2;
  id += ((ax >> 2) & 1) + ((ay >> 1) & 2);
  c0 = ax >> 3; r0 = (ay >> 3) - 2;
  p = DK_DATA + DK_OFF[id]; nr = *p++;
  while (nr--) {
    s16 r = r0 + (s8)p[0], c = c0 + (s8)p[1]; u8 k = p[2]; p += 3;
    if (r < 0 || r >= DH) { p += k; continue; }
    { u16 i = (u16)((r << 5) + (r << 3) + c); u16 *a = acc + i;
      for (; k; k--, p++, a++, i++, c++) {
        if (c < 0 || c >= DW || !*p) continue;
        if (!*a && n < NT) T[n++] = i;
        *a += *p;
      } }
  }
  tn[cur] = n;
}
/* the plain dark over the whole play (when it comes on, and when its strength changes) */
static void dark_all(void) {
  u16 i; u8 r, c; u16 w = FIX_DARK[DK_LVL[base << 8]];
  for (i = 0, r = 0; r < DH; r++) for (c = 0; c < DW; c++, i++) { lv[i] = DK_LVL[base << 8]; fix_put(c, r + 2, w); }
}
void dark_begin(u8 strength) {
  if (!on || strength != base) { on = 1; base = strength; dark_all(); }
  cur ^= 1; tn[cur] = 0;
}
static void put(u16 i, u8 l) {
  if (lv[i] == l) return;
  lv[i] = l;
  { u8 r = 0; u16 c = i; while (c >= 40 * 8) { c -= 40 * 8; r += 8; } while (c >= 40) { c -= 40; r++; } fix_put((u8)c, r + 2, FIX_DARK[l]); }
}
void dark_end(void) {
  const u8 *LV = DK_LVL + (base << 8); u16 k, *T = tl[cur], *P = tl[cur ^ 1];
  for (k = 0; k < tn[cur]; k++) { u16 i = T[k], s = acc[i]; put(i, LV[s > 255 ? 255 : s]); }
  /* the cells the last frame lit that this one did not: back to the plain dark */
  for (k = 0; k < tn[cur ^ 1]; k++) { u16 i = P[k]; if (!acc[i]) put(i, LV[0]); }
  for (k = 0; k < tn[cur]; k++) acc[T[k]] = 0;
}
void dark_off(void) {
  u8 r, c;
  if (!on) return;
  on = 0;
  for (r = 0; r < DH; r++) for (c = 0; c < DW; c++) fix_put(c, r + 2, 0);
  tn[0] = tn[1] = 0;
}
