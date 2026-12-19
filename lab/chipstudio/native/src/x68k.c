/* BIT8YTE — the X68K's PCM driver (x68k.js): eight samples mixed into the one MSM6258 (OKI ADPCM, 15.625 kHz).
   The OKI ADPCM tables are the chip's data sheet's (as ymfm's msm6258 and every emulator give them). */
#include "chips.h"
static int STEP[49]; static int stepOk;
static const int IDX[8] = { -1, -1, -1, -1, 2, 4, 6, 8 };
static void initStep(void) { if (stepOk) return; for (int i = 0; i < 49; i++) STEP[i] = (int)m_floor(16 * m_pow(1.1, i)); stepOk = 1; }
static int okiDec(Oki *st, int n) {
  int s = STEP[st->i], d = s >> 3; if (n & 1) d += s >> 2; if (n & 2) d += s >> 1; if (n & 4) d += s; if (n & 8) d = -d;
  int v = st->v + d; st->v = v < -2048 ? -2048 : v > 2047 ? 2047 : v; int i = st->i + IDX[n & 7]; st->i = i < 0 ? 0 : i > 48 ? 48 : i; return st->v;
}
static int okiEnc(Oki *st, int x) {
  int s = STEP[st->i], diff = x - st->v, n = 0; if (diff < 0) { n = 8; diff = -diff; }
  if (diff >= s) { n |= 4; diff -= s; } if (diff >= s >> 1) { n |= 2; diff -= s >> 1; } if (diff >= s >> 2) n |= 1;
  okiDec(st, n); return n;
}
void pcm8_init(Pcm8 *c) {
  initStep();
  for (int k = 0; k < 8; k++) { P8Ch *C = &c->ch[k]; pcm_unref(C->d); memset(C, 0, sizeof *C); C->vol = 15; }
  c->st.v = -2; c->st.i = 0; c->dst.v = -2; c->dst.i = 0; c->out = 0; c->nib = 0;
}
void pcm8_write(Pcm8 *c, int r, int v) {
  P8Ch *C = &c->ch[(r >> 4) & 7]; int q = r & 15;
  if (q == 0) C->n = (C->n & 0xFF00) | (v & 255);
  else if (q == 1) C->n = (C->n & 0xFF) | ((v & 255) << 8);
  else if (q == 2) C->vol = v & 15;
  else if (q == 3) {
    Pcm *w = v ? plist_get(&c->wav, C->n) : 0;
    pcm_unref(C->d); C->d = 0;
    if (w && w->len) { C->d = pcm_ref(w); C->pos = 0; C->inc = w->a / 15625.0; C->on = 1; } else { C->on = 0; }
  }
}
double pcm8_step(Pcm8 *c) {
  double s = 0; int any = 0;
  for (int k = 0; k < 8; k++) {
    P8Ch *C = &c->ch[k]; if (!C->on) continue;
    int i = toi32(C->pos); if (i >= C->d->len) { C->on = 0; pcm_unref(C->d); C->d = 0; continue; }
    if (!(c->mute >> k & 1)) { s += (double)C->d->d.f[i] * C->vol / 15; any = 1; }
    C->pos += C->inc;
  }
  /* no channel playing: the chip stopped, started again from its reset (x68k.js: no idle hum of the ADPCM) */
  if (!any) { c->st.v = c->dst.v = -2; c->st.i = c->dst.i = 0; c->nib = 0; c->out = 0; return 0; }
  c->nib = okiEnc(&c->st, (int)js_round(js_max(-1, js_min(1, s)) * 2047));
  c->out = okiDec(&c->dst, c->nib) / 2048.0;
  return c->out;
}
