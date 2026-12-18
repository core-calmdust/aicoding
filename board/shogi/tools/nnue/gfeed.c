/* gfeed: PackedSfenValue records -> the arrays gtrain.py trains on (a shared library, called through ctypes).
   cc -O3 -shared -fPIC -o libgfeed.so gfeed.c -lpthread        (macOS: -o libgfeed.dylib)
   gfeed_fill(d, n, fu, ft, score, res, ply, bk, threads): for each of the n records
     fu[40], ft[40]  the features (0..2533) of the side to move and of the other side, padded with 2534
     score           the record's score (side to move), result -1 / 0 / 1, ply, bk = engine.c's output bucket (pieces in hand)
   gfeed_bucket(1) first: bk = the 16 buckets by both kings' ranks instead (engine.c -DNUE_PKING, nuePKingBucket)
   A record that does not decode gets all-padding features and result -2 (the trainer gives it no weight).
   Returns the number of good records. */
#include <pthread.h>
#include "psv.h"
#define PAD 2534
#define NF 40
static int bmode = 0;
void gfeed_bucket(int m) { bmode = m; }
/* (2026-12-18) the bucket by both kings' ranks (the article of doc 1.02: 16 buckets, 4 x 4): v = the king's rank counted from
   its own side (1 = its own back rank), cut at 2 / 3 / 7 -> 0..3; the side to move's king x 4 + the other king */
static int kgroup(const Pos *p, int c) {
  for (int s = 0; s < 81; s++) if (p->board[s] == 8 + 16 * c) { const int row = s / 9, v = c ? row + 1 : 9 - row; return (v >= 2) + (v >= 3) + (v >= 7); }
  return 0;
}
typedef struct { const PSV *d; long a, b; uint16_t *fu, *ft; int16_t *score; int8_t *res; uint16_t *ply; uint8_t *bk; long good; } Job;
static void *job(void *arg) {
  Job *j = arg; long good = 0;
  for (long i = j->a; i < j->b; i++) {
    const PSV *r = &j->d[i]; Pos p; uint16_t b[64]; uint16_t *fu = j->fu + i * NF, *ft = j->ft + i * NF;
    for (int k = 0; k < NF; k++) fu[k] = ft[k] = PAD;
    j->score[i] = r->score; j->ply[i] = r->ply; j->bk[i] = 0;
    if (psv_decode(r, &p)) { j->res[i] = -2; continue; }
    int n = pos_features(&p, p.side, b); if (n > NF) { j->res[i] = -2; continue; }
    for (int k = 0; k < n; k++) fu[k] = b[k];
    n = pos_features(&p, p.side ^ 1, b); for (int k = 0; k < n && k < NF; k++) ft[k] = b[k];
    int t = 0; for (int k = 1; k < 8; k++) t += p.hand[k] + p.hand[8 + k];
    j->bk[i] = t < 1 ? 0 : t < 3 ? 1 : t < 5 ? 2 : t < 7 ? 3 : t < 9 ? 4 : t < 12 ? 5 : t < 16 ? 6 : 7;
    if (bmode == 1) j->bk[i] = kgroup(&p, p.side) * 4 + kgroup(&p, p.side ^ 1);
    j->res[i] = r->result > 0 ? 1 : r->result < 0 ? -1 : 0; good++;
  }
  j->good = good; return 0;
}
long gfeed_fill(const PSV *d, long n, uint16_t *fu, uint16_t *ft, int16_t *score, int8_t *res, uint16_t *ply, uint8_t *bk, int threads) {
  if (threads < 1) threads = 1; if (threads > 64) threads = 64;
  pthread_t th[64]; Job jb[64]; long good = 0;
  for (int t = 0; t < threads; t++) {
    jb[t] = (Job){ d, n * t / threads, n * (t + 1) / threads, fu, ft, score, res, ply, bk, 0 };
    pthread_create(&th[t], 0, job, &jb[t]);
  }
  for (int t = 0; t < threads; t++) { pthread_join(th[t], 0); good += jb[t].good; }
  return good;
}

/* (2026-12-18, doc 1.03) gfeed_threat(d, n, mode, tu, tt, res, threads): the threat features (../../nnue-threat.h, mode THR_FULL or
   THR_COMPACT) of the side to move (tu) and of the other side (tt), THR_MAX a record, sorted, padded with the number of rows;
   a record with more than THR_MAX gets result -2 (no weight). Returns the largest count. */
#include "../../nnue-threat.h"
typedef struct { const PSV *d; long a, b; int mode; uint32_t *tu, *tt; int8_t *res; int mx; } TJob;
static void *tjob(void *arg) {
  TJob *j = arg; const uint32_t pad = j->mode == THR_COMPACT ? THR_ROWS_COMPACT : THR_ROWS_FULL;
  for (long i = j->a; i < j->b; i++) {
    uint32_t *u = j->tu + i * THR_MAX, *t = j->tt + i * THR_MAX; Pos p;
    for (int k = 0; k < THR_MAX; k++) u[k] = t[k] = pad;
    if (psv_decode(&j->d[i], &p)) continue;
    const int a = thr_list(p.board, p.side, j->mode, u, THR_MAX), b = thr_list(p.board, p.side ^ 1, j->mode, t, THR_MAX);
    if (a > THR_MAX || b > THR_MAX) { j->res[i] = -2; for (int k = 0; k < THR_MAX; k++) u[k] = t[k] = pad; continue; }
    if (a > j->mx) j->mx = a; if (b > j->mx) j->mx = b;
  }
  return 0;
}
int gfeed_threat(const PSV *d, long n, int mode, uint32_t *tu, uint32_t *tt, int8_t *res, int threads) {
  if (threads < 1) threads = 1; if (threads > 64) threads = 64;
  thr_init(); pthread_t th[64]; TJob jb[64]; int mx = 0;
  for (int t = 0; t < threads; t++) { jb[t] = (TJob){ d, n * t / threads, n * (t + 1) / threads, mode, tu, tt, res, 0 }; pthread_create(&th[t], 0, tjob, &jb[t]); }
  for (int t = 0; t < threads; t++) { pthread_join(th[t], 0); if (jb[t].mx > mx) mx = jb[t].mx; }
  return mx;
}
