/* BIT8YTE — the PC Engine's PSG (pce.js): six wave channels (DDA, noise on the last two), at 3579545 Hz. */
#include "chips.h"
#define GAIN (0.149 / 31)
static double VOL[32]; static int vdone = 0;
static const int SCALE_T[16] = { 0, 3, 5, 7, 9, 11, 13, 15, 16, 19, 21, 23, 25, 27, 29, 31 };
#define SCALE(n) SCALE_T[(n) & 15]
#define NONE (-1000)
static void creset(PCh *c) { c->freq = 0; c->on = 0; c->dda = 0; c->al = 0; c->lal = 15; c->ral = 15; c->idx = 0; c->dv = 0; c->noi = 0; c->nf = 0; c->lfsr = 1; c->next = 0; memset(c->wave, 16, 32); c->wmOk = 0; }
static int per(PCh *c) { if (c->noi) { int p = ((c->nf & 31) ^ 31) << 6; return p ? p : 32; } return c->freq ? c->freq : 4096; }
void pce_init(Pce *P, Blip *L, Blip *R) {
  if (!vdone) { vdone = 1; for (int i = 0; i < 31; i++) VOL[i] = m_pow(10, -1.5 * i / 20); VOL[31] = 0; }
  memset(P, 0, sizeof *P); P->L = L; P->R = R; P->g = 1;
  for (int i = 0; i < 6; i++) { P->ch[i].k = i; creset(&P->ch[i]); }
}
static int sample(PCh *c) {
  if (!c->on) return NONE;
  if (c->dda) return c->dv;
  if (c->noi && c->k >= 4) return c->lfsr & 1 ? 31 : 0;
  return c->wave[c->idx];
}
static double cm(PCh *c) {
  if (c->noi && c->k >= 4) return -0.5;
  if (!c->wmOk) { double m = 0; for (int j = 0; j < 32; j++) m += c->wave[j]; c->wm = m / 32 - 16; c->wmOk = 1; }
  return c->wm;
}
static void emit(Pce *P, double t) {
  double l = 0, r = 0; int ml = 31 - SCALE(P->mL), mr = 31 - SCALE(P->mR);
  for (int i = 0; i < 6; i++) {
    PCh *c = &P->ch[i]; if ((P->mute >> i) & 1) continue; int s = sample(c); if (s == NONE) continue;
    double x = s - 16 - (P->dc && !c->dda ? cm(c) : 0); int a = 31 - c->al;
    int il = ml + a + 31 - SCALE(c->lal), ir = mr + a + 31 - SCALE(c->ral);
    l += VOL[il < 31 ? il : 31] * x; r += VOL[ir < 31 ? ir : 31] * x;
  }
  l *= GAIN; r *= GAIN;
  l *= P->g; r *= P->g;
  if (l != P->outL) { blip_add(P->L, t, l - P->outL); P->outL = l; }
  if (r != P->outR) { blip_add(P->R, t, r - P->outR); P->outR = r; }
}
static void clockc(PCh *c) {
  if (c->noi && c->k >= 4) { int b = c->lfsr; c->lfsr = (b >> 1) | ((((b) ^ (b >> 1) ^ (b >> 11) ^ (b >> 12) ^ (b >> 17)) & 1) << 17); }
  else c->idx = (c->idx + 1) & 31;
}
static void run(Pce *P, double tEnd) {
  for (;;) {
    double tn = tEnd; PCh *w = 0;
    for (int i = 0; i < 6; i++) { PCh *c = &P->ch[i]; if (c->on && !c->dda && c->next < tn) { tn = c->next; w = c; } }
    if (!w) break;
    clockc(w); w->next += per(w); emit(P, tn);
  }
}
static void writeReg(Pce *P, int r, int v, double t) {
  run(P, t);
  PCh *c = P->sel < 6 ? &P->ch[P->sel] : 0;
  switch (r) {
    case 0: P->sel = v & 7; break;
    case 1: P->mL = v >> 4; P->mR = v & 15; break;
    case 2: if (c) c->freq = (c->freq & 0xF00) | v; break;
    case 3: if (c) c->freq = (c->freq & 0xFF) | ((v & 15) << 8); break;
    case 4: if (c) {
      int was = c->on && !c->dda;
      if (c->dda && !(v & 0x40)) c->idx = 0;
      c->on = !!(v & 0x80); c->dda = !!(v & 0x40); c->al = v & 31;
      if (c->on && !c->dda && !was) c->next = t + per(c);
    } break;
    case 5: if (c) { c->lal = v >> 4; c->ral = v & 15; } break;
    case 6: if (c) { if (c->dda) c->dv = v & 31; else { c->wave[c->idx] = v & 31; c->idx = (c->idx + 1) & 31; c->wmOk = 0; } } break;
    case 7: if (c && c->k >= 4) { int n = !!(v & 0x80); if (n != c->noi) c->next = t + 1; c->noi = n; c->nf = v & 31; } break;
    case 8: P->lfoF = v; break;
    case 9: P->lfoC = v; break;
  }
  emit(P, t);
}
void pce_write(Pce *P, int a, int v, double t) {
  if (a >= 0x40000) { int k = (a >> 4) & 15, r = a & 15; if (k < 6 && P->sel != k) writeReg(P, 0, k, t); writeReg(P, r, v, t); }
  else if (a >= 0x800 && a <= 0x809) writeReg(P, a - 0x800, v, t);
}
void pce_end(Pce *P, double len) { run(P, len); for (int i = 0; i < 6; i++) P->ch[i].next = js_max(0, P->ch[i].next - len); }
