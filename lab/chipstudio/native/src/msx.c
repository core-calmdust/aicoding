/* BIT8YTE — the MSX's PSG (the AY-3-8910, also the OPN family's SSG and the bubble board's two) and the SCC (msx.js).
   The PSG's 16 DAC levels are the values of ayumi (https://github.com/true-grue/ayumi), under the MIT License; no
   other code of it is used:
     Copyright (c) Peter Sovietov, http://sovietov.com
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
     documentation files (the "Software"), to deal in the Software without restriction, including without limitation
     the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
     permit persons to whom the Software is furnished to do so, subject to the following conditions:
     The above copyright notice and this permission notice shall be included in all copies or substantial portions of
     the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
     WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
     COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
     OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
#include "chips.h"
static const double DAC[16] = { 0, 0.00999465934234, 0.0144502937362, 0.0210574502174, 0.0307011520562, 0.0455481803616, 0.0644998855573, 0.107362478065,
  0.126588845655, 0.20498970016, 0.292210269322, 0.372838941024, 0.492530708782, 0.635324635691, 0.805584802014, 1.0 };
static double DAC_AVG = -1;
#define K_PSG (95.88 / (8128.0 / 15 + 100))

/* ---------------- PSG ---------------- */
void ay_reset(Ay *c) {
  memset(c->reg, 0, 16); c->reg[7] = 0xBF; for (int k = 0; k < 3; k++) { c->tc[k] = 0; c->tb[k] = 0; }
  c->nc = 0; c->nh = 0; c->lfsr = 1; c->nb = 0; c->ec = 0; c->eh = 0; c->es = 0; c->ehold = 0; c->next = 0; c->out = 0;
}
void ay_init(Ay *c, Bus bus, double clock) {
  if (DAC_AVG < 0) { double s = 0; for (int i = 0; i < 16; i++) s += DAC[i]; DAC_AVG = s / 16; }
  memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; c->kk = 1; c->st = clock ? 8 * CPU_CLOCK / clock : 8; ay_reset(c);
}
static int per(Ay *c, int k) { int p = ((c->reg[k * 2 + 1] & 15) << 8) | c->reg[k * 2]; return p > 1 ? p : 1; }
static int envLevel(Ay *c) {
  int sh = c->reg[13];
  if (c->ehold) { if (!(sh & 8)) return 0; int att = !!(sh & 4), alt = !!(sh & 2); return (att != alt) ? 15 : 0; }
  return (!!(sh & 4)) != c->eh ? c->es : 15 - c->es;
}
static double level(Ay *c, int k) {
  int r7 = c->reg[7], v = c->reg[8 + k];
  int tone = (r7 >> k & 1) || c->tb[k], noise = (r7 >> (k + 3) & 1) || c->nb;
  if (!(tone && noise)) return 0;
  return DAC[v & 16 ? envLevel(c) : v & 15];
}
static double mean(Ay *c, int k) {
  int r7 = c->reg[7], v = c->reg[8 + k]; double f = (r7 >> k & 1 ? 1 : 0.5) * (r7 >> (k + 3) & 1 ? 1 : 0.5);
  if (!(v & 16)) return f == 1 ? 0 : DAC[v & 15] * f;
  int sh = c->reg[13]; int rep = !c->ehold && (sh & 8) && !(sh & 1); return rep ? f * DAC_AVG : f == 1 ? 0 : f * DAC[envLevel(c)];
}
static void ay_emit(Ay *c, double t) {
  double o = 0; int m = c->mute;
  for (int k = 0; k < 3; k++) { double L = level(c, k); if (!(m >> k & 1)) o += c->dc ? L - mean(c, k) : L; }
  o *= K_PSG * c->g * c->kk; if (o != c->out) { bus_add(&c->bus, t, o - c->out); c->out = o; }
}
static void ay_run(Ay *c, double tEnd) {
  while (c->next < tEnd) {
    double t = c->next; c->next += c->st; int ch = 0;
    for (int k = 0; k < 3; k++) if (++c->tc[k] >= per(c, k)) { c->tc[k] = 0; c->tb[k] ^= 1; ch = 1; }
    c->nh = !c->nh;
    if (c->nh) {
      int np = c->reg[6] & 31; if (np < 1) np = 1;
      if (++c->nc >= np) { c->nc = 0; int b = (c->lfsr ^ (c->lfsr >> 3)) & 1; c->lfsr = (c->lfsr >> 1) | (b << 16); int nb = c->lfsr & 1; if (nb != c->nb) { c->nb = nb; ch = 1; } }
      int ep = (c->reg[12] << 8) | c->reg[11]; if (ep < 1) ep = 1;
      if (!c->ehold && ++c->ec >= ep) {
        c->ec = 0; c->es++; ch = 1;
        if (c->es > 15) { int sh = c->reg[13]; if (!(sh & 8) || (sh & 1)) { c->ehold = 1; c->es = 15; } else { c->es = 0; if (sh & 2) c->eh = !c->eh; } }
      }
    }
    if (ch) ay_emit(c, t);
  }
}
void ay_setReg(Ay *c, int r, int v, double t) {
  ay_run(c, t); if (r > 15) return;
  c->reg[r] = (uint8_t)v;
  if (r == 13) { c->es = 0; c->ec = 0; c->eh = 0; c->ehold = 0; }
  ay_emit(c, t);
}
void ay_end(Ay *c, double len) { ay_run(c, len); c->next -= len; }

/* ---------------- SCC ---------------- */
#define K_SCC ((95.88 / (8128.0 / 15 + 100)) / 255)
void scc_reset(Scc *c) {
  memset(c->wave, 0, 128); for (int i = 0; i < 4; i++) c->wmOk[i] = 0; memset(c->freq, 0, sizeof c->freq); memset(c->vol, 0, 5); c->keys = 0;
  memset(c->idx, 0, 5); for (int k = 0; k < 5; k++) c->nx[k] = 0; c->out = 0;
}
void scc_init(Scc *c, Blip *bus) { memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; scc_reset(c); }
static double sper(Scc *c, int k) { return ((c->freq[k] & 0xFFF) + 1) / 2.0; }
static int ssample(Scc *c, int k) { return c->wave[(k < 4 ? k : 3) * 32 + c->idx[k]]; }
static int live(Scc *c, int k) { return (c->keys >> k & 1) && c->freq[k] >= 9; }
static double wmean(Scc *c, int k) {
  int w = k < 4 ? k : 3;
  if (!c->wmOk[w]) { double m = 0; for (int j = 0; j < 32; j++) m += c->wave[w * 32 + j]; c->wm[w] = m / 32; c->wmOk[w] = 1; }
  return c->wm[w];
}
static void scc_emit(Scc *c, double t) {
  double o = 0; int m = c->mute;
  for (int k = 0; k < 5; k++) {
    if (!(c->keys >> k & 1)) continue;
    double s = (double)ssample(c, k) * c->vol[k] / 15;
    if (!(m >> k & 1)) o += c->dc && live(c, k) ? s - wmean(c, k) * c->vol[k] / 15 : c->dc ? 0 : s;
  }
  o *= K_SCC * c->g; if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void scc_run(Scc *c, double tEnd) {
  for (;;) {
    double tn = tEnd; int w = -1;
    for (int k = 0; k < 5; k++) if (live(c, k) && c->nx[k] < tn) { tn = c->nx[k]; w = k; }
    if (w < 0) break;
    c->idx[w] = (c->idx[w] + 1) & 31; c->nx[w] += sper(c, w); scc_emit(c, tn);
  }
}
void scc_writeReg(Scc *c, int a, int v, double t) {
  scc_run(c, t);
  if (a < 0x80) { c->wave[a] = (int8_t)(uint8_t)v; c->wmOk[a >> 5] = 0; }
  else if (a < 0x8A) {
    int k = (a - 0x80) >> 1;
    c->freq[k] = (uint16_t)(a & 1 ? (c->freq[k] & 0xFF) | ((v & 15) << 8) : (c->freq[k] & 0xF00) | v);
    if (live(c, k)) c->nx[k] = t + sper(c, k);
  } else if (a < 0x8F) c->vol[a - 0x8A] = v & 15;
  else if (a == 0x8F) {
    int old = c->keys; c->keys = v & 31;
    for (int k = 0; k < 5; k++) if (!(old >> k & 1) && (c->keys >> k & 1)) c->nx[k] = t + sper(c, k);
  }
  scc_emit(c, t);
}
void scc_end(Scc *c, double len) { scc_run(c, len); for (int k = 0; k < 5; k++) c->nx[k] = js_max(0, c->nx[k] - len); }
