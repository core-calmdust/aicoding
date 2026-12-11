// Agon — the search in WebAssembly (tools/build-core.sh → core-wasm.js). The same algorithm, move order, table, repetition
// rule, quiescence and counters as search() / qsearch() / orderMoves() / evaluate() / terminal() in engine.js: the one-thread
// results are identical (tools/check_wasm.js). With the shared table of the multi-threaded search the page's table
// (shared/mttt.js) is used through imports. Memory shared with JS: the geometry and keys (setup), the position, RH (the line).
typedef signed char i8; typedef unsigned int u32; typedef unsigned char u8; typedef unsigned long long u64;
// -DMT (core_mt.wasm, 2026-11-11): the threads of the page's pool on one shared memory — each thread's search state thread-local,
// one lockless table, Praline's Young Brothers Wait (shared/praline/) at the nodes and the root (claude/agon-spec.md)
#ifdef MT
#define TLS _Thread_local
#else
#define TLS
#endif
#define WIN 30000
#define N 91
#define RES 91
#define PASS (92 * 92)
#define CENTER_ IDXC
#define MAXPLY 160
#define MAXMV 256
#ifndef MT
__attribute__((import_module("env"), import_name("poll"))) int js_poll(void);
__attribute__((import_module("env"), import_name("shget"))) int js_shget(u32 h1, u32 h2);
__attribute__((import_module("env"), import_name("shput"))) void js_shput(u32 h1, u32 h2, int d, int v, int f, int m, int rs);
#endif
#ifdef NATIVE
double now(void);
#define EXPORT(n)
#else
__attribute__((import_module("env"), import_name("now"))) double now(void);
#define EXPORT(n) __attribute__((export_name(#n)))
void *memcpy(void *d, const void *s, unsigned long n) { char *a = d; const char *b = s; while (n--) *a++ = *b++; return d; }
void *memset(void *d, int c, unsigned long n) { char *a = d; while (n--) *a++ = (char)c; return d; }
#endif
// filled by the page (setup): NB[91][6], RING[91], OUTERL[30], INNERL[6], CENTER; keys Z1[5][91] Z2[5][91] ZC1 ZC2 [91] ZR1 ZR2 [16] ZS1 ZS2
int GEO[N * 6 + N + 30 + 6 + 1];
u32 ZT[5 * N * 2 + N * 2 + 32 + 2];
i8 SQ[N], CAP[N];
int IO[32];   // in: [8] side [9] ply [10] h1 [11] h2 [12] free [13] rhN [14] res1 [15] res2 [16] rootSide [17] cap (rule); out (shget): [0] d [1] f [2] v [3] m [4] rs
TLS u32 RH1[4096], RH2[4096];
static TLS int rhN = 0;
static int rootSide = 0, RCAP = 300;   // (the job's: the lead sets them)
static int NB[N][6], RING[N], OUTERL[30], INNERL[6], IDXC;
#define Z1(k, i) ZT[(k) * N + (i)]
#define Z2(k, i) ZT[5 * N + (k) * N + (i)]
#define ZC1(i) ZT[10 * N + (i)]
#define ZC2(i) ZT[11 * N + (i)]
#define ZR1(i) ZT[12 * N + (i)]
#define ZR2(i) ZT[12 * N + 16 + (i)]
#define ZS1 ZT[12 * N + 32]
#define ZS2 ZT[12 * N + 33]
__attribute__((export_name("setup"))) void setup(void) {
  int k = 0;
  for (int i = 0; i < N; i++) for (int d = 0; d < 6; d++) NB[i][d] = GEO[k++];
  for (int i = 0; i < N; i++) RING[i] = GEO[k++];
  for (int i = 0; i < 30; i++) OUTERL[i] = GEO[k++];
  for (int i = 0; i < 6; i++) INNERL[i] = GEO[k++];
  IDXC = GEO[k++];
}
static TLS double nodes = 0, nodeLimit = 1e300;
static TLS int stopF = 0, useSH = 0;
static TLS int killers[MAXPLY];
__attribute__((export_name("kclear"))) void kclear(void) { for (int i = 0; i < MAXPLY; i++) killers[i] = 0; }
__attribute__((export_name("killer"))) int killer(int ply) { return ply >= 0 && ply < MAXPLY ? killers[ply] : 0; }
__attribute__((export_name("setn"))) void setn(double n, double lim, int sh) { nodes = n; nodeLimit = lim; stopF = 0; useSH = sh; }
__attribute__((export_name("getn"))) double getn(void) { return nodes; }
__attribute__((export_name("stopped"))) int stopped(void) { return stopF; }
#ifndef MT
#define TSZ (1 << 21)
typedef struct { u32 k, h2; int gen; short v; signed char d, f; int m, rs; } TE;
#ifdef NATIVE_TTSWAP
static TE *T;   // (the native match tools/nnue/nn.c: each player its own table)
#else
static TE T[TSZ];
#endif
static int gen = 1, tsize = 0;
__attribute__((export_name("ttclear"))) void ttclear(void) { gen++; tsize = 0; }
static TE *tfind(u32 k) { u32 i = (k * 2654435761u) & (TSZ - 1); for (;;) { TE *e = &T[i]; if (e->gen != gen) return 0; if (e->k == k) return e; i = (i + 1) & (TSZ - 1); } }
static void tset(u32 k, u32 h2, int d, int v, int f, int m, int rs) {
  if (tsize > 600000) ttclear();
  TE *e = tfind(k);
  if (!e) { u32 i = (k * 2654435761u) & (TSZ - 1); while (T[i].gen == gen) i = (i + 1) & (TSZ - 1); e = &T[i]; e->gen = gen; e->k = k; tsize++; }
  e->h2 = h2; e->d = (signed char)d; e->v = (short)v; e->f = (signed char)f; e->m = m; e->rs = rs;
}
__attribute__((export_name("ttprobe"))) int ttprobe(u32 h1, u32 h2) { TE *e = tfind(h1); if (!e || e->h2 != h2) return 0; IO[0] = e->d; IO[1] = e->f; IO[2] = e->v; IO[3] = e->m; IO[4] = e->rs; return 1; }
static int tlook(u32 h1, u32 h2, int *d, int *f, int *v, int *m, int *rs) { TE *e = tfind(h1); if (!e || e->h2 != h2) return 0; *d = e->d; *f = e->f; *v = e->v; *m = e->m; *rs = e->rs; return 1; }
#else
// (MT) the same Map semantics on one shared table without locks: slot = { kw = h1 | h2 << 32 (0 empty: taken by a CAS), a = depth 8 |
// flag 2 | value 16 | move 14 | root side 1 | h2's low 22 | 1 << 63 }; one thread clears it past 600,000 entries as before, several never mid-search
#define TT_BITS 21
typedef struct { u64 kw, a; } TTS;
static TTS TTB[1 << TT_BITS];
static volatile int ttCount; static int abExact = 1;
EXPORT(ttclear) void ttclear(void) { for (unsigned i = 0; i < (1u << TT_BITS); i++) { TTB[i].kw = 0; TTB[i].a = 0; } ttCount = 0; }
// (2026-11-18) several threads: Praline's bucket table (praline_tt.h, 4 entries of { key ^ a ^ c, a, c = the search's generation }) in
// the same memory, kept from search to search (the Map's table was cleared past half before a search: the threads' work of the move
// before and PRO's 先読み were lost) — the deeper / newer entries stay. One thread (abExact): the Map semantics as before.
static int ttGen;
#define PL_TT_BITS (TT_BITS - 3)
#define PL_TT_WAYS 4
#define PL_TT_WORDS 3
#define PL_TT_IN TTB
#define PL_TT_USED(w, c) ((w) >> 63)
#define PL_TT_SCORE(w, c) (!((w) >> 63) ? -1000 : (int)(signed char)((w) & 255) - ((c) != (u64)ttGen ? 8 : 0))
#include "../../shared/praline/praline_tt.h"
static int tlook(u32 h1, u32 h2, int *d, int *f, int *v, int *m, int *rs) {
  if (!abExact) { u64 a, c; if (!plttFind((u64)h1 | (u64)h2 << 32, h1, &a, &c)) return 0;
    if (!(a >> 63) || ((a >> 41) & 0x3FFFFF) != (h2 & 0x3FFFFF)) return 0;
    *d = (int)(signed char)(a & 255); *f = (int)((a >> 8) & 3); *v = (int)(short)(unsigned short)((a >> 10) & 0xFFFF); *m = (int)((a >> 26) & 0x3FFF); *rs = (int)((a >> 40) & 1);
    return 1;
  }
  const u64 want = (u64)h1 | (u64)h2 << 32; const unsigned M = (1u << TT_BITS) - 1;
  for (unsigned i = (h1 * 2654435761u) & M, k = 0; k <= M; i = (i + 1) & M, k++) {
    u64 kw = __atomic_load_n(&TTB[i].kw, __ATOMIC_ACQUIRE);
    if (!kw) return 0;
    if ((u32)kw != h1) continue;
    if (kw != want) return 0;
    u64 a = __atomic_load_n(&TTB[i].a, __ATOMIC_ACQUIRE);
    if (!(a >> 63) || ((a >> 41) & 0x3FFFFF) != (h2 & 0x3FFFFF)) return 0;
    *d = (int)(signed char)(a & 255); *f = (int)((a >> 8) & 3); *v = (int)(short)(unsigned short)((a >> 10) & 0xFFFF); *m = (int)((a >> 26) & 0x3FFF); *rs = (int)((a >> 40) & 1);
    return 1;
  }
  return 0;
}
static void tset(u32 h1, u32 h2, int d, int v, int f, int m, int rs) {
  if (abExact && ttCount > 600000) ttclear();
  const u64 want = (u64)h1 | (u64)h2 << 32; const unsigned M = (1u << TT_BITS) - 1;
  const u64 a = (u64)(u8)(signed char)d | (u64)(f & 3) << 8 | (u64)(unsigned short)(short)v << 10 | (u64)(m & 0x3FFF) << 26 | (u64)(rs & 1) << 40 | (u64)(h2 & 0x3FFFFF) << 41 | 1ull << 63;
  if (!abExact) { int hit; u64 ow, oc; u64 *e = plttSlot((u64)h1 | (u64)h2 << 32, h1, &hit, &ow, &oc); plttWrite(e, (u64)h1 | (u64)h2 << 32, a, (u64)ttGen); return; }
  for (unsigned i = (h1 * 2654435761u) & M, k = 0; k <= M && (abExact || k < 256); i = (i + 1) & M, k++) {
    u64 kw = __atomic_load_n(&TTB[i].kw, __ATOMIC_ACQUIRE);
    if (!kw) {
      if (!abExact && ttCount > (int)(M / 4 * 3)) return;
      if (!__atomic_compare_exchange_n(&TTB[i].kw, &kw, want, 0, __ATOMIC_ACQ_REL, __ATOMIC_ACQUIRE)) { i = (i - 1) & M; k--; continue; }
      __atomic_fetch_add(&ttCount, 1, __ATOMIC_RELAXED); __atomic_store_n(&TTB[i].a, a, __ATOMIC_RELEASE); return;
    }
    if ((u32)kw != h1) continue;
    if (kw != want) __atomic_store_n(&TTB[i].kw, want, __ATOMIC_RELEASE);
    __atomic_store_n(&TTB[i].a, a, __ATOMIC_RELEASE); return;
  }
}
EXPORT(ttprobe) int ttprobe(u32 h1, u32 h2) { return tlook(h1, h2, IO, IO + 1, IO + 2, IO + 3, IO + 4); }
#endif
// ---- positions
typedef struct { i8 sq[N], cap[N]; int res[3], side, ply, fr; u32 h1, h2; } P;
static inline int own(int x) { return x ? (x <= 2 ? 1 : 2) : 0; }
static inline int isQ(int x) { return x == 2 || x == 4; }
static inline int trapped(const P *p, int t, int pl) {
  int o = 3 - pl;
  for (int d = 0; d < 3; d++) { int a = NB[t][d], b = NB[t][d + 3]; if (a >= 0 && b >= 0 && own(p->sq[a]) == o && own(p->sq[b]) == o) return 1; }
  return 0;
}
// (2026-11-13, speed) the two sides' pieces (at most 7 each) in the order of the cells: one scan of the board per node, used by
// the move generator, the evaluation and the phase test instead of a scan each — the same moves in the same order
typedef struct { int L[3][16], n[3]; } PLs;
static inline void collect(const P *p, PLs *pl) {
  pl->n[1] = pl->n[2] = 0;
  for (int i = 0; i < N; i++) { const int x = p->sq[i]; if (x) { const int w = x <= 2 ? 1 : 2; if (pl->n[w] < 16) pl->L[w][pl->n[w]++] = i; } }
}
static int pendingPL(const P *p, int pl, int *out, const PLs *ps) {   // queen first, then guards in index order
  int n = 0, q = -1;
  for (int k = 0; k < ps->n[pl]; k++) { const int i = ps->L[pl][k]; if (p->cap[i]) { if (isQ(p->sq[i])) q = i; else out[n++] = i; } }
  if (q >= 0) { for (int j = n; j > 0; j--) out[j] = out[j - 1]; out[0] = q; n++; }
  return n;
}
static int genMovesPL(const P *p, int *out, const PLs *ps) {
  int pl = p->side + 1, n = 0;
  if (p->res[pl] > 0) {
    for (int t = 0; t < N; t++) if (!p->sq[t] && t != IDXC && !trapped(p, t, pl)) out[n++] = RES + 92 * t;
    if (!n) for (int t = 0; t < N; t++) if (!p->sq[t] && t != IDXC) out[n++] = RES + 92 * t;
    return n;
  }
  int pd[16], np = pendingPL(p, pl, pd, ps);
  if (np) {
    int qd = isQ(p->sq[pd[0]]), nl = qd ? 1 : np;
    for (int li = 0; li < nl; li++) {
      int f = pd[li], any = 0;
      if (!qd) { for (int j = 0; j < 30; j++) { int t = OUTERL[j]; if (!p->sq[t] && t != IDXC && !trapped(p, t, pl)) { out[n++] = f + 92 * t; any = 1; } } }
      else { for (int t = 0; t < N; t++) if (!p->sq[t] && t != IDXC && !trapped(p, t, pl)) { out[n++] = f + 92 * t; any = 1; } }
      if (!any) {
        if (!qd) { for (int j = 0; j < 30; j++) { int t = OUTERL[j]; if (!p->sq[t]) out[n++] = f + 92 * t; } }
        else for (int t = 0; t < N; t++) if (!p->sq[t] && t != IDXC) out[n++] = f + 92 * t;
      }
    }
    if (!n) out[n++] = PASS;
    return n;
  }
  for (int k = 0; k < ps->n[pl]; k++) {
    const int f = ps->L[pl][k], x = p->sq[f];
    int rf = RING[f], q = isQ(x);
    for (int d = 0; d < 6; d++) {
      int t = NB[f][d];
      if (t < 0 || p->sq[t] || RING[t] > rf || (t == IDXC && !q)) continue;
      if (trapped(p, t, pl)) continue;
      out[n++] = f + 92 * t;
    }
  }
  if (!n) out[n++] = PASS;
  return n;
}
static int genMoves(const P *p, int *out) { PLs ps; collect(p, &ps); return genMovesPL(p, out, &ps); }
static int capsOf(const P *p, int m, int *out) {
  if (m == PASS) return 0;
  int f = m % 92, t = m / 92;
  if (f == RES || p->cap[f]) return 0;
  int pl = own(p->sq[f]), o = 3 - pl, n = 0;
  for (int d = 0; d < 6; d++) { int a = NB[t][d]; if (a < 0 || own(p->sq[a]) != o || p->cap[a]) continue; int b = NB[a][d]; if (b >= 0 && b != f && own(p->sq[b]) == pl) out[n++] = a; }
  return n;
}
static void play(P *q, const P *p, int m) {
  *q = *p;
  int pl = q->side + 1;
  if (m != PASS) {
    int f = m % 92, t = m / 92;
    if (f == RES) {
      int x = pl == 1 ? 1 : 3; q->sq[t] = (i8)x; q->h1 ^= Z1(x, t); q->h2 ^= Z2(x, t);
      int k = pl == 1 ? 0 : 8; q->h1 ^= ZR1(k + q->res[pl]) ^ ZR1(k + q->res[pl] - 1); q->h2 ^= ZR2(k + q->res[pl]) ^ ZR2(k + q->res[pl] - 1);
      q->res[pl]--;
    } else {
      int x = q->sq[f], wasCap = q->cap[f], cs[6], nc = wasCap ? 0 : capsOf(q, m, cs);
      q->sq[f] = 0; q->sq[t] = (i8)x; q->h1 ^= Z1(x, f) ^ Z1(x, t); q->h2 ^= Z2(x, f) ^ Z2(x, t);
      if (wasCap) { q->cap[f] = 0; q->h1 ^= ZC1(f); q->h2 ^= ZC2(f); }
      else for (int j = 0; j < nc; j++) { int a = cs[j]; q->cap[a] = 1; q->h1 ^= ZC1(a); q->h2 ^= ZC2(a); }
    }
  }
  q->side ^= 1; q->ply++; q->h1 ^= ZS1; q->h2 ^= ZS2;
}
static int ringCount(const P *p, int pl) { int g = pl == 1 ? 1 : 3, n = 0; for (int j = 0; j < 6; j++) { int i = INNERL[j]; if (p->sq[i] == g && !p->cap[i]) n++; } return n; }
static int onThrone(const P *p, int pl) { return p->sq[IDXC] == (pl == 1 ? 2 : 4) && !p->cap[IDXC]; }
static int drawV(const P *p) { return p->side == rootSide ? -30 : 30; }
#define NOTOVER 99999
static int terminal(const P *p, int ply) {
  int mover = p->side ? 1 : 2, me = p->side + 1;
  for (int k = 0; k < 2; k++) {
    int pl = k ? 3 - mover : mover;
    if (ringCount(p, pl) == 6) { int w = onThrone(p, pl) ? pl : 3 - pl; return w == me ? WIN - ply : -(WIN - ply); }
  }
  if (p->fr) return NOTOVER;
  if (p->ply >= RCAP) return drawV(p);
  return NOTOVER;
}
// (2026-11-13, speed: the evaluation scans the board once for the two sides' pieces (at most 7 each) and its parts walk those
// lists instead of the 91 cells — the same values. claude/agon-spec.md「高速化」)
static int sideScore(const P *p, int pl, const int *own_, int nOwn) {
  int o = 3 - pl, G = pl == 1 ? 1 : 3, QK = G + 1, v = 0, ringG = 0;
  for (int k = 0; k < nOwn; k++) {
    const int i = own_[k], x = p->sq[i];
    if (x == QK) { v -= p->cap[i] ? 80 + RING[i] * 20 : RING[i] * 110; if (i == IDXC && !p->cap[i]) v += 260; }
    else { if (p->cap[i]) v -= 120 + 4 * 100; else { v -= (RING[i] - 1) * 100; if (RING[i] == 1) ringG++; } }
  }
  v -= p->res[pl] * 380;
  v += ringG * 40;
  for (int j = 0; j < 6; j++) { int i = INNERL[j]; if (own(p->sq[i]) == o && !p->cap[i]) v -= 180; }
  if (own(p->sq[IDXC]) == o && !p->cap[IDXC]) v -= 330;
  if (ringG >= 5 && !onThrone(p, pl)) v -= 120;
  return v;
}
// the number of pl's pieces that the other side (o) could capture with one move: a piece a of pl (not captured) with an o
// piece b right behind it in a direction e and, on the other side of a, an empty cell t that an o piece f (not captured,
// next to t, not from a lower ring, the centre only for the queen) may step onto without being trapped there.
// (2026-11-13: counted from the victims' side — the same number as the loop over o's moves, a fraction of the work.)
static int hangN(const P *p, int pl, const int *own_, int nOwn, int lim) {   // own_: the cells of pl's pieces; stops at lim
  const int o = 3 - pl; int n = 0;
  for (int k = 0; k < nOwn; k++) {
    const int a = own_[k];
    if (p->cap[a]) continue;
    for (int e = 0; e < 6; e++) {
      const int b = NB[a][e]; if (b < 0 || own(p->sq[b]) != o) continue;
      const int t = NB[a][e < 3 ? e + 3 : e - 3]; if (t < 0 || p->sq[t]) continue;
      if (trapped(p, t, o)) continue;
      int ok = 0; const int rt = RING[t];
      for (int d = 0; d < 6 && !ok; d++) {
        const int f = NB[t][d]; if (f < 0 || f == b) continue;
        const int x = p->sq[f];
        if (own(x) != o || p->cap[f] || rt > RING[f] || (t == IDXC && !isQ(x))) continue;
        ok = 1;
      }
      if (ok) { n++; break; }
    }
    if (n >= lim) break;
  }
  return n;
}
// ---- the learned evaluation (2026-11-20, agon/MODEL_CARD.md「学習した評価」, agon/tools/nnue/): a small net that adds a
// correction to the evaluation above, from the side to move's view. Inputs (NNF = 740, one-hot): each piece by kind (own guard,
// own queen, the other's guard, queen) × captured or not × its cell (Black's view: cell 90 − i, the board turned round), and each
// side's reserve (1..6). One hidden layer of NNH (≤ 64) clipped ReLUs; out = 100 × (b2 + Σ w2 · h). The file (agon/net.js, base64)
// keeps half floats: the same floats native and in wasm, summed in the same order → the same values (tools/nnue/check_net.js).
// A net whose w2 is zero gives the evaluation above exactly. Off (nn_use 0) the search is the one before, node for node.
#define NNF 740
#ifdef __wasm_simd128__
#include <wasm_simd128.h>
#endif
#define NNHMAX 64
static float NW1[NNF * NNHMAX], NB1[NNHMAX], NW2[NNHMAX], NB2;
static int NNH = 0, NNOK = 0, NNVER = 0, NNON = 0;
static unsigned char NNBUF[16 + 2 * (NNF * NNHMAX + 2 * NNHMAX + 1)];
EXPORT(nn_buf) unsigned char *nn_buf(void) { return NNBUF; }
static float h2f(unsigned h) {
  unsigned s = (h & 0x8000u) << 16, e = (h >> 10) & 31, m = h & 1023, u;
  if (!e) { if (!m) u = s; else { int k = -1; do { k++; m <<= 1; } while (!(m & 1024)); u = s | (unsigned)(127 - 15 - k) << 23 | (m & 1023) << 13; } }
  else if (e == 31) u = s | 0x7f800000u | m << 13;
  else u = s | (e + 112) << 23 | m << 13;
  union { unsigned u; float f; } x; x.u = u; return x.f;
}
// the file: "AGNN", version, NNH, NNF (4 × u32), then half floats W1[NNF][NNH], B1[NNH], W2[NNH], B2
EXPORT(nn_load) int nn_load(int n) {
  NNOK = 0; NNON = 0;
  if (n < 16) return 0;
  const unsigned char *b = NNBUF; unsigned hd[4];
  for (int k = 0; k < 4; k++) hd[k] = (unsigned)b[4 * k] | (unsigned)b[4 * k + 1] << 8 | (unsigned)b[4 * k + 2] << 16 | (unsigned)b[4 * k + 3] << 24;
  if (b[0] != 'A' || b[1] != 'G' || b[2] != 'N' || b[3] != 'N' || hd[2] < 1 || hd[2] > NNHMAX || hd[3] != NNF) return 0;
  const int H = (int)hd[2], cnt = NNF * H + 2 * H + 1;
  if (n < 16 + 2 * cnt) return 0;
  const unsigned char *w = b + 16; int k = 0;
#define NXT() (k++, (unsigned)w[2 * (k - 1)] | (unsigned)w[2 * (k - 1) + 1] << 8)
  for (int i = 0; i < NNF; i++) for (int h = 0; h < H; h++) NW1[i * H + h] = h2f(NXT());
  for (int h = 0; h < H; h++) NB1[h] = h2f(NXT());
  for (int h = 0; h < H; h++) NW2[h] = h2f(NXT());
  NB2 = h2f(NXT());
#undef NXT
  NNH = H; NNVER = (int)hd[1]; NNOK = 1; return 1;
}
EXPORT(nn_use) void nn_use(int on) { NNON = on && NNOK; }
EXPORT(nn_ver) int nn_ver(void) { return NNOK ? NNVER : 0; }
// the active inputs of p (from the side to move's view); returns how many
static int nnFeat(const P *p, const PLs *ps, int *F) {
  const int me = p->side + 1; int n = 0;
  for (int w = 1; w <= 2; w++) for (int k = 0; k < ps->n[w]; k++) {
    const int i = ps->L[w][k], x = p->sq[i];
    const int cat = (w == me ? 0 : 2) + isQ(x) + (p->cap[i] ? 4 : 0);
    F[n++] = cat * N + (me == 1 ? i : N - 1 - i);
  }
  if (p->res[me] > 0) F[n++] = 8 * N + p->res[me] - 1;
  if (p->res[3 - me] > 0) F[n++] = 8 * N + 6 + p->res[3 - me] - 1;
  return n;
}
static int nnOut(const P *p, const PLs *ps) {
  int F[40]; const int nf = nnFeat(p, ps, F), H = NNH;
  float acc[NNHMAX] __attribute__((aligned(16)));
#ifdef __wasm_simd128__
  if (!(H & 3)) {   // (2026-11-20, 推論の高速化) the rows in f32x4 lanes: each lane's sum in the same order, so the same floats
    v128_t a[NNHMAX / 4]; const int H4 = H >> 2;
    for (int h = 0; h < H4; h++) a[h] = wasm_v128_load(NB1 + 4 * h);
    for (int j = 0; j < nf; j++) { const float *w = &NW1[F[j] * H]; for (int h = 0; h < H4; h++) a[h] = wasm_f32x4_add(a[h], wasm_v128_load(w + 4 * h)); }
    for (int h = 0; h < H4; h++) wasm_v128_store(acc + 4 * h, a[h]);
  } else
#endif
  {
  for (int h = 0; h < H; h++) acc[h] = NB1[h];
  for (int j = 0; j < nf; j++) { const float *w = &NW1[F[j] * H]; for (int h = 0; h < H; h++) acc[h] += w[h]; }
  }
  float o = NB2;
  for (int h = 0; h < H; h++) { float x = acc[h] < 0.f ? 0.f : acc[h] > 1.f ? 1.f : acc[h]; o += NW2[h] * x; }
  o *= 100.f;
  if (o > 5000.f) o = 5000.f; if (o < -5000.f) o = -5000.f;
  return (int)(o >= 0 ? o + 0.5f : o - 0.5f);
}
static int evaluatePL(const P *p, const PLs *ps) {
  int me = p->side + 1, op = 3 - me;
  const int (*L)[16] = ps->L, *n = ps->n;
  int v = sideScore(p, me, L[me], n[me]) - sideScore(p, op, L[op], n[op]) + 40;
  if (!(p->res[1] + p->res[2] > 0)) {
    int hn = hangN(p, me, L[me], n[me], 99); if (hn > 1) v -= (hn - 1) * 70 * 2;
    int gn = hangN(p, op, L[op], n[op], 1); if (gn) v += 35;
  }
  if (NNON) v += nnOut(p, ps);
  return v;
}
static int evaluate(const P *p) { PLs ps; collect(p, &ps); return evaluatePL(p, &ps); }
static inline int isMovePhasePL(const P *p, const PLs *ps) { int pl = p->side + 1; if (p->res[pl] > 0) return 0; for (int k = 0; k < ps->n[pl]; k++) if (p->cap[ps->L[pl][k]]) return 0; return 1; }
static int isMovePhase(const P *p) { int pl = p->side + 1; if (p->res[pl] > 0) return 0; for (int i = 0; i < N; i++) if (p->cap[i] && own(p->sq[i]) == pl) return 0; return 1; }
// (2026-11-13, speed) the game's positions before the search (RH[0 .. rhBase), fixed during a search) behind a 4096-bit filter
// of their h1: a position whose bit is not set is in none of them, so only the line being searched is compared one by one.
// rhBuild at every place that loads the history (abRoot, search() from the page, a helper's spLoadPos). The same answers.
static TLS u64 RHF[64]; static TLS int rhBase = 0;
static void rhBuild(int n) {
  for (int i = 0; i < 64; i++) RHF[i] = 0;
  for (int i = 0; i < n; i++) { const u32 k = RH1[i] & 4095; RHF[k >> 6] |= 1ULL << (k & 63); }
  rhBase = n;
}
static int seenBefore(u32 h1, u32 h2) {
  const int base = rhBase <= rhN ? rhBase : 0;
  if (base) { const u32 k = h1 & 4095; if ((RHF[k >> 6] >> (k & 63)) & 1) for (int i = 0; i < base; i++) if (RH1[i] == h1 && RH2[i] == h2) return 1; }
  for (int i = base; i < rhN; i++) if (RH1[i] == h1 && RH2[i] == h2) return 1;
  return 0;
}
static int moveScore(const P *p, int m, int ttm, int k) {   // (whole numbers: as the doubles before, compared the same way)
  if (m == ttm) return 1000000000; if (m == k) return 100000000; if (m == PASS) return -1000000;
  int f = m % 92, t = m / 92;
  if (f == RES || p->cap[f]) return 1000 - RING[t] * 10;
  int cs[6], nc = capsOf(p, m, cs);
  int s = (RING[f] - RING[t]) * 120 + nc * 900;
  if (t == IDXC) s += 800;
  if (RING[t] == 1) s += 60;
  return s;
}
static TLS int OSC[MAXMV];
static void orderMoves(const P *p, int *L, int n, int ttm, int ply) {
  int k = (ply >= 0 && ply < MAXPLY && killers[ply]) ? killers[ply] : -1, out[MAXMV];
  for (int i = 0; i < n; i++) {
    int m = L[i]; const int v = moveScore(p, m, ttm, k);
    int j = i; while (j > 0 && OSC[j - 1] < v) { OSC[j] = OSC[j - 1]; out[j] = out[j - 1]; j--; }
    OSC[j] = v; out[j] = m;
  }
  for (int i = 0; i < n; i++) L[i] = out[i];
}
static TLS P ST[MAXPLY + 2];
typedef int Move;
#ifdef MT
// Praline (shared/praline/praline.h): a split point carries the node's position, the line's earlier positions (repetitions) and
// each move's place in the node's order (the late-move reduction)
#define SP_MV 200
#define SP_HK 600
#define LMR_I 8   /* (the one-thread loop: i >= 8) */
#define PL_SP_FIELDS P pos; int rhn; short lg[SP_MV]; u32 rh1[SP_HK], rh2[SP_HK];
#define stopFlag stopF
#include "../../shared/praline/praline.h"
static TLS double tEnd = 1e300;
static inline void mtCheck(void) {
  if (now() > tEnd || nodes > nodeLimit || __atomic_load_n(&gStop, __ATOMIC_RELAXED)) stopF = 1;
  else if (curSP && chainStopped(curSP, curIdx)) stopF = 2;
  else if (dupMode && gOpenN > 0 && dupLeave()) stopF = 3;
}
static int spFillPos(SPt *s, const P *p);
#define POLL() mtCheck()
#else
#define POLL() do { if (js_poll() || nodes > nodeLimit) stopF = 1; } while (0)
#endif
static inline P *slot(int ply) { return &ST[ply < MAXPLY ? ply : MAXPLY]; }
static int qsearch(const P *p, int a, int b, int ply, int qd) {
  nodes += 1;
#ifdef SIM_NODE
  SIM_NODE();
#endif
  if ((((long long)nodes) & 1023) == 0) POLL();
  int tv = terminal(p, ply); if (tv != NOTOVER) return tv;
  PLs ps; collect(p, &ps);
  int stand = evaluatePL(p, &ps);
  if (qd <= 0 || !isMovePhasePL(p, &ps)) return stand;
  if (stand >= b) return stand;
  if (stand > a) a = stand;
  int best = stand, L[MAXMV], n = genMovesPL(p, L, &ps), cs[6];
  for (int i = 0; i < n; i++) {
    int m = L[i];
    if (m == PASS || !capsOf(p, m, cs)) continue;
    P *q = slot(ply + 1); play(q, p, m);
    int v = -qsearch(q, -b, -a, ply + 1, qd - 1);
    if (stopF) return best;
    if (v > best) { best = v; if (v > a) { a = v; if (a >= b) break; } }
  }
  return best;
}
static int search(const P *p, int d, int a, int b, int ply) {
  nodes += 1;
#ifdef SIM_NODE
  SIM_NODE();
#endif
  if ((((long long)nodes) & 1023) == 0) POLL();
  if (stopF) return 0;
  int tv = terminal(p, ply); if (tv != NOTOVER) return tv;
  if (ply > 0 && seenBefore(p->h1, p->h2)) return drawV(p);
  int hit = 0, ed = 0, ef = 0, ev = 0, em = -1, ers = 0;
#ifndef MT
  if (useSH) { if (js_shget(p->h1, p->h2)) { hit = 1; ed = IO[0]; ef = IO[1]; ev = IO[2]; em = IO[3]; ers = IO[4]; } }
  else
#endif
  hit = tlook(p->h1, p->h2, &ed, &ef, &ev, &em, &ers);
  if (hit && ed >= d && ers == rootSide) {
    if (ef == 0) return ev; if (ef == 1 && ev >= b) return ev; if (ef == 2 && ev <= a) return ev;
  }
  if (d <= 0) return qsearch(p, a, b, ply, 3);
  int L[MAXMV], n = genMoves(p, L);
  orderMoves(p, L, n, hit ? em : -1, ply);
  int best = 0, any = 0, bm = L[0], a0 = a;
  RH1[rhN] = p->h1; RH2[rhN] = p->h2; rhN++;
#ifdef MT
  int noSplit = 0;
#endif
  for (int i = 0; i < n; i++) {
#ifdef MT
    // YBW: the first move is done and a helper is idle (or an owner above waits): the other moves, in this order, to a split point
    if (i >= 1 && !noSplit && d >= splitD && n - i >= 2 && n - i <= SP_MV && (gIdle > 0 || (gWaitN > 0 && spWanted()))) {
      SPt *s = spAlloc();
      if (s && spFillPos(s, p)) {
        int k = 0; for (int j = i; j < n; j++) { s->mv[k] = L[j]; s->lg[k++] = (short)j; }
        s->n = k; s->depth = d; s->ply = ply; s->root = 0; s->all = 0; s->pv = 0; s->beta = b; s->alpha = a;
        Move bmm = bm; spRun(s, &best, &bmm, 0); bm = bmm;
        if (stopF) { rhN--; return best; }
        if (best >= b && ply >= 0 && ply < MAXPLY) killers[ply] = bm;
        break;
      }
      if (s) spRelease(s);
      noSplit = 1;
    }
#endif
    int m = L[i]; P *q = slot(ply + 1); play(q, p, m);
    int v;
    if (i == 0) v = -search(q, d - 1, -b, -a, ply + 1);
    else {
      int red = (d >= 3 && i >= 8) ? 1 : 0;
      v = -search(q, d - 1 - red, -a - 1, -a, ply + 1);
      if (v > a && (red || v < b)) { play(q, p, m); v = -search(q, d - 1, -b, -a, ply + 1); }
    }
    if (stopF) { rhN--; return any ? best : 0; }
    if (!any || v > best) { best = v; any = 1; bm = m; if (v > a) { a = v; if (a >= b) { if (ply >= 0 && ply < MAXPLY) killers[ply] = m; break; } } }
  }
  rhN--;
  int fl = best <= a0 ? 2 : best >= b ? 1 : 0;
#ifndef MT
  if (useSH) js_shput(p->h1, p->h2, d, best, fl, bm, rootSide); else
#endif
  tset(p->h1, p->h2, d, best, fl, bm, rootSide);
  return best;
}
#ifdef MT
// ---- Praline's glue (praline_ybw.h)
static int spFillPos(SPt *s, const P *p) {
  if (rhN > SP_HK) return 0;
  s->pos = *p; s->rhn = rhN; for (int i = 0; i < rhN; i++) { s->rh1[i] = RH1[i]; s->rh2[i] = RH2[i]; }
  return 1;
}
static void spLoadPos(const SPt *s, int top, int fresh) {
  *slot(s->ply) = s->pos; rhN = s->rhn; for (int i = 0; i < rhN; i++) { RH1[i] = s->rh1[i]; RH2[i] = s->rh2[i]; } rhBuild(rhN);
  (void)top; (void)fresh;
}
static int spSearch(SPt *s, int i, int a) {
  const int ply = s->ply, b = s->beta, d = s->depth; const Move m = s->mv[i];
  P *p = slot(ply), *q = slot(ply + 1);
  play(q, p, m);
  int v;
  if (s->root) { rhN = s->rhn; v = s->all ? -search(q, d - 1, -WIN - 1, WIN + 1, 1) : -search(q, d - 1, -WIN - 1, -a, 1); }   // (the root: as ab_best / ab_values)
  else {
    int red = (d >= 3 && s->lg[i] >= LMR_I) ? 1 : 0;
    v = -search(q, d - 1 - red, -a - 1, -a, ply + 1);
    if (v > a && (red || v < b)) { play(q, p, m); v = -search(q, d - 1, -b, -a, ply + 1); }
  }
  return v;
}
static void spCutoff(const SPt *s, int i) { if (s->ply >= 0 && s->ply < MAXPLY) killers[s->ply] = s->mv[i]; }
static inline int spTop(void) { return 0; }
static void waitCheck(void) { SIM_IDLE(); mtCheck(); }
static void spIdleReset(int fresh) { nodes = 0; tEnd = 1e300; nodeLimit = 1e300; if (fresh) for (int i = 0; i < MAXPLY; i++) killers[i] = 0; }
#include "../../shared/praline/praline_ybw.h"
#endif
static P ROOTP;
EXPORT(evalpos) int evalpos(void) {   // the evaluation of the position in SQ / CAP / IO[8 …] (tools/nnue/check_net.js)
  P *p = &ROOTP;
  for (int i = 0; i < N; i++) { p->sq[i] = SQ[i]; p->cap[i] = CAP[i]; }
  p->side = IO[8]; p->ply = IO[9]; p->res[0] = 0; p->res[1] = IO[14]; p->res[2] = IO[15];
  return evaluate(p);
}
__attribute__((export_name("search"))) int csearch(int d, int a, int b, int ply) {
  P *p = &ROOTP;
  for (int i = 0; i < N; i++) { p->sq[i] = SQ[i]; p->cap[i] = CAP[i]; }
  p->side = IO[8]; p->ply = IO[9]; p->h1 = (u32)IO[10]; p->h2 = (u32)IO[11]; p->fr = IO[12]; rhN = IO[13]; rhBuild(rhN);
  p->res[0] = 0; p->res[1] = IO[14]; p->res[2] = IO[15]; rootSide = IO[16]; RCAP = IO[17];
  return search(p, d, a, b, ply);
}
// ---- the root's loops (2026-11-11: engine.js bestMove / rootValues in C, the same order and counters; on core_mt.wasm the root
// moves split among the threads). The root as for search(): SQ / CAP, IO[8…17], the game's earlier positions RH[0 … IO[13]).
// ab_best(maxD): IO[0] move, IO[1] value, IO[2] depth; ab_values(d): the finished root moves in AOM / AOV best first (a stable
// sort), returns how many. The caller sets the counters (setn) and the killers (kclear) as for a JS bestMove.
int AOM[MAXMV], AOV[MAXMV];
static TLS int histN;
static void abRoot(void) {
  P *p = &ST[0];
  for (int i = 0; i < N; i++) { p->sq[i] = SQ[i]; p->cap[i] = CAP[i]; }
  p->side = IO[8]; p->ply = IO[9]; p->h1 = (u32)IO[10]; p->h2 = (u32)IO[11]; p->fr = IO[12]; histN = rhN = IO[13]; rhBuild(rhN);
  p->res[0] = 0; p->res[1] = IO[14]; p->res[2] = IO[15]; rootSide = IO[16]; RCAP = IO[17];
}
static int rootChild(int m, int d, int a, int b) { play(&ST[1], &ST[0], m); rhN = histN; return -search(&ST[1], d - 1, a, b, 1); }
EXPORT(ab_best) void ab_best(int maxD) {
  abRoot();
  int G[MAXMV], n = genMoves(&ST[0], G), O[MAXMV];
  for (int i = 0; i < n; i++) O[i] = G[i];
  orderMoves(&ST[0], O, n, -1, 0);
  int bestM = n ? O[0] : -1, bestV = 0, bestD = 0;
  for (int d = 1; d <= maxD; d++) {
    int a = -WIN - 1, bm = -1, bv = 0, any = 0;
    for (int i = 0; i < n; i++) O[i] = G[i];
    orderMoves(&ST[0], O, n, bestM, 0);
    for (int i = 0; i < n; i++) {
#ifdef MT
      if (i == 1 && n - 1 >= 2 && n - 1 <= SP_MV && d >= splitD && gIdle > 0) {   // YBW at the root: the first move is done
        rhN = histN; SPt *s = spAlloc();
        if (s && spFillPos(s, &ST[0])) {
          int vals[SP_MV];
          for (int j = 1; j < n; j++) { s->mv[j - 1] = O[j]; s->lg[j - 1] = (short)j; }
          s->n = n - 1; s->depth = d; s->ply = 0; s->root = 1; s->all = 0; s->pv = 1; s->beta = WIN + 1; s->alpha = a;
          Move b2 = bm; spRun(s, &bv, &b2, vals); bm = b2;
          break;
        }
        if (s) spRelease(s);
      }
#endif
      int v = rootChild(O[i], d, -WIN - 1, -a);
      if (stopF) break;
      if (!any || v > bv) { bv = v; bm = O[i]; any = 1; if (v > a) a = v; }
    }
    if (stopF && bm < 0) break;
    if (bm >= 0) { bestM = bm; bestV = bv; bestD = d; }
    if (stopF) break;
    if (bv > 29000 || bv < -29000) break;
  }
  IO[0] = bestM; IO[1] = bestV; IO[2] = bestD;
}
EXPORT(ab_values) int ab_values(int d) {
  abRoot();
  int O[MAXMV], n = genMoves(&ST[0], O), vals[MAXMV], k = 0;
  orderMoves(&ST[0], O, n, -1, 0);
  for (int i = 0; i < n; i++) vals[i] = -2147483647;
#ifdef MT
  int done = 0;
  if (n >= 2 && n <= SP_MV && d >= splitD && gIdle > 0) {   // every root move with the full window: split from the first
    rhN = histN; SPt *s = spAlloc();
    if (s && spFillPos(s, &ST[0])) {
      for (int j = 0; j < n; j++) { s->mv[j] = O[j]; s->lg[j] = (short)j; }
      s->n = n; s->depth = d; s->ply = 0; s->root = 1; s->all = 1; s->pv = 1; s->beta = WIN + 1; s->alpha = -WIN - 1;
      int bst = -2147483647; Move b2 = O[0]; spRun(s, &bst, &b2, vals); done = 1;
    } else if (s) spRelease(s);
  }
  if (!done)
#endif
  for (int i = 0; i < n; i++) { int v = rootChild(O[i], d, -WIN - 1, WIN + 1); if (stopF) break; vals[i] = v; }
  for (int i = 0; i < n; i++) {
    if (vals[i] == -2147483647) continue;
    int j = k++; while (j > 0 && AOV[j - 1] < vals[i]) { AOV[j] = AOV[j - 1]; AOM[j] = AOM[j - 1]; j--; }
    AOV[j] = vals[i]; AOM[j] = O[i];
  }
  return k;
}
EXPORT(aomp) int *aomp(void) { return AOM; }
EXPORT(aovp) int *aovp(void) { return AOV; }
#ifdef MT
// ---- the threads (core_mt.wasm: shared/mtengine.js, the lead engine.js?…&mt=1, the helpers mt-helper.js)
EXPORT(ab_threads) void ab_threads(int n) { const int ex = n <= 1; if (ex != abExact) ttclear(); abExact = ex; if (!ex) ttGen = (ttGen + 1) & 255; }   // (2026-11-18: the two tables share the memory: cleared when the mode changes; several threads: a new generation a search)
EXPORT(set_tend) void set_tend(double t) { tEnd = t; }
EXPORT(mt_stop) void mt_stop(int v) { __atomic_store_n(&gStop, v, __ATOMIC_SEQ_CST); }
#ifndef NATIVE
extern unsigned char __heap_base;
extern void __wasm_init_tls(void *);
EXPORT(mt_heap_base) unsigned mt_heap_base(void) { return (unsigned)&__heap_base; }
EXPORT(mt_stack) void mt_stack(unsigned stackTop) { __asm__ volatile(".globaltype __stack_pointer, i32\n local.get %0\n global.set __stack_pointer" :: "r"(stackTop)); }
EXPORT(mt_thread) void mt_thread(unsigned tls, int id) { __wasm_init_tls((void *)tls); threadId = id; }
#endif
#endif
__attribute__((export_name("sqp"))) i8 *sqp(void) { return SQ; }
__attribute__((export_name("capp"))) i8 *capp(void) { return CAP; }
__attribute__((export_name("ztp"))) u32 *ztp(void) { return ZT; }
__attribute__((export_name("geop"))) int *geop(void) { return GEO; }
__attribute__((export_name("iop"))) int *iop(void) { return IO; }
__attribute__((export_name("rh1p"))) u32 *rh1p(void) { return RH1; }
__attribute__((export_name("rh2p"))) u32 *rh2p(void) { return RH2; }
