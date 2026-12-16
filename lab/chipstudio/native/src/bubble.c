/* BIT8YTE — the K005289 of the bubble-memory arcade board (bubble.js), written for this project from the board's
   documented wiring. */
#include "chips.h"
#define K5289_CLOCK 3579545.0
static const double K_KW = 0.8 * (95.88 / (8128.0 / 15 + 100)) / 120;
void k5289_init(K5289 *c, Blip *bus) {
  memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; c->st = CPU_CLOCK / K5289_CLOCK;
  memset(c->prom, 8, sizeof c->prom);
}
static double per(K5289 *c, int k) { return (4096 - (c->latch[k] & 0xFFF)) * c->st; }
static int live(K5289 *c, int k) { return (c->ctl[k] & 15) > 0 && c->latch[k] < 4095; }
static int nib(K5289 *c, int k) { return c->prom[(k << 8) | (c->ctl[k] & 0xE0) | c->step[k]]; }
static double mean(K5289 *c, int k) { int b = (k << 8) | (c->ctl[k] & 0xE0); double m = 0; for (int j = 0; j < 32; j++) m += c->prom[b + j]; return m / 32; }
static void emit(K5289 *c, double t) {
  double o = 0;
  for (int k = 0; k < 2; k++) {
    int v = c->ctl[k] & 15, s = (nib(c, k) - 8) * v;
    if (!(c->mute >> k & 1) && v) o += c->dc ? s - (mean(c, k) - 8) * v : s;
  }
  o *= K_KW * c->g; if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void run(K5289 *c, double tEnd) {
  for (;;) {
    double tn = tEnd; int w = -1;
    for (int k = 0; k < 2; k++) if (live(c, k) && c->nx[k] < tn) { tn = c->nx[k]; w = k; }
    if (w < 0) break;
    c->step[w] = (c->step[w] + 1) & 31; c->nx[w] += per(c, w); emit(c, tn);
  }
}
void k5289_control(K5289 *c, int k, int v, double t) { run(c, t); int was = live(c, k); c->ctl[k] = v & 0xEF; if (!was && live(c, k)) c->nx[k] = t + per(c, k); emit(c, t); }
void k5289_write(K5289 *c, int r, int v, double t) {
  run(c, t);
  if (r < 0x200) c->prom[r] = v & 15;
  else if (r >= 0x1000 && r < 0x1004) {
    int k = (r >> 1) & 1, was = live(c, k);
    c->latch[k] = r & 1 ? (c->latch[k] & 0xFF) | ((v & 15) << 8) : (c->latch[k] & 0xF00) | (v & 255);
    if (!was && live(c, k)) c->nx[k] = t + per(c, k);
  }
  emit(c, t);
}
void k5289_end(K5289 *c, double len) { run(c, len); for (int k = 0; k < 2; k++) c->nx[k] = js_max(0, c->nx[k] - len); }
