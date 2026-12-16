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

extern u16 dk_stamp(void *acc, u16 *T, u16 n, u16 nmax, const u8 *p, s16 c0, s16 r0, u16 byte);   /* spra.s */
/* a stamp into a sum (ACC) and its list of touched cells (T, n of at most nmax): the new count */
static u16 stamp_to(void *ACC, u16 *T, u16 n, u16 nmax, u16 id, s16 ax, s16 ay, u16 byte) {
  ax += 2; ay += 2;
  id += ((ax >> 2) & 1) + ((ay >> 1) & 2);
  return dk_stamp(ACC, T, n, nmax, DK_DATA + DK_OFF[id], ax >> 3, (ay >> 3) - 2, byte);
}
void dark_stamp(u16 id, s16 ax, s16 ay) {   /* a light at screen ax, ay: stamp id + the 4 px place in its cell */
  tn[cur] = stamp_to(acc, tl[cur], tn[cur], NT, id, ax, ay, 0);
}
/* The lights that stand still with the backdrop (the attic's windows): their sum is kept (SA[sa], a byte a cell) and
   only worked out again when one of them moves to another 4 px place, a step a frame so that no frame does it all:
   the new sum is built in the other buffer one light a frame, then it takes over and its cells' levels (and those of
   the cells it left) go up some 64 a frame. A frame's own lights add to the sum in use. */
#define NST 600
static u8 SA[2][DH * DW];
static u16 sl[2][NST], sn[2];
static u8 sa;                    /* the buffer (and list) in use */
static u8 sst, sk, snn;          /* 0 still; 1 building (light sk of snn); 2 putting the levels up; 3 the same, new list only */
static u16 sp;                   /* how far the putting is */
static u16 sid[4]; static s16 sx[4], sy[4];
static s16 ssig[9];
void dark_static(u8 n, const u16 *id, const s16 *x, const s16 *y) {
  u8 k;
  if (sst == 1) {   /* building: the next light */
    u8 b = sa ^ 1;
    sn[b] = stamp_to(SA[b], sl[b], sn[b], NST, sid[sk], sx[sk], sy[sk], 1);
    if (++sk >= snn) { sa = b; sst = 2; sp = 0; }
    return;
  }
  if (sst) return;   /* (the levels still going up: a move waits) */
  if (n == ssig[0]) { for (k = 0; k < n; k++) if (ssig[1 + 2 * k] != ((x[k] + 2) >> 2) + (s16)(id[k] << 8) || ssig[2 + 2 * k] != ((y[k] + 2) >> 2)) break; if (k == n) return; }
  ssig[0] = n; for (k = 0; k < n; k++) { ssig[1 + 2 * k] = ((x[k] + 2) >> 2) + (s16)(id[k] << 8); ssig[2 + 2 * k] = (y[k] + 2) >> 2; sid[k] = id[k]; sx[k] = x[k]; sy[k] = y[k]; }
  { u8 b = sa ^ 1; u8 *A = SA[b]; u16 *L = sl[b], m; for (m = 0; m < sn[b]; m++) A[L[m]] = 0; sn[b] = 0; }
  snn = n; sk = 0;
  if (n) sst = 1; else { sa ^= 1; sst = 2; sp = 0; }
}
/* the plain dark over the whole play (when it comes on, and when its strength changes) */
static void dark_all(void) {
  u16 i; u8 r, c; u16 w = FIX_DARK[DK_LVL[base << 8]];
  for (i = 0, r = 0; r < DH; r++) for (c = 0; c < DW; c++, i++) { lv[i] = DK_LVL[base << 8]; fix_put(c, r + 2, w); }
}
/* when the dark's strength changes (the attic's lightning) every cell's level does: some 160 a frame (in turn from
   the top, a wipe too quick to see), not all 960 at once */
static u16 da = 0xFFFF;
void dark_begin(u8 strength) {
  if (!on) { on = 1; base = strength; dark_all(); if (sn[sa] && !sst) { sst = 3; sp = 0; } }
  else if (strength != base) { base = strength; da = 0; }
  cur ^= 1; tn[cur] = 0;
}
/* a cell's level changed: up to the fix layer (row i / 40 as i · 1639 >> 16: exact for i < 960) */
static void chg(u16 i, u8 l) {
  u16 r = (u16)(mulu16(i, 1639) >> 16);
  lv[i] = l; fix_put((u8)(i - (r << 5) - (r << 3)), (u8)(r + 2), FIX_DARK[l]);
}
#define PUT(i, l) { u8 l_ = (l); if (lv[i] != l_) chg(i, l_); }
typedef struct { u16 a, w; } FixQ; extern FixQ fq[]; extern volatile u16 fq_n;   /* ngsys.c (the V-blank takes it only once the frame is done) */
#define FQ_N 1024
extern u16 dk_levels(const u16 *T, u16 n, u16 *acc, const u8 *S0, const u8 *LV, u8 *lv, FixQ *q, u16 mode, const u16 *fd);   /* spra.s */
static FixQ cb[128];             /* (when the fix queue has no room: the changes go here, then one by one) */
static void levels(const u16 *T, u16 n, const u8 *S0, const u8 *LV, u16 mode) {
  while (n) {
    u16 m = fq_n, k = n > 128 ? 128 : n;
    if (m + k <= FQ_N) fq_n = m + dk_levels(T, k, acc, S0, LV, lv, &fq[m], mode, FIX_DARK);
    else { u16 j, c = dk_levels(T, k, acc, S0, LV, lv, cb, mode, FIX_DARK); for (j = 0; j < c; j++) { u16 r = cb[j].a - 0x7004; fix_put((u8)(r >> 5), (u8)((r & 31) + 2), cb[j].w); } }
    T = mode == 2 ? (const u16 *)((u32)T + k) : T + k; n -= k;
  }
}
/* The dark goes round three frames (the busier dark stages had no time for it in two): its lights stamped
   (draw.c), then the cells they light (dark_mid, their sums kept), then the cells the last round's left dark and the
   sums cleared (dark_end). Between the two the light is where it was and where it goes, never less. */
void dark_mid(void) {
  levels(tl[cur], tn[cur], SA[sa], DK_LVL + (base << 8), 3);
}
void dark_end(void) {
  const u8 *LV = DK_LVL + (base << 8), *S0 = SA[sa]; u16 *T = tl[cur], *P = tl[cur ^ 1];
  /* the cells the last round lit that this one did not: back to the still lights' level (or the plain dark) */
  levels(P, tn[cur ^ 1], S0, LV, 1);
  if (sst >= 2) {   /* the still lights moved (or the dark's strength changed): their cells, then the ones they left */
    u16 *N = sl[sa], nn = sn[sa], no = sst == 2 ? sn[sa ^ 1] : 0, *O = sl[sa ^ 1], e = sp + 64;
    for (; sp < e && sp < nn; sp++) { u16 i = N[sp]; if (!acc[i]) PUT(i, LV[S0[i]]); }
    for (; sp < e && sp < nn + no; sp++) { u16 i = O[sp - nn]; if (!acc[i] && !S0[i]) PUT(i, LV[0]); }
    if (sp >= nn + no) sst = 0;
  }
  if (da < DH * DW) { u16 n = DH * DW - da > 160 ? 160 : DH * DW - da; levels((const u16 *)(u32)da, n, S0, LV, 2); da += n; }
  { u16 n = tn[cur]; while (n--) acc[*T++] = 0; }   /* (this round's sums, for the next) */
}

void dark_off(void) {
  u8 r, c;
  if (!on) return;
  on = 0;
  for (r = 0; r < DH; r++) for (c = 0; c < DW; c++) fix_put(c, r + 2, 0);
  { u16 n = tn[cur], *T = tl[cur]; while (n--) acc[*T++] = 0; }   /* (left mid-round: its sums) */
  tn[0] = tn[1] = 0;
  { u8 b; u16 m; for (b = 0; b < 2; b++) { for (m = 0; m < sn[b]; m++) SA[b][sl[b][m]] = 0; sn[b] = 0; } ssig[0] = -1; sst = 0; }
}
