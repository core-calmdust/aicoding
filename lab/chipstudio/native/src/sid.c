/* BIT8YTE — the SID (sid.js), written for this project from the chip's documented behaviour. */
#include "chips.h"
#define SID_CLOCK 1022727.0
static const int RATE[16] = { 9, 32, 63, 95, 149, 220, 267, 313, 392, 977, 1954, 3126, 3907, 11720, 19532, 31251 };
#define SUB 2
#define DIV 8
static void v_reset(SVoice *v) { memset(v, 0, sizeof *v); v->st = 2; v->lfsr = 0x7FFFF8; }
static int v_noise(const SVoice *v) { int r = v->lfsr; return ((r >> 20 & 1) << 11) | ((r >> 18 & 1) << 10) | ((r >> 14 & 1) << 9) | ((r >> 11 & 1) << 8) | ((r >> 9 & 1) << 7) | ((r >> 5 & 1) << 6) | ((r >> 2 & 1) << 5) | ((r & 1) << 4); }
static int v_wave(const SVoice *v, int rm) {
  int c = v->ctrl >> 4; if (!c) return -1;
  int a = v->acc, o = 0xFFF;
  if (c & 1) { int m = (a >> 23 ^ (v->ctrl & 4 ? rm : 0)) & 1; o &= ((m ? ~a : a) >> 11) & 0xFFF; }
  if (c & 2) o &= a >> 12;
  if (c & 4) o &= ((v->ctrl & 8) || (a >> 12) >= v->pw) ? 0xFFF : 0;
  if (c & 8) o &= v_noise(v);
  return o;
}
static void v_env(SVoice *v, int n) {
  int per = RATE[v->st == 0 ? v->ad >> 4 : v->st == 1 ? v->ad & 15 : v->sr & 15];
  int was = v->rc; v->rc += n;
  if (was < per && v->rc >= per) v->rc -= per;
  else { if (v->rc >= 0x8000) v->rc -= 0x8000; return; }
  if (v->st == 0) { v->ec = 0; if (++v->env >= 255) { v->env = 255; v->st = 1; } return; }
  int e = v->env, div = e >= 93 ? 1 : e >= 54 ? 2 : e >= 26 ? 4 : e >= 14 ? 8 : e >= 6 ? 16 : 30;
  if (++v->ec < div) return; v->ec = 0;
  if (v->st == 1) { if (e > (v->sr >> 4) * 17) v->env--; }
  else if (e > 0) v->env--;
}
static double cutoff(Sid *c, double x) { double t = x / 2047; return c->m8580 ? 30 + 11970 * t : 200 + 11800 * m_pow(t, 1.55); }
static void coef(Sid *c) {
  double fs = SID_CLOCK / DIV, f = js_min(cutoff(c, c->fc), fs / 7);
  c->f1 = 2 * m_sin(PI * f / fs);
  double Q = c->m8580 ? 0.707 * m_pow(2, c->res / 7.5) : 0.707 + c->res * 0.11;
  c->q = 1 / Q;
}
void sid_setModel(Sid *c, int m8580) { c->m8580 = m8580; coef(c); }
static void sid_reset(Sid *c) {
  for (int k = 0; k < 3; k++) v_reset(&c->v[k]);
  c->fc = 0; c->res = 0; c->route = 0; c->mode = 0; c->vol = 0; c->lp = 0; c->bp = 0; c->next = 0; c->o = 0; coef(c);
}
void sid_init(Sid *c, Blip *L, int m8580, double unit) {
  memset(c, 0, sizeof *c); c->L = L; c->u = unit / SID_CLOCK; c->step = c->u * DIV; c->g = 1; c->K = 0.12; c->m8580 = m8580; sid_reset(c);
}
static double tick(Sid *c) {
  SVoice *V = c->v; const int n = DIV / SUB; int m = c->mute, dc = c->dc;
  double sf = 0, sd = 0, acc[3] = { 0, 0, 0 };
  for (int s = 0; s < n; s++) {
    for (int k = 0; k < 3; k++) {
      SVoice *X = &V[k]; v_env(X, SUB);
      if (X->ctrl & 8) { X->msbUp = 0; continue; }
      int a0 = X->acc, a1 = (a0 + X->freq * SUB) & 0xFFFFFF; X->acc = a1;
      X->msbUp = !(a0 & 0x800000) && (a1 & 0x800000);
      if (!(a0 & 0x80000) && (a1 & 0x80000)) { int r = X->lfsr; X->lfsr = ((r << 1) | ((r >> 22 ^ r >> 17) & 1)) & 0x7FFFFF; }
    }
    for (int k = 0; k < 3; k++) { SVoice *X = &V[k]; if ((X->ctrl & 2) && V[(k + 2) % 3].msbUp && V[(k + 2) % 3].freq) X->acc = 0; }
    for (int k = 0; k < 3; k++) {
      SVoice *X = &V[k]; int w = v_wave(X, V[(k + 2) % 3].acc >> 23 & 1);
      double o = w < 0 ? 0 : w - 2048;
      if (dc) { X->mean += (o - X->mean) * 0.00005; o -= X->mean; }
      acc[k] += o * X->env;
    }
  }
  for (int k = 0; k < 3; k++) {
    double o = acc[k] / (n * 2048 * 255);
    if (m >> k & 1) continue;
    if (c->route >> k & 1) sf += o; else if (!(k == 2 && c->off3)) sd += o;
  }
  double x = !c->m8580 ? m_tanh(sf * 0.9) / 0.9 : sf;
  double hp = x - c->lp - c->q * c->bp; c->bp += c->f1 * hp; c->lp += c->f1 * c->bp;
  if (c->bp > 4) c->bp = 4; else if (c->bp < -4) c->bp = -4;
  int md = c->mode; double fo = 0;
  if (md & 1) fo += c->lp; if (md & 2) fo += c->bp; if (md & 4) fo += hp;
  return (fo + sd) * c->vol / 15;
}
static void sid_run(Sid *c, double tEnd) {
  double st = c->step;
  while (c->next < tEnd) { double o = tick(c) * c->K * c->g; if (o != c->o) { blip_add(c->L, c->next, o - c->o); c->o = o; } c->next += st; }
}
void sid_write(Sid *c, int r, int v, double t) {
  sid_run(c, t);
  if (r >= 0x100) { SVoice *V = (r & 3) < 3 ? &c->v[r & 3] : 0; if (V) { V->env = 0; V->rc = 0; V->ec = 0; V->st = V->ctrl & 1 ? 0 : 2; } return; }
  if (r < 21) {
    SVoice *V = &c->v[r / 7]; int k = r % 7;
    if (k == 0) V->freq = (V->freq & 0xFF00) | v;
    else if (k == 1) V->freq = (V->freq & 0xFF) | (v << 8);
    else if (k == 2) V->pw = (V->pw & 0xF00) | v;
    else if (k == 3) V->pw = (V->pw & 0xFF) | ((v & 15) << 8);
    else if (k == 4) {
      int was = V->ctrl; V->ctrl = v;
      if ((v & 1) && !(was & 1)) V->st = 0; else if (!(v & 1) && (was & 1)) V->st = 2;
      if (v & 8) { V->acc = 0; V->lfsr = 0x7FFFF8; }
    } else if (k == 5) V->ad = v; else V->sr = v;
    return;
  }
  if (r == 21) { c->fc = (c->fc & 0x7F8) | (v & 7); coef(c); }
  else if (r == 22) { c->fc = (c->fc & 7) | (v << 3); coef(c); }
  else if (r == 23) { c->res = v >> 4; c->route = v & 7; coef(c); }
  else if (r == 24) { c->mode = (v >> 4) & 7; c->off3 = !!(v & 0x80); c->vol = v & 15; }
}
void sid_end(Sid *c, double len) { sid_run(c, len); c->next -= len; }
