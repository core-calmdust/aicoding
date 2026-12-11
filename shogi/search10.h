/* Search v10 (2026-12-11; included by engine.c, one-thread native builds for now; set_param 200 = 1 turns it on).
   The search of YaneuraOu (9.96git of 2026-11-17, the Stockfish family) written again on this engine's board: the same
   steps in the same order with the same numbers, so that with the same evaluation the two read the same tree — node for
   node at small depths (tools/match/treecmp.sh puts the two traces side by side; set_param 201 = 1 orders equal moves in a
   common way for that). The ideas and the numbers are theirs; the code is ours (nothing is copied).
   Search v9 (search2) had the same mechanisms brought over one at a time onto its own frame and numbers, and needed twice the
   nodes for the same strength (claude/shogi-search-comparison.md 0.92 - 0.94). What differs from search2, in short: the root
   is a node like any other (reductions there too); ProbCut; the table (3 entries a bucket, the static evaluation stored
   at once, a depth-preferred rule for writing); the histories in their full size (the pair tables by check and capture,
   8192 pawn buckets); the correction history's five parts; the picker's stages (good captures / quiet moves above a line
   / the rest); the exchange test with pins; values in whole numbers.
   Known differences left: their mate-in-one finder covers other cases than ours (mate1); the declaration win is not looked
   at; a null position is never matched by the repetition test. */
#define YI 32001
#define YM 32000
#define YNONE 32002
#define Y_WIN (YM - 246)   /* (their MAX_PLY is 246: the values from here up are wins) */
#define Y_PLY 90           /* our stack */
#define yIsWin(v) ((v) >= Y_WIN)
#define yIsLoss(v) ((v) <= -Y_WIN)
#define yDec(v) (yIsWin(v) || yIsLoss(v))
#define yValid(v) ((v) != YNONE)
#define Y_PT (32 * 81)
#ifndef Y_PAWN_BITS
#define Y_PAWN_BITS 13   /* the pawn table's buckets (theirs: 8192) */
#endif
#define Y_PAWN_MASK ((1 << Y_PAWN_BITS) - 1)
typedef struct { int move; i16 *ch, *cc; int staticEval, statScore, moveCount, inCheck, ttPv, ttHit, cutoffCnt, reduction, excl, nmpFH, followPV; } YS;
static YS ysBuf[Y_PLY + 16];
#define YSS(ply) (ysBuf + 7 + (ply))
static i16 yCont[2][2][Y_PT][Y_PT], yCorrCont[Y_PT][Y_PT];   /* [in check][capture][earlier piece, to][piece, to]; slot 0 = "no move" */
static i16 yMain[2][32768], yLow[5][32768], yCap[32][81][16], yPawn[1 << Y_PAWN_BITS][Y_PT], yCorr[65536][2][4];
static int yTTMoveHist, yInit, ySeekMate, yNmpMinPly, yRootSide;
static inline void yG(i16 *e, int b, int D) { if (b > D) b = D; if (b < -D) b = -D; const int v = *e; *e = (i16)(v + b - v * (b < 0 ? -b : b) / D); }
static inline int yAbs(int x) { return x < 0 ? -x : x; }
static inline int yClamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? hi : x; }
static void yHistClear(void) {
  for (int c = 0; c < 2; c++) for (int i = 0; i < 32768; i++) yMain[c][i] = -5;
  for (int p = 0; p < 32; p++) for (int s = 0; s < 81; s++) for (int t = 0; t < 16; t++) yCap[p][s][t] = -742;
  memset(yCorr, 0, sizeof yCorr); for (int i = 0; i < 65536; i++) for (int c = 0; c < 2; c++) for (int k = 0; k < 4; k++) yCorr[i][c][k] = -5;
  for (int b = 0; b < (1 << Y_PAWN_BITS); b++) for (int k = 0; k < Y_PT; k++) yPawn[b][k] = -1338;
  for (int a = 0; a < 2; a++) for (int c = 0; c < 2; c++) for (int i = 0; i < Y_PT; i++) for (int k = 0; k < Y_PT; k++) yCont[a][c][i][k] = -586;
  for (int i = 0; i < Y_PT; i++) for (int k = 0; k < Y_PT; k++) yCorrCont[i][k] = 5;
  for (int p = 0; p < 5; p++) for (int i = 0; i < 32768; i++) yLow[p][i] = 102;
  yTTMoveHist = 0; yInit = 1;
}
/* ---- the table: buckets of 3; an entry keeps the upper 32 bits of the key */
#ifndef Y_TT_BITS
#define Y_TT_BITS 20
#endif
typedef struct { u32 key; i16 value, eval; unsigned short move; u8 depth8, gb; } YTE;
static YTE yTT[3 << Y_TT_BITS]; static int yGen;
typedef struct { int hit, move, value, eval, depth, bound, pv; YTE *w; u32 key; } YTD;
static void yTTClear(void) { memset(yTT, 0, sizeof yTT); yGen = 0; }
static void yProbe(YTD *d) {
  YTE *b = &yTT[(size_t)((u32)hl & ((1u << Y_TT_BITS) - 1)) * 3]; const u32 k32 = (u32)hh;
  d->key = k32;
  for (int i = 0; i < 3; i++) if (b[i].key == k32) {
    YTE *e = &b[i]; d->w = e; d->hit = e->depth8 != 0; d->move = e->move && isPseudo(e->move) ? e->move : 0;
    d->value = e->value; d->eval = e->eval; d->depth = e->depth8 - 3; d->bound = (e->gb >> 5) & 3; d->pv = e->gb >> 7; return;
  }
  int r = 0, rv = b[0].depth8 - 8 * ((yGen - b[0].gb) & 31);
  for (int i = 1; i < 3; i++) { const int v = b[i].depth8 - 8 * ((yGen - b[i].gb) & 31); if (rv > v) { r = i; rv = v; } }
  d->w = &b[r]; d->hit = 0; d->move = 0; d->value = YNONE; d->eval = YNONE; d->depth = -3; d->bound = 0; d->pv = 0;
}
static void yWrite(const YTD *d, int v, int pv, int b, int depth, int m, int ev) {
  YTE *e = d->w; const int diff = e->key != d->key;
  if (m || diff) e->move = (unsigned short)m;
  if (b == 3 || diff || depth + 3 + 2 * pv > e->depth8 - 4 || ((yGen - e->gb) & 31)) {
    e->key = d->key; e->depth8 = (u8)(depth + 3); e->gb = (u8)(yGen | b << 5 | (pv ? 128 : 0)); e->value = (i16)v; e->eval = (i16)ev;
  } else if (e->depth8 - 3 >= 5 && ((e->gb >> 5) & 3) != 3) {
    const int v16 = e->value; if (yAbs(v16) < YI && yDec(v16)) e->depth8 = (u8)(e->depth8 > 0 ? e->depth8 - 1 : 0);
  }
}
static inline int yToTT(int v, int ply) { return yIsWin(v) ? v + ply : yIsLoss(v) ? v - ply : v; }
static inline int yFromTT(int v, int ply) { return !yValid(v) ? YNONE : yIsWin(v) ? v - ply : yIsLoss(v) ? v + ply : v; }
/* ---- per position (by its place in the game's list, hn - 1): the keys of its parts, and the repetition mark */
static u32 yKP[NST], yKMi[NST], yKN[NST][2]; static u8 yKok[NST], yHd[NST][8]; static signed char yRp[NST], yRpT[NST]; static u8 yRpN[NST];
enum { YR_NONE, YR_WIN, YR_LOSE, YR_DRAW, YR_SUP, YR_INF };
static inline int yMinor(int t) { return t == KY || t == KE || t == GI || t == KI || (t >= TO && t <= NG); }
static inline int yYoSq(int s) { return (8 - s % 9) * 9 + s / 9; }   /* the square's number in the other engine (files first) */
/* (set_param 201, the comparison of the trees) keys that the other engine's test build computes the same way, so that the tables alias alike */
static inline u32 yCanonMix(unsigned long long x) { x += 0x9E3779B97F4A7C15ULL; x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9ULL; x = (x ^ (x >> 27)) * 0x94D049BB133111EBULL; return (u32)(x ^ (x >> 31)); }
static void yKeys(void) {
  u32 kp = 0, km = 0, k0 = 0, k1 = 0; const int c = hn - 1;
  for (int s = 0; s < 81; s++) { const int p = board[s]; if (!p) continue; const int t = typeOf(p); const u32 z = yCanon ? yCanonMix((unsigned long long)yYoSq(s) * 32 + p) : (u32)ZB_L[s * 32 + p] ^ ((u32)ZB_H[s * 32 + p] << 16 | (u32)ZB_H[s * 32 + p] >> 16);
    if (t == FU) kp ^= z; else { if (yMinor(t)) km ^= z; if (colorOf(p)) k1 ^= z; else k0 ^= z; } }
  yKP[c] = kp; yKMi[c] = km; yKN[c][0] = k0; yKN[c][1] = k1; yKok[c] = 1;
  for (int t = 1; t <= 7; t++) yHd[c][t] = (u8)hand[side * 8 + t];
}
static inline int yIsNullPos(int i) { return histL[i] == 0x7fffffff && histH[i] == 0; }
/* the mark of the position just reached (after a move): how many plies back it stood before, negative from the third time */
static void yRepMark(void) {
  const int c = hn - 1; yRp[c] = 0; yRpN[c] = 0; yRpT[c] = YR_NONE;
  int pfn = 0; for (int k = 1; k <= 16; k++) { if (c - k < 0 || yIsNullPos(c - k + 1)) break; pfn = k; }
  const u32 bk = yKP[c] ^ yKN[c][0] ^ yKN[c][1];
  for (int i = 4; i <= pfn; i += 2) {
    const int e = c - i;
    if (histL[e] == hl && histH[e] == hh) {
      yRpN[c] = (u8)(yRpN[e] + 1); yRp[c] = (signed char)(yRpN[c] >= 3 ? -i : i);
      int stmChecks = 1, oppChecks = 1;   /* the side to move gave check at every one of its moves of the cycle / the other side did */
      for (int j = e + 1; j <= c; j += 2) if (!histChk[j]) { stmChecks = 0; break; }
      for (int j = e + 2; j <= c; j += 2) if (!histChk[j]) { oppChecks = 0; break; }
      yRpT[c] = stmChecks ? YR_LOSE : oppChecks ? YR_WIN : YR_DRAW;
      if (yRpN[e] && yRpT[c] != yRpT[e]) yRpT[c] = YR_DRAW;
      return;
    }
    if (yKok[e] && (yKP[e] ^ yKN[e][0] ^ yKN[e][1]) == bk) {   /* the same board, other hands */
      int ge = 1, le = 1; for (int t = 1; t <= 7; t++) { if (yHd[c][t] < yHd[e][t]) ge = 0; if (yHd[c][t] > yHd[e][t]) le = 0; }
      if (ge) { yRp[c] = (signed char)i; yRpT[c] = YR_SUP; return; }
      if (le) { yRp[c] = (signed char)i; yRpT[c] = YR_INF; return; }
    }
  }
}
static inline int yDrawRand(void) { return -1 + (nodes & 2); }
static int yRepValue(int ply, int *out) {
  const int c = hn - 1, r = yRp[c]; if (!r || r >= ply) return 0;
  switch (yRpT[c]) {
    case YR_WIN: *out = YM - ply; return 1;
    case YR_LOSE: *out = -YM + ply; return 1;
    case YR_SUP: *out = Y_WIN - 1; return 1;
    case YR_INF: *out = -(Y_WIN - 1); return 1;
    default: *out = (side == yRootSide ? -1 : 1) + yDrawRand(); return 1;
  }
}
/* ---- moves */
static inline int yPcAfter(int m) { const int f = m & 127; return f > 80 ? f - 80 + (side ? WF : 0) : board[f] + (((m >> 14) & 1) << 3); }
static inline int yTo(int m) { return (m >> 7) & 127; }
static inline int yRaw(int m) { const int f = m & 127; return yYoSq(yTo(m)) + (f > 80 ? ((f - 80) << 7) + (1 << 14) : yYoSq(f) << 7) + (((m >> 14) & 1) << 15); }
static void yDoMove(int m, int ply, int capture) {
  YS *ss = YSS(ply); const int pt = yPcAfter(m) * 81 + yTo(m);
  nodes++;
  ss->move = m; ss->ch = yCont[ss->inCheck][capture][pt]; ss->cc = yCorrCont[pt];
  doMove(m); histChk[hn - 1] = inCheck() ? 1 : 0; yKeys(); yRepMark();
}
/* legal, before the move is made */
static int yLegal(int m, int inChk, const EvMask *ev) {
  const int f = m & 127, to = yTo(m), us = side;
  if (inChk) { const int lg = evOK(ev, m) ? evLegal(ev, m) : 0; if (lg != 2) return lg; doMove(m); const int ok = legalAfter(m, 1); undoMove(); return ok; }
  if (f > 80) { if (f != 80 + FU || king[us ^ 1] != (us == 0 ? to - 9 : to + 9)) return 1; doMove(m); const int ok = legalAfter(m, 0); undoMove(); return ok; }
  if (typeOf(board[f]) == OU) { doMove(m); const int ok = legalAfter(m, 0); undoMove(); return ok; }
  const int k = king[us]; if (k < 0) return 1;
  const int d = LDIR[k * 81 + f]; if (d < 0 || LDIR[k * 81 + to] == d) return 1;
  const i8 *r = RAYT[k * 8 + d]; int x; while ((x = *r++) >= 0 && (x == f || !board[x])) {}
  if (x < 0 || x == to) return 1;
  const int p = board[x]; return !(colorOf(p) == (us ^ 1) && SLIDE[p * 8 + OPPD[d]]);
}
/* the moved piece attacks the other king from its new square (lines as the board stands) */
static int yDirectCheck(int m) {
  const int us = side, ek = king[us ^ 1]; if (ek < 0) return 0;
  const int from = m & 127, to = yTo(m), np = yPcAfter(m), d = LDIR[to * 81 + ek];
  if (d >= 0) {
    if (LDIST[to * 81 + ek] == 1) return STEP[np * 8 + d] || SLIDE[np * 8 + d];
    if (SLIDE[np * 8 + d]) { const i8 *r = RAYT[to * 8 + d]; int x; while ((x = *r++) != ek && (x == from || !board[x])) {} return x == ek; }
    return 0;
  }
  if (typeOf(np) == KE) for (int i = 0; i < KN_FROM_N[us][ek]; i++) if (KN_FROM[us][ek][i] == to) return 1;
  return 0;
}
/* ---- the exchange on a square: is it worth at least thr? The pieces that stand between a king and a slider of the other
   side (as the position stands) do not take part while that slider is on the board. */
static i32 yPinL, yPinH; static int yPinOk; static u32 yBlk[2][3], yPnr[2][3];   /* blockers of c's king; the sliders of c that pin */
static void yPins(void) {
  if (yPinOk && yPinL == hl && yPinH == hh) return;
  yPinL = hl; yPinH = hh; yPinOk = 1; memset(yBlk, 0, sizeof yBlk); memset(yPnr, 0, sizeof yPnr);
  for (int c = 0; c < 2; c++) {
    const int k = king[c]; if (k < 0) continue;
    for (int d = 0; d < 8; d++) {
      const i8 *r = RAYT[k * 8 + d]; int x, nb = 0, bs = -1;
      while ((x = *r++) >= 0) {
        const int p = board[x]; if (!p) continue;
        if (colorOf(p) != c && SLIDE[p * 8 + OPPD[d]]) {   /* a sniper: the others between do not count it */
          if (nb == 1) { yBlk[c][bs / 27] |= 1u << (bs % 27); if (colorOf(board[bs]) == c) yPnr[c ^ 1][x / 27] |= 1u << (x % 27); }
        } else { nb++; bs = x; }
      }
    }
  }
}
static const signed char Y_ORD[16] = { 0, 0, 1, 2, 3, 5, 6, 4, 9, 4, 4, 4, 4, 7, 8, 0 };
static const int Y_OVAL[10] = { 90, 315, 405, 495, 540, 855, 990, 945, 1395, 0 };
static int ySeeGe(int m, int thr) {
  const int from = m & 127, to = yTo(m), drop = from > 80, cap = board[to];
  int swap = VALUE[typeOf(cap)] - thr; if (swap < 0) return 0;
  swap = VALUE[drop ? from - 80 : typeOf(board[from])] - swap; if (swap <= 0) return 1;
  yPins();
  int rem[80], nr = 0, stm = side, res = 1, list[24];
  if (!drop) { rem[nr++] = from; rem[nr++] = board[from]; board[from] = 0; }
  for (;;) {
    stm ^= 1;
    int n = attackers(to, stm, list); if (!n) break;
    { int on = 0; const u32 *pn = yPnr[stm ^ 1];   /* a slider of the other side that pins, still there? */
      for (int w = 0; w < 3 && !on; w++) for (u32 b = pn[w]; b; b &= b - 1) { const int s = w * 27 + __builtin_ctz(b); if (board[s] && !(s == to && cap)) { on = 1; break; } }
      if (on) { int k = 0; for (int i = 0; i < n; i++) if (!((yBlk[stm][list[i] / 27] >> (list[i] % 27)) & 1)) list[k++] = list[i]; n = k; if (!n) break; } }
    res ^= 1;
    int best = -1, bk = 1 << 30;
    for (int i = 0; i < n; i++) { const int key = Y_ORD[typeOf(board[list[i]])] * 128 + yYoSq(list[i]); if (key < bk) { bk = key; best = list[i]; } }
    const int o = bk >> 7;
    if (o == 9) { const int other = attackers(to, stm ^ 1, list) > 0; if (other) res ^= 1; break; }
    swap = Y_OVAL[o] - swap; if (swap < res) break;
    rem[nr++] = best; rem[nr++] = board[best]; board[best] = 0;
  }
  for (int i = nr - 2; i >= 0; i -= 2) board[rem[i]] = (i8)rem[i + 1];
  return res;
}
/* ---- the picker */
enum { YP_TT, YP_INIT, YP_GOODCAP, YP_GOODQ, YP_BAD, YP_QS, YP_EV, YP_PC };
typedef struct { int stage, first, ttm, depth, ply, skipQ, thr, cur, end, endBad, endBadCap, inChk; i32 *mv; int *val; EvMask ev; const i16 *ch[6]; int pk; } YMP;
static i32 yMvBuf[(Y_PLY + 4) * 2][600]; static int yValBuf[(Y_PLY + 4) * 2][600];
static int yGenFilter(i32 *l, int n, int capt) {   /* captures or the rest; no lance left unpromoted on the last but one rank (as theirs) */
  int k = 0;
  for (int i = 0; i < n; i++) { const int m = l[i], to = yTo(m), f = m & 127;
    if ((board[to] != 0) != capt) continue;
    if (f <= 80 && !((m >> 14) & 1) && typeOf(board[f]) == KY && to / 9 == (side ? 7 : 1)) continue;
    l[k++] = m; }
  if (yCanon) for (int i = 1; i < k; i++) { const int m = l[i], r = yRaw(m); int j = i; while (j > 0 && yRaw(l[j - 1]) > r) { l[j] = l[j - 1]; j--; } l[j] = m; }
  return k;
}
static void ySort(i32 *mv, int *val, int n, int limit) {   /* the moves at or above the limit to the front in order, the rest as they fall */
  int se = 0;
  for (int p = 1; p < n; p++) if (val[p] >= limit) {
    const int tm = mv[p], tv = val[p]; int q;
    se++; mv[p] = mv[se]; val[p] = val[se];
    for (q = se; q != 0 && val[q - 1] < tv; q--) { mv[q] = mv[q - 1]; val[q] = val[q - 1]; }
    mv[q] = tm; val[q] = tv;
  }
}
static void yPickInit(YMP *p, int ttm, int depth, int ply, int ex, int probcutThr) {
  p->mv = yMvBuf[ply * 2 + ex]; p->val = yValBuf[ply * 2 + ex]; p->ttm = ttm; p->depth = depth; p->ply = ply; p->skipQ = 0; p->thr = probcutThr;
  p->inChk = inCheck(); if (p->inChk) evMask(&p->ev);
  p->first = probcutThr != YNONE ? YP_PC : p->inChk ? YP_EV : depth > 0 ? YP_GOODCAP : YP_QS;
  p->stage = ttm && (probcutThr == YNONE || board[yTo(ttm)]) && isPseudo(ttm) && yLegal(ttm, p->inChk, &p->ev) ? YP_TT : YP_INIT;
  for (int i = 0; i < 6; i++) p->ch[i] = YSS(ply - 1 - i)->ch;
  p->pk = yKP[hn - 1] & Y_PAWN_MASK;
}
static int yGenScore(YMP *p, int kind, int at) {   /* kind: 0 captures, 1 quiet moves, 2 evasions; written from mv[at] */
  i32 *l = p->mv + at; int *v = p->val + at; const int us = side; int n;
  if (kind == 2) { n = genEv(l, 0, &p->ev); if (1) { int k = 0; for (int i = 0; i < n; i++) { const int m = l[i], f = m & 127; if (f <= 80 && !((m >> 14) & 1) && typeOf(board[f]) == KY && yTo(m) / 9 == (side ? 7 : 1)) continue; l[k++] = m; } n = k; }
    if (yCanon) for (int i = 1; i < n; i++) { const int m = l[i], r = yRaw(m); int j = i; while (j > 0 && yRaw(l[j - 1]) > r) { l[j] = l[j - 1]; j--; } l[j] = m; } }
  else n = yGenFilter(l, gen(l, kind == 0 ? 1 : 0), kind == 0);
  for (int i = 0; i < n; i++) {
    const int m = l[i], to = yTo(m), pc = yPcAfter(m), cp = board[to], pt = pc * 81 + to;
    if (kind == 0) v[i] = (256 * yCap[pc][to][typeOf(cp)] + 1792 * VALUE[typeOf(cp)]) / 256;
    else if (kind == 1) {
      int q8 = 512 * yMain[us][m & 32767] + 512 * yPawn[p->pk][pt] + 256 * (p->ch[0][pt] + p->ch[1][pt] + p->ch[2][pt] + p->ch[3][pt] + p->ch[5][pt]);
      q8 += (yDirectCheck(m) && ySeeGe(m, -75)) * 256 * 16384;
      int val = q8 / 256;
      if (p->ply < 5) val += 2048 * yLow[p->ply][m & 32767] / (256 * (1 + p->ply));
      v[i] = val;
    } else v[i] = cp ? VALUE[typeOf(cp)] + (1 << 28) : yMain[us][m & 32767] + p->ch[0][pt];
  }
  return at + n;
}
static int yNext(YMP *p) {
  for (;;) switch (p->stage) {
    case YP_TT: p->stage = YP_INIT; return p->ttm;
    case YP_INIT:
      p->cur = p->endBad = 0;
      p->end = yGenScore(p, p->first == YP_EV ? 2 : 0, 0);
      ySort(p->mv, p->val, p->end, -2147483647 - 1);
      p->stage = p->first; break;
    case YP_GOODCAP:
      for (; p->cur < p->end; p->cur++) { const int m = p->mv[p->cur]; if (m == p->ttm) continue;
        if (!ySeeGe(m, -p->val[p->cur] / 18)) { p->mv[p->endBad] = m; p->val[p->endBad++] = p->val[p->cur]; continue; }
        if (yLegal(m, 0, 0)) { p->cur++; return m; } }
      p->endBadCap = p->endBad;
      if (!p->skipQ) {
        p->cur = p->endBad; p->end = yGenScore(p, 1, p->cur);
        ySort(p->mv + p->cur, p->val + p->cur, p->end - p->cur, -3560 * p->depth);
        p->stage = YP_GOODQ; break;
      }
      p->cur = 0; p->end = p->endBad; p->stage = YP_BAD; break;
    case YP_GOODQ:
      for (; p->cur < p->end; p->cur++) { const int m = p->mv[p->cur]; if (m == p->ttm) continue;
        if (!(p->val[p->cur] > -14000)) { p->mv[p->endBad] = m; p->val[p->endBad++] = p->val[p->cur]; continue; }
        if (yLegal(m, 0, 0)) { p->cur++; return m; } }
      p->cur = 0; p->end = p->endBad; p->stage = YP_BAD; break;
    case YP_BAD: case YP_QS: case YP_EV: case YP_PC:
      for (; p->cur < p->end; p->cur++) { const int m = p->mv[p->cur]; if (m == p->ttm) continue;
        if (p->stage == YP_PC && !ySeeGe(m, p->thr)) continue;
        if (yLegal(m, p->inChk, &p->ev)) { p->cur++; return m; } }
      return 0;
  }
}
static void ySkipQuiets(YMP *p) { p->skipQ = 1; if (p->stage == YP_BAD || p->stage == YP_GOODQ) p->end = p->endBad = p->endBadCap; }
/* ---- the histories' updates and the correction of the static evaluation */
static void yUpdCont(const YS *ss, int pt, int bonus) {
  static const int off[5] = { 1, 2, 3, 4, 6 }, wt[5] = { 520, 390, 145, 251, 209 }, mul[6] = { 94, 103, 110, 106, 119, 126 };
  int pos = 0;
  for (int j = 0; j < 5; j++) { const int i = off[j]; if (ss->inCheck && i > 2) break;
    if ((ss - i)->move > 0) { i16 *e = &(ss - i)->ch[pt]; if (*e > 0) pos++; yG(e, bonus * wt[j] * mul[pos] / 65536 + 73 * (i < 2), 30000); } }
}
static void yUpdQuiet(const YS *ss, int ply, int m, int bonus) {
  const int pt = yPcAfter(m) * 81 + yTo(m);
  yG(&yMain[side][m & 32767], bonus, 7183);
  if (ply < 5) yG(&yLow[ply][m & 32767], bonus * 712 / 1024, 7183);
  yUpdCont(ss, pt, bonus * 750 / 1024);
  yG(&yPawn[yKP[hn - 1] & Y_PAWN_MASK][pt], bonus * (bonus > -4 ? 1104 : 459) / 1024, 8192);
}
static int yCorrVal(const YS *ss) {
  const int c = hn - 1, us = side, m = (ss - 1)->move;
  const int pcv = yCorr[yKP[c] & 65535][us][0], micv = yCorr[yKMi[c] & 65535][us][1], wnp = yCorr[yKN[c][1] & 65535][us][2], bnp = yCorr[yKN[c][0] & 65535][us][3];
  int cnt = 80695;
  if (m > 0) { const int to = yTo(m), pt = board[to] * 81 + to; cnt = 7885 * ((ss - 2)->cc[pt] + (ss - 4)->cc[pt]) + 6307 * (ss - 6)->cc[pt]; }
  return 13806 * pcv + 9512 * micv + 11615 * (wnp + bnp) + cnt;
}
static inline int yCorrected(int v, int cv) { return yClamp(v + cv / 131072, -Y_WIN + 1, Y_WIN - 1); }
static void yUpdCorr(const YS *ss, int bonus) {
  const int c = hn - 1, us = side, m = (ss - 1)->move;
  yG(&yCorr[yKP[c] & 65535][us][0], bonus, 1024); yG(&yCorr[yKMi[c] & 65535][us][1], bonus * 150 / 128, 1024);
  yG(&yCorr[yKN[c][1] & 65535][us][2], bonus * 186 / 128, 1024); yG(&yCorr[yKN[c][0] & 65535][us][3], bonus * 186 / 128, 1024);
  if (m > 0) { const int to = yTo(m), pt = board[to] * 81 + to;
    yG(&(ss - 2)->cc[pt], bonus * 130 / 128, 1024); yG(&(ss - 4)->cc[pt], bonus * 70 / 128, 1024); yG(&(ss - 6)->cc[pt], bonus * 35 / 128, 1024); }
}
static inline int yEval(void) { return (int)evaluate(); }
/* ---- the root's moves */
typedef struct { int move, score, prev, avg, msq, pvn; long long effort; int pv[Y_PLY + 2]; } YRM;
static YRM yRM[600]; static int yRI[600], yNR, yPrevPV[Y_PLY + 2], yPrevPVn;
static int yPv[Y_PLY + 4][Y_PLY + 4], yPvN[Y_PLY + 4];
static const short yRed[600] = {0,0,15,24,31,36,40,43,46,49,51,53,55,57,59,60,62,63,64,66,67,68,69,70,71,72,73,73,74,75,76,77,77,78,79,79,80,81,81,82,82,83,83,84,84,85,85,86,86,87,87,88,88,89,89,89,90,90,91,91,91,92,92,92,93,93,94,94,94,95,95,95,95,96,96,96,97,97,97,98,98,98,98,99,99,99,99,100,100,100,100,101,101,101,101,102,102,102,102,103,103,103,103,103,104,104,104,104,105,105,105,105,105,106,106,106,106,106,107,107,107,107,107,107,108,108,108,108,108,109,109,109,109,109,109,110,110,110,110,110,110,111,111,111,111,111,111,111,112,112,112,112,112,112,113,113,113,113,113,113,113,114,114,114,114,114,114,114,114,115,115,115,115,115,115,115,116,116,116,116,116,116,116,116,117,117,117,117,117,117,117,117,117,118,118,118,118,118,118,118,118,118,119,119,119,119,119,119,119,119,119,120,120,120,120,120,120,120,120,120,121,121,121,121,121,121,121,121,121,121,122,122,122,122,122,122,122,122,122,122,122,123,123,123,123,123,123,123,123,123,123,123,124,124,124,124,124,124,124,124,124,124,124,125,125,125,125,125,125,125,125,125,125,125,125,126,126,126,126,126,126,126,126,126,126,126,126,126,127,127,127,127,127,127,127,127,127,127,127,127,127,128,128,128,128,128,128,128,128,128,128,128,128,128,129,129,129,129,129,129,129,129,129,129,129,129,129,129,129,130,130,130,130,130,130,130,130,130,130,130,130,130,130,130,131,131,131,131,131,131,131,131,131,131,131,131,131,131,131,132,132,132,132,132,132,132,132,132,132,132,132,132,132,132,132,132,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,133,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,135,135,135,135,135,135,135,135,135,135,135,135,135,135,135,135,135,135,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,136,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,138,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,139,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,140,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,141,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,143,143,143,143,143,143,143,143,143,143,143,143,143,143};   /* int(2872 / 128 * ln(i)) */
static void yRootSort(void) {
  for (int i = 1; i < yNR; i++) { const int x = yRI[i]; const YRM *a = &yRM[x]; int j = i;
    while (j > 0) { const YRM *b = &yRM[yRI[j - 1]]; if (b->score != a->score ? b->score < a->score : b->prev < a->prev) { yRI[j] = yRI[j - 1]; j--; } else break; }
    yRI[j] = x; }
}
/* ---- the quiescence search */
static int yQ(int pvNode, int alpha, int beta, int ply) {
  YS *ss = YSS(ply); YTD td; int bestMove = 0, moveCount = 0, bestValue, futilityBase, unadj = YNONE, rv;
  TRL('Q', ply, 0, alpha, beta, 0);
  if (pvNode) yPvN[ply] = 0;
  ss->inCheck = inCheck(); histChk[hn - 1] = ss->inCheck ? 1 : 0;
  if (timeUp()) return 0;
  if (yRepValue(ply, &rv)) return rv;
  if (ply >= Y_PLY) return (side == yRootSide ? -1 : 1) + yDrawRand();
  yProbe(&td);
  ss->ttHit = td.hit;
  const int ttMove = td.hit ? td.move : 0, ttValue = td.hit ? yFromTT(td.value, ply) : YNONE, pvHit = td.hit && td.pv;
  if (!pvNode && td.depth >= 0 && yValid(ttValue) && (td.bound & (ttValue >= beta ? 2 : 1))) return ttValue;
  if (ss->inCheck) bestValue = futilityBase = -YI;
  else {
    const int cv = yCorrVal(ss);
    if (td.hit) {
      unadj = td.eval; if (!yValid(unadj)) unadj = yEval();
      ss->staticEval = bestValue = yCorrected(unadj, cv);
      if (yValid(ttValue) && !yDec(ttValue) && (td.bound & (ttValue > bestValue ? 2 : 1))) bestValue = ttValue;
    } else {
      if (useMate1) { const int mm = mate1(mateBuf[ply]); if (mm) { bestValue = YM - (ply + 1); yWrite(&td, yToTT(bestValue, ply), ss->ttPv, 3, 0, mm, unadj); return bestValue; } }
      unadj = yEval(); ss->staticEval = bestValue = yCorrected(unadj, cv);
    }
    if (bestValue >= beta) {
      bestValue = (441 * bestValue + 583 * beta) / 1024;
      if (!td.hit) yWrite(&td, YNONE, 0, 2, -2, 0, unadj);
      return bestValue;
    }
    if (bestValue > alpha) alpha = bestValue;
    futilityBase = ss->staticEval + 306;
  }
  const int prevSq = (ss - 1)->move > 0 ? yTo((ss - 1)->move) : -1;
  YMP mp; yPickInit(&mp, ttMove, 0, ply, 0, YNONE);
  int move;
  while ((move = yNext(&mp)) != 0) {
    const int givesCheck = givesCheckPre(move), to = yTo(move), capture = board[to] != 0;
    moveCount++;
    if (!yIsLoss(bestValue)) {
      if (!givesCheck && to != prevSq && !yIsLoss(futilityBase)) {
        if (moveCount > 2) continue;
        const int fv = futilityBase + VALUE[typeOf(board[to])];
        if (fv <= alpha) { if (fv > bestValue) bestValue = fv; continue; }
        if (!ySeeGe(move, alpha - futilityBase)) { const int t = alpha < futilityBase ? alpha : futilityBase; if (t > bestValue) bestValue = t; continue; }
      }
      if (!capture) continue;
      if (!ySeeGe(move, -74)) continue;
    }
    yDoMove(move, ply, capture);
    const int value = -yQ(pvNode, -beta, -alpha, ply + 1);
    undoMove();
    if (stopFlag) return 0;
    if (value > bestValue) {
      bestValue = value;
      if (value > alpha) {
        bestMove = move;
        if (pvNode) { yPv[ply][0] = move; for (int j = 0; j < yPvN[ply + 1]; j++) yPv[ply][j + 1] = yPv[ply + 1][j]; yPvN[ply] = yPvN[ply + 1] + 1; }
        if (value < beta) alpha = value; else break;
      }
    }
  }
  if (ss->inCheck && moveCount == 0) return -YM + ply;
  if (!yDec(bestValue) && bestValue > beta) bestValue = (462 * bestValue + 562 * beta) / 1024;
  yWrite(&td, yToTT(bestValue, ply), pvHit, bestValue >= beta ? 2 : 1, 0, bestMove, unadj);
  return bestValue;
}
/* ---- the search. nt: 0 a zero-window node, 1 a node of the main line, 2 the root */
static int ySearch(int nt, int alpha, int beta, int depth, int cutNode, int ply) {
  const int pvNode = nt != 0, rootNode = nt == 2, allNode = !(pvNode || cutNode);
  if (depth <= 0) return yQ(pvNode, alpha, beta, ply);
  YS *ss = YSS(ply); YTD td;
  TRL('S', ply, depth, alpha, beta, ss->excl != 0);
  ss->inCheck = inCheck(); histChk[hn - 1] = ss->inCheck ? 1 : 0;
  const int priorCapture = sp > 0 && stCap[sp - 1] != 0, us = side;
  int bestValue = -YI, bestMove = 0, value, eval, unadj = YNONE, improving, rv;
  ss->moveCount = 0;
  ss->followPV = rootNode || ((ss - 1)->followPV && ply - 1 < yPrevPVn && (ss - 1)->move == yPrevPV[ply - 1]);
  if (timeUp()) return 0;
  if (!rootNode) {
    if (yRepValue(ply, &rv)) return rv;
    if (ply >= Y_PLY) return (side == yRootSide ? -1 : 1) + yDrawRand();
    if (alpha < -YM + ply) alpha = -YM + ply;
    if (beta > YM - (ply + 1)) beta = YM - (ply + 1);
    if (alpha >= beta) return alpha;
  }
  const int prevMove = (ss - 1)->move, prevSq = prevMove > 0 ? yTo(prevMove) : -1, pk = yKP[hn - 1] & Y_PAWN_MASK;
  const int priorReduction = (ss - 1)->reduction;
  (ss - 1)->reduction = 0; ss->statScore = 0; (ss + 2)->cutoffCnt = 0; (ss + 1)->nmpFH = 0;
  const int cv = yCorrVal(ss), excl = ss->excl;
  yProbe(&td);
  ss->ttHit = td.hit;
  const int ttMove = rootNode ? yRM[yRI[0]].move : td.hit ? td.move : 0, ttValue = td.hit ? yFromTT(td.value, ply) : YNONE;
  ss->ttPv = excl ? ss->ttPv : pvNode || (td.hit && td.pv);
  const int ttCapture = ttMove && board[yTo(ttMove)] != 0;
  if (!rootNode && !td.hit && !excl && !ss->inCheck && useMate1) {
    const int mm = mate1(mateBuf[ply]);
    if (mm) { bestValue = YM - (ply + 1); yWrite(&td, yToTT(bestValue, ply), ss->ttPv, 3, depth + 6 < 245 ? depth + 6 : 245, mm, YNONE); return bestValue; }
  }
  if (ss->inCheck) ss->staticEval = eval = (ss - 2)->staticEval;
  else if (excl) unadj = eval = ss->staticEval;
  else if (td.hit) {
    unadj = td.eval; if (!yValid(unadj)) unadj = yEval();
    ss->staticEval = eval = yCorrected(unadj, cv);
    if (yValid(ttValue) && (td.bound & (ttValue > eval ? 2 : 1))) eval = ttValue;
  } else {
    unadj = yEval(); ss->staticEval = eval = yCorrected(unadj, cv);
    yWrite(&td, YNONE, ss->ttPv, 0, -2, 0, unadj);
  }
  improving = ss->staticEval > (ss - 2)->staticEval;
  const int opponentWorsening = ss->staticEval > -(ss - 1)->staticEval;
  if (priorReduction >= 3 && !opponentWorsening) depth++;
  if (priorReduction >= 2 && depth >= 2 && ss->staticEval + (ss - 1)->staticEval > 166) depth--;
  /* the table's value ends the node (zero-window nodes) */
  if (!pvNode && !excl && yValid(ttValue) && td.depth > depth - (ttValue <= beta)) {
    if ((td.bound & (ttValue >= beta ? 2 : 1)) && (cutNode == (ttValue >= beta) || depth > 4)) {
      if (ttMove && ttValue >= beta) {
        if (!ttCapture) yUpdQuiet(ss, ply, ttMove, 131 * depth);
        if (prevSq >= 0 && (ss - 1)->moveCount < 5 && !priorCapture) yUpdCont(ss - 1, board[prevSq] * 81 + prevSq, -2210);
      }
      EvMask ev_; if (ss->inCheck) evMask(&ev_);
      if (depth >= 7 && ttMove && !yDec(ttValue) && yLegal(ttMove, ss->inCheck, &ev_)) {
        YTD nx; doMove(ttMove); yProbe(&nx); undoMove();
        const int nv = nx.w->key == nx.key ? nx.w->value : YNONE;
        if (!yValid(nv)) return ttValue;
        if ((ttValue >= beta) == (-nv >= beta)) return ttValue;
      } else return ttValue;
    } else if (depth > 5) td.w->depth8 = (u8)(td.w->depth8 > 1 ? td.w->depth8 - 1 : 0);
  }
  if (!ss->inCheck) {
    if (prevMove > 0 && !(ss - 1)->inCheck && !priorCapture) {
      const int q8 = yClamp(-((ss - 1)->staticEval + ss->staticEval) * 256, -48384, 49664) + 15360;
      yG(&yMain[us ^ 1][prevMove & 32767], q8 * 2816 / 65536, 7183);
      if (!td.hit && typeOf(board[prevSq]) != FU && !((prevMove >> 14) & 1)) yG(&yPawn[pk][board[prevSq] * 81 + prevSq], q8 * 3328 / 65536, 8192);
    }
    if (allNode && eval < alpha - 342 * depth && !ySeekMate) return yQ(0, alpha, beta, ply);
    if (!ss->ttPv && depth < (ySeekMate ? 6 : 19) && eval >= beta && (!ttMove || ttCapture) && !yIsLoss(beta) && !yIsWin(eval)) {
      int mult = 45 + depth * 4 < 85 ? 45 + depth * 4 : 85; mult -= 20 * !td.hit;
      const int margin = mult * depth - (2789 * improving + 335 * opponentWorsening) * mult / 1024 + yAbs(cv) / 198435;
      if (eval - margin >= beta) return (661 * beta + 363 * eval) / 1024;
    }
    if (cutNode && ss->staticEval + 50 * ss->nmpFH >= beta - 13 * depth - 47 * improving + 365 && !excl && ply >= yNmpMinPly && beta >= -2000) {
      int x = (ss->staticEval - beta) / 256; if (x < 0) x = 0;
      int R = 7 + depth / 3 + x; R -= ySeekMate * R / 2;
      doNull(); ss->move = -1; ss->ch = yCont[0][0][0]; ss->cc = yCorrCont[0];
      { const int c = hn - 1; yKP[c] = yKP[c - 1]; yKMi[c] = yKMi[c - 1]; yKN[c][0] = yKN[c - 1][0]; yKN[c][1] = yKN[c - 1][1]; yKok[c] = 0; yRp[c] = 0; yRpN[c] = 0; yRpT[c] = YR_NONE; }
      const int nullValue = -ySearch(0, -beta, -beta + 1, depth - R, 0, ply + 1);
      undoNull();
      if (stopFlag) return 0;
      if (nullValue >= beta && !yIsWin(nullValue)) {
        if (yNmpMinPly || depth < 16) { ++ss->nmpFH; return nullValue; }
        yNmpMinPly = ply + 3 * (depth - R) / 4;
        const int v = ySearch(0, beta - 1, beta, depth - R, 0, ply);
        yNmpMinPly = 0;
        if (stopFlag) return 0;
        if (v >= beta) { ++ss->nmpFH; return nullValue; }
      }
    }
    improving |= ss->staticEval >= beta;
    if (!ss->followPV && !allNode && depth >= 6 && !ttMove) depth--;
    { const int pcb = beta + 241 - 64 * improving;   /* ProbCut: a capture that holds well above beta in a shallow search */
      if (depth >= 3 && !yDec(beta) && !(yValid(ttValue) && ttValue < pcb)) {
        YMP pp; yPickInit(&pp, ttMove, 0, ply, 1, pcb - ss->staticEval);
        const int pcd = depth - (improving ? 5 : 3); int move;
        while ((move = yNext(&pp)) != 0) {
          if (move == excl) continue;
          yDoMove(move, ply, 1);
          value = -yQ(0, -pcb, -pcb + 1, ply + 1);
          if (value >= pcb && pcd > 0) value = -ySearch(0, -pcb, -pcb + 1, pcd, !cutNode, ply + 1);
          undoMove();
          if (stopFlag) return 0;
          if (value >= pcb) { yWrite(&td, yToTT(value, ply), ss->ttPv, 2, pcd + 1, move, unadj); if (!yDec(value)) return value - (pcb - beta); }
        }
      } }
  }
  { const int pcb = beta + 428;
    if ((td.bound & 2) && td.depth >= depth - 4 && ttValue >= pcb && !yDec(beta) && yValid(ttValue) && !yDec(ttValue) && !ySeekMate) return pcb; }
  YMP mp; yPickInit(&mp, ttMove, depth, ply, excl ? 1 : 0, YNONE);
  const i16 *c0 = (ss - 1)->ch, *c1 = (ss - 2)->ch;
  int moveCount = 0, move, qs[32], nq = 0, cs[32], nc = 0;
  value = bestValue;
  while ((move = yNext(&mp)) != 0) {
    if (move == excl) continue;
    YRM *rm = 0;
    if (rootNode) { for (int i = 0; i < yNR; i++) if (yRM[i].move == move) { rm = &yRM[i]; break; } if (!rm) continue; }
    ss->moveCount = ++moveCount;
    const int to = yTo(move), capPiece = board[to], capture = capPiece != 0, movedPiece = yPcAfter(move), pt = movedPiece * 81 + to;
    const int givesCheck = givesCheckPre(move);
    int extension = 0, newDepth = depth - 1;
    int r = yRed[depth < 599 ? depth : 599] * yRed[moveCount < 599 ? moveCount : 599]; r = r + !improving * r * 197 / 512 + 948;
    if (pvNode) r -= 512;
    if (ss->ttPv) r += 929;
    if (!rootNode && !yIsLoss(bestValue)) {
      if (moveCount >= (3 + depth * depth) / (2 - improving)) ySkipQuiets(&mp);
      int lmrDepth = newDepth - r / 1024;
      if (capture || givesCheck) {
        const int captHist = yCap[movedPiece][to][typeOf(capPiece)];
        if (!givesCheck && lmrDepth < 8) { const int fv = ss->staticEval + 234 + 247 * lmrDepth + VALUE[typeOf(capPiece)] + 134 * captHist / 1024; if (fv <= alpha) continue; }
        const int margin = 177 * depth + captHist * 34 / 1024;
        if (alpha >= 0 && !ySeeGe(move, -margin)) continue;
      } else if (!ss->followPV || !pvNode) {
        int history = c0[pt] + c1[pt] + yPawn[pk][pt];
        if (history < -4136 * depth) continue;
        history += 69 * yMain[us][move & 32767] / 32;
        { const int d_ = depth < 16 ? depth : 16; lmrDepth += history / (3000 + 7 * (d_ - 8) * (d_ - 8)); }
        const int fv = ss->staticEval + 119 * lmrDepth + 90 * (ss->staticEval > alpha) + 164;
        if (!ss->inCheck && lmrDepth < 12 && fv <= alpha) { if (bestValue <= fv && !yDec(bestValue) && !yIsWin(fv)) bestValue = fv; continue; }
        if (lmrDepth < 0) lmrDepth = 0;
        if (!ySeeGe(move, -23 * lmrDepth * lmrDepth)) continue;
      }
    }
    /* is the table's move the only good one? the others at half depth against a bound a little below its value */
    if (!rootNode && move == ttMove && !excl && depth >= 6 + ss->ttPv && yValid(ttValue) && !yDec(ttValue) && (td.bound & 2) && td.depth >= depth - 3 && !ySeekMate) {
      int shuffling = 0;
      if (!capture && (move & 127) <= 80 && ply >= 20) {
        int pfn = 1; for (int k = 1; k <= 6; k++) if (hn - k < 0 || yIsNullPos(hn - k)) { pfn = 0; break; }
        const int m2 = (ss - 2)->move, m4 = (ss - 4)->move;
        if (pfn && m2 > 0 && m4 > 0 && (m2 & 127) <= 80 && (m4 & 127) <= 80) shuffling = (move & 127) == yTo(m2) && (m2 & 127) == yTo(m4);
      }
      if (!shuffling) {
        const int sBeta = ttValue - (59 + 66 * (ss->ttPv && !pvNode)) * depth / 63, sDepth = newDepth / 2;
        ss->excl = move; value = ySearch(0, sBeta - 1, sBeta, sDepth, cutNode, ply); ss->excl = 0;
        if (stopFlag) return 0;
        if (value < sBeta) {
          const int ca = yAbs(cv) / 198368;
          const int dM = -2 + 204 * pvNode - 152 * !ttCapture - ca - 1175 * yTTMoveHist / 114178 - (ply > rootDepth) * 38;
          const int tM = 70 + 279 * pvNode - 188 * !ttCapture + 81 * ss->ttPv - ca - (ply > rootDepth) * 43;
          extension = 1 + (value < sBeta - dM) + (value < sBeta - tM); depth++;
        } else if (value >= beta && !yDec(value)) {
          { i16 h = (i16)yTTMoveHist; yG(&h, -421 - 110 * depth, 8192); yTTMoveHist = h; }
          if (!ss->inCheck && value > ss->staticEval) yUpdCorr(ss, yClamp((value - ss->staticEval) * 664 / 1024, -256, 256));
          return value;
        } else if (ttValue >= beta || cutNode) extension = -3;
      }
    }
    const i32 nodes0 = nodes;
    yDoMove(move, ply, capture);
    newDepth += extension;
    if (ss->ttPv) r -= 3023 + pvNode * 1004 + (ttValue > alpha) * 885 + (td.depth >= depth) * (816 + cutNode * 940);
    r += 697; r -= moveCount * 65; r -= yAbs(cv) / 26310;
    if (cutNode) r += 4026 + 933 * !ttMove;
    if (ttCapture) r += 1079;
    if ((ss + 1)->cutoffCnt > 1) r += 264 + 1095 * ((ss + 1)->cutoffCnt > 2) + 1138 * allNode;
    else if (move == ttMove) r -= 2179;
    if (capture) ss->statScore = 873 * VALUE[typeOf(capPiece)] / 128 + yCap[movedPiece][to][typeOf(capPiece)];
    else ss->statScore = (2252 * yMain[us][move & 32767] + 1126 * c0[pt] + 1093 * c1[pt]) / 1024;
    r -= ss->statScore * 439 / 4096;
    if (!capture && !yDec(alpha)) r += 3 * yClamp(alpha - eval, -64, 96);
    if (allNode) r += r * 276 / (256 * depth + 268);
    if (ySeekMate && r > 0) r += (givesCheck ? -r : r) / 4;
    if (depth >= 2 && moveCount > 1) {
      const int lim = ply < 2 * rootDepth ? 2 : 0, e = -r / 1024;
      int d = newDepth + (e < lim ? e : lim); if (d < 1) d = 1; d += pvNode;
      ss->reduction = newDepth - d;
      value = -ySearch(0, -(alpha + 1), -alpha, d, 1, ply + 1);
      ss->reduction = 0;
      if (value > alpha && !stopFlag) {
        newDepth += (d < newDepth && value > bestValue + 53) - (value < bestValue + 8);
        if (newDepth > d) value = -ySearch(0, -(alpha + 1), -alpha, newDepth, !cutNode, ply + 1);
        yUpdCont(ss, pt, 1334);
      }
    } else if (!pvNode || moveCount > 1) {
      if (!ttMove) r += 1127;
      value = -ySearch(0, -(alpha + 1), -alpha, newDepth - (r > 5234) - (r > 5487 && newDepth > 2), !cutNode, ply + 1);
    }
    if (pvNode && (moveCount == 1 || value > alpha) && !stopFlag) {
      yPvN[ply + 1] = 0;
      if (move == ttMove && ((yValid(ttValue) && yDec(ttValue) && td.depth > 0) || td.depth > 1) && newDepth < 1) newDepth = 1;
      value = -ySearch(1, -beta, -alpha, newDepth, 0, ply + 1);
    }
    undoMove();
    if (stopFlag) return 0;
    if (rootNode) {
      /* (the running means of the move's values, weighted by the nodes this search took; in unsigned 64-bit arithmetic as
         theirs, so a negative sum is divided rounding down) */
      typedef unsigned long long U; const U N = (U)(nodes - nodes0); rm->effort += (long long)N;
      U ep = (U)rm->effort - N; if (ep < 1) ep = 1;
      U w = (32 * N * 2) / (N * 2 + 3 * ep); if (w < 12) w = 12; if (w > 24) w = 24;
      const U wm = w < 16 ? w : 16; const long long v2 = (long long)value * yAbs(value);
      rm->avg = rm->avg == -YI ? value : (int)(((U)(long long)value * w + (U)(long long)rm->avg * (32 - w)) / 32);
      rm->msq = rm->msq == -YI * YI ? value * yAbs(value) : (int)(((U)v2 * wm + (U)(long long)rm->msq * (32 - wm)) / 32);
      if (moveCount == 1 || value > alpha) { rm->score = value; rm->pv[0] = move; for (int j = 0; j < yPvN[1]; j++) rm->pv[j + 1] = yPv[1][j]; rm->pvn = yPvN[1] + 1; }
      else rm->score = -YI;
    }
    const int inc = value == bestValue && ply + 2 >= rootDepth && ((int)nodes & 14) == 0 && !yIsWin(yAbs(value) + 1);
    if (value + inc > bestValue) {
      bestValue = value;
      if (value + inc > alpha) {
        bestMove = move;
        if (pvNode && !rootNode) { yPv[ply][0] = move; for (int j = 0; j < yPvN[ply + 1]; j++) yPv[ply][j + 1] = yPv[ply + 1][j]; yPvN[ply] = yPvN[ply + 1] + 1; }
        if (value >= beta) { ss->cutoffCnt += (extension < 2) || pvNode; break; }
        if (depth > 3 && depth < 12 && !yDec(value)) depth -= 3;
        alpha = value;
      }
    }
    if (move != bestMove && moveCount <= 32) { if (capture) cs[nc++] = move; else qs[nq++] = move; }
  }
  if (bestValue >= beta && !yDec(bestValue) && !yDec(alpha)) bestValue = (bestValue * depth + beta) / (depth + 1);
  if (!moveCount) bestValue = excl ? alpha : -YM + ply;
  else if (bestMove) {
    int bonus = (133 * depth - 81 < 1487 ? 133 * depth - 81 : 1487) + 364 * (bestMove == ttMove) + (ss - 1)->statScore / 28;
    const int malus = 968 * depth - 235 < 2244 ? 968 * depth - 235 : 2244, n = nq + nc;
    bonus += bonus >= 0 ? bonus * n / 256 : -((-bonus * n + 255) / 256);
    const int bto = yTo(bestMove);
    if (!board[bto]) {
      yUpdQuiet(ss, ply, bestMove, bonus * 899 / 1024);
      int am = malus * 1159 / 1024;
      for (int k = 0; k < nq; k++) { am = am * 921 / 1024; yUpdQuiet(ss, ply, qs[k], -am); }
    } else yG(&yCap[yPcAfter(bestMove)][bto][typeOf(board[bto])], bonus * 1427 / 1024, 10692);
    if (prevSq >= 0 && (ss - 1)->moveCount == 1 + (ss - 1)->ttHit && !priorCapture) yUpdCont(ss - 1, board[prevSq] * 81 + prevSq, -malus * 713 / 1024);
    for (int k = 0; k < nc; k++) { const int t2 = yTo(cs[k]); yG(&yCap[yPcAfter(cs[k])][t2][typeOf(board[t2])], -malus * 1489 / 1024, 10692); }
    if (!pvNode) { i16 h = (i16)yTTMoveHist; yG(&h, bestMove == ttMove ? 918 : -747, 8192); yTTMoveHist = h; }
  } else if (!priorCapture && prevSq >= 0) {
    int bs = -241 - (ss - 1)->statScore / 98 + (59 * depth < 420 ? 59 * depth : 420) + 186 * ((ss - 1)->moveCount > 9)
           + 142 * (!ss->inCheck && bestValue <= ss->staticEval - 106) + 159 * (!(ss - 1)->inCheck && bestValue <= -(ss - 1)->staticEval - 68);
    if (bs < 0) bs = 0;
    const int sb = (150 * depth - 85 < 1337 ? 150 * depth - 85 : 1337) * bs, ppt = board[prevSq] * 81 + prevSq;
    yUpdCont(ss - 1, ppt, sb * 263 / 16384);
    yG(&yMain[us ^ 1][prevMove & 32767], sb * 215 / 32768, 7183);
    if (typeOf(board[prevSq]) != FU && !((prevMove >> 14) & 1)) yG(&yPawn[pk][ppt], sb * 324 / 8192, 8192);
  } else if (prevSq >= 0) yG(&yCap[board[prevSq]][prevSq][typeOf(stCap[sp - 1])], 892, 10692);
  if (bestValue <= alpha) ss->ttPv = ss->ttPv || (ss - 1)->ttPv;
  if (!excl) yWrite(&td, yToTT(bestValue, ply), ss->ttPv, bestValue >= beta ? 2 : pvNode && bestMove ? 3 : 1, moveCount != 0 ? depth : depth + 6 < 245 ? depth + 6 : 245, bestMove, unadj);
  if (!ss->inCheck && !(bestMove && board[yTo(bestMove)]) && (bestValue > ss->staticEval) == (bestMove != 0)) {
    const int bonus = yClamp((bestValue - ss->staticEval) * depth * (bestMove ? 12 : 18) / 128, -256, 256);
    yUpdCorr(ss, 1061 * bonus / 1024);
  }
  return bestValue;
}
/* ---- the root: one search = a new age of the table; the iterations and their windows */
static int yFHR;   /* after a fail high the next iterations start shallower, easing off */
static void yNewSearch(void) {
  if (!yInit) yHistClear();
  yGen = (yGen + 1) & 31;
  memset(ysBuf, 0, sizeof ysBuf);
  for (int i = 0; i < 7; i++) { ysBuf[i].ch = yCont[0][0][0]; ysBuf[i].cc = yCorrCont[0]; ysBuf[i].staticEval = YNONE; }
  for (int i = 7; i < Y_PLY + 16; i++) { ysBuf[i].ch = yCont[0][0][0]; ysBuf[i].cc = yCorrCont[0]; }
  for (int p = 0; p < 5; p++) for (int i = 0; i < 32768; i++) yLow[p][i] = 102;
  for (int c = 0; c < 2; c++) for (int i = 0; i < 32768; i++) yMain[c][i] = (i16)(yMain[c][i] * 729 / 1024);
  yNR = nRoot;
  for (int i = 0; i < yNR; i++) { YRM *r = &yRM[i]; r->move = rootM[i]; r->score = r->prev = r->avg = -YI; r->msq = -YI * YI; r->effort = 0; r->pv[0] = rootM[i]; r->pvn = 1; yRI[i] = i; }
  if (yCanon) for (int i = 1; i < yNR; i++) { const int x = yRI[i], r = yRaw(yRM[x].move); int j = i; while (j > 0 && yRaw(yRM[yRI[j - 1]].move) > r) { yRI[j] = yRI[j - 1]; j--; } yRI[j] = x; }
  yFHR = 0; yNmpMinPly = 0; ySeekMate = 0; yRootSide = side; yPinOk = 0;
  /* the positions of the game before the root: repetition by the whole key only */
  { const int c = hn - 1; const int lo = c - 40 < 0 ? 0 : c - 40;
    for (int e = lo; e <= c; e++) { yKok[e] = 0; yRp[e] = 0; yRpN[e] = 0; yRpT[e] = YR_NONE;
      for (int i = 4; i <= 16 && e - i >= 0; i += 2) if (histL[e - i] == histL[e] && histH[e - i] == histH[e] && !yIsNullPos(e)) { yRpN[e] = (u8)(yRpN[e - i] + 1); yRp[e] = (signed char)(yRpN[e] >= 3 ? -i : i); yRpT[e] = YR_DRAW; break; } }
    yKeys(); }
}
/* one iteration (their rootDepth = depth); returns the value, the root's moves in order in rootM / rootS, the line in pvTable */
static double yIterate(int depth) {
  for (int i = 0; i < yNR; i++) yRM[i].prev = yRM[i].score;
  { const YRM *b = &yRM[yRI[0]]; yPrevPVn = b->pvn; for (int j = 0; j < b->pvn; j++) yPrevPV[j] = b->pv[j]; }
  const YRM *b0 = &yRM[yRI[0]];
  int delta = 5 + yAbs(b0->msq) / 10193, avg = b0->avg;
  int alpha = avg - delta > -YI ? avg - delta : -YI, beta = avg + delta < YI ? avg + delta : YI, best = 0, fhc = 0;
  ySeekMate = b0->prev != -YI && yAbs(b0->prev) >= 750 + 220000 / (depth * depth);
  yFHR = yFHR > 2 ? yFHR - 2 : 0;
  for (;;) {
    int ad = depth - fhc - yFHR; if (ad < 1) ad = 1;
    best = ySearch(2, alpha, beta, ad, 0, 0);
    yRootSort();
    if (stopFlag) break;
    if (best <= alpha) { beta = alpha; alpha = best - delta > -YI ? best - delta : -YI; fhc = 0; }
    else if (best >= beta) { alpha = beta - delta > alpha ? beta - delta : alpha; beta = best + delta < YI ? best + delta : YI; fhc++; }
    else break;
    delta += 47 * delta / 128;
  }
  if (fhc > 0) yFHR = (fhc + 1) / 2 + 2;
  for (int i = 0; i < yNR; i++) { rootM[i] = yRM[yRI[i]].move; rootS[i] = yRM[yRI[i]].score; }
  { const YRM *b = &yRM[yRI[0]]; int n = b->pvn < MAXPLY - 1 ? b->pvn : MAXPLY - 1; for (int j = 0; j < n; j++) pvTable[j] = b->pv[j]; pvLen[0] = n; best = stopFlag ? best : b->score; }
  /* (our mate values count from 30000) */
  return best >= Y_WIN ? MATE - (YM - best) : best <= -Y_WIN ? -MATE + (YM + best) : best;
}
