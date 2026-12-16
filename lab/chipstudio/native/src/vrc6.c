/* BIT8YTE — Konami VRC6 (vrc6.js): pulse ×2 and the sawtooth. */
#include "chips.h"
#define K 0.0086

static void vreset(VCh *c) { int kind = c->kind; memset(c, 0, sizeof *c); c->kind = kind; c->step = 15; c->per = 1; }
static int vactive(const VCh *c) { return c->kind < 2 ? c->en && c->V > 0 && !c->mode : c->en; }
static double vlevel(const VCh *c) {
  if (c->kind < 2) { if (!c->en) return 0; if (c->mode) return c->V; return c->step <= c->duty ? c->V : 0; }
  return c->en ? c->acc >> 3 : 0;
}
static double vmean(const VCh *c) {
  if (c->kind < 2) return vactive(c) ? (double)c->V * (c->duty + 1) / 16 : vlevel(c);
  if (!c->en || !c->rate) return vlevel(c);
  double m = 0; for (int j = 0; j < 7; j++) m += ((j * c->rate) & 255) >> 3; return m / 7;
}
static void vclock(VCh *c) {
  if (c->kind < 2) c->step = (c->step + 15) & 15;
  else { c->k++; if (c->k >= 14) { c->k = 0; c->acc = 0; } else if (!(c->k & 1)) c->acc = (c->acc + c->rate) & 255; }
}
static void vlazy(VCh *c, double n) {
  if (c->kind < 2) { if (c->en) c->step = (int)((int64_t)(c->step - (int64_t)n % 16 + 16) & 15); }
  else { if (!c->en) return; int64_t m = (int64_t)n % 14; for (int64_t i = 0; i < m; i++) vclock(c); }
}
static void vwake(VCh *c, double t) { if (c->next < t) { double n = m_floor((t - c->next) / c->per) + 1; vlazy(c, n); c->next += n * c->per; } }

void vrc6_reset(Vrc6 *c) { for (int i = 0; i < 3; i++) vreset(&c->ch[i]); c->halt = 0; c->shift = 0; c->out = 0; }
void vrc6_init(Vrc6 *c, Blip *bus) { memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; c->ch[0].kind = 0; c->ch[1].kind = 1; c->ch[2].kind = 2; vrc6_reset(c); }
static int vper(Vrc6 *c, VCh *ch) { int x = (ch->timer >> c->shift) + 1; return (x > 1 ? x : 1) * 1; }
static void emit(Vrc6 *c, double t) {
  int m = c->mute; double L0 = vlevel(&c->ch[0]), L1 = vlevel(&c->ch[1]), L2 = vlevel(&c->ch[2]);
  double o = ((m & 1 ? 0 : L0) + (m & 2 ? 0 : L1) + (m & 4 ? 0 : L2)) * K;
  if (c->dc) o -= ((m & 1 ? 0 : vmean(&c->ch[0])) + (m & 2 ? 0 : vmean(&c->ch[1])) + (m & 4 ? 0 : vmean(&c->ch[2]))) * K;
  o *= c->g; if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void refresh(Vrc6 *c, double t) { for (int i = 0; i < 3; i++) { VCh *x = &c->ch[i]; int a = vactive(x) && !c->halt; if (a && !x->act) vwake(x, t); x->act = a; } }
static void run(Vrc6 *c, double tEnd) {
  for (;;) {
    double tn = tEnd; VCh *w = 0;
    for (int i = 0; i < 3; i++) { VCh *x = &c->ch[i]; if (x->act && x->next < tn) { tn = x->next; w = x; } }
    if (!w) break;
    vclock(w); w->next += w->per; emit(c, tn);
  }
}
void vrc6_write(Vrc6 *c, int a, int v, double t) {
  run(c, t);
  int hi = a & 0xF000, r = a & 3;
  if (hi == 0x9000 && r == 3) { c->halt = !!(v & 1); c->shift = v & 4 ? 8 : v & 2 ? 4 : 0; for (int i = 0; i < 3; i++) { vwake(&c->ch[i], t); c->ch[i].per = vper(c, &c->ch[i]); } }
  else if (hi == 0x9000 || hi == 0xA000) {
    VCh *x = hi == 0x9000 ? &c->ch[0] : &c->ch[1]; vwake(x, t);
    if (r == 0) { x->mode = !!(v & 0x80); x->duty = (v >> 4) & 7; x->V = v & 15; }
    else if (r == 1) { x->timer = (x->timer & 0xF00) | v; x->per = vper(c, x); }
    else if (r == 2) { x->timer = (x->timer & 0xFF) | ((v & 15) << 8); x->per = vper(c, x); int e = !!(v & 0x80); if (!e) x->step = 15; x->en = e; }
  } else if (hi == 0xB000) {
    VCh *x = &c->ch[2]; vwake(x, t);
    if (r == 0) x->rate = v & 0x3F;
    else if (r == 1) { x->timer = (x->timer & 0xF00) | v; x->per = vper(c, x); }
    else if (r == 2) { x->timer = (x->timer & 0xFF) | ((v & 15) << 8); x->per = vper(c, x); int e = !!(v & 0x80); if (!e) { x->acc = 0; x->k = 0; } x->en = e; }
  }
  refresh(c, t); emit(c, t);
}
void vrc6_end(Vrc6 *c, double len) { run(c, len); for (int i = 0; i < 3; i++) c->ch[i].next -= len; }
