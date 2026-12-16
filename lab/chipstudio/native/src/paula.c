/* BIT8YTE — the Amiga's Paula (paula.js), written for this project from the hardware's public documentation. */
#include "chips.h"
#define MINPER 124
static const int SIDE[4] = { 0, 1, 1, 0 };
static void set(Pcm **slot, Pcm *p) { pcm_ref(p); pcm_unref(*slot); *slot = p; }
void paula_init(Paula *c, Blip *L, Blip *R) {
  memset(c, 0, sizeof *c); c->L = L; c->R = R; c->g = 1; c->K = 0.36; c->sep = 1;
  for (int k = 0; k < 4; k++) c->c[k].per = 428;
}
void paula_free(Paula *c) { for (int k = 0; k < 4; k++) { set(&c->c[k].P, 0); set(&c->c[k].pend, 0); set(&c->c[k].sel, 0); } plist_clear(&c->smp); b8_free(c->smp.e); c->smp.e = 0; c->smp.cap = 0; }
static void put(Paula *c, int k, double t, double v) {
  PaCh *C = &c->c[k]; double d = v - C->out; if (!d) return; C->out = v;
  double s = d * c->K * c->g, a = (1 + c->sep) / 2, b = 1 - a; int side = SIDE[k];
  if (!c->R) { blip_add(c->L, t, s * 0.5); return; }
  Blip *own = side ? c->R : c->L, *oth = side ? c->L : c->R;
  blip_add(own, t, s * a); if (b) blip_add(oth, t, s * b);
}
static double level(Paula *c, int k, PaCh *C) { return (c->mute >> k) & 1 ? 0 : C->on && C->P ? (double)C->P->d.s8[C->pos] * C->vol / 8192 : 0; }
static void stop(Paula *c, int k, double t) {
  PaCh *C = &c->c[k]; C->on = 0;
  if (c->dc && C->out) { C->fv = C->out; C->fade = 32; C->next = t; return; }
  put(c, k, t, 0); C->next = t;
}
static void runCh(Paula *c, int k, double t) {
  PaCh *C = &c->c[k];
  if (C->fade > 0) {
    while (C->fade > 0 && C->next < t) { C->fade--; put(c, k, C->next, C->fv * C->fade / 32); C->next += 48; }
    if (C->fade > 0) return;
  }
  if (!C->on) { if (C->next < t) C->next = t; return; }
  while (C->next < t) {
    C->pos++;
    if (C->pos >= C->end) {
      if (C->pend) {
        Pcm *P = C->pend; C->pend = 0; pcm_unref(C->P); C->P = P;   /* (the pending reference moves over) */
        int ls = (int)P->a; C->pos = ls >= 0 ? ls : 0; C->end = ls >= 0 ? (int)P->b : P->len; if (ls < 0) { stop(c, k, C->next); return; }
      }
      else if ((int)C->P->a >= 0) { C->pos = (int)C->P->a; C->end = (int)C->P->b; }
      else { stop(c, k, C->next); return; }
    }
    put(c, k, C->next, level(c, k, C)); C->next += C->per;
  }
}
static void run(Paula *c, double t) { for (int k = 0; k < 4; k++) runCh(c, k, t); }
void paula_write(Paula *c, int r, int v, double t) {
  run(c, t);
  if (r == 0xF0) { c->led = v ? 1 : 0; return; }
  int k = (r >> 4) & 3, q = r & 15; PaCh *C = &c->c[k];
  if (q == 0) { Pcm *P = plist_get(&c->smp, v); set(&C->sel, P); if (C->on && P && P != C->P) set(&C->pend, P); }
  else if (q == 2) { int p = (C->per & 0xFF00) | v; C->per = p > MINPER ? p : MINPER; }
  else if (q == 3) { int p = (v << 8) | (C->per & 0xFF); C->per = p > MINPER ? p : MINPER; }
  else if (q == 4) { C->vol = v < 64 ? v : 64; if (C->on) put(c, k, t, level(c, k, C)); }
  else if (q == 6) {
    Pcm *P = C->sel; if (!P) return;
    C->fade = 0; set(&C->P, P); set(&C->pend, 0); C->pos = 0; C->end = P->len; C->on = 1; C->next = t + C->per;
    put(c, k, t, level(c, k, C));
  } else if (q == 7) { if (C->on) stop(c, k, t); }
}
void paula_end(Paula *c, double len) { run(c, len); for (int k = 0; k < 4; k++) c->c[k].next -= len; }
void paula_filter(Paula *c, float *T, int n, int side, double sr) {
  if (sr != c->ledSr) {
    c->ledSr = sr; double f = 1 / (2 * PI * 1e4 * m_sqrt(6800e-12 * 3900e-12)), Q = m_sqrt(1e4 * 1e4 * 6800e-12 * 3900e-12) / (3900e-12 * 2e4);
    double w = m_tan(PI * js_min(f, sr * 0.45) / sr), w2 = w * w, nrm = 1 / (1 + w / Q + w2);
    c->b0 = w2 * nrm; c->b1 = 2 * c->b0; c->b2 = c->b0; c->a1 = 2 * (w2 - 1) * nrm; c->a2 = (1 - w / Q + w2) * nrm;
  }
  double *S = c->lf[side];
  if (!c->led) { S[0] = S[1] = S[2] = S[3] = 0; return; }
  double x1 = S[0], x2 = S[1], y1 = S[2], y2 = S[3], b0 = c->b0, b1 = c->b1, b2 = c->b2, a1 = c->a1, a2 = c->a2;
  for (int i = 0; i < n; i++) { double x = T[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; T[i] = (float)y; }
  S[0] = x1; S[1] = x2; S[2] = y1; S[3] = y2;
}
