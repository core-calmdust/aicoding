/* BIT8YTE — Nintendo MMC5 (mmc5.js): two 2A03 pulses without the sweep, and the PCM register. */
#include "chips.h"
#define QUARTER 7457
#define KP (95.88 / (8128.0 / 15 + 100) / 15)
#define KPCM 0.0012

void mmc5_reset(Mmc5 *c) { for (int i = 0; i < 2; i++) ach_reset(&c->ch[i]); c->pcm = 0; c->fq = QUARTER; c->out = 0; }
void mmc5_init(Mmc5 *c, Blip *bus) {
  memset(c, 0, sizeof *c); c->bus = bus; c->g = 1;
  for (int i = 0; i < 2; i++) { c->ch[i].kind = CH_PULSE; c->ch[i].second = i; c->ch[i].mmc5 = 1; }
  mmc5_reset(c);
}
static double M(const ACh *c) { double h, s; return ach_mean(c, &h, &s) ? h * s : 0; }
static void emit(Mmc5 *c, double t) {
  int m = c->mute; double L0 = ach_level(&c->ch[0]), L1 = ach_level(&c->ch[1]);
  double o = -(((m & 1 ? 0 : L0) + (m & 2 ? 0 : L1)) * KP + (m & 4 ? 0 : c->pcm) * KPCM);
  if (c->dc) o += ((m & 1 ? 0 : M(&c->ch[0])) + (m & 2 ? 0 : M(&c->ch[1]))) * KP;
  o *= c->g; if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void refresh(Mmc5 *c, double t) { for (int i = 0; i < 2; i++) { ACh *x = &c->ch[i]; int a = ach_active(x); if (a && !x->act) ach_wake(x, t); x->act = a; } }
static void run(Mmc5 *c, double tEnd) {
  for (;;) {
    double tn = c->fq; ACh *w = 0;
    for (int i = 0; i < 2; i++) { ACh *x = &c->ch[i]; if (x->act && x->next < tn) { tn = x->next; w = x; } }
    if (tn >= tEnd) break;
    if (w) { ach_clock(w); w->next += w->per; }
    else { for (int i = 0; i < 2; i++) { ach_quarter(&c->ch[i]); ach_half(&c->ch[i]); } c->fq += QUARTER; refresh(c, tn); }
    emit(c, tn);
  }
}
void mmc5_write(Mmc5 *c, int a, int v, double t) {
  run(c, t);
  if (a <= 0x5007) {
    ACh *ch = a < 0x5004 ? &c->ch[0] : &c->ch[1]; ach_wake(ch, t);
    switch (a & 3) {
      case 0: ch->duty = v >> 6; ch->halt = !!(v & 0x20); ch->cvol = !!(v & 0x10); ch->V = v & 15; break;
      case 2: ach_setTimer(ch, (ch->timer & 0x700) | v); break;
      case 3: ach_setTimer(ch, (ch->timer & 0xFF) | ((v & 7) << 8)); if (ch->en) ch->len = apu_len(v >> 3); ch->step = 0; ch->es = 1; break;
    }
  } else if (a == 0x5011) { if (v) c->pcm = v; }
  else if (a == 0x5015) for (int i = 0; i < 2; i++) { ACh *x = &c->ch[i]; x->en = !!(v & (1 << i)); if (!x->en) x->len = 0; }
  refresh(c, t); emit(c, t);
}
void mmc5_end(Mmc5 *c, double len) { run(c, len); for (int i = 0; i < 2; i++) c->ch[i].next -= len; c->fq -= len; }
