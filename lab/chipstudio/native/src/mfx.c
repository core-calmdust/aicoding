/* BIT8YTE — the master's inserts (js/core/mfx.js) in C: the mastering EQ, the compressor, the limiter, the loudness
   meter and the chain, a line-by-line port of the script's sound path (its numbers in the same order, its functions
   of the real line the page's own Math), so the output is the script's to the bit. What is designed rather than run
   stays in the script: the EQ bands' coefficients (mfx.js bandCoefs, asked for through the import mfxc while a band
   glides), the linear-phase EQ's kernels, the oversamplers' and the true-peak readers' tables (handed over once,
   mfx_tab). The two sides of the stereo run in the two lanes of a vector (v2) wherever they take the same steps
   (the oversamplers, the true-peak readers, the delays, the EQ's both-sides bands, the linear-phase EQ's sums): the
   same arithmetic lane by lane, so a build with WebAssembly SIMD (-msimd128) gives the same samples, faster.
   JS's Math.max / Math.min are kept exactly (jmax / jmin: their signed zeros). */
#include "b8.h"

#if defined(__wasm__)
B8_IMPORT(log10) double m_log10(double);
/* a band's digital sections from the script (mfx.js bandCoefs): type, f, g, q, slope, fs → [b0 b1 b2 a1 a2] … at dst; the count */
B8_IMPORT(mfxc) int m_mfxc(int t, double f, double g, double q, double s, double fs, double *dst);
#else
#define m_log10 log10
int m_mfxc(int t, double f, double g, double q, double s, double fs, double *dst);
#endif

typedef double v2 __attribute__((vector_size(16)));
static inline v2 V2(double a, double b) { v2 r = { a, b }; return r; }
static inline v2 S2(double a) { v2 r = { a, a }; return r; }

#define LN10_20 (2.302585092994046 / 20)
static inline double jmax(double a, double b) { if (a > b) return a; if (b > a) return b; if (a != a || b != b) return __builtin_nan(""); return a == 0 && __builtin_signbit(a) ? b : a; }
static inline double jmin(double a, double b) { if (a < b) return a; if (b < a) return b; if (a != a || b != b) return __builtin_nan(""); return a == 0 && __builtin_signbit(a) ? a : b; }
static inline double clampd(double x, double a, double b) { return x < a ? a : x > b ? b : x; }
static inline double lin(double d) { return m_exp(d * LN10_20); }
static inline double dBv(double x) { return x > 1e-30 ? 20 * m_log10(x) : -600; }

/* ---------------- the tables (from the script, once) ---------------- */
/* a run of taps (mfx.js fold): one tap; a symmetric run summed in mirrored pairs; or as they are */
typedef struct Taps { int one, H, a, z, st, mo, T; double g, mid; double *f, *t; int *o; } Taps;
static void fold(Taps *P, const double *t, const int *o, int T, int st) {
  int even = T > 1, sym = 1;
  for (int k = 1; k < T; k++) if (o[k] - o[k - 1] != st) even = 0;
  for (int k = 0; k < T; k++) if (m_fabs(t[k] - t[T - 1 - k]) > 1e-12 * m_fabs(t[k])) sym = 0;
  memset(P, 0, sizeof *P);
  if (T == 1) { P->one = 1; P->g = t[0]; P->a = o[0]; return; }
  if (!even || !sym) { P->T = T; P->t = b8_alloc(sizeof(double) * T); P->o = b8_alloc(sizeof(int) * T); for (int k = 0; k < T; k++) { P->t[k] = t[k]; P->o[k] = o[k]; } return; }
  int H = T >> 1; P->H = H; P->f = b8_alloc(sizeof(double) * (H ? H : 1)); for (int k = 0; k < H; k++) P->f[k] = (t[k] + t[T - 1 - k]) * 0.5;
  P->a = o[0]; P->z = o[T - 1]; P->st = st; P->mid = T & 1 ? t[H] : 0; P->mo = o[H];
}
static inline v2 mac2(const Taps *P, const v2 *b, int i) {
  if (P->one) return P->g == 1 ? b[i + P->a] : S2(P->g) * b[i + P->a];
  if (P->f) {
    const double *f = P->f; int H = P->H, st = P->st, u = i + P->a, v = i + P->z; v2 s = P->mid ? S2(P->mid) * b[i + P->mo] : S2(0);
    if (st == 1) for (int k = 0; k < H; k++, u++, v--) s += S2(f[k]) * (b[u] + b[v]);
    else for (int k = 0; k < H; k++, u += st, v -= st) s += S2(f[k]) * (b[u] + b[v]);
    return s;
  }
  v2 s = S2(0); for (int k = 0; k < P->T; k++) s += S2(P->t[k]) * b[i + P->o[k]]; return s;
}
typedef struct HBT { int N; Taps up[2], dn; double c; int co; } HBT;   /* a half-band filter's Up2 / Down2 forms */
static HBT HB[5]; static int hbN[5];
typedef struct TPT { int T, Hh; double *e, *q, *c; } TPT;   /* a true-peak reader's mirrored filters (mfx.js tpMirror) */
static TPT TP4, TPF;
static int tabOK = 0;
/* the half-band filters (2×, 4×, 8×, 16×, 32×: lengths n0 … n4, taps one after another at h) and the true-peak readers'
   halves (the 4-point one's e q c, Hh4 each, then the fine one's, Hhf each) */
B8_EXPORT(mfx_tab) void mfx_tab(const double *h, int n0, int n1, int n2, int n3, int n4, const double *tp, int hh4, int hhf) {
  int N[5] = { n0, n1, n2, n3, n4 };
  for (int s = 0; s < 5; s++) {
    HBT *B = &HB[s]; int n = N[s]; B->N = n; hbN[s] = n;
    double *t = b8_alloc(sizeof(double) * n); int *o = b8_alloc(sizeof(int) * n);
    for (int p = 0; p < 2; p++) { int T = 0; for (int k = p; k < n; k += 2) if (h[k]) { t[T] = 2 * h[k]; o[T] = (k - p) / 2; T++; } fold(&B->up[p], t, o, T, 1); }
    int c = (n - 1) / 2, T = 0; for (int k = 0; k < n; k++) if (h[k] && k != c) { t[T] = h[k]; o[T] = k + 1; T++; }
    B->c = h[c]; B->co = c + 1; fold(&B->dn, t, o, T, 2);
    b8_free(t); b8_free(o); h += n;
  }
  TPT *R[2] = { &TP4, &TPF }; int HH[2] = { hh4, hhf };
  for (int r = 0; r < 2; r++) {
    TPT *P = R[r]; int Hh = HH[r]; P->Hh = Hh; P->T = 2 * Hh; P->e = b8_alloc(sizeof(double) * Hh); P->q = b8_alloc(sizeof(double) * Hh); P->c = b8_alloc(sizeof(double) * Hh);
    for (int k = 0; k < Hh; k++) { P->e[k] = tp[k]; P->q[k] = tp[Hh + k]; P->c[k] = tp[2 * Hh + k]; }
    tp += 3 * Hh;
  }
  tabOK = 1;
}

/* ---------------- building blocks ---------------- */
/* one 2× stage of an oversampler, both sides */
typedef struct Up2 { const Taps *P0, *P1; int L, i; v2 *b; } Up2;
typedef struct Down2 { const Taps *P; double c; int co, L, i; v2 *b; } Down2;
static void up2_init(Up2 *u, int s) { const HBT *H = &HB[s]; u->P0 = &H->up[0]; u->P1 = &H->up[1]; u->L = (H->N + 1) / 2 + 1; u->b = b8_alloc(sizeof(v2) * u->L * 2); u->i = 0; }
static void down2_init(Down2 *d, int s) { const HBT *H = &HB[s]; d->P = &H->dn; d->c = H->c; d->co = H->co; d->L = H->N + 2; d->b = b8_alloc(sizeof(v2) * d->L * 2); d->i = 0; }
static void up2_run(Up2 *u, const v2 *x, int n, v2 *y) {
  int L = u->L; v2 *b = u->b;
  for (int j = 0; j < n; j++) {
    int i = u->i - 1; if (i < 0) i += L; u->i = i; b[i] = b[i + L] = x[j];
    y[2 * j] = mac2(u->P0, b, i); y[2 * j + 1] = mac2(u->P1, b, i);
  }
}
static void down2_run(Down2 *d, const v2 *x, int n, v2 *y) {
  int L = d->L; v2 *b = d->b; v2 c = S2(d->c); int co = d->co;
  for (int j = 0; j < n; j++) {
    int i = d->i - 1; if (i < 0) i += L; b[i] = b[i + L] = x[2 * j];
    i--; if (i < 0) i += L; b[i] = b[i + L] = x[2 * j + 1]; d->i = i;
    y[j] = c * b[i + co] + mac2(d->P, b, i);
  }
}
/* an oversampler by Q (1, 2, 4, 8), both sides */
typedef struct OS { int Q, S, lat, cap; Up2 u[5]; Down2 d[5]; v2 *t1, *t2; } OS;
static void os_init(OS *o, int Q) {
  o->Q = Q; o->S = Q >= 32 ? 5 : Q >= 16 ? 4 : Q >= 8 ? 3 : Q >= 4 ? 2 : Q >= 2 ? 1 : 0; o->lat = 0;
  for (int s = 0; s < o->S; s++) { up2_init(&o->u[s], s); down2_init(&o->d[s], s); o->lat += (hbN[s] - 1) / (1 << (s + 1)); }
  o->t1 = o->t2 = 0; o->cap = 0;
}
static void os_free(OS *o) { for (int s = 0; s < o->S; s++) { b8_free(o->u[s].b); b8_free(o->d[s].b); } b8_free(o->t1); b8_free(o->t2); }
static void os_reset(OS *o) { for (int s = 0; s < o->S; s++) { memset(o->u[s].b, 0, sizeof(v2) * o->u[s].L * 2); o->u[s].i = 0; memset(o->d[s].b, 0, sizeof(v2) * o->d[s].L * 2); o->d[s].i = 0; } }
static void os_size(OS *o, int n) { if (o->cap < n * o->Q) { b8_free(o->t1); b8_free(o->t2); o->cap = n * o->Q; o->t1 = b8_alloc(sizeof(v2) * o->cap); o->t2 = b8_alloc(sizeof(v2) * o->cap); } }
static v2 *os_up(OS *o, v2 *x, int n) {
  if (o->Q == 1) return x; os_size(o, n);
  v2 *a = x; int m = n; for (int s = 0; s < o->S; s++) { v2 *out = s & 1 ? o->t2 : o->t1; up2_run(&o->u[s], a, m, out); a = out; m *= 2; }
  return a;
}
static void os_down(OS *o, v2 *u, int n, v2 *y) {
  if (o->Q == 1) { if (u != y) memcpy(y, u, sizeof(v2) * n); return; }
  v2 *a = u; int m = n * o->Q;
  for (int s = o->S - 1; s >= 0; s--) { m /= 2; v2 *out = s == 0 ? y : a == o->t1 ? o->t2 : o->t1; down2_run(&o->d[s], a, m, out); a = out; }
}
/* a delay line (whole samples): one side (Dl) or both (Dl2) */
typedef struct Dl { int D, L, i; double *b; } Dl;
static void dl_init(Dl *d, int D) { d->D = D; d->L = D + 1; d->b = b8_alloc(sizeof(double) * d->L); d->i = 0; }
static void dl_reset(Dl *d) { memset(d->b, 0, sizeof(double) * d->L); d->i = 0; }
static inline double dl_put(Dl *d, double x) {
  if (d->D == 0) return x; double *b = d->b; int i = d->i; b[i] = x; int j = i + d->L - d->D; if (j >= d->L) j -= d->L; d->i = i + 1 == d->L ? 0 : i + 1; return b[j];
}
typedef struct Dl2 { int D, L, i; v2 *b; } Dl2;
static void dl2_init(Dl2 *d, int D) { d->D = D; d->L = D + 1; d->b = b8_alloc(sizeof(v2) * d->L); d->i = 0; }
static void dl2_reset(Dl2 *d) { memset(d->b, 0, sizeof(v2) * d->L); d->i = 0; }
static inline v2 dl2_put(Dl2 *d, v2 x) {
  if (d->D == 0) return x; v2 *b = d->b; int i = d->i; b[i] = x; int j = i + d->L - d->D; if (j >= d->L) j -= d->L; d->i = i + 1 == d->L ? 0 : i + 1; return b[j];
}
/* a biquad, transposed direct form II: one side, or both with the same coefficients */
typedef struct BQ { double c[5], z1, z2; } BQ;
static inline void bq_id(BQ *q) { q->c[0] = 1; q->c[1] = q->c[2] = q->c[3] = q->c[4] = 0; q->z1 = q->z2 = 0; }
static inline double bq_run(BQ *q, double x) { const double *c = q->c; double y = c[0] * x + q->z1; q->z1 = c[1] * x - c[3] * y + q->z2; q->z2 = c[2] * x - c[4] * y; return y; }
typedef struct BQ2 { v2 z1, z2; } BQ2;
static inline v2 bq2_run(const double *cc, BQ2 *q, v2 x) { v2 c0 = S2(cc[0]), c1 = S2(cc[1]), c2 = S2(cc[2]), c3 = S2(cc[3]), c4 = S2(cc[4]); v2 y = c0 * x + q->z1; q->z1 = c1 * x - c3 * y + q->z2; q->z2 = c2 * x - c4 * y; return y; }
/* RBJ bilinear biquads (mfx.js rbj): t 0 lp, 1 hp, 2 peak, 3 low shelf, 4 high shelf */
static void rbj(double *o, int t, double f, double fs, double Q, double gdb) {
  double w = 2 * PI * clampd(f, 1, fs * 0.49) / fs, cw = m_cos(w), sw = m_sin(w), al = sw / (2 * Q), A = m_pow(10, gdb / 40);
  double b0, b1, b2, a0, a1, a2;
  if (t == 0) { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (t == 1) { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (t == 3 || t == 4) {   /* the shelves (3 low, 4 high: mfx.js rbj 'ls' 'hs') */
    double sA = 2 * m_sqrt(A) * al, u = t == 3 ? 1 : -1;
    b0 = A * ((A + 1) - u * (A - 1) * cw + sA); b1 = u * 2 * A * ((A - 1) - u * (A + 1) * cw); b2 = A * ((A + 1) - u * (A - 1) * cw - sA);
    a0 = (A + 1) + u * (A - 1) * cw + sA; a1 = -u * 2 * ((A - 1) + u * (A + 1) * cw); a2 = (A + 1) + u * (A - 1) * cw - sA;
  }
  else { b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
  o[0] = b0 / a0; o[1] = b1 / a0; o[2] = b2 / a0; o[3] = a1 / a0; o[4] = a2 / a0;
}
static inline double lp1(double f, double fs) { return 1 - m_exp(-2 * PI * f / fs); }

/* ---------------- FFT (radix 2, complex, in place) ---------------- */
typedef struct FTab { int N; unsigned *rev; double *c, *s; } FTab;
static FTab FT[4]; static int nFT = 0;
static FTab *fftTab(int N) {
  for (int i = 0; i < nFT; i++) if (FT[i].N == N) return &FT[i];
  FTab *T = &FT[nFT++]; T->N = N; T->rev = b8_alloc(sizeof(unsigned) * N); T->c = b8_alloc(sizeof(double) * (N / 2)); T->s = b8_alloc(sizeof(double) * (N / 2));
  int b = 0; while ((1 << b) < N) b++;
  for (int i = 0; i < N; i++) { unsigned r = 0; for (int k = 0; k < b; k++) r |= ((i >> k) & 1) << (b - 1 - k); T->rev[i] = r; }
  for (int i = 0; i < N / 2; i++) { T->c[i] = m_cos(2 * PI * i / N); T->s[i] = -m_sin(2 * PI * i / N); }
  return T;
}
static void fft(double *re, double *im, int N, int inv) {
  FTab *T = fftTab(N); const unsigned *rev = T->rev;
  for (int i = 0; i < N; i++) { int j = rev[i]; if (j > i) { double t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (int len = 2; len <= N; len <<= 1) {
    int h = len >> 1, st = N / len;
    for (int i = 0; i < N; i += len) for (int k = 0; k < h; k++) {
      double wr = T->c[k * st], wi = inv ? -T->s[k * st] : T->s[k * st]; int a = i + k, b = a + h;
      double xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  if (inv) for (int i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
}

/* ---------------- EQ ---------------- */
#define LP_P 512
#define MAXSEC 8
/* a band: its values now (gliding) and set (t: 0 hp, 1 ls, 2 pk, 3 hs, 4 lp; ch: 0 both, 1 mid, 2 side) */
typedef struct EqVal { int t, on, ch; double f, g, q, s; } EqVal;
typedef struct EqBand { EqVal cur, tgt; int hasT, nsec, made; double sec[MAXSEC][5]; BQ2 st[MAXSEC]; } EqBand;
typedef struct Kern { float *M, *S; } Kern;
typedef struct EQ {
  int lin, Q, ms, nb; double sr, fs, gOut, gCur; EqBand B[8]; OS os; v2 *tA; int cap; int lat;
  /* linear phase */
  int N, K, fp, fill, fade; double *fdl[2], *inb[2], *outb[2], *re, *im, *acc, *ra, *rb; Kern kern, old, ident; int hasKern, hasOld;
} EQ;
static void eq_make(EQ *e, EqBand *B, int fresh) {
  double C[MAXSEC][5]; int n = 0;
  if (B->cur.on) n = m_mfxc(B->cur.t, B->cur.f, B->cur.g, B->cur.q, B->cur.s, e->fs, &C[0][0]);
  if (n > MAXSEC) n = MAXSEC;
  if (fresh || !B->made || B->nsec != n) memset(B->st, 0, sizeof B->st);
  for (int i = 0; i < n; i++) for (int k = 0; k < 5; k++) B->sec[i][k] = C[i][k];
  B->nsec = n; B->made = 1;
}
static void eq_kident(EQ *e) {
  int P = LP_P, W = (P + 1) * 2, o = ((e->N / 2) / P) * W; e->ident.M = b8_alloc(sizeof(float) * e->K * W); e->ident.S = 0;
  for (int b = 0; b <= P; b++) e->ident.M[o + 2 * b] = 1;
}
static EQ *eq_new(double sr, int linp) {
  EQ *e = b8_alloc(sizeof(EQ)); e->sr = sr; e->lin = linp; e->nb = 8;
  if (linp) {
    int N = sr <= 50000 ? 16384 : sr <= 100000 ? 32768 : 65536, P = LP_P; e->N = N; e->K = N / P; e->lat = P + N / 2;
    for (int c = 0; c < 2; c++) { e->fdl[c] = b8_alloc(sizeof(double) * e->K * (P + 1) * 2); e->inb[c] = b8_alloc(sizeof(double) * 2 * P); e->outb[c] = b8_alloc(sizeof(double) * P); }
    e->re = b8_alloc(sizeof(double) * 2 * P); e->im = b8_alloc(sizeof(double) * 2 * P); e->acc = b8_alloc(sizeof(double) * (P + 1) * 8);   /* (the kernel and, while a new one fades in, the old: four spectra) */
    e->ra = b8_alloc(sizeof(double) * 2 * P); e->rb = b8_alloc(sizeof(double) * 2 * P);
    eq_kident(e);
  } else { e->Q = sr < 88200 ? 2 : 1; e->fs = sr * e->Q; os_init(&e->os, e->Q); e->lat = e->os.lat; }
  return e;
}
static void eq_kfree(Kern *k) { b8_free(k->M); b8_free(k->S); k->M = k->S = 0; }
static void eq_free(EQ *e) {
  if (e->lin) { for (int c = 0; c < 2; c++) { b8_free(e->fdl[c]); b8_free(e->inb[c]); b8_free(e->outb[c]); } b8_free(e->re); b8_free(e->im); b8_free(e->acc); b8_free(e->ra); b8_free(e->rb); eq_kfree(&e->ident); if (e->hasKern) eq_kfree(&e->kern); if (e->hasOld) eq_kfree(&e->old); }
  else os_free(&e->os);
  b8_free(e->tA); b8_free(e);
}
static void eq_reset(EQ *e) {
  for (int i = 0; i < e->nb; i++) memset(e->B[i].st, 0, sizeof e->B[i].st);
  if (!e->lin) os_reset(&e->os);
  else { int P = LP_P; for (int c = 0; c < 2; c++) { memset(e->fdl[c], 0, sizeof(double) * e->K * (P + 1) * 2); memset(e->inb[c], 0, sizeof(double) * 2 * P); memset(e->outb[c], 0, sizeof(double) * P); } e->fill = 0; e->fade = 0; if (e->hasOld) { eq_kfree(&e->old); e->hasOld = 0; } }
}
/* the glide: each band's frequency (log), gain and Q (log) toward the set values, ~20 ms */
static void eq_glide(EQ *e, int n) {
  double a = 1 - m_exp(-n / (0.02 * e->fs));
  for (int i = 0; i < e->nb; i++) {
    EqBand *B = &e->B[i]; EqVal *c = &B->cur, *t = &B->tgt; if (!B->hasT || !c->on) continue;
    if (c->f == t->f && c->g == t->g && c->q == t->q) continue;
    double lf = m_log(c->f) + (m_log(t->f) - m_log(c->f)) * a, lq = m_log(c->q) + (m_log(t->q) - m_log(c->q)) * a, g = c->g + (t->g - c->g) * a;
    c->f = m_fabs(lf - m_log(t->f)) < 1e-4 ? t->f : m_exp(lf); c->q = m_fabs(lq - m_log(t->q)) < 1e-4 ? t->q : m_exp(lq); c->g = m_fabs(g - t->g) < 1e-3 ? t->g : g;
    eq_make(e, B, 0);
  }
}
static void eq_nat(EQ *e, v2 *x, int n) {
  int ms = e->ms, m = n * e->Q; v2 *U = os_up(&e->os, x, n);
  if (e->cap < m) { b8_free(e->tA); e->cap = m; e->tA = b8_alloc(sizeof(v2) * m); }
  v2 *X = e->tA;
  for (int o = 0; o < m; o += 32) {
    int k = m - o < 32 ? m - o : 32; eq_glide(e, k);
    double g0 = e->gCur, g1 = e->gOut; e->gCur = g1;
    for (int i = o; i < o + k; i++) {
      v2 u = U[i]; double a = u[0], b = u[1]; if (ms) { double M = (a + b) * 0.5, S = (a - b) * 0.5; a = M; b = S; }
      for (int j = 0; j < e->nb; j++) {
        EqBand *B = &e->B[j]; if (!B->cur.on) continue; int ch = B->cur.ch, ns = B->nsec;
        if (ch == 0) { v2 y = V2(a, b); for (int s = 0; s < ns; s++) y = bq2_run(B->sec[s], &B->st[s], y); a = y[0]; b = y[1]; }
        else if (ch == 1) for (int s = 0; s < ns; s++) { const double *c = B->sec[s]; BQ2 *q = &B->st[s]; double z1 = q->z1[0], z2 = q->z2[0], y = c[0] * a + z1; z1 = c[1] * a - c[3] * y + z2; z2 = c[2] * a - c[4] * y; q->z1[0] = z1; q->z2[0] = z2; a = y; }
        else for (int s = 0; s < ns; s++) { const double *c = B->sec[s]; BQ2 *q = &B->st[s]; double z1 = q->z1[1], z2 = q->z2[1], y = c[0] * b + z1; z1 = c[1] * b - c[3] * y + z2; z2 = c[2] * b - c[4] * y; q->z1[1] = z1; q->z2[1] = z2; b = y; }
      }
      double g = g0 + (g1 - g0) * (i - o + 1) / k;
      if (ms) X[i] = V2((a + b) * g, (a - b) * g); else X[i] = V2(a * g, b * g);
    }
  }
  os_down(&e->os, X, n, x);
}
/* Σ over the partitions (mfx.js mac): both sides in the two lanes (the M kernel on the one, S or M on the other) */
static void eq_mac(EQ *e, const Kern *kern, double *acc, int at) {
  int P = LP_P, K = e->K, W = (P + 1) * 2; const double *Xa = e->fdl[0], *Xb = e->fdl[1]; const float *HM = kern->M, *HS = kern->S ? kern->S : kern->M;
  for (int k = at; k < at + 2 * W; k++) acc[k] = 0;
  for (int p = 0; p < K; p++) {
    int xo = ((e->fp + p) % K) * W, ho = p * W;
    for (int k = 0; k < W; k += 2) {
      v2 xr = V2(Xa[xo + k], Xb[xo + k]), xi = V2(Xa[xo + k + 1], Xb[xo + k + 1]), hr = V2(HM[ho + k], HS[ho + k]), hi = V2(HM[ho + k + 1], HS[ho + k + 1]);
      v2 r = V2(acc[at + k], acc[at + W + k]) + (xr * hr - xi * hi), im = V2(acc[at + k + 1], acc[at + W + k + 1]) + (xr * hi + xi * hr);
      acc[at + k] = r[0]; acc[at + W + k] = r[1]; acc[at + k + 1] = im[0]; acc[at + W + k + 1] = im[1];
    }
  }
}
static void eq_block(EQ *e) {
  int P = LP_P, F = 2 * P, K = e->K, W = (P + 1) * 2; double *re = e->re, *im = e->im, *A = e->inb[0], *B = e->inb[1], *acc = e->acc;
  for (int k = 0; k < F; k++) { re[k] = A[k]; im[k] = B[k]; }
  for (int k = 0; k < P; k++) { A[k] = A[k + P]; B[k] = B[k + P]; }
  fft(re, im, F, 0);
  int fp = e->fp = (e->fp + K - 1) % K, o = fp * W; double *Xa = e->fdl[0], *Xb = e->fdl[1];
  for (int k = 0; k <= P; k++) {
    int j = (F - k) % F; double zr = re[k], zi = im[k], cr = re[j], ci = -im[j];
    Xa[o + 2 * k] = (zr + cr) * 0.5; Xa[o + 2 * k + 1] = (zi + ci) * 0.5;
    Xb[o + 2 * k] = (zi - ci) * 0.5; Xb[o + 2 * k + 1] = -(zr - cr) * 0.5;
  }
  eq_mac(e, e->hasKern ? &e->kern : &e->ident, acc, 0);
  int both = e->hasOld && e->fade > 0;
  if (both) eq_mac(e, &e->old, acc, 2 * W);
  for (int k = 0; k <= P; k++) {
    double ar = acc[2 * k], ai = acc[2 * k + 1], br = acc[W + 2 * k], bi = acc[W + 2 * k + 1];
    re[k] = ar - bi; im[k] = ai + br;
    if (k && k < P) { re[F - k] = ar + bi; im[F - k] = -ai + br; }
  }
  fft(re, im, F, 1);
  double *ra = e->ra, *rb = e->rb;
  if (both) {
    for (int k = 0; k < F; k++) { ra[k] = re[k]; rb[k] = im[k]; }
    for (int k = 0; k <= P; k++) { double ar = acc[2 * W + 2 * k], ai = acc[2 * W + 2 * k + 1], br = acc[3 * W + 2 * k], bi = acc[3 * W + 2 * k + 1]; re[k] = ar - bi; im[k] = ai + br; if (k && k < P) { re[F - k] = ar + bi; im[F - k] = -ai + br; } }
    fft(re, im, F, 1);
  }
  double *oa = e->outb[0], *ob = e->outb[1], g = 1;
  for (int k = 0; k < P; k++) {
    if (both) { double t = jmin(1, (double)(LP_P * 4 - e->fade + k) / (LP_P * 4)), w = 0.5 - 0.5 * m_cos(PI * t); oa[k] = (ra[P + k] * w + re[P + k] * (1 - w)) * g; ob[k] = (rb[P + k] * w + im[P + k] * (1 - w)) * g; }
    else { oa[k] = re[P + k] * g; ob[k] = im[P + k] * g; }
  }
  if (both) { e->fade -= P; if (e->fade <= 0) { eq_kfree(&e->old); e->hasOld = 0; } }
}
static void eq_conv(EQ *e, v2 *x, int n) {
  int P = LP_P, ms = e->ms;
  for (int i = 0; i < n; i++) {
    double a = x[i][0], b = x[i][1]; if (ms) { double M = (a + b) * 0.5, S = (a - b) * 0.5; a = M; b = S; }
    int f = e->fill; e->inb[0][P + f] = a; e->inb[1][P + f] = b;
    double ya = e->outb[0][f], yb = e->outb[1][f];
    if (ms) x[i] = V2(ya + yb, ya - yb); else x[i] = V2(ya, yb);
    if (++e->fill == P) { e->fill = 0; eq_block(e); }
  }
}

/* ---------------- compressor ---------------- */
static double staticGR(double x, double T, double R, double W) { double d = x - T, s = 1 - 1 / R; if (2 * d < -W) return 0; if (W > 0 && 2 * m_fabs(d) <= W) { double u = d + W / 2; return s * u * u / (2 * W); } return s * d; }
static double softMin(double a, double b, double k) { if (a <= b - k / 2) return a; if (a >= b + k / 2) return b; double u = a - b + k / 2; return a - u * u / (2 * k); }
#define SPN 32
#define SPS 8
typedef struct CK {
  double thr, R, W, mix, relax, grl, cv, aA, aR, dR, mk, kLF, kDC, r100; int hy, solo, hp, em;
  /* the full compressor's (mfx.js MasterComp.set) */
  int up, hold, lq, athr, mb, chr, pre, scAny, sc[4];
  double uthr, urat, upr, kGt, rms, kMS, e2, aR2, dR2, kSm, lqA, llA, lqR, llR, ldX, mem, kM, tov, tpk, kTf, kTr, kTs, kTq, kL;
  double bw[3], br[3], bl[3], d, h1, h2, h3, tk, tb, tn, dk, bk, b2, kB;
  double TA[2 * SPN + 1], TR[2 * SPN + 1], TD[2 * SPN + 1];
} CK;
typedef struct CSide { BQ hp, em, hp2, em2; double y1, y, lf, dc, lf2, dc2; } CSide;
/* the full compressor: one channel's side chain and character (mfx.js CompCh), one detector (CompDet) */
typedef struct CCh { BQ hp, em, sc[4], lo, hi; double ms, b0, b1, b2, lf, dc, bl, sp, s; } CCh;
typedef struct CDet { double y1, y, z1, z, sm, M, eF, eS, L, off, G, n; int hc; } CDet;
typedef struct Comp { double sr, fs; int Q, mode, scl, lat, cap, full, gm, D; double lnk, lmax, gi, go, kG; OS os; CSide side[2]; CK k[2]; CCh ch[2]; CDet dt[2]; Dl dl[2]; double gr[2]; v2 *tA; } Comp;
static inline double comp_gc(const CK *K, double x) { double g = staticGR(x, K->thr, K->R, K->W); if (K->r100 != 0) g = g / (1 + K->r100 * g / 10); if (K->grl > 0) g = softMin(g, K->grl, 2); return g; }
/* the static curve with upward compression (mfx.js upGR, K.gcu) */
static inline double comp_gcu(const CK *K, double x, double xg) {
  double g = comp_gc(K, x); if (!K->up) return g;
  double u = staticGR(-x, -K->uthr, K->urat, 6); u = softMin(u, K->upr, 2);
  if (xg < -70) u *= clampd((xg + 90) / 20, 0, 1);
  return g - u;
}
static void cch_reset(CCh *C) { BQ *f[9] = { &C->hp, &C->em, &C->lo, &C->hi, &C->sc[0], &C->sc[1], &C->sc[2], &C->sc[3], 0 }; for (int j = 0; f[j]; j++) f[j]->z1 = f[j]->z2 = 0; C->ms = C->b0 = C->b1 = C->b2 = C->lf = C->dc = C->bl = C->sp = C->s = 0; }
static void cdet_reset(CDet *D) { memset(D, 0, sizeof *D); }
static Comp *comp_new(double sr, int q, int D) {
  Comp *c = b8_alloc(sizeof(Comp)); memset(c, 0, sizeof(Comp)); c->sr = sr; c->Q = q; c->fs = sr * q; os_init(&c->os, q); c->lat = c->os.lat;
  c->D = D; c->lat += D; dl_init(&c->dl[0], D * q); dl_init(&c->dl[1], D * q); c->lnk = 1;
  for (int i = 0; i < 2; i++) {
    bq_id(&c->side[i].hp); bq_id(&c->side[i].em); bq_id(&c->side[i].hp2); bq_id(&c->side[i].em2);
    CCh *C = &c->ch[i]; bq_id(&C->hp); bq_id(&C->em); bq_id(&C->lo); bq_id(&C->hi); for (int j = 0; j < 4; j++) bq_id(&C->sc[j]);
  }
  return c;
}
static void comp_free(Comp *c) { os_free(&c->os); b8_free(c->dl[0].b); b8_free(c->dl[1].b); b8_free(c->tA); b8_free(c); }
static void comp_reset(Comp *c) {
  os_reset(&c->os); for (int i = 0; i < 2; i++) { CSide *S = &c->side[i]; S->hp.z1 = S->hp.z2 = S->em.z1 = S->em.z2 = S->hp2.z1 = S->hp2.z2 = S->em2.z1 = S->em2.z2 = 0; S->y1 = S->y = S->lf = S->dc = S->lf2 = S->dc2 = 0; cch_reset(&c->ch[i]); cdet_reset(&c->dt[i]); dl_reset(&c->dl[i]); }
  c->gi = c->go = 0;
}
/* one side's parameter set (mfx.js MasterComp.set, i: 0 / 1; emT 0 off, 1 emph, 2 dip, 3 lp) */
B8_EXPORT(mfx_comp_set) void mfx_comp_set(Comp *C, int i, int mode, int scl, double thr, double ratio, double knee, double mix, double relax, double grl, double curve, int hygge, int solo,
  double att, double rel, double gain, int autoG, double hpf, int emT, double emF, double emG) {
  double fs = C->fs; CK *K = &C->k[i]; CSide *S = &C->side[i]; C->mode = mode; C->scl = scl;
  K->thr = thr; K->R = ratio; K->W = knee; K->mix = mix / 100; K->relax = relax / 100; K->r100 = relax / 100; K->grl = grl; K->cv = curve / 100; K->hy = hygge; K->solo = solo;
  K->aA = att > 0 ? m_exp(-1 / (att / 1000 * fs)) : 0; K->aR = m_exp(-1 / (rel / 1000 * fs));
  K->dR = 10 / (2.302585 * rel / 1000 * fs);
  K->mk = gain + (autoG ? 0.5 * comp_gc(K, 0) : 0);
  double c[5];
  K->hp = hpf > 0; if (K->hp) { rbj(c, 1, hpf, fs, 0.7071, 0); for (int k = 0; k < 5; k++) S->hp.c[k] = S->hp2.c[k] = c[k]; }
  K->em = emT != 0; if (K->em) { if (emT == 1) rbj(c, 2, emF, fs, 0.9, emG); else if (emT == 2) rbj(c, 2, emF, fs, 0.9, -emG); else rbj(c, 0, emF, fs, 0.7071, 0); for (int k = 0; k < 5; k++) S->em.c[k] = S->em2.c[k] = c[k]; }
  K->kLF = lp1(140, fs); K->kDC = lp1(6, fs);
  /* (the timing tables need att and rel: made here, the rest in mfx_comp_set2) */
  for (int j = 0; j <= 2 * SPN; j++) { double v = m_pow(2, (double)(j - SPN) / SPS), at = att / v, rl = rel / v; K->TA[j] = at > 0 ? m_exp(-1 / (at / 1000 * fs)) : 0; K->TR[j] = m_exp(-1 / (rl / 1000 * fs)); K->TD[j] = 10 / (2.302585 * rl / 1000 * fs); }
  K->aR2 = rel;   /* (kept until mfx_comp_set2 adds the second envelope's time) */
}
/* the full compressor's settings of one side (mfx.js MasterComp.set), v in the order mfx.js WChain writes them */
B8_EXPORT(mfx_comp_set2) void mfx_comp_set2(Comp *C, int i, const double *v) {
  double fs = C->fs; CK *K = &C->k[i]; CCh *H = &C->ch[i]; double rel = K->aR2;
  K->up = v[0] > 0; K->upr = v[0]; K->uthr = v[1]; K->urat = v[2];
  K->rms = v[3] / 100; K->kMS = 1 - m_exp(-1 / (0.012 * fs)); K->hold = (int)js_round(v[4] / 1000 * fs);
  double r2 = rel + v[6]; K->e2 = v[5] / 100; K->aR2 = m_exp(-1 / (r2 / 1000 * fs)); K->dR2 = 10 / (2.302585 * r2 / 1000 * fs); K->kSm = v[7] > 0 ? 1 - m_exp(-1 / (v[7] / 1000 * fs)) : 1;
  K->lqA = m_log2(v[10]); K->llA = m_log2(v[8]); K->lqR = m_log2(v[11]); K->llR = m_log2(v[9]); K->ldX = v[12]; K->lq = v[8] != 1 || v[9] != 1 || v[10] != 1 || v[11] != 1;
  K->mem = v[13] / 100; K->kM = 1 - m_exp(-1 / (1.5 * fs));
  K->tov = v[14] / 100; K->tpk = v[15]; K->kTf = 1 - m_exp(-1 / (0.0005 * fs)); K->kTr = m_exp(-1 / (0.03 * fs)); K->kTs = 1 - m_exp(-1 / (0.04 * fs)); K->kTq = m_exp(-1 / (0.25 * fs));
  K->athr = v[16] != 0; K->kL = 1 - m_exp(-1 / (3 * fs)); K->kGt = m_exp(-1 / (0.2 * fs));
  K->mb = v[17] != 0; double c[5];
  if (K->mb) { rbj(c, 0, v[18], fs, 0.7071, 0); for (int k = 0; k < 5; k++) H->lo.c[k] = c[k]; rbj(c, 1, v[19], fs, 0.7071, 0); for (int k = 0; k < 5; k++) H->hi.c[k] = c[k]; }
  for (int j = 0; j < 3; j++) { K->bw[j] = v[20 + j] / 100; K->br[j] = v[23 + j] / 100; K->bl[j] = m_log2(v[26 + j]); }
  K->scAny = 0;
  for (int j = 0; j < 4; j++) { const double *b = v + 29 + 5 * j; K->sc[j] = b[0] != 0; if (K->sc[j]) { rbj(c, (int)b[1], b[2], fs, b[4], b[3]); for (int k = 0; k < 5; k++) H->sc[j].c[k] = c[k]; K->scAny = 1; } }
  K->chr = (int)v[49]; K->d = v[50] / 50; K->pre = v[51] != 0;
  K->h1 = 0.3 * K->d; K->h2 = 0.05 * K->d; K->h3 = 0.012 * K->d;
  K->tk = 0.5 + 1.5 * K->d; K->tb = m_tanh(K->tk * 0.25); K->tn = 1 / (K->tk * (1 - K->tb * K->tb));
  K->dk = 0.6 * K->d; K->bk = 1 + 1.5 * K->d; K->b2 = 0.08 * K->d; K->kB = lp1(3000, fs);
}
/* the insert's own: whether the full compressor runs, the channel link and its limit, the gain match; and, a stereo
   set, the second channel's side chain filters as the first's (mfx.js MasterComp.set's last loop) */
B8_EXPORT(mfx_comp_ins) void mfx_comp_ins(Comp *C, int full, double lnk, double lmax, int gm) {
  C->full = full; C->lnk = lnk / 100; C->lmax = lmax; C->gm = gm; C->kG = 1 - m_exp(-1 / (1.0 * C->sr));
  for (int i = 0; i < 2; i++) {
    const CK *K = &C->k[C->mode == 0 ? 0 : i]; CCh *H = &C->ch[i]; const CSide *S = &C->side[C->mode == 0 ? 0 : i];
    if (K->hp) for (int k = 0; k < 5; k++) H->hp.c[k] = S->hp.c[k];
    if (K->em) for (int k = 0; k < 5; k++) H->em.c[k] = S->em.c[k];
    if (C->mode == 0 && i == 1) { for (int k = 0; k < 5; k++) { H->lo.c[k] = C->ch[0].lo.c[k]; H->hi.c[k] = C->ch[0].hi.c[k]; for (int j = 0; j < 4; j++) H->sc[j].c[k] = C->ch[0].sc[j].c[k]; } }
  }
}
static inline double comp_hyg(double x, CSide *S, const CK *K, int k) {
  double *lfp = k ? &S->lf2 : &S->lf, *dcp = k ? &S->dc2 : &S->dc;
  double lf = *lfp += K->kLF * (x - *lfp);
  double t = x + 0.3 * (m_tanh(lf * 1.5) / 1.5 - lf);
  double q = t + 0.05 * t * t - 0.012 * t * t * t;
  *dcp += K->kDC * (q - *dcp); return q - *dcp;
}
static inline double comp_det(CSide *S, const CK *K, double a) {
  double x = dBv(a), g = comp_gc(K, x), y1 = S->y1;
  if (g >= y1) y1 = g;
  else { double e = K->aR * y1 + (1 - K->aR) * g, l = jmax(g, y1 - K->dR); y1 = jmax(g, K->cv * e + (1 - K->cv) * l); }
  S->y1 = y1; S->y = K->aA * S->y + (1 - K->aA) * y1; return S->y;
}
/* ---- the full compressor (mfx.js MasterComp.chr / lvl / det2 / processFull) ---- */
static inline double sp_at(const double *T, double l) { double u = SPN + l * SPS; if (u <= 0) return T[0]; if (u >= 2 * SPN) return T[2 * SPN]; double i = m_floor(u), f = u - i; int j = (int)i; return T[j] + f * (T[j + 1] - T[j]); }
static inline double comp_chr(double x, CCh *C, const CK *K) {
  double q;
  if (K->chr == 1) { double lf = C->lf += K->kLF * (x - C->lf), t = x + K->h1 * (m_tanh(lf * 1.5) / 1.5 - lf); q = t + K->h2 * t * t - K->h3 * t * t * t; }
  else if (K->chr == 2) q = (m_tanh(K->tk * (x + 0.25)) - K->tb) * K->tn;
  else if (K->chr == 3) { double u = K->dk * x; q = x / m_sqrt(1 + u * u); }
  else { double lo = C->bl += K->kB * (x - C->bl), hi = x - lo; q = lo + m_tanh(K->bk * hi) / K->bk + K->b2 * hi * hi; }
  C->dc += K->kDC * (q - C->dc); return q - C->dc;
}
static inline double comp_lvl(double x, CCh *C, const CK *K) {
  double s = x; if (K->hp) s = bq_run(&C->hp, s); if (K->em) s = bq_run(&C->em, s);
  if (K->scAny) for (int j = 0; j < 4; j++) if (K->sc[j]) s = bq_run(&C->sc[j], s);
  if (!K->mb) { double a = s < 0 ? -s : s; if (K->rms > 0) { C->ms += K->kMS * (s * s - C->ms); a += K->rms * (m_sqrt(2 * C->ms) - a); } C->sp = 0; C->s = s; return a; }
  double lo = bq_run(&C->lo, s), hi = bq_run(&C->hi, s), mi = s - lo - hi, k = K->kMS; const double *w = K->bw, *r = K->br;
  C->b0 += k * (lo * lo - C->b0); C->b1 += k * (mi * mi - C->b1); C->b2 += k * (hi * hi - C->b2);
  double p0 = lo < 0 ? -lo : lo, p1 = mi < 0 ? -mi : mi, p2 = hi < 0 ? -hi : hi;
  double l0 = w[0] * (p0 + r[0] * (m_sqrt(2 * C->b0) - p0)), l1 = w[1] * (p1 + r[1] * (m_sqrt(2 * C->b1) - p1)), l2 = w[2] * (p2 + r[2] * (m_sqrt(2 * C->b2) - p2));
  double e0 = l0 * l0, e1 = l1 * l1, e2 = l2 * l2, e = e0 + e1 + e2;
  C->sp = e > 1e-30 ? (e0 * K->bl[0] + e1 * K->bl[1] + e2 * K->bl[2]) / e : 0; C->s = s;
  return m_sqrt(e);
}
static inline double comp_det2(CDet *D, const CK *K, double a, double sp) {
  double x = dBv(a);
  if (K->athr) { if (a > 1e-5) D->n++; D->L += (D->n > 0 && 1.0 / D->n > K->kL ? 1.0 / D->n : K->kL) * (a * a - D->L); double r = 10 * m_log10(2 * D->L + 1e-30); if (r > -60) D->off = clampd(r + 20, -30, 30); x -= D->off; }
  double xg = x; if (K->up) { D->G = a > D->G ? a : D->G * K->kGt; xg = dBv(D->G); }
  double g = comp_gcu(K, x, xg), lA = sp, lR = sp;
  if (K->lq) { double u = clampd((D->y1 - K->ldX) / 6 + 0.5, 0, 1); lA += K->lqA + u * (K->llA - K->lqA); lR += K->lqR + u * (K->llR - K->lqR); }
  if (K->mem > 0) { D->M += K->kM * (D->y1 - D->M); double u = clampd(D->M / 8, 0, 1) * K->mem; lA -= u; lR -= 1.585 * u; }
  if (K->tov != 0) {
    D->eF = a > D->eF ? D->eF + (a - D->eF) * K->kTf : D->eF * K->kTr; D->eS = a > D->eS ? D->eS + (a - D->eS) * K->kTs : D->eS * K->kTq;
    if (D->eF > 1e-6) { double v = clampd((dBv(D->eF) - dBv(D->eS + 1e-9) - K->tpk) / 6, 0, 1) * K->tov; lA += 2 * v; lR += 2 * v; }
  }
  double aA = lA == 0 ? K->aA : sp_at(K->TA, lA), aR = lR == 0 ? K->aR : sp_at(K->TR, lR), dR = lR == 0 ? K->dR : sp_at(K->TD, lR), y1 = D->y1;
  if (g >= y1) { y1 = g; D->hc = K->hold; }
  else if (D->hc > 0) D->hc--;
  else { double e = aR * y1 + (1 - aR) * g, l = jmax(g, y1 - dR); y1 = jmax(g, K->cv * e + (1 - K->cv) * l); }
  D->y1 = y1; D->y = aA * D->y + (1 - aA) * y1; double o = D->y;
  if (K->e2 > 0) {
    double z1 = D->z1; if (g >= z1) z1 = g; else { double e = K->aR2 * z1 + (1 - K->aR2) * g, l = jmax(g, z1 - K->dR2); z1 = jmax(g, K->cv * e + (1 - K->cv) * l); }
    D->z1 = z1; D->z = aA * D->z + (1 - aA) * z1; o += K->e2 * (D->z - o);
  }
  if (K->kSm < 1) { D->sm += K->kSm * (o - D->sm); o = D->sm; }
  return o;
}
static void comp_full(Comp *C, v2 *x, int n) {
  int mode = C->mode, m = n * C->Q, gm = C->gm;
  if (gm) { double e = C->gi, k = C->kG; for (int i = 0; i < n; i++) e += k * (x[i][0] * x[i][0] + x[i][1] * x[i][1] - e); C->gi = e; }
  v2 *ab = os_up(&C->os, x, n);
  if (C->cap < m) { b8_free(C->tA); C->cap = m; C->tA = b8_alloc(sizeof(v2) * m); }
  v2 *O = C->tA; CK *K0 = &C->k[0], *K1 = &C->k[1]; CCh *C0 = &C->ch[0], *C1 = &C->ch[1]; CDet *D0 = &C->dt[0], *D1 = &C->dt[1]; int scl = C->scl;
  int st = mode == 0; const CK *Kb = st ? K0 : K1; int one = st && C->lnk == 1; double lk = C->lnk, lmax = C->lmax;
  double gr0 = C->gr[0], gr1 = C->gr[1];
  for (int i = 0; i < m; i++) {
    double x0 = ab[i][0], x1 = ab[i][1];
    if (mode == 2) { double M = (x0 + x1) * 0.5, S = (x0 - x1) * 0.5; x0 = M; x1 = S; }
    double v0 = comp_lvl(x0, C0, K0), v1 = comp_lvl(x1, C1, Kb), y0, y1;
    if (one) { int c = v1 > v0; y0 = y1 = comp_det2(D0, K0, c ? v1 : v0, c ? C1->sp : C0->sp); }
    else {
      y0 = comp_det2(D0, K0, v0, C0->sp); y1 = comp_det2(D1, Kb, v1, C1->sp);
      if (lk > 0 || lmax > 0) { double mx = y0 > y1 ? y0 : y1; y0 += lk * (mx - y0); y1 += lk * (mx - y1); if (lmax > 0) { if (y0 < mx - lmax) y0 = mx - lmax; if (y1 < mx - lmax) y1 = mx - lmax; } }
    }
    if (y0 > gr0) gr0 = y0; if (y1 > gr1) gr1 = y1;
    double d0 = dl_put(&C->dl[0], x0), d1 = dl_put(&C->dl[1], x1);
    if (scl) { x0 = C0->s; x1 = C1->s; }
    else {
      double g0 = lin(K0->mk - y0), g1 = lin(Kb->mk - y1), w0, w1;
      if (K0->chr > 0 && K0->pre) w0 = comp_chr(d0, C0, K0) * g0; else { w0 = d0 * g0; if (K0->chr > 0) w0 = comp_chr(w0, C0, K0); }
      if (Kb->chr > 0 && Kb->pre) w1 = comp_chr(d1, C1, Kb) * g1; else { w1 = d1 * g1; if (Kb->chr > 0) w1 = comp_chr(w1, C1, Kb); }
      x0 = d0 + K0->mix * (w0 - d0); x1 = d1 + Kb->mix * (w1 - d1);
      if (!st) { if (K0->solo && !K1->solo) x1 = mode == 2 ? 0 : x0; else if (K1->solo && !K0->solo) x0 = mode == 2 ? 0 : x1; }
    }
    if (mode == 2) O[i] = V2(x0 + x1, x0 - x1); else O[i] = V2(x0, x1);
  }
  C->gr[0] = gr0; C->gr[1] = gr1;
  os_down(&C->os, O, n, x);
  if (gm) { double e = C->go, k = C->kG, gi = C->gi; for (int i = 0; i < n; i++) { e += k * (x[i][0] * x[i][0] + x[i][1] * x[i][1] - e); double g = e > 1e-12 ? clampd(m_sqrt(gi / e), 0.1, 10) : 1; x[i] = V2(x[i][0] * g, x[i][1] * g); } C->go = e; }
}
static void comp_run(Comp *C, v2 *x, int n) {
  if (C->full) { comp_full(C, x, n); return; }
  int mode = C->mode, m = n * C->Q; v2 *ab = os_up(&C->os, x, n);
  if (C->cap < m) { b8_free(C->tA); C->cap = m; C->tA = b8_alloc(sizeof(v2) * m); }
  v2 *O = C->tA; CK *K0 = &C->k[0], *K1 = &C->k[1]; CSide *S0 = &C->side[0], *S1 = &C->side[1]; int scl = C->scl;
  double gr0 = C->gr[0], gr1 = C->gr[1];
  for (int i = 0; i < m; i++) {
    double x0 = ab[i][0], x1 = ab[i][1];
    if (mode == 2) { double M = (x0 + x1) * 0.5, S = (x0 - x1) * 0.5; x0 = M; x1 = S; }
    double s0 = x0, s1 = x1;
    if (K0->hp) s0 = bq_run(&S0->hp, s0); if (K0->em) s0 = bq_run(&S0->em, s0);
    if (mode == 0) { if (K0->hp) s1 = bq_run(&S0->hp2, s1); if (K0->em) s1 = bq_run(&S0->em2, s1); }
    else { if (K1->hp) s1 = bq_run(&S1->hp, s1); if (K1->em) s1 = bq_run(&S1->em, s1); }
    double y0, y1;
    if (mode == 0) { double lv = jmax(m_fabs(s0), m_fabs(s1)); y0 = y1 = comp_det(S0, K0, lv); }
    else { y0 = comp_det(S0, K0, m_fabs(s0)); y1 = comp_det(S1, K1, m_fabs(s1)); }
    if (y0 > gr0) gr0 = y0; if (y1 > gr1) gr1 = y1;
    if (scl) { x0 = s0; x1 = s1; }
    else {
      const CK *K1b = mode == 0 ? K0 : K1; double g0 = lin(K0->mk - y0), g1 = lin(K1b->mk - y1);
      double w0 = x0 * g0, w1 = x1 * g1;
      if (K0->hy) w0 = comp_hyg(w0, S0, K0, 0); if (K1b->hy) w1 = mode == 0 ? comp_hyg(w1, S0, K0, 1) : comp_hyg(w1, S1, K1, 0);
      x0 = x0 + K0->mix * (w0 - x0); x1 = x1 + K1b->mix * (w1 - x1);
      if (mode != 0) { if (K0->solo && !K1->solo) x1 = mode == 2 ? 0 : x0; else if (K1->solo && !K0->solo) x0 = mode == 2 ? 0 : x1; }
    }
    if (mode == 2) O[i] = V2(x0 + x1, x0 - x1); else O[i] = V2(x0, x1);
  }
  C->gr[0] = gr0; C->gr[1] = gr1;
  os_down(&C->os, O, n, x);
}

/* ---------------- limiter ---------------- */
#define TPD 8
/* a true-peak reader, both sides (mfx.js TP): fine (the long filter and a parabola) or the 4-point one */
typedef struct TP2 { int fine, T, d; double near; v2 *b; int i; } TP2;
static void tp_init(TP2 *t, int fine) { t->fine = fine; t->T = fine ? TPF.T : TP4.T; t->d = t->T / 2; t->b = b8_alloc(sizeof(v2) * t->T * 2); t->i = 0; t->near = 0; }
static void tp_reset(TP2 *t) { memset(t->b, 0, sizeof(v2) * t->T * 2); t->i = 0; }
static inline void tp_pts(const TP2 *t, const v2 *b, int i, v2 *v) {
  const TPT *M = t->fine ? &TPF : &TP4; const double *e = M->e, *q = M->q, *c = M->c; int Hh = M->Hh; v2 P = S2(0), D = S2(0), C = S2(0);
  for (int k = 0, u = i, w = i + t->T - 1; k < Hh; k++, u++, w--) { v2 x = b[u], y = b[w], S = x + y; P += S2(e[k]) * S; D += S2(q[k]) * (x - y); C += S2(c[k]) * S; }
  v[1] = P + D; v[2] = C; v[3] = P - D;
}
/* the largest of |x[n−d]| and the points beside it, each side (mfx.js TP.run) */
static v2 tp_run(TP2 *t, v2 x) {
  v2 *b = t->b; int T = t->T, i = t->i - 1; if (i < 0) i += T; t->i = i; b[i] = b[i + T] = x;
  int d = t->d; v2 v[5]; double m0 = m_fabs(b[i + d][0]), m1 = m_fabs(b[i + d][1]);
  if (!t->fine) {
    tp_pts(t, b, i, v);
    for (int p = 1; p < 4; p++) { double a = v[p][0] < 0 ? -v[p][0] : v[p][0], c = v[p][1] < 0 ? -v[p][1] : v[p][1]; if (a > m0) m0 = a; if (c > m1) m1 = c; }
    return V2(m0, m1);
  }
  v2 x1 = b[i + d - 1]; if (m_fabs(x1[0]) > m0) m0 = m_fabs(x1[0]); if (m_fabs(x1[1]) > m1) m1 = m_fabs(x1[1]);
  double nr = t->near * 0.6; int go0 = !(m0 < nr), go1 = !(m1 < nr);
  if (!go0 && !go1) return V2(m0, m1);
  v[0] = b[i + d]; v[4] = x1; tp_pts(t, b, i, v);
  double mm[2] = { m0, m1 }; int go[2] = { go0, go1 };
  for (int l = 0; l < 2; l++) {
    if (!go[l]) continue; double m = mm[l];
    for (int j = 1; j < 4; j++) {
      double y0 = v[j][l], sg = y0 < 0 ? -1 : 1, a = sg * v[j - 1][l], c = sg * y0, e = sg * v[j + 1][l];
      if (c >= a && c >= e) { double den = a - 2 * c + e, pk = den < 0 ? c - 0.125 * (a - e) * (a - e) / den : c; if (pk > m) m = pk; }
      else if (c > m) m = c;
    }
    mm[l] = m;
  }
  return V2(mm[0], mm[1]);
}
/* a look-ahead gain computer (mfx.js LA) */
typedef struct LA { int L, D, qh, qt, L1, L2, i1, i2, k; double ra, r, s1, s2, n; double *qv, *qi, *b1, *b2; Dl dl; } LA;
static LA *la_new(int L, double ra, int D, double v0) {
  LA *a = b8_alloc(sizeof(LA)); if (L < 1) L = 1; a->L = L; a->ra = ra; a->D = D > L - 1 ? D : L - 1;
  a->qv = b8_alloc(sizeof(double) * (L + 1)); a->qi = b8_alloc(sizeof(double) * (L + 1));
  a->L1 = (L + 2) / 2; a->L2 = L + 1 - a->L1;
  if (!(v0 == v0) || v0 == 0) v0 = 0; a->r = -v0;
  a->b1 = b8_alloc(sizeof(double) * a->L1); for (int i = 0; i < a->L1; i++) a->b1[i] = v0; a->s1 = v0 * a->L1;
  a->b2 = b8_alloc(sizeof(double) * a->L2); for (int i = 0; i < a->L2; i++) a->b2[i] = v0; a->s2 = v0 * a->L2;
  dl_init(&a->dl, a->D - (L - 1)); for (int i = 0; i < a->dl.L; i++) a->dl.b[i] = v0;
  return a;
}
static void la_free(LA *a) { if (!a) return; b8_free(a->qv); b8_free(a->qi); b8_free(a->b1); b8_free(a->b2); b8_free(a->dl.b); b8_free(a); }
/* the computer over a block (in → out, may be the same array; mfx.js LA.run sample by sample), its state in locals */
static void la_block(LA *a, const double *in, double *out, int n) {
  int L = a->L, C = L + 1, qh = a->qh, qt = a->qt, L1 = a->L1, L2 = a->L2, i1 = a->i1, i2 = a->i2, k = a->k, di = a->dl.i, dD = a->dl.D, dL = a->dl.L;
  double ra = a->ra, r = a->r, s1 = a->s1, s2 = a->s2, nn = a->n, *qv = a->qv, *qi = a->qi, *b1 = a->b1, *b2 = a->b2, *db = a->dl.b;
  for (int t = 0; t < n; t++) {
    double g = in[t], cn = nn; nn = cn + 1;
    while (qt != qh) { int j = qt == 0 ? C - 1 : qt - 1; if (qv[j] >= g) qt = j; else break; }
    qv[qt] = g; qi[qt] = cn; if (++qt == C) qt = 0;
    while (qi[qh] <= cn - L) if (++qh == C) qh = 0;
    double m = qv[qh], rr = r * ra; if (-m > rr) rr = -m; r = rr;
    double v = -r;
    s1 += v - b1[i1]; b1[i1] = v; if (++i1 == L1) i1 = 0;
    double av = s1 / L1;
    s2 += av - b2[i2]; b2[i2] = av; if (++i2 == L2) i2 = 0;
    if (++k >= 4096) { k = 0; double s = 0; for (int i = 0; i < L1; i++) s += b1[i]; s1 = s; s = 0; for (int i = 0; i < L2; i++) s += b2[i]; s2 = s; }
    double o = jmin(0, s2 / L2);
    if (dD) { db[di] = o; int j = di + dL - dD; if (j >= dL) j -= dL; di = di + 1 == dL ? 0 : di + 1; o = db[j]; }
    out[t] = o;
  }
  a->qh = qh; a->qt = qt; a->i1 = i1; a->i2 = i2; a->k = k; a->dl.i = di; a->r = r; a->s1 = s1; a->s2 = s2; a->n = nn;
}
static inline double limNeed(double y, double l, double T) { double s = y + 0 >= 0 ? 1 : -1, h = y - l; if (m_fabs(y) <= T || h == 0) return 1; return clampd((s * T - l) / h, 0, 1); }
typedef struct LimP { double gain, out, rel, aut, bal, clip, fa, ca, x1, x2, la[3], lt[3], tThr, tBoost, tFast, tClip; int tp, gm, delta; double lkT, lkR, rCv, rHold, tDur, tSoft, tHp; int llo, tLsn; } LimP;
typedef struct Lim {
  double sr; int Ls, Df, Lz, osQ, dS, dF, dZ, lat, has, hasXo, cap; LimP p;
  OS os; TP2 tpS, tpF, tpZ; Dl2 aS, aF, aFl, aZ, dIn; Dl wDel2[4], reqDl; double pv, pvF, pvZ;
  double gIn, C, lnC, Cz, lnCz, clipDb, balDb, tFastDb, tClipDb, aRel, aFr, aSlow, cAtk, autoA, tAt, tRf, tSa, tSr, eAt, eRl, boost;
  BQ xo[2][2], fab[2][2], cab[2]; int hasFa, hasCa; double env[3]; LA *fc[6], *sc, *zc; double rm, rf, rs, eF, eS;
  double ms_, mf_, mc_; v2 *tA; double *wk;
  /* the full limiter (mfx.js processFull): the right side's computers, each side's readings and release, the need
     delayed for each, the transients' listen, softening and filter */
  int full, Hd, hasTh; LA *fc2[6], *sc2; Dl rqD[2], trDl; BQ th[2]; double kT, kR, cv, dRl, aHold, kSo, Fpv[2], FpvF[2], Frm[2], Frf[2], Frs[2], Fhc[2], Fts;
} Lim;
static Lim *lim_new(double sr, int os) {
  Lim *l = b8_alloc(sizeof(Lim)); l->sr = sr;
  #define MSR(x) (int)jmax(1, js_round((x) / 1000.0 * sr))
  l->Ls = MSR(5); l->Df = MSR(10); l->Lz = MSR(1);
  os_init(&l->os, os); l->osQ = os;
  tp_init(&l->tpS, 0); tp_init(&l->tpF, 0); tp_init(&l->tpZ, 1);
  int dS = TPD + l->Ls - 1, dF = TPD + l->Df, dZ = TPF.T / 2 + l->Lz - 1;
  l->dS = dS; l->dF = dF; l->dZ = dZ; l->lat = dS + dF + l->os.lat + dZ;
  dl2_init(&l->aS, dS); dl2_init(&l->aF, dF); dl2_init(&l->aFl, dF); dl2_init(&l->aZ, dZ); dl2_init(&l->dIn, l->lat);
  for (int i = 0; i < 4; i++) dl_init(&l->wDel2[i], dS); dl_init(&l->reqDl, TPD);
  dl_init(&l->rqD[0], TPD); dl_init(&l->rqD[1], TPD); dl_init(&l->trDl, l->lat);
  return l;
}
static void lim_free(Lim *l) {
  os_free(&l->os); b8_free(l->tpS.b); b8_free(l->tpF.b); b8_free(l->tpZ.b);
  b8_free(l->aS.b); b8_free(l->aF.b); b8_free(l->aFl.b); b8_free(l->aZ.b); b8_free(l->dIn.b); for (int i = 0; i < 4; i++) b8_free(l->wDel2[i].b); b8_free(l->reqDl.b);
  for (int i = 0; i < 6; i++) { la_free(l->fc[i]); la_free(l->fc2[i]); } la_free(l->sc); la_free(l->sc2); la_free(l->zc); b8_free(l->tA); b8_free(l->wk);
  b8_free(l->rqD[0].b); b8_free(l->rqD[1].b); b8_free(l->trDl.b); b8_free(l);
}
static inline double rsx(double x, double sr) { return m_exp(-1 / (x / 1000 * sr)); }
static void bqset(BQ *q, int t, double f, double fs) { rbj(q->c, t, f, fs, 0.7071, 0); q->z1 = q->z2 = 0; }
static void lim_set(Lim *l, const LimP *p, int fresh) {
  double sr = l->sr; LimP old = l->p; int had = l->has; l->p = *p; l->has = 1;
  l->gIn = lin(p->gain); l->C = lin(p->out); l->lnC = m_log(l->C); l->tpZ.near = l->C * 0.7;
  l->Cz = l->C * (p->tp ? lin(-0.08) : 1); l->lnCz = m_log(l->Cz);
  l->clipDb = p->clip; l->balDb = p->bal / 100 * 8; l->tFastDb = p->tFast / 100 * 8; l->tClipDb = p->tClip / 100 * 4;
  l->aRel = rsx(p->rel, sr); l->aFr = rsx(50, sr); l->aSlow = rsx(jmax(p->rel, 500), sr); l->cAtk = 1 - rsx(400, sr); l->autoA = p->aut / 100;
  if (fresh || !had || old.x1 != p->x1 || old.x2 != p->x2) { bqset(&l->xo[0][0], 0, p->x1, sr); bqset(&l->xo[0][1], 0, p->x1, sr); bqset(&l->xo[1][0], 0, p->x2, sr); bqset(&l->xo[1][1], 0, p->x2, sr); l->env[0] = l->env[1] = l->env[2] = 0; }
  if (fresh || !had || old.fa != p->fa) { l->hasFa = p->fa > 0; if (l->hasFa) for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) bqset(&l->fab[a][b], 0, p->fa, sr); }
  if (fresh || !had || old.ca != p->ca) { l->hasCa = p->ca > 0; if (l->hasCa) for (int a = 0; a < 2; a++) bqset(&l->cab[a], 1, p->ca, sr * l->osQ); }
  int same = had; for (int i = 0; i < 3; i++) if (old.la[i] != p->la[i] || old.lt[i] != p->lt[i]) same = 0;
  if (fresh || !same) {
    double v[6]; int hv = l->fc[0] != 0; for (int i = 0; i < 6; i++) v[i] = hv ? -l->fc[i]->r : 0;
    for (int i = 0; i < 6; i++) {
      double ms = jmax(1, js_round((i < 3 ? p->la[i] : p->lt[i - 3]) / 1000 * sr) + 1); int L = (int)jmin(l->Df + 1, ms);
      LA *a = la_new(L, rsx(jmax(2, 3.0 * L / sr * 1000), sr), l->Df, v[i]); la_free(l->fc[i]); l->fc[i] = a;
    }
    double v2_[6]; int h2 = l->fc2[0] != 0; for (int i = 0; i < 6; i++) v2_[i] = h2 ? -l->fc2[i]->r : v[i];
    for (int i = 0; i < 6; i++) {
      double ms = jmax(1, js_round((i < 3 ? p->la[i] : p->lt[i - 3]) / 1000 * sr) + 1); int L = (int)jmin(l->Df + 1, ms);
      LA *a = la_new(L, rsx(jmax(2, 3.0 * L / sr * 1000), sr), l->Df, v2_[i]); la_free(l->fc2[i]); l->fc2[i] = a;
    }
  }
  if (fresh) { la_free(l->sc); la_free(l->sc2); la_free(l->zc); l->sc = la_new(l->Ls, 0, l->Ls - 1, 0); l->sc2 = la_new(l->Ls, 0, l->Ls - 1, 0); l->zc = la_new(l->Lz, rsx(8, sr), l->Lz - 1, 0); l->rm = l->rf = l->rs = 0; l->eF = l->eS = 0; }
  l->full = p->lkT < 100 || p->lkR < 100 || p->rCv < 100 || p->rHold > 0 || p->tSoft > 0 || p->tHp > 0 || p->tLsn;
  l->kT = p->lkT / 100; l->kR = p->lkR / 100; l->cv = p->rCv / 100; l->dRl = 10 * LN10_20 / (p->rel / 1000 * sr); l->Hd = (int)js_round(p->rHold / 1000 * sr); l->aHold = rsx(p->rel * 8, sr);
  l->kSo = p->tSoft > 0 ? 1 - m_exp(-1 / (p->tSoft / 2 / 1000 * sr)) : 1;
  if (fresh || !had || old.tHp != p->tHp) { l->hasTh = p->tHp > 0; if (l->hasTh) { bqset(&l->th[0], 1, p->tHp, sr); bqset(&l->th[1], 1, p->tHp, sr); } }
  l->tAt = 1 - m_exp(-1 / (0.0003 * sr)); l->tRf = m_exp(-1 / (p->tDur / 1000 * sr)); l->tSa = 1 - m_exp(-1 / (0.02 * sr)); l->tSr = m_exp(-1 / (0.15 * sr));
  l->eAt = 1 - m_exp(-1 / (0.0002 * sr)); l->eRl = m_exp(-1 / (0.006 * sr));
  l->boost = 1 + p->tBoost / 25;
}
static void lim_reset(Lim *l) {
  LimP p = l->p; lim_set(l, &p, 1); os_reset(&l->os); tp_reset(&l->tpS); tp_reset(&l->tpF); tp_reset(&l->tpZ);
  dl2_reset(&l->aS); dl2_reset(&l->aF); dl2_reset(&l->aFl); dl2_reset(&l->aZ); dl2_reset(&l->dIn); for (int i = 0; i < 4; i++) dl_reset(&l->wDel2[i]);
  dl_reset(&l->reqDl); l->pv = l->pvF = l->pvZ = 0;
  dl_reset(&l->rqD[0]); dl_reset(&l->rqD[1]); dl_reset(&l->trDl);
  for (int c = 0; c < 2; c++) l->Fpv[c] = l->FpvF[c] = l->Frm[c] = l->Frf[c] = l->Frs[c] = l->Fhc[c] = 0; l->Fts = 0;
}
/* the limiter's block, in stages (the same steps as mfx.js MasterLim.process, sample by sample, regrouped): the gain
   computers do not feed back into what they read, so each runs over the whole block in a tight loop (la_block, its
   state in registers) between the stages that make their inputs and use their outputs; every value is the script's */
static void lim_tail(Lim *l, v2 *x, int n, const double *TR);
static void lim_full(Lim *l, v2 *x, int n);
static void lim_run(Lim *l, v2 *x, int n) {
  const LimP *p = &l->p; double lnC = l->lnC;
  if (l->cap < n) { b8_free(l->tA); b8_free(l->wk); l->cap = n; l->tA = b8_alloc(sizeof(v2) * n * 5); l->wk = b8_alloc(sizeof(double) * n * 24); }
  if (l->full) { lim_full(l, x, n); return; }
  if (l->cap < n) { b8_free(l->tA); b8_free(l->wk); l->cap = n; l->tA = b8_alloc(sizeof(v2) * n * 5); l->wk = b8_alloc(sizeof(double) * n * 24); }
  v2 *A = l->tA, *Y = A + n, *LO = Y + n, *YR = LO + n, *DI = YR + n; double *W = l->wk, *SC = W, *WD0 = W + n, *WD1 = W + 2 * n, *WD2 = W + 3 * n, *TRD = W + 4 * n, *FI = W + 5 * n, *RQ = W + 12 * n;
  v2 gI = S2(l->gIn);
  /* detection: the level, the bands, the transients; the slow stage's demand (its computer's input) */
  for (int i = 0; i < n; i++) {
    v2 xx = x[i] * gI; double x0 = xx[0], x1 = xx[1];
    v2 t = tp_run(&l->tpS, xx); double lv = p->tp ? jmax(t[0], t[1]) : jmax(m_fabs(l->tpS.b[l->tpS.i + TPD][0]), m_fabs(l->tpS.b[l->tpS.i + TPD][1]));
    double lvI = lv; if (l->pv > lv) lv = l->pv; l->pv = lvI;
    double mono = (x0 + x1) * 0.5, lo = bq_run(&l->xo[0][1], bq_run(&l->xo[0][0], mono)), lm = bq_run(&l->xo[1][1], bq_run(&l->xo[1][0], mono)), *E = l->env, eAt = l->eAt, eRl = l->eRl;
    double b0 = m_fabs(lo), b1 = m_fabs(lm - lo), b2 = m_fabs(mono - lm);
    E[0] = b0 > E[0] ? E[0] + (b0 - E[0]) * eAt : E[0] * eRl; E[1] = b1 > E[1] ? E[1] + (b1 - E[1]) * eAt : E[1] * eRl; E[2] = b2 > E[2] ? E[2] + (b2 - E[2]) * eAt : E[2] * eRl;
    double tot = E[0] + E[1] + E[2];
    double am = jmax(m_fabs(x0), m_fabs(x1));
    l->eF = am > l->eF ? l->eF + (am - l->eF) * l->tAt : l->eF * l->tRf;
    l->eS = am > l->eS ? l->eS + (am - l->eS) * l->tSa : l->eS * l->tSr;
    double tr = 0; if (l->eF > 1e-6) { double d = (dBv(l->eF) - dBv(l->eS + 1e-9) - p->tThr) / 6 * l->boost; tr = clampd(d, 0, 1); }
    double w0 = tot > 1e-9 ? E[0] / tot : 0, w1 = tot > 1e-9 ? E[1] / tot : 1, w2 = tot > 1e-9 ? E[2] / tot : 0;
    double T0 = lnC + (l->clipDb + tr * l->tClipDb) * LN10_20;
    double Ts = T0 + (l->balDb + tr * l->tFastDb) * LN10_20;
    double dmd = lv > 0 ? jmax(0, m_log(lv) - Ts) : 0;
    l->rm = jmax(dmd, l->rm * l->aRel); l->rf = jmax(dmd, l->rf * l->aFr);
    l->rs = dmd > l->rs ? l->rs + (dmd - l->rs) * l->cAtk : l->rs * l->aSlow;
    double rel = l->rm * (1 - l->autoA) + jmax(l->rf, l->rs) * l->autoA;
    SC[i] = -jmax(dmd, rel);
    WD0[i] = dl_put(&l->wDel2[0], w0); WD1[i] = dl_put(&l->wDel2[1], w1); WD2[i] = dl_put(&l->wDel2[2], w2); TRD[i] = dl_put(&l->wDel2[3], tr);
    YR[i] = dl2_put(&l->aS, xx); DI[i] = dl2_put(&l->dIn, xx);
  }
  la_block(l->sc, SC, SC, n);
  /* the slow stage's gain; the fast stage's need, shared out to the bands' computers by the weights */
  for (int i = 0; i < n; i++) {
    double gS = SC[i], T0d = lnC + (l->clipDb + TRD[i] * l->tClipDb) * LN10_20;
    double eg = m_exp(gS); if (-gS > l->ms_) l->ms_ = -gS;
    v2 y = YR[i] * S2(eg); double y0 = y[0], y1 = y[1]; Y[i] = y;
    double req, lo0 = 0, lo1 = 0;
    if (l->hasFa) {
      lo0 = bq_run(&l->fab[0][1], bq_run(&l->fab[0][0], y0)); lo1 = bq_run(&l->fab[1][1], bq_run(&l->fab[1][0], y1)); LO[i] = V2(lo0, lo1);
      double T = m_exp(T0d);
      req = m_log(jmax(1e-9, jmin(limNeed(y0, lo0, T), limNeed(y1, lo1, T)))); tp_run(&l->tpF, y); req = dl_put(&l->reqDl, req);
    } else {
      v2 f = tp_run(&l->tpF, y); double fl = p->tp ? jmax(f[0], f[1]) : jmax(m_fabs(l->tpF.b[l->tpF.i + TPD][0]), m_fabs(l->tpF.b[l->tpF.i + TPD][1]));
      double fI = fl; if (l->pvF > fl) fl = l->pvF; l->pvF = fI;
      req = fl > 0 ? jmin(0, T0d - m_log(fl)) : 0;
    }
    double td = TRD[i], r0 = req * (1 - td), r1 = req * td;
    FI[i] = r0 * WD0[i]; FI[n + i] = r0 * WD1[i]; FI[2 * n + i] = r0 * WD2[i]; FI[3 * n + i] = r1 * WD0[i]; FI[4 * n + i] = r1 * WD1[i]; FI[5 * n + i] = r1 * WD2[i];
  }
  for (int k = 0; k < 6; k++) la_block(l->fc[k], FI + k * n, FI + k * n, n);
  for (int i = 0; i < n; i++) {
    double gF = 0;
    gF += FI[i]; gF += FI[3 * n + i]; gF += FI[n + i]; gF += FI[4 * n + i]; gF += FI[2 * n + i]; gF += FI[5 * n + i];
    if (-gF > l->mf_) l->mf_ = -gF;
    double ef = m_exp(gF); v2 dd = dl2_put(&l->aF, Y[i]);
    if (l->hasFa) { v2 ll = dl2_put(&l->aFl, LO[i]); A[i] = ll + (dd - ll) * S2(ef); }
    else A[i] = dd * S2(ef);
  }
  lim_tail(l, x, n, 0);
  (void)RQ;
}
/* the clipper, the safety stage, the ceiling, gain match, delta, the transients' listen (TR: their amount, the full
   limiter's; mfx.js MasterLim.tail). A: the fast stage's output, DI: the input delayed (l->tA's layout) */
static void lim_tail(Lim *l, v2 *x, int n, const double *TR) {
  const LimP *p = &l->p; double C = l->C; int lsn = TR && p->tLsn;
  v2 *A = l->tA, *Y = A + n, *DI = Y + 3 * n; double *ZI = l->wk + 11 * n;
  /* the clipper, oversampled; its distortion kept above Clip Above when that is set */
  int Q = l->osQ, m = n * Q; v2 *U = os_up(&l->os, A, n); double kw = jmin(3, l->clipDb + l->tClipDb), a = C * lin(-kw), span = C - a;
  double cm = l->mc_;
  for (int i = 0; i < m; i++) {
    for (int c = 0; c < 2; c++) {
      double xv = U[i][c], ax = xv < 0 ? -xv : xv, yv = xv;
      if (ax > a) { yv = span > 1e-9 ? (xv < 0 ? -1 : 1) * (a + span * m_tanh((ax - a) / span)) : (xv < 0 ? -C : C); if (ax > C) { double r = ax / m_fabs(yv); if (r > cm) cm = r; } }
      if (l->hasCa) yv = xv + bq_run(&l->cab[c], yv - xv);
      U[i][c] = yv;
    }
  }
  l->mc_ = cm;
  os_down(&l->os, U, n, A);
  /* the safety stage at the ceiling (true peak), the sample ceiling, gain match, delta */
  for (int i = 0; i < n; i++) {
    v2 aa = A[i]; v2 t = tp_run(&l->tpZ, aa); double lv = jmax(t[0], t[1]);
    if (!p->tp) { TP2 *Z = &l->tpZ; lv = jmax(m_fabs(Z->b[Z->i + Z->d][0]), m_fabs(Z->b[Z->i + Z->d][1])); }
    double lZ = lv; if (l->pvZ > lv) lv = l->pvZ; l->pvZ = lZ;
    ZI[i] = lv > l->Cz ? l->lnCz - m_log(lv) : 0; Y[i] = dl2_put(&l->aZ, aa);
  }
  la_block(l->zc, ZI, ZI, n);
  double gm = p->gm ? 1 / l->gIn : 1;
  for (int i = 0; i < n; i++) {
    double gZ = m_exp(ZI[i]);
    v2 o = Y[i] * S2(gZ); double o0 = clampd(o[0], -C, C), o1 = clampd(o[1], -C, C);
    v2 ii = DI[i];
    if (p->delta) { o0 = ii[0] - o0; o1 = ii[1] - o1; }
    if (TR) { double t = dl_put(&l->trDl, TR[i]); if (lsn) { double u = t / l->gIn; x[i] = V2(ii[0] * u, ii[1] * u); continue; } }
    x[i] = V2(o0 * gm, o1 * gm);
  }
}

/* the full limiter (mfx.js MasterLim.processFull, the same steps regrouped in stages as lim_run): each side's slow
   stage linked by kR, its fast stage by kT (the low band's linked, Linked Lows), the release shaped, the transients'
   detector filtered and softened, their amount kept for the listen */
static void lim_full(Lim *l, v2 *x, int n) {
  const LimP *p = &l->p; double lnC = l->lnC, kR = l->kR, kT = l->kT, cv = l->cv; int shp = cv < 1 || l->Hd > 0;
  v2 *A = l->tA, *Y = A + n, *LO = Y + n, *YR = LO + n, *DI = YR + n;
  double *W = l->wk, *S0 = W, *S1 = W + n, *WD0 = W + 2 * n, *WD1 = W + 3 * n, *WD2 = W + 4 * n, *TRD = W + 5 * n, *TR = W + 6 * n, *FI = W + 12 * n;
  v2 gI = S2(l->gIn);
  for (int i = 0; i < n; i++) {
    v2 xx = x[i] * gI; double x0 = xx[0], x1 = xx[1];
    v2 t = tp_run(&l->tpS, xx);
    double l0 = p->tp ? t[0] : m_fabs(l->tpS.b[l->tpS.i + TPD][0]), l1 = p->tp ? t[1] : m_fabs(l->tpS.b[l->tpS.i + TPD][1]);
    double i0 = l0, i1 = l1; if (l->Fpv[0] > l0) l0 = l->Fpv[0]; if (l->Fpv[1] > l1) l1 = l->Fpv[1]; l->Fpv[0] = i0; l->Fpv[1] = i1;
    double lvL = jmax(l0, l1);
    double mono = (x0 + x1) * 0.5, lo = bq_run(&l->xo[0][1], bq_run(&l->xo[0][0], mono)), lm = bq_run(&l->xo[1][1], bq_run(&l->xo[1][0], mono)), *E = l->env, eAt = l->eAt, eRl = l->eRl;
    double b0 = m_fabs(lo), b1 = m_fabs(lm - lo), b2 = m_fabs(mono - lm);
    E[0] = b0 > E[0] ? E[0] + (b0 - E[0]) * eAt : E[0] * eRl; E[1] = b1 > E[1] ? E[1] + (b1 - E[1]) * eAt : E[1] * eRl; E[2] = b2 > E[2] ? E[2] + (b2 - E[2]) * eAt : E[2] * eRl;
    double tot = E[0] + E[1] + E[2];
    double h0 = l->hasTh ? bq_run(&l->th[0], x0) : x0, h1 = l->hasTh ? bq_run(&l->th[1], x1) : x1, am = jmax(m_fabs(h0), m_fabs(h1));
    l->eF = am > l->eF ? l->eF + (am - l->eF) * l->tAt : l->eF * l->tRf;
    l->eS = am > l->eS ? l->eS + (am - l->eS) * l->tSa : l->eS * l->tSr;
    double tr = 0; if (l->eF > 1e-6) { double d = (dBv(l->eF) - dBv(l->eS + 1e-9) - p->tThr) / 6 * l->boost; tr = clampd(d, 0, 1); }
    if (l->kSo < 1) { l->Fts += l->kSo * (tr - l->Fts); tr = l->Fts; }
    TR[i] = tr;
    double w0 = tot > 1e-9 ? E[0] / tot : 0, w1 = tot > 1e-9 ? E[1] / tot : 1, w2 = tot > 1e-9 ? E[2] / tot : 0;
    double T0 = lnC + (l->clipDb + tr * l->tClipDb) * LN10_20;
    double Ts = T0 + (l->balDb + tr * l->tFastDb) * LN10_20;
    double dL = lvL > 0 ? jmax(0, m_log(lvL) - Ts) : 0;
    WD0[i] = dl_put(&l->wDel2[0], w0); WD1[i] = dl_put(&l->wDel2[1], w1); WD2[i] = dl_put(&l->wDel2[2], w2); TRD[i] = dl_put(&l->wDel2[3], tr);
    for (int c = 0; c < 2; c++) {
      double lc = c ? l1 : l0, dO = lc > 0 ? jmax(0, m_log(lc) - Ts) : 0, dmd = kR == 1 ? dL : kR * dL + (1 - kR) * dO;
      double rm = l->Frm[c];
      if (!shp) rm = jmax(dmd, rm * l->aRel);
      else if (dmd >= rm) { rm = dmd; l->Fhc[c] = l->Hd; }
      else if (l->Fhc[c] > 0) { l->Fhc[c]--; rm = jmax(dmd, rm * l->aHold); }
      else { double e = rm * l->aRel, ll = jmax(0, rm - l->dRl); rm = jmax(dmd, cv * e + (1 - cv) * ll); }
      l->Frm[c] = rm; l->Frf[c] = jmax(dmd, l->Frf[c] * l->aFr);
      l->Frs[c] = dmd > l->Frs[c] ? l->Frs[c] + (dmd - l->Frs[c]) * l->cAtk : l->Frs[c] * l->aSlow;
      double rel = rm * (1 - l->autoA) + jmax(l->Frf[c], l->Frs[c]) * l->autoA;
      (c ? S1 : S0)[i] = -jmax(dmd, rel);
    }
    YR[i] = dl2_put(&l->aS, xx); DI[i] = dl2_put(&l->dIn, xx);
  }
  la_block(l->sc, S0, S0, n); la_block(l->sc2, S1, S1, n);
  for (int i = 0; i < n; i++) {
    double g0 = S0[i], g1 = S1[i], T0d = lnC + (l->clipDb + TRD[i] * l->tClipDb) * LN10_20;
    if (-g0 > l->ms_) l->ms_ = -g0; if (-g1 > l->ms_) l->ms_ = -g1;
    v2 y = YR[i] * V2(m_exp(g0), m_exp(g1)); Y[i] = y;
    double rL, r[2];
    if (l->hasFa) {
      double T = m_exp(T0d), lo0 = bq_run(&l->fab[0][1], bq_run(&l->fab[0][0], y[0])), lo1 = bq_run(&l->fab[1][1], bq_run(&l->fab[1][0], y[1]));
      LO[i] = V2(lo0, lo1); double n0 = limNeed(y[0], lo0, T), n1 = limNeed(y[1], lo1, T); tp_run(&l->tpF, y);
      rL = dl_put(&l->reqDl, m_log(jmax(1e-9, jmin(n0, n1))));
      r[0] = dl_put(&l->rqD[0], m_log(jmax(1e-9, n0))); r[1] = dl_put(&l->rqD[1], m_log(jmax(1e-9, n1)));
    } else {
      v2 f = tp_run(&l->tpF, y); double fv[2];
      for (int c = 0; c < 2; c++) { double ff = p->tp ? f[c] : m_fabs(l->tpF.b[l->tpF.i + TPD][c]); double fI = ff; if (l->FpvF[c] > ff) ff = l->FpvF[c]; l->FpvF[c] = fI; fv[c] = ff; }
      double fl = jmax(fv[0], fv[1]); rL = fl > 0 ? jmin(0, T0d - m_log(fl)) : 0;
      r[0] = fv[0] > 0 ? jmin(0, T0d - m_log(fv[0])) : 0; r[1] = fv[1] > 0 ? jmin(0, T0d - m_log(fv[1])) : 0;
    }
    double td = TRD[i];
    for (int c = 0; c < 2; c++) {
      double req = kT == 1 ? rL : kT * rL + (1 - kT) * r[c], rl = p->llo ? rL : req;
      double r0 = req * (1 - td), r1 = req * td, q0 = rl * (1 - td), q1 = rl * td, *F = FI + 6 * c * n;
      F[i] = q0 * WD0[i]; F[3 * n + i] = q1 * WD0[i]; F[n + i] = r0 * WD1[i]; F[4 * n + i] = r1 * WD1[i]; F[2 * n + i] = r0 * WD2[i]; F[5 * n + i] = r1 * WD2[i];
    }
  }
  for (int k = 0; k < 6; k++) { la_block(l->fc[k], FI + k * n, FI + k * n, n); la_block(l->fc2[k], FI + (6 + k) * n, FI + (6 + k) * n, n); }
  for (int i = 0; i < n; i++) {
    double gmx = 0, ef[2];
    for (int c = 0; c < 2; c++) {
      const double *F = FI + 6 * c * n; double gF = 0;
      gF += F[i]; gF += F[3 * n + i]; gF += F[n + i]; gF += F[4 * n + i]; gF += F[2 * n + i]; gF += F[5 * n + i];
      if (-gF > gmx) gmx = -gF; ef[c] = m_exp(gF);
    }
    if (gmx > l->mf_) l->mf_ = gmx;
    v2 dd = dl2_put(&l->aF, Y[i]), e = V2(ef[0], ef[1]);
    if (l->hasFa) { v2 ll = dl2_put(&l->aFl, LO[i]); A[i] = ll + (dd - ll) * e; }
    else A[i] = dd * e;
  }
  lim_tail(l, x, n, TR);
}

/* ---------------- loudness (ITU-R BS.1770-4 / EBU R128) and true peak ---------------- */
typedef struct Loud { double sr, acc, ring[30], tp; int blk, cnt, ri, nb, ng, gcap; double *gates; BQ f[2][2]; TP2 tps; } Loud;
static void loud_init(Loud *L, double sr) {
  L->sr = sr;
  double f0 = 1681.974450955533, Gd = 3.999843853973347, Q = 0.7071752369554196, K = m_tan(PI * f0 / sr);
  double Vh = m_pow(10, Gd / 20), Vb = m_pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
  double c1[5] = { (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0 };
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = m_tan(PI * f0 / sr);
  double d = 1 + K / Q + K * K, c2[5] = { 1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d };
  for (int s = 0; s < 2; s++) for (int k = 0; k < 5; k++) { L->f[s][0].c[k] = c1[k]; L->f[s][1].c[k] = c2[k]; }
  L->blk = (int)js_round(sr / 10); tp_init(&L->tps, 0);
}
static void loud_reset(Loud *L) { L->acc = 0; L->cnt = 0; memset(L->ring, 0, sizeof L->ring); L->ri = 0; L->nb = 0; L->ng = 0; L->tp = 0; for (int s = 0; s < 2; s++) for (int q = 0; q < 2; q++) L->f[s][q].z1 = L->f[s][q].z2 = 0; tp_reset(&L->tps); }
static double loud_mean(Loud *L, int k) { int n = k < L->nb ? k : L->nb; if (!n) return 0; double s = 0; for (int j = 1; j <= n; j++) s += L->ring[(L->ri - j + 30) % 30]; return s / n; }
static void loud_run(Loud *L, const v2 *x, int n) {
  for (int i = 0; i < n; i++) {
    double l = x[i][0], r = x[i][1];
    double a = bq_run(&L->f[0][1], bq_run(&L->f[0][0], l)), b = bq_run(&L->f[1][1], bq_run(&L->f[1][0], r));
    L->acc += a * a + b * b;
    v2 t2 = tp_run(&L->tps, x[i]); double t = jmax(t2[0], t2[1]); if (t > L->tp) L->tp = t;
    if (++L->cnt == L->blk) {
      L->ring[L->ri] = L->acc / L->blk; L->ri = (L->ri + 1) % 30; L->nb++; L->acc = 0; L->cnt = 0;
      if (L->nb >= 4) { double e = loud_mean(L, 4); if (e > 1e-7) { if (L->ng == L->gcap) { int nc = L->gcap ? L->gcap * 2 : 256; double *g = b8_alloc(sizeof(double) * nc); if (L->ng) memcpy(g, L->gates, sizeof(double) * L->ng); b8_free(L->gates); L->gates = g; L->gcap = nc; } L->gates[L->ng++] = e; } }
    }
  }
}
static double lufs(double e) { return e > 0 ? -0.691 + 10 * m_log10(e) : -1.0 / 0.0; }
static double loud_int(Loud *L) { if (!L->ng) return -1.0 / 0.0; double s = 0; for (int i = 0; i < L->ng; i++) s += L->gates[i]; double rel = s / L->ng * 0.1, t = 0; int c = 0; for (int i = 0; i < L->ng; i++) if (L->gates[i] > rel) { t += L->gates[i]; c++; } return c ? lufs(t / c) : -1.0 / 0.0; }

/* ---------------- the chain ---------------- */
typedef struct Mod { int k, on, lat, idle, warm; double w, io[4]; Dl2 dry; void *m; } Mod;
typedef struct Chain { double sr, xf, inPk[2], met[16]; int nm, lat, cap; Mod mods[3]; Loud loud; v2 *a, *da; float *io; } Chain;
/* a chain: eq 0 none, 1 natural, 2 linear phase; comp 0 none or its oversampling; lim 0 none or its oversampling */
B8_EXPORT(mfx_new) Chain *mfx_new(double sr, int eq, int comp, int lim, int clook) {
  if (!tabOK) return 0;
  Chain *c = b8_alloc(sizeof(Chain)); c->sr = sr;
  if (eq) { Mod *x = &c->mods[c->nm++]; x->k = 0; x->m = eq_new(sr, eq == 2); x->lat = ((EQ *)x->m)->lat; }
  if (comp) { Mod *x = &c->mods[c->nm++]; x->k = 1; x->m = comp_new(sr, comp, clook); x->lat = ((Comp *)x->m)->lat; }
  if (lim) { Mod *x = &c->mods[c->nm++]; x->k = 2; x->m = lim_new(sr, lim); x->lat = ((Lim *)x->m)->lat; }
  for (int i = 0; i < c->nm; i++) { dl2_init(&c->mods[i].dry, c->mods[i].lat); c->lat += c->mods[i].lat; }
  loud_init(&c->loud, sr); loud_reset(&c->loud);
  c->xf = 1 - m_exp(-1 / (0.012 * sr));
  return c;
}
static Mod *modOf(Chain *c, int k) { for (int i = 0; i < c->nm; i++) if (c->mods[i].k == k) return &c->mods[i]; return 0; }
B8_EXPORT(mfx_free) void mfx_free(Chain *c) {
  if (!c) return;
  for (int i = 0; i < c->nm; i++) { Mod *x = &c->mods[i]; if (x->k == 0) eq_free(x->m); else if (x->k == 1) comp_free(x->m); else lim_free(x->m); b8_free(x->dry.b); }
  b8_free(c->loud.tps.b); b8_free(c->loud.gates); b8_free(c->a); b8_free(c->da); b8_free(c->io); b8_free(c);
}
B8_EXPORT(mfx_lat) int mfx_lat(Chain *c) { return c->lat; }
B8_EXPORT(mfx_comp) Comp *mfx_comp(Chain *c) { Mod *x = modOf(c, 1); return x ? x->m : 0; }
/* an insert on or bypassed; first: as the chain is made (no crossfade) */
B8_EXPORT(mfx_on) void mfx_on(Chain *c, int k, int on, int first) { Mod *x = modOf(c, k); if (!x) return; x->on = on; if (first) x->w = on ? 1 : 0; }
/* the EQ's output gain, mid / side, then each band (mfx.js MasterEQ.set) */
B8_EXPORT(mfx_eq_set) void mfx_eq_set(Chain *c, double gOut, int ms, int first) { Mod *x = modOf(c, 0); if (!x) return; EQ *e = x->m; e->gOut = gOut; if (first) e->gCur = gOut; e->ms = ms; }
B8_EXPORT(mfx_eq_band) void mfx_eq_band(Chain *c, int i, int t, int on, int ch, double f, double g, double q, double s, int first) {
  Mod *x = modOf(c, 0); if (!x) return; EQ *e = x->m; if (e->lin) return; EqBand *B = &e->B[i];
  EqVal b = { t, on, ch, f, g, q, s }; B->tgt = b; B->hasT = 1;
  if (first || t != B->cur.t || s != B->cur.s || on != B->cur.on || ch != B->cur.ch) {
    EqVal was = B->cur; B->cur = b;
    if (!first && on && was.on && t == was.t) { B->cur.f = was.f; B->cur.g = was.g; B->cur.q = was.q; }
    eq_make(e, B, 1);
  }
}
/* the linear-phase EQ's kernels (mfx.js eqKernel: M, and S or none), n floats each, copied */
B8_EXPORT(mfx_eq_kernel) void mfx_eq_kernel(Chain *c, const float *M, const float *S, int n) {
  Mod *x = modOf(c, 0); if (!x) return; EQ *e = x->m; if (!e->lin) return;
  Kern k; k.M = b8_alloc(sizeof(float) * n); memcpy(k.M, M, sizeof(float) * n); k.S = 0; if (S) { k.S = b8_alloc(sizeof(float) * n); memcpy(k.S, S, sizeof(float) * n); }
  if (e->hasKern) { if (e->hasOld) eq_kfree(&e->old); e->old = e->kern; e->hasOld = 1; e->fade = LP_P * 4; }
  e->kern = k; e->hasKern = 1;
}
B8_EXPORT(mfx_lim_set) void mfx_lim_set(Chain *c, double gain, double out, int tp, double rel, double aut, double bal, double clip, double fa, double ca, double x1, double x2,
  double la0, double la1, double la2, double lt0, double lt1, double lt2, double tThr, double tBoost, double tFast, double tClip, int gm, int delta, int fresh,
  double lkT, double lkR, int llo, double rCv, double rHold, double tDur, double tSoft, double tHp, int tLsn) {
  Mod *x = modOf(c, 2); if (!x) return;
  LimP p = { gain, out, rel, aut, bal, clip, fa, ca, x1, x2, { la0, la1, la2 }, { lt0, lt1, lt2 }, tThr, tBoost, tFast, tClip, tp, gm, delta, lkT, lkR, rCv, rHold, tDur, tSoft, tHp, llo, tLsn };
  lim_set(x->m, &p, fresh);
}
B8_EXPORT(mfx_reset) void mfx_reset(Chain *c) {
  for (int i = 0; i < c->nm; i++) { Mod *x = &c->mods[i]; if (x->k == 0) eq_reset(x->m); else if (x->k == 1) comp_reset(x->m); else lim_reset(x->m); dl2_reset(&x->dry); x->w = x->on ? 1 : 0; x->idle = 0; x->warm = 0; }
  loud_reset(&c->loud);
}
B8_EXPORT(mfx_reset_loud) void mfx_reset_loud(Chain *c) { loud_reset(&c->loud); }
/* the page's buffers for n samples: L, R, the input tap, the EQ's tap (floats, n each, one after another) */
B8_EXPORT(mfx_io) float *mfx_io(Chain *c, int n) {
  if (c->cap < n) { b8_free(c->a); b8_free(c->da); b8_free(c->io); c->cap = n; c->a = b8_alloc(sizeof(v2) * n); c->da = b8_alloc(sizeof(v2) * n); c->io = b8_alloc(sizeof(float) * 4 * n); }
  return c->io;
}
/* n samples in place (mfx_io; stereo: 0 the left only, as both sides), taps: bit 1 the input's, bit 2 the EQ's output's */
B8_EXPORT(mfx_process) void mfx_process(Chain *c, int n, int stereo, int taps) {
  mfx_io(c, n); float *L = c->io, *R = L + c->cap, *T0 = R + c->cap, *T1 = T0 + c->cap; v2 *ab = c->a, *dd = c->da;
  for (int i = 0; i < n; i++) { double a = L[i], b = stereo ? R[i] : L[i]; ab[i] = V2(a, b); double x = m_fabs(a), y = m_fabs(b); if (x > c->inPk[0]) c->inPk[0] = x; if (y > c->inPk[1]) c->inPk[1] = y; }
  if (taps & 1) for (int i = 0; i < n; i++) T0[i] = (float)((ab[i][0] + ab[i][1]) * 0.5);
  for (int j = 0; j < c->nm; j++) {
    Mod *x = &c->mods[j];
    for (int o = 0; o < 4; o += 2) {
      if (o == 2) {
        double t = x->on ? 1 : 0;
        /* bypassed and faded out: the insert rests (the dry alone); on again: reset, run unheard for its latency + 50 ms,
           then the crossfade (as the script's MasterChain.process) */
        if (t == 0 && x->w == 0) { x->idle = 1; x->warm = 0; for (int i = 0; i < n; i++) ab[i] = dd[i]; }
        else if (x->idle) { x->idle = 0; if (x->k == 0) eq_reset(x->m); else if (x->k == 1) comp_reset(x->m); else lim_reset(x->m); x->warm = x->lat + (int)m_floor(c->sr * 0.05); }
        if (x->idle) { }
        else if (x->warm > 0) {
          if (x->k == 0) { EQ *e = x->m; if (e->lin) eq_conv(e, ab, n); else eq_nat(e, ab, n); } else if (x->k == 1) comp_run(x->m, ab, n); else lim_run(x->m, ab, n);
          for (int i = 0; i < n; i++) ab[i] = dd[i];
          x->warm = x->warm > n ? x->warm - n : 0;
        } else {
        if (x->k == 0) { EQ *e = x->m; if (e->lin) eq_conv(e, ab, n); else eq_nat(e, ab, n); } else if (x->k == 1) comp_run(x->m, ab, n); else lim_run(x->m, ab, n);
        if (!(x->w == t && t == 1)) {
          double w = x->w, k = c->xf;
          for (int i = 0; i < n; i++) { w += (t - w) * k; if (m_fabs(t - w) < 1e-5) w = t; double s = m_sin(w * PI / 2), co = m_cos(w * PI / 2); ab[i] = ab[i] * S2(s) + dd[i] * S2(co); }
          x->w = w;
        }
        }
      }
      double p = x->io[o], q = x->io[o + 1];
      for (int i = 0; i < n; i++) { double a = ab[i][0], b = ab[i][1], u = a < 0 ? -a : a, v = b < 0 ? -b : b; if (u > p) p = u; if (v > q) q = v; }
      x->io[o] = p; x->io[o + 1] = q;
      if (o == 0) for (int i = 0; i < n; i++) dd[i] = dl2_put(&x->dry, ab[i]);
    }
    if (x->k == 0 && (taps & 2)) for (int i = 0; i < n; i++) T1[i] = (float)((ab[i][0] + ab[i][1]) * 0.5);
  }
  loud_run(&c->loud, ab, n);
  for (int i = 0; i < n; i++) { L[i] = (float)ab[i][0]; R[i] = (float)ab[i][1]; }
}
/* the meters (and their peaks cleared): the input's peaks, each insert's in / out peaks, the compressor's reduction,
   the limiter's (slow, fast, clip ratio), the loudness (momentary, short-term, integrated, true peak) — linear / raw */
B8_EXPORT(mfx_meters) double *mfx_meters(Chain *c) {
  double *o = c->met; o[0] = c->inPk[0]; o[1] = c->inPk[1]; c->inPk[0] = c->inPk[1] = 0;
  for (int k = 0; k < 3; k++) { Mod *x = modOf(c, k); for (int j = 0; j < 4; j++) { o[2 + 4 * k + j] = x ? x->io[j] : 0; if (x) x->io[j] = 0; } }
  return o;
}
B8_EXPORT(mfx_meter2) double mfx_meter2(Chain *c, int w) {
  Mod *x; Loud *L = &c->loud;
  switch (w) {
    case 0: case 1: { x = modOf(c, 1); if (!x) return 0; Comp *C = x->m; double g = C->gr[w]; C->gr[w] = 0; return g; }
    case 2: { x = modOf(c, 2); if (!x) return 0; Lim *l = x->m; double v = l->ms_ * 20 / 2.302585092994046; l->ms_ = 0; return v; }
    case 3: { x = modOf(c, 2); if (!x) return 0; Lim *l = x->m; double v = l->mf_ * 20 / 2.302585092994046; l->mf_ = 0; return v; }
    case 4: { x = modOf(c, 2); if (!x) return 0; Lim *l = x->m; double v = l->mc_ > 1 ? dBv(l->mc_) : 0; l->mc_ = 0; return v; }
    case 5: return L->nb >= 4 ? lufs(loud_mean(L, 4)) : -1.0 / 0.0;
    case 6: return L->nb >= 30 ? lufs(loud_mean(L, 30)) : L->nb >= 4 ? lufs(loud_mean(L, L->nb)) : -1.0 / 0.0;
    case 7: return loud_int(L);
    case 8: return dBv(L->tp);
  }
  return 0;
}
