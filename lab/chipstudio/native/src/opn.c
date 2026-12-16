/* BIT8YTE — the OPN family's sample players (opn.js): ADPCM-A (six channels: the OPNB's, or the OPNA's drums from
   its ROM) and ADPCM-B (delta-T). The codecs follow ymfm (BSD-3-Clause, see fm4.c). */
#include "chips.h"
static const int A_STEPS[49] = { 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307,
  337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552 };
static const int A_INC[8] = { -1, -1, -1, -1, 2, 5, 7, 9 };
static const int B_SCALE[8] = { 57, 57, 57, 57, 77, 102, 128, 153 };
static inline int sx12(int v) { return v & 0x800 ? v - 0x1000 : v; }
static void decA(ACha *st, int d) {
  int delta = ((2 * (d & 7) + 1) * A_STEPS[st->si]) >> 3; if (d & 8) delta = -delta;
  st->acc = (st->acc + delta) & 0xFFF; int si = st->si + A_INC[d & 7]; st->si = si < 0 ? 0 : si > 48 ? 48 : si;
}
static void decB(AdpcmB *st, int d) {
  int delta = ((2 * (d & 7) + 1) * st->step) >> 3; if (d & 8) delta = -delta;
  int a = st->acc + delta; st->acc = a < -32768 ? -32768 : a > 32767 ? 32767 : a;
  int s = (st->step * B_SCALE[d & 7]) >> 6; st->step = s < 127 ? 127 : s > 24576 ? 24576 : s;
}
void adpa_init(AdpcmA *c, int n) {
  int mute = c->mute; Pcm *rom = c->rom; int hasTab = c->hasTab; int tab[6][2]; memcpy(tab, c->tab, sizeof tab);
  memset(c, 0, sizeof *c); c->n = n; c->mute = mute; c->rom = rom; c->hasTab = hasTab; memcpy(c->tab, tab, sizeof tab);
  for (int i = 0; i < n; i++) { c->ch[i].l = 1; c->ch[i].r = 1; }
}
void adpa_key(AdpcmA *c, int bits, int off) {
  for (int i = 0; i < c->n; i++) {
    if (!(bits >> i & 1)) continue; ACha *C = &c->ch[i];
    if (off) { C->on = 0; C->out = 0; continue; }
    int s = c->hasTab ? c->tab[i][0] : C->s, e = c->hasTab ? c->tab[i][1] : C->e;
    C->on = 1; C->a = s << 9; C->end = (e + 1) << 9; C->acc = 0; C->si = 0; C->out = 0;
  }
}
void adpa_step(AdpcmA *c, double *lr) {
  double l = 0, r = 0; int tl = c->tl ^ 0x3F; int RL = c->rom ? c->rom->len : 0; const uint8_t *R = c->rom ? c->rom->d.u8 : 0;
  for (int i = 0; i < c->n; i++) {
    ACha *C = &c->ch[i]; if (!C->on) continue;
    if (C->a >= C->end || (C->a >> 1) >= RL) { C->on = 0; C->out = 0; continue; }
    int b = R[C->a >> 1], d = C->a & 1 ? b & 15 : b >> 4; C->a++;
    decA(C, d);
    int vol = (C->il ^ 0x1F) + tl;
    C->out = vol >= 63 ? 0 : (((sx12(C->acc) * 16) * (15 - (vol & 7))) >> (5 + (vol >> 3))) & ~3;
    if (c->mute >> i & 1) continue;
    if (C->l) l += C->out; if (C->r) r += C->out;
  }
  lr[0] = l; lr[1] = r;
}
void adpb_init(AdpcmB *c, int sh) { Pcm *rom = c->rom; int mute = c->mute; memset(c, 0, sizeof *c); c->sh = sh; c->rom = rom; c->mute = mute; c->l = 1; c->r = 1; c->step = 127; }
void adpb_start(AdpcmB *c) { c->on = 1; c->a = (c->s << c->sh) * 2; c->end = ((c->e + 1) << c->sh) * 2; c->pos = 0; c->acc = 0; c->prev = 0; c->step = 127; }
void adpb_tick(AdpcmB *c, double *lr) {
  lr[0] = lr[1] = 0;
  if (!c->on) return;
  int RL = c->rom ? c->rom->len : 0; const uint8_t *R = c->rom ? c->rom->d.u8 : 0;
  c->pos += c->dn;
  while (c->pos >= 0x10000) {
    c->pos -= 0x10000;
    if (c->a >= c->end || (c->a >> 1) >= RL) { if (c->rep) { c->a = (c->s << c->sh) * 2; c->acc = 0; c->prev = 0; c->step = 127; } else { c->on = 0; return; } }
    int b = R[c->a >> 1], d = c->a & 1 ? b & 15 : b >> 4; c->a++;
    c->prev = c->acc; decB(c, d);
  }
  double v = ((double)c->prev * (0x10000 - c->pos) + (double)c->acc * c->pos) / 0x10000, o = (v * c->lv) / 256;
  c->out = o; if (c->mute) return;
  lr[0] = c->l ? o : 0; lr[1] = c->r ? o : 0;
}
