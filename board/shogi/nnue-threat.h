/* nnue-threat.h (2026-12-18, doc 1.03): the "threat" input of the NNUE, shared by the trainer's decoder (tools/nnue/gfeed.c) and
   the engine (engine.c -DNUE_THREAT). Our own code from the published description (the article of doc 1.02 and the MIT trainer
   tatara's notes): one feature for every pair "a piece attacks another piece" on the board, kings excluded on both ends.

   board[81]: piece = type + 16 * color (types FU KY KE GI KA HI KI OU TO NY NK NG UM RY = 1..14), s = row * 9 + col, row 0 =
   一段, color 0 = 先手 moves towards row 0. A perspective sees the board turned so that its own pieces move "up": square
   persp ? 80 - s : s, and relative sides (color ^ persp).

   The attacking piece's class (9: FU KY KE GI, KI and the promoted small pieces as one, KA HI UM RY) and relative side, the
   attacked piece's class and relative side: 2 x 9 x 2 x 9 = 324 pairs.
     THR_FULL     a pair x the attacker's square x the attacked square among those it could attack on an empty board
                  (216,720 rows: 36 x the 6,020 empty-board attacks of the 9 classes)
     THR_COMPACT  a pair x the attacked square (26,244 rows): small enough for the site's download
   Self-contained (no libc): the wasm builds include it. */
#ifndef NNUE_THREAT_H
#define NNUE_THREAT_H
#include <stdint.h>

#define THR_FULL 1
#define THR_COMPACT 2
#define THR_ROWS_FULL 216720
#define THR_ROWS_COMPACT 26244
#define THR_MAX 128   /* the most features one perspective keeps (a position with more is dropped by the trainer; 55 thousand self-play positions: mean 31.5, max 70) */

static const int8_t THR_CLS[15] = { -1, 0, 1, 2, 3, 5, 6, 4, -1, 4, 4, 4, 4, 7, 8 };
static uint64_t thrMask[2][9][81][2];     /* [relative side][class][frame square]: the empty-board targets (frame squares) */
static uint16_t thrPop[2][9][81][2];      /* targets below bit 64 x k (for the order) */
static uint32_t thrFrom[2][9][81];        /* the first index of a square's targets within its class (THR_FULL) */
static uint32_t thrBase[324];             /* the first index of each pair (THR_FULL) */
static int thrReady = 0;

static inline int thr_pc64(uint64_t x) { int n = 0; while (x) { x &= x - 1; n++; } return n; }

/* the squares a piece of class cls and relative side rs on frame square f attacks on the board occ (frame squares; occ[t] != 0:
   occupied); returns the count, the squares in t[] */
static int thr_targets(int rs, int cls, int f, const int8_t *occ, int *t) {
  static const int8_t ST[9][8][2] = {
    { { 1, 0 } }, { { 0 } }, { { 2, -1 }, { 2, 1 } }, { { 1, -1 }, { 1, 0 }, { 1, 1 }, { -1, -1 }, { -1, 1 } },
    { { 1, -1 }, { 1, 0 }, { 1, 1 }, { 0, -1 }, { 0, 1 }, { -1, 0 } }, { { 0 } }, { { 0 } },
    { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }, { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } } };
  static const int8_t NS[9] = { 1, 0, 2, 5, 6, 0, 0, 4, 4 };
  static const int8_t SD[9][4][2] = {
    { { 0 } }, { { 1, 0 } }, { { 0 } }, { { 0 } }, { { 0 } }, { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } },
    { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }, { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } }, { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } };
  static const int8_t NSD[9] = { 0, 1, 0, 0, 0, 4, 4, 4, 4 };
  const int fw = rs ? 1 : -1, r = f / 9, c = f % 9; int n = 0;   /* "forward" (the first number of a step) is towards row 0 for side 0 */
  for (int k = 0; k < NS[cls]; k++) { const int rr = r + ST[cls][k][0] * fw, cc = c + ST[cls][k][1]; if (rr >= 0 && rr < 9 && cc >= 0 && cc < 9) t[n++] = rr * 9 + cc; }
  for (int k = 0; k < NSD[cls]; k++) {
    int rr = r, cc = c;
    for (;;) { rr += SD[cls][k][0] * fw; cc += SD[cls][k][1]; if (rr < 0 || rr > 8 || cc < 0 || cc > 8) break; t[n++] = rr * 9 + cc; if (occ && occ[rr * 9 + cc]) break; }
  }
  return n;
}
static void thr_init_moves(void);
static void thr_init(void) {
  if (thrReady) return;
  uint32_t per[9] = { 0 };
  for (int rs = 0; rs < 2; rs++) for (int cls = 0; cls < 9; cls++) {
    uint32_t acc = 0;
    for (int f = 0; f < 81; f++) {
      int t[32]; const int n = thr_targets(rs, cls, f, 0, t);
      thrMask[rs][cls][f][0] = thrMask[rs][cls][f][1] = 0;
      for (int k = 0; k < n; k++) thrMask[rs][cls][f][t[k] >> 6] |= 1ULL << (t[k] & 63);
      thrPop[rs][cls][f][0] = 0; thrPop[rs][cls][f][1] = (uint16_t)thr_pc64(thrMask[rs][cls][f][0]);
      thrFrom[rs][cls][f] = acc; acc += (uint32_t)n;
    }
    per[cls] = acc;   /* the same for both sides (the board turned) */
  }
  uint32_t b = 0;
  for (int p = 0; p < 324; p++) { thrBase[p] = b; b += per[(p / 18) % 9]; }
  thr_init_moves(); thrReady = 1;
}
/* (real board, absolute colour) the targets of a piece: its single steps, then up to 4 rays (walked until the first piece) */
static uint8_t thrSt[2][9][81][9], thrStN[2][9][81], thrRay[2][9][81][4][9], thrRayN[2][9][81][4], thrNR[9];
static void thr_init_moves(void) {
  static const int8_t RD[9][4][2] = {
    { { 0 } }, { { 1, 0 } }, { { 0 } }, { { 0 } }, { { 0 } }, { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } },
    { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }, { { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } }, { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } };
  static const int8_t NR[9] = { 0, 1, 0, 0, 0, 4, 4, 4, 4 };
  for (int col = 0; col < 2; col++) for (int cls = 0; cls < 9; cls++) for (int s = 0; s < 81; s++) {
    /* the steps: the empty-board targets of the class minus the rays' squares (the same tables as the index uses) */
    int t[32]; const int fw = col ? 1 : -1, r = s / 9, c = s % 9; uint8_t onray[81] = { 0 };
    thrNR[cls] = (uint8_t)NR[cls];
    for (int k = 0; k < NR[cls]; k++) {
      int rr = r, cc = c, n = 0;
      for (;;) { rr += RD[cls][k][0] * fw; cc += RD[cls][k][1]; if (rr < 0 || rr > 8 || cc < 0 || cc > 8) break; thrRay[col][cls][s][k][n++] = (uint8_t)(rr * 9 + cc); onray[rr * 9 + cc] = 1; }
      thrRayN[col][cls][s][k] = (uint8_t)n;
    }
    const int n = thr_targets(col, cls, s, 0, t); int m = 0;
    for (int k = 0; k < n; k++) if (!onray[t[k]]) thrSt[col][cls][s][m++] = (uint8_t)t[k];
    thrStN[col][cls][s] = (uint8_t)m;
  }
}
static inline uint32_t thr_index(int mode, int ra, int ca, int f, int rd, int cd, int t) {
  const int pair = ((ra * 9 + ca) * 2 + rd) * 9 + cd;
  if (mode == THR_COMPACT) return (uint32_t)(pair * 81 + t);
  const int w = t >> 6; const uint64_t below = thrMask[ra][ca][f][w] & ((1ULL << (t & 63)) - 1);
  return thrBase[pair] + thrFrom[ra][ca][f] + thrPop[ra][ca][f][w] + (uint32_t)thr_pc64(below);
}
static inline void thr_put(uint32_t *o, int *n, uint32_t idx) { int j = (*n)++; while (j > 0 && o[j - 1] > idx) { o[j] = o[j - 1]; j--; } o[j] = idx; }
/* the features of both perspectives (o0: 先手's, o1: 後手's), each sorted ascending; their numbers in n[2]. More than cap in a
   list: the rest are left out and that count is cap + 1, so that a caller can tell. */
static void thr_lists(const int8_t *board, int mode, uint32_t *o0, uint32_t *o1, int *n, int cap) {
  n[0] = n[1] = 0;
  for (int s = 0; s < 81; s++) {
    const int p = board[s]; if (!p) continue;
    const int ca = THR_CLS[p & 15]; if (ca < 0) continue;
    const int col = p >> 4;
    uint8_t tg[24]; int m = 0;
    for (int k = 0; k < thrStN[col][ca][s]; k++) { const int t = thrSt[col][ca][s][k]; if (board[t]) tg[m++] = (uint8_t)t; }
    for (int d = 0; d < thrNR[ca]; d++) for (int k = 0; k < thrRayN[col][ca][s][d]; k++) { const int t = thrRay[col][ca][s][d][k]; if (board[t]) { tg[m++] = (uint8_t)t; break; } }
    for (int k = 0; k < m; k++) {
      const int t = tg[k], q = board[t], cd = THR_CLS[q & 15]; if (cd < 0) continue;
      const int qc = q >> 4;
      if (n[0] >= cap || n[1] >= cap) { n[0] = n[0] >= cap ? cap + 1 : n[0]; n[1] = n[1] >= cap ? cap + 1 : n[1]; return; }
      thr_put(o0, &n[0], thr_index(mode, col, ca, s, qc, cd, t));
      thr_put(o1, &n[1], thr_index(mode, col ^ 1, ca, 80 - s, qc ^ 1, cd, 80 - t));
    }
  }
}
/* one perspective (the same as thr_lists' list for it) */
static int thr_list(const int8_t *board, int persp, int mode, uint32_t *out, int cap) {
  uint32_t other[THR_MAX + 2]; int n[2];
  if (cap > THR_MAX) cap = THR_MAX;
  if (persp) thr_lists(board, mode, other, out, n, cap); else thr_lists(board, mode, out, other, n, cap);
  return n[persp];
}
#endif
