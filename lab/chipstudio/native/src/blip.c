/* BIT8YTE — band-limited synthesis (blip.js): steps as integrated windowed-sinc impulses, and sampled chips through a
   Kaiser-windowed resampler (Blip.imp). */
#include "b8.h"

static float K[(BLIP_PH + 1) * BLIP_TAPS];
static int Kdone = 0;
static void kinit(void) {
  if (Kdone) return; Kdone = 1;
  const double fc = 0.46;
  for (int p = 0; p <= BLIP_PH; p++) {
    double fr = (double)p / BLIP_PH, sum = 0;
    for (int k = 0; k < BLIP_TAPS; k++) {
      double x = k - (BLIP_HALF - 1) - fr;
      double u = x / BLIP_HALF;
      double w = m_fabs(u) >= 1 ? 0 : 0.42 + 0.5 * m_cos(PI * u) + 0.08 * m_cos(2 * PI * u);
      double s = x == 0 ? 2 * fc : m_sin(2 * PI * fc * x) / (PI * x);
      K[p * BLIP_TAPS + k] = (float)(s * w); sum += s * w;
    }
    for (int k = 0; k < BLIP_TAPS; k++) K[p * BLIP_TAPS + k] = (float)(K[p * BLIP_TAPS + k] / sum);
  }
}

static double bessel0(double x) { double s = 1, t = 1; for (int k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; if (t < 1e-12 * s) break; } return s; }
#define PH2 256
/* the cache of kernels (shared by every Blip), by (r, sr) */
typedef struct RSC { double r, sr; int n; double delay; float *k; } RSC;
static RSC rsc[32]; static int nrsc = 0;
static Resamp resampler(double r, double sr) {
  for (int i = 0; i < nrsc; i++) if (rsc[i].r == r && rsc[i].sr == sr) { Resamp R = { rsc[i].r, sr, 0, rsc[i].n, PH2, rsc[i].delay, rsc[i].k }; return R; }
  double fin = 1 / r, pb = js_min(20000 / sr, 0.42 * js_min(1, fin)), sb = js_min(js_max(0.5, 1 - 20000 / sr), fin - pb), fc = (pb + sb) / 2, dw = js_max(0.02, sb - pb);
  double A = 80, beta = 0.1102 * (A - 8.7); int n = (int)m_ceil((A - 8) / (14.36 * dw)) + 2; double half = (double)(n - 1) / 2, I0 = bessel0(beta);
  float *k = (float *)b8_alloc(sizeof(float) * (PH2 + 2) * n);
  for (int p = 0; p <= PH2 + 1; p++) {
    double fr = (double)p / PH2, sum = 0;
    for (int j = 0; j < n; j++) {
      double x = j - fr - half, u = x / (half + 1);
      double w = m_fabs(u) >= 1 ? 0 : bessel0(beta * m_sqrt(1 - u * u)) / I0;
      double s = m_fabs(x) < 1e-9 ? 2 * fc : m_sin(2 * PI * fc * x) / (PI * x);
      k[p * n + j] = (float)(s * w); sum += s * w;
    }
    for (int j = 0; j < n; j++) k[p * n + j] = (float)(k[p * n + j] / sum);
  }
  if (nrsc < 32) { rsc[nrsc].r = r; rsc[nrsc].sr = sr; rsc[nrsc].n = n; rsc[nrsc].delay = half; rsc[nrsc].k = k; nrsc++; }
  Resamp R = { r, sr, 0, n, PH2, half, k }; return R;
}

void blip_init(Blip *b, double clock, double sr, int size) {
  kinit();
  b->f = sr / clock; b->sr = sr; b->size = size ? size : 4096;
  b->buf = (float *)b8_alloc(sizeof(float) * (b->size + BLIP_TAPS + 2)); b->acc = 0;
  b->ibuf = 0; b->ibufLen = 0; b->hasR = 0;
}
void blip_done(Blip *b) { b8_free(b->buf); b->buf = 0; if (b->ibuf) b8_free(b->ibuf); b->ibuf = 0; }

void blip_add(Blip *b, double t, double d) {
  if (d == 0) return;
  double x = t * b->f; int i = toi32(x); double fr = x - i;
  int p = toi32(fr * BLIP_PH + 0.5), base = p * BLIP_TAPS; float *B = b->buf;
  for (int k = 0; k < BLIP_TAPS; k++) B[i + k] = (float)(B[i + k] + d * K[base + k]);
}
static void blip_resamp(Blip *b, double per) {
  b->R = resampler(b->f * per, b->sr); b->R.per = per; b->hasR = 1;
  int need = b->size + b->R.n + 2;
  if (!b->ibuf || b->ibufLen < need) {
    float *o = b->ibuf; int ol = b->ibufLen;
    b->ibuf = (float *)b8_alloc(sizeof(float) * need); b->ibufLen = need;
    if (o) { int m = ol < need ? ol : need; memcpy(b->ibuf, o, sizeof(float) * m); b8_free(o); }
  }
}
void blip_imp(Blip *b, double t, double v, double per) {
  if (v == 0) return;
  if (!b->hasR || b->R.per != per) blip_resamp(b, per);
  const Resamp *R = &b->R;
  double x = t * b->f; int i = toi32(x); double q = (x - i) * R->ph; int p = toi32(q); double a = q - p;
  int N = R->n; const float *H = R->k; int b0 = p * N, b1 = b0 + N; float *I = b->ibuf; double w = v * R->r;
  for (int k = 0; k < N; k++) { double h0 = H[b0 + k]; I[i + k] = (float)(I[i + k] + w * (h0 + (H[b1 + k] - h0) * a)); }
}
/* blip_imp on two buffers of the same rate at once (a stereo chip's left and right): the kernel's interpolated taps
   worked out once for both; each side's sum the same, to the bit, as blip_imp's */
void blip_imp2(Blip *b, Blip *c, double t, double vl, double vr, double per) {
  if (vl == 0 || vr == 0) { blip_imp(b, t, vl, per); blip_imp(c, t, vr, per); return; }
  if (!b->hasR || b->R.per != per) blip_resamp(b, per);
  if (!c->hasR || c->R.per != per) blip_resamp(c, per);
  const Resamp *R = &b->R;
  double x = t * b->f; int i = toi32(x); double q = (x - i) * R->ph; int p = toi32(q); double a = q - p;
  int N = R->n; const float *H = R->k; int b0 = p * N, b1 = b0 + N; float *I = b->ibuf + i, *J = c->ibuf + i; double wl = vl * R->r, wr = vr * c->R.r;
  for (int k = 0; k < N; k++) { double h0 = H[b0 + k], h = h0 + (H[b1 + k] - h0) * a; I[k] = (float)(I[k] + wl * h); J[k] = (float)(J[k] + wr * h); }
}
void blip_read(Blip *b, float *out, int n, double g, int off) {
  float *B = b->buf; double a = b->acc;
  for (int i = 0; i < n; i++) { a += B[i]; out[off + i] = (float)(out[off + i] + a * g); }
  b->acc = a;
  memmove(B, B + n, sizeof(float) * (BLIP_TAPS + 2));
  memset(B + BLIP_TAPS + 2, 0, sizeof(float) * n);
  float *I = b->ibuf;
  if (I) {
    int L = b->ibufLen, m = L - n;
    for (int i = 0; i < n; i++) out[off + i] = (float)(out[off + i] + I[i] * g);
    memmove(I, I + n, sizeof(float) * (L - n));
    memset(I + m, 0, sizeof(float) * n);
  }
}
void blip_clear(Blip *b) { memset(b->buf, 0, sizeof(float) * (b->size + BLIP_TAPS + 2)); b->acc = 0; if (b->ibuf) memset(b->ibuf, 0, sizeof(float) * b->ibufLen); }
