/* BIT8YTE — the handheld's sound (gb.js): the DMG's APU, two pulses, the wave and the noise, at 4194304 Hz. */
#include "chips.h"
static const int DUTY[4][8] = { { 0, 0, 0, 0, 0, 0, 0, 1 }, { 1, 0, 0, 0, 0, 0, 0, 1 }, { 1, 0, 0, 0, 0, 1, 1, 1 }, { 0, 1, 1, 1, 1, 1, 1, 0 } };
static const double DUTYM[4] = { 1.0 / 8, 2.0 / 8, 4.0 / 8, 6.0 / 8 };
static const int NDIV[8] = { 8, 16, 32, 48, 64, 80, 96, 112 };
#define FS 8192
#define GAIN 0.075

static void creset(GCh *c) { int k = c->k; memset(c, 0, sizeof *c); c->k = k; c->per = 8192; c->lfsr = 0x7FFF; c->shift = 4; }
static void setPer(GCh *c) { if (c->k < 2) c->per = (2048 - c->x) * 4; else if (c->k == 2) c->per = (2048 - c->x) * 2; }
static void reset(Gb *A) {
  for (int i = 0; i < 4; i++) creset(&A->ch[i]);
  A->on = 0; A->nr50 = 0x77; A->nr51 = 0xFF; A->fsNext = FS; A->fsStep = 0; A->outL = 0; A->outR = 0;
  for (int i = 0; i < 16; i++) A->wave[i] = i & 1 ? 0x00 : 0xFF; A->next = 0; A->wmS = -1;
}
void gb_init(Gb *A, Blip *L, Blip *R) { memset(A, 0, sizeof *A); A->L = L; A->R = R; A->g = 1; for (int i = 0; i < 4; i++) A->ch[i].k = i; reset(A); }
static int digital(Gb *A, GCh *c) {
  if (!c->en) return 0;
  if (c->k < 2) return DUTY[c->duty][c->step] ? c->vol : 0;
  if (c->k == 2) return c->samp >> c->shift;
  return c->lfsr & 1 ? 0 : c->vol;
}
static double dmean(Gb *A, GCh *c) {
  if (!c->en) return digital(A, c);
  if (c->k < 2) return c->vol * DUTYM[c->duty];
  if (c->k == 3) return c->stopped ? digital(A, c) : c->vol / 2.0;
  if (A->wmS != c->shift) { double m = 0; for (int j = 0; j < 16; j++) m += (A->wave[j] >> 4 >> c->shift) + ((A->wave[j] & 15) >> c->shift); A->wmS = c->shift; A->wmV = m / 32; }
  return A->wmV;
}
static void emit(Gb *A, double t) {
  double l = 0, r = 0; int m = A->mute, s = A->nr51;
  for (int i = 0; i < 4; i++) {
    GCh *c = &A->ch[i]; if (!c->dac || (m >> i) & 1) continue;
    double a = (A->dc ? dmean(A, c) - digital(A, c) : 7.5 - digital(A, c)) / 7.5;
    if (s & (0x10 << i)) l += a; if (s & (1 << i)) r += a;
  }
  l *= GAIN * (((A->nr50 >> 4) & 7) + 1) / 8; r *= GAIN * ((A->nr50 & 7) + 1) / 8;
  l *= A->g; r *= A->g;
  if (l != A->outL) { blip_add(A->L, t, l - A->outL); A->outL = l; }
  if (r != A->outR) { blip_add(A->R, t, r - A->outR); A->outR = r; }
}
static void clockc(Gb *A, GCh *c) {
  if (c->k < 2) c->step = (c->step + 1) & 7;
  else if (c->k == 2) { c->step = (c->step + 1) & 31; int b = A->wave[c->step >> 1]; c->samp = c->step & 1 ? b & 15 : b >> 4; }
  else { int fb = (c->lfsr ^ (c->lfsr >> 1)) & 1; c->lfsr = (c->lfsr >> 1) | (fb << 14); if (c->shrt) c->lfsr = (c->lfsr & ~0x40) | (fb << 6); }
}
static int ticking(GCh *c) { return c->en && !(c->k == 3 && c->stopped); }
static int sweepCalc(GCh *c) { int d = c->shadow >> c->swStep, n = c->swDown ? c->shadow - d : c->shadow + d; if (n > 2047) c->en = 0; return n; }
static void fsTick(Gb *A) {
  int k = A->fsStep;
  if (!(k & 1)) for (int i = 0; i < 4; i++) { GCh *c = &A->ch[i]; if (c->lenOn && c->len > 0 && --c->len == 0) c->en = 0; }
  if (k == 2 || k == 6) {
    GCh *c = &A->ch[0];
    if (c->swT > 0 && --c->swT == 0) {
      c->swT = c->swPace ? c->swPace : 8;
      if (c->swOn && c->swPace) { int n = sweepCalc(c); if (n <= 2047 && c->swStep) { c->shadow = n; c->x = n; setPer(c); sweepCalc(c); } }
    }
  }
  if (k == 7) for (int i = 0; i < 4; i++) {
    GCh *c = &A->ch[i];
    if (c->k == 2 || !c->pace) continue;
    if (c->envT > 0 && --c->envT == 0) { c->envT = c->pace; if (c->envUp && c->vol < 15) c->vol++; else if (!c->envUp && c->vol > 0) c->vol--; }
  }
  A->fsStep = (k + 1) & 7;
}
static void run(Gb *A, double tEnd) {
  for (;;) {
    double tn = A->fsNext; GCh *w = 0;
    for (int i = 0; i < 4; i++) { GCh *c = &A->ch[i]; if (ticking(c) && c->next < tn) { tn = c->next; w = c; } }
    if (tn >= tEnd) break;
    if (w) { clockc(A, w); w->next += w->per; } else { fsTick(A); A->fsNext += FS; }
    emit(A, tn);
  }
}
static void trigger(Gb *A, GCh *c, double t) {
  c->en = c->dac;
  if (c->len == 0) c->len = c->k == 2 ? 256 : 64;
  c->next = t + c->per;
  if (c->k == 2) { c->step = 0; c->samp = A->wave[0] >> 4; }
  else { c->vol = c->env0; c->envT = c->pace; }
  if (c->k == 3) c->lfsr = 0x7FFF;
  if (c->k == 0) { c->shadow = c->x; c->swT = c->swPace ? c->swPace : 8; c->swOn = !!(c->swPace || c->swStep); if (c->swStep) sweepCalc(c); }
}
void gb_write(Gb *A, int a, int v, double t) {
  if (a < 0xFF10 || a > 0xFF3F) return;
  run(A, t);
  int r = a - 0xFF10;
  if (a >= 0xFF30 && a <= 0xFF3F) { A->wave[a - 0xFF30] = (uint8_t)v; A->wmS = -1; emit(A, t); return; }
  if (a == 0xFF26) {
    int on = !!(v & 0x80);
    if (!on && A->on) { for (int i = 0; i < 4; i++) creset(&A->ch[i]); A->nr50 = 0; A->nr51 = 0; }
    if (on && !A->on) { A->fsStep = 0; A->fsNext = t + FS; }
    A->on = on; emit(A, t); return;
  }
  if (!A->on || r < 0 || r > 0x15) return;
  int k = r < 5 ? 0 : r < 10 ? 1 : r < 15 ? 2 : r < 20 ? 3 : -1; GCh *c = k >= 0 ? &A->ch[k] : 0;
  if (c) {
    int j = r - k * 5;
    if (c->k == 3 && j == 3) {
      int s = v >> 4, d = NDIV[v & 7]; c->shrt = !!(v & 8); c->stopped = s >= 14; c->per = d << s;
      if (c->next > t + c->per) c->next = t + c->per;
    } else if (j == 0) {
      if (c->k == 0) { c->swPace = (v >> 4) & 7; c->swDown = !!(v & 8); c->swStep = v & 7; }
      else if (c->k == 2) { c->dac = !!(v & 0x80); if (!c->dac) c->en = 0; }
    } else if (j == 1) {
      if (c->k < 2) { c->duty = v >> 6; c->len = 64 - (v & 63); } else if (c->k == 2) c->len = 256 - v; else c->len = 64 - (v & 63);
    } else if (j == 2) {
      if (c->k == 2) { static const int SH[4] = { 4, 0, 1, 2 }; c->shift = SH[(v >> 5) & 3]; }
      else { c->env0 = v >> 4; c->envUp = !!(v & 8); c->pace = v & 7; c->dac = (v & 0xF8) != 0; if (!c->dac) c->en = 0; }
    } else if (j == 3) { c->x = (c->x & 0x700) | v; setPer(c); }
    else if (j == 4) {
      if (c->k < 3) { c->x = (c->x & 0xFF) | ((v & 7) << 8); setPer(c); }
      c->lenOn = !!(v & 0x40);
      if (v & 0x80) trigger(A, c, t);
    }
  } else if (a == 0xFF24) A->nr50 = v;
  else if (a == 0xFF25) A->nr51 = v;
  emit(A, t);
}
void gb_end(Gb *A, double len) {
  run(A, len);
  for (int i = 0; i < 4; i++) { GCh *c = &A->ch[i]; if (ticking(c)) c->next -= len; else c->next = js_max(0, c->next - len); }
  A->fsNext -= len;
}
