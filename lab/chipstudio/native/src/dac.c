/* BIT8YTE — a bus's DAC model (dac.js DacFx, line for line): the converter, the circuit and the noise of the hardware a
   chip came out of, on the chip's own buffers, at a ratio, then the bus fader. The coefficients are made by the script
   (CS.dacCoefs) and handed over as they are, so the two play the same samples. */
#include "chips.h"

void dac_init(Dac *d, int seed) {
  memset(d, 0, sizeof *d);
  d->rng[0] = 0x9E3779B9u ^ (uint32_t)seed; d->rng[1] = 0x85EBCA6Bu ^ (uint32_t)seed;
  if (!d->rng[0]) d->rng[0] = 1; if (!d->rng[1]) d->rng[1] = 1;
  for (int h = 0; h < 6; h++) { d->hc[h] = 1; d->hs[h] = 0; }
  d->mixC = 0; d->gC = 1; d->gT = 1; d->on = 0;
}
static double q(const double *C, double x) {
  double t = C[5], s = C[6];
  if (t == 1 || t == 3) {
    double v = m_floor(x * s + 0.5); if (v > s - 1) v = s - 1; else if (v < -s) v = -s;
    double o = v / s; if (t == 3) o += (v >= 0 ? 0.5 : -0.5) / s; return o;
  }
  if (t == 2) {
    double v = m_floor(x * 32768); if (v > 32767) v = 32767; else if (v < -32768) v = -32768;
    int sh = 0; while ((v >= s || v < -s) && sh < 6) { v = m_floor(v / 2); sh++; }
    return v * m_pow(2, sh) / 32768;
  }
  if (t == 4) {
    int n = (int)C[26]; double N = m_pow(2, n); double c = m_floor((x + 1) * 0.5 * N); if (c > N - 1) c = N - 1; else if (c < 0) c = 0;
    int ci = (int)c; double w = 0; for (int i = 0; i < n; i++) if ((ci >> i) & 1) w += C[28 + i];
    return w / C[27] * 2 - 1;
  }
  return x;
}
static double noise(Dac *d, int sd) {
  uint32_t x = d->rng[sd]; x ^= x << 13; x ^= x >> 17; x ^= x << 5; d->rng[sd] = x;
  return (double)x / 4294967296.0 * 2 - 1;
}
void dac_run(Dac *d, float *A, float *B, int n) {
  const double *C = d->C; double mT = d->on ? C[2] : 0, m0 = d->mixC, g0 = d->gC, gT = d->gT;
  double inv = C[0], FS = C[1], og = C[3], dcA = C[4], t = C[5], hr = C[7], hpA = C[8], k = C[9], bb = C[10], tb = C[11], kn = C[12], lp = C[13];
  double b0 = C[14], b1 = C[15], b2 = C[16], a1 = C[17], a2 = C[18], xt = C[19], hiss = C[20], hum = C[21], atk = C[23], rel = d->fast ? m_pow(C[24], 15) : C[24], gk = C[25];   /* (stopped: 0.1 s, dac.js) */
  int H = (int)C[22];
  for (int i = 0; i < n; i++) {
    double u = (double)(i + 1) / n, mix = m0 + (mT - m0) * u, g = g0 + (gT - g0) * u;
    double hm = 0;
    if (hum != 0) { for (int h = 0; h < H; h++) { double c = d->hc[h], s = d->hs[h], cw = C[44 + h * 2], sw = C[45 + h * 2]; d->hc[h] = c * cw - s * sw; d->hs[h] = s * cw + c * sw; hm += d->hs[h] * C[56 + h]; } hm *= hum; }
    double d0 = 0, d1 = 0, w0 = 0, w1 = 0;
    for (int sd = 0; sd < (B ? 2 : 1); sd++) {
      float *X = sd ? B : A; double *S = d->S[sd]; double x = X[i] * inv;
      if (sd) d1 = x; else d0 = x;
      double y = dcA * (S[1] + x - S[0]); S[0] = x; S[1] = y;
      double ab = y < 0 ? -y : y, e = S[8]; e = ab > e ? e + (ab - e) * atk : e * rel; S[8] = e;
      double g0 = e * gk > 1 ? 1 : e * gk, gate = g0 * g0 * g0;
      if (hr != 0) {
        double ph = S[2] + hr;
        if (ph >= 1) { ph -= 1; double old = S[3], nw = t != 0 ? q(C, y) : y, tau = 1 - ph / hr; S[3] = nw; y = old * tau + nw * (1 - tau); } else y = S[3];
        S[2] = ph;
      } else if (t != 0) y = q(C, y);
      if (hiss != 0) y += hiss * gate * noise(d, sd);
      if (hpA != 0) { double z = hpA * (S[5] + y - S[4]); S[4] = y; S[5] = z; y = z; }
      if (k != 0) y = (m_tanh(k * (y + bb)) - tb) * kn;
      if (lp != 0) { double o = b0 * y + S[6]; S[6] = b1 * y - a1 * o + S[7]; S[7] = b2 * y - a2 * o; y = o; }
      if (hum != 0) y += hm * gate;
      if (sd) w1 = y; else w0 = y;
    }
    if (B) {
      double l = w0, r = w1, wl = l + xt * (r - l), wr = r + xt * (l - r);
      A[i] = (float)((d0 * (1 - mix) + wl * og * mix) * FS * g); B[i] = (float)((d1 * (1 - mix) + wr * og * mix) * FS * g);
    } else A[i] = (float)((d0 * (1 - mix) + w0 * og * mix) * FS * g);
  }
  d->mixC = mT; d->gC = gT;
  if (hum != 0) for (int h = 0; h < H; h++) { double r = m_sqrt(d->hc[h] * d->hc[h] + d->hs[h] * d->hs[h]); d->hc[h] /= r; d->hs[h] /= r; }
}
