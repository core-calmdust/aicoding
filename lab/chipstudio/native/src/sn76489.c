/* BIT8YTE — the SN76489 (sn76489.js): three tones and the noise, 2 dB attenuation steps. */
#include "chips.h"
static double VOL[16]; static int vdone = 0;
void sn_reset(Sn *c) {
  for (int k = 0; k < 3; k++) c->per[k] = 0x400; for (int k = 0; k < 4; k++) c->att[k] = 15; c->ctl = 0; c->st = 0xFF;
  c->out[0] = c->out[1] = c->out[2] = 1; c->out[3] = 0; for (int k = 0; k < 4; k++) c->nx[k] = 0; c->lfsr = 0x8000; c->nff = 0; c->oL = 0; c->oR = 0;
}
void sn_init(Sn *c, Blip *L, Blip *R, double clock, double unit) {
  if (!vdone) { vdone = 1; for (int a = 0; a < 16; a++) VOL[a] = a == 15 ? 0 : m_pow(10, -0.1 * a); }
  memset(c, 0, sizeof *c); c->L = L; c->R = R; c->u = unit * 16 / (clock ? clock : 3579545); c->g = 1; c->K = 0.05; sn_reset(c);
}
static int p(Sn *c, int k) { int v = c->per[k]; return v == 0 ? 0x400 : v; }
static int nper(Sn *c) { int r = c->ctl & 3; return r == 3 ? p(c, 2) : 0x10 << r; }
static void emit(Sn *c, double t) {
  double l = 0, r = 0; int m = c->mute;
  for (int k = 0; k < 4; k++) {
    double v = VOL[c->att[k]]; int hold = k < 3 && c->per[k] == 1; double s = hold ? v : (k < 3 ? (c->out[k] ? v : -v) : (c->lfsr & 1 ? v : -v));
    if (m >> k & 1) continue;
    double o = c->dc && hold ? 0 : s;
    if (c->st >> (k + 4) & 1) l += o; if (c->st >> k & 1) r += o;
  }
  double g = c->K * c->g; l *= g; r *= g;
  if (c->R) { if (l != c->oL) { blip_add(c->L, t, l - c->oL); c->oL = l; } if (r != c->oR) { blip_add(c->R, t, r - c->oR); c->oR = r; } }
  else { double s = (l + r) * 0.5; if (s != c->oL) { blip_add(c->L, t, s - c->oL); c->oL = s; } }
}
static void noiseEdge(Sn *c) {
  c->nff ^= 1; if (!c->nff) return;
  int x = c->lfsr, fb = c->ctl & 4 ? ((x & 1) ^ ((x >> 3) & 1)) : x & 1;
  c->lfsr = (x >> 1) | (fb << 15);
}
void sn_run(Sn *c, double tEnd) {
  for (;;) {
    double tn = tEnd; int w = -1;
    for (int k = 0; k < 4; k++) if (c->nx[k] < tn) { tn = c->nx[k]; w = k; }
    if (w < 0) break;
    if (w < 3) { c->out[w] ^= 1; c->nx[w] += p(c, w) * c->u; if (w == 2 && (c->ctl & 3) == 3) noiseEdge(c); }
    else { c->nx[3] += nper(c) * c->u; if ((c->ctl & 3) != 3) noiseEdge(c); }
    emit(c, tn);
  }
}
void sn_setReg(Sn *c, int r, int v, double t) {
  sn_run(c, t);
  if (r < 3) { c->per[r] = v & 0x3FF; }
  else if (r == 3) { c->ctl = v & 7; c->lfsr = 0x8000; }
  else if (r < 8) c->att[r - 4] = v & 15;
  else if (r == 8) c->st = v & 0xFF;
  for (int k = 0; k < 4; k++) { double lim = t + (k < 3 ? p(c, k) : nper(c)) * c->u; if (c->nx[k] > lim || c->nx[k] < t - 1e6) c->nx[k] = lim; }
  emit(c, t);
}
void sn_end(Sn *c, double len) { sn_run(c, len); for (int k = 0; k < 4; k++) c->nx[k] -= len; }
