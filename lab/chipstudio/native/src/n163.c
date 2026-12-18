/* BIT8YTE — Namco 163 (n163.js): wavetable channels in 128 bytes of RAM, averaged as their multiplexing sounds. */
#include "chips.h"
#define K (4 * (95.88 / (8128.0 / 15 + 100)) / (15 * 15))

void n163_reset(N163 *c) {
  memset(c->ram, 0, 128); c->adr = 0; c->inc = 0; c->next = 0; c->cur = 0; c->out = 0;
  for (int k = 0; k < 8; k++) { c->chl[k] = 0; c->chm[k] = 0; c->cache[k].o = -1; c->cache[k].L = 0; c->cache[k].g = -1; c->cache[k].m = 0; }
  c->gen = 0;
}
void n163_init(N163 *c, Blip *bus) { memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; c->mux = 0; n163_reset(c); }
static int count(N163 *c) { return ((c->ram[0x7F] >> 4) & 7) + 1; }
static void step(N163 *c, int k) {
  uint8_t *R = c->ram; int b = 0x78 - 8 * k;
  int f = R[b] | (R[b + 2] << 8) | ((R[b + 4] & 3) << 16), L = 256 - (R[b + 4] & 0xFC);
  int ph = R[b + 1] | (R[b + 3] << 8) | (R[b + 5] << 16);
  ph = (ph + f) % (L << 16);
  R[b + 1] = ph & 255; R[b + 3] = (ph >> 8) & 255; R[b + 5] = (ph >> 16) & 255;
  int a = (R[b + 6] + (ph >> 16)) & 255, s = (R[a >> 1] >> ((a & 1) << 2)) & 15;
  c->chl[k] = (float)((s - 8) * (R[b + 7] & 15));
  if (c->dc) {
    int o = R[b + 6]; NCache *C = &c->cache[k];
    if (C->o != o || C->L != L || C->g != c->gen) { double m = 0; for (int j = 0; j < L; j++) { int q = (o + j) & 255; m += (R[q >> 1] >> ((q & 1) << 2)) & 15; } C->o = o; C->L = L; C->g = c->gen; C->m = m / L - 8; }
    c->chm[k] = f ? (float)(C->m * (R[b + 7] & 15)) : c->chl[k];
  }
}
static void emit(N163 *c, double t, int j) {
  int n = count(c), m = c->mute; double sum = 0;
  for (int k = 0; k < n; k++) { if (!(m >> k & 1)) sum += c->dc ? (double)c->chl[k] - (double)c->chm[k] : (double)c->chl[k]; }
  if (c->mux) sum = (m >> j & 1) ? 0 : (c->dc ? (double)c->chl[j] - (double)c->chm[j] : (double)c->chl[j]) * n;   /* the time multiplexing (n163.js) */
  double o = sum / n * K * c->g;
  if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void run(N163 *c, double tEnd) {
  while (c->next < tEnd) {
    int n = count(c); if (c->cur >= n) c->cur = 0;
    int j = c->cur; step(c, j); c->cur = (j + 1) % n;
    emit(c, c->next, j); c->next += 15;
  }
}
void n163_write(N163 *c, int a, int v, double t) {
  run(c, t);
  if (a == 0xF800) { c->adr = v & 0x7F; c->inc = !!(v & 0x80); }
  else if (a == 0x4800) { if (c->adr < 0x40) c->gen++; c->ram[c->adr] = (uint8_t)v; if (c->inc) c->adr = (c->adr + 1) & 0x7F; }
}
void n163_writeRam(N163 *c, int r, int v, double t) { run(c, t); if ((r & 0x7F) < 0x40) c->gen++; c->ram[r & 0x7F] = (uint8_t)v; }
void n163_end(N163 *c, double len) { run(c, len); c->next -= len; }
