/* BIT8YTE — Sunsoft 5B (s5b.js): the YM2149F's three tones, noise and envelope. */
#include "chips.h"
static float LV[32]; static double LV_AVG; static int lvDone = 0;
#define K (2.0 * (95.88 / (8128.0 / 15 + 100)))
static void tables(void) {
  if (lvDone) return; lvDone = 1;
  LV[0] = 0; for (int i = 1; i < 32; i++) LV[i] = (float)m_pow(10, -(31 - i) * 1.5 / 20);
  double s = 0; for (int i = 0; i < 32; i++) s += LV[i]; LV_AVG = s / 32;
}
void s5b_reset(S5b *c) {
  memset(c->reg, 0, 16); c->adr = 0; for (int k = 0; k < 3; k++) { c->tc[k] = 0; c->tb[k] = 0; }
  c->nc = 0; c->lfsr = 1; c->nb = 0; c->ec = 0; c->es = 0; c->eh = 0; c->ehold = 0; c->next = 0; c->out = 0;   /* (nh is kept, as the script's) */
}
void s5b_init(S5b *c, Blip *bus) { tables(); memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; s5b_reset(c); }
static int per(S5b *c, int k) { int p = ((c->reg[k * 2 + 1] & 15) << 8) | c->reg[k * 2]; return p > 1 ? p : 1; }
static int envLevel(S5b *c) {
  int sh = c->reg[13], s = c->es, att = !!(sh & 4);
  if (c->ehold) { int alt = !!(sh & 2), hold = !!(sh & 1); if (!(sh & 8)) return 0; return (att != (hold && alt)) ? 31 : 0; }
  return att != c->eh ? s : 31 - s;
}
static double level(S5b *c, int k) {
  int r7 = c->reg[7], v = c->reg[8 + k];
  int tone = (r7 >> k & 1) || c->tb[k], noise = (r7 >> (k + 3) & 1) || c->nb;
  if (!(tone && noise)) return 0;
  int L = v & 16 ? envLevel(c) : (v & 15 ? (v & 15) * 2 + 1 : 0);
  return LV[L];
}
static double mean(S5b *c, int k) {
  int r7 = c->reg[7], v = c->reg[8 + k]; double f = (r7 >> k & 1 ? 1 : 0.5) * (r7 >> (k + 3) & 1 ? 1 : 0.5);
  if (!(v & 16)) return f == 1 ? 0 : LV[v & 15 ? (v & 15) * 2 + 1 : 0] * f;
  int sh = c->reg[13]; int rep = !c->ehold && (sh & 8) && !(sh & 1); return rep ? f * LV_AVG : f == 1 ? 0 : f * LV[envLevel(c)];
}
static void emit(S5b *c, double t) {
  double o = 0; int m = c->mute;
  for (int k = 0; k < 3; k++) { double L = level(c, k); if (!(m >> k & 1)) o += c->dc ? L - mean(c, k) : L; }
  o *= K * c->g; if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void run(S5b *c, double tEnd) {
  while (c->next < tEnd) {
    double t = c->next; c->next += 16; int ch = 0;
    for (int k = 0; k < 3; k++) if (++c->tc[k] >= per(c, k)) { c->tc[k] = 0; c->tb[k] ^= 1; ch = 1; }
    c->nh = !c->nh;
    if (c->nh && ++c->nc >= ((c->reg[6] & 31) > 1 ? (c->reg[6] & 31) : 1)) { c->nc = 0; int b = (c->lfsr ^ (c->lfsr >> 3)) & 1; c->lfsr = (c->lfsr >> 1) | (b << 16); int nb = c->lfsr & 1; if (nb != c->nb) { c->nb = nb; ch = 1; } }
    int ep = (c->reg[12] << 8) | c->reg[11]; if (ep < 1) ep = 1;
    if (!c->ehold && ++c->ec >= ep) {
      c->ec = 0; c->es++; ch = 1;
      if (c->es > 31) { int sh = c->reg[13]; if (!(sh & 8) || (sh & 1)) { c->ehold = 1; c->es = 31; } else { c->es = 0; if (sh & 2) c->eh = !c->eh; } }
    }
    if (ch) emit(c, t);
  }
}
void s5b_setReg(S5b *c, int r, int v, double t) {
  run(c, t); if (r > 15) return;
  c->reg[r] = (uint8_t)v;
  if (r == 13) { c->es = 0; c->ec = 0; c->eh = 0; c->ehold = 0; }
  emit(c, t);
}
void s5b_write(S5b *c, int a, int v, double t) { if (a == 0xC000) c->adr = v & 15; else if (a == 0xE000) s5b_setReg(c, c->adr, v, t); }
void s5b_end(S5b *c, double len) { run(c, len); c->next -= len; }
