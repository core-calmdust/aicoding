/* BIT8YTE — the four-operator FM chips (fm4.js): the OPN family and the OPM, one core.

   The core follows ymfm (https://github.com/aaronsgiles/ymfm, BSD-3-Clause, Copyright (c) 2021 Aaron Giles): the
   operator's log-sine and exponent tables, the envelope generator, SSG-EG, detune, multiple, the eight algorithms with
   operator 1's feedback, the OPN LFO and the OPM LFO and its noise. The BSD licence of ymfm:

     Copyright (c) 2021, Aaron Giles. All rights reserved.
     Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
     following conditions are met: 1. Redistributions of source code must retain the above copyright notice, this list
     of conditions and the following disclaimer. 2. Redistributions in binary form must reproduce the above copyright
     notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided
     with the distribution. 3. Neither the name of the copyright holder nor the names of its contributors may be used
     to endorse or promote products derived from this software without specific prior written permission.
     THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
     INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
     DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
     SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
     SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY,
     WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
     OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE. */
#include "chips.h"

static uint16_t SIN[256], WAVE[1024], POW[256]; static uint32_t INC[64]; static int tdone = 0;
static const int DT[32][4] = { { 0, 0, 1, 2 }, { 0, 0, 1, 2 }, { 0, 0, 1, 2 }, { 0, 0, 1, 2 }, { 0, 1, 2, 2 }, { 0, 1, 2, 3 }, { 0, 1, 2, 3 }, { 0, 1, 2, 3 },
  { 0, 1, 2, 4 }, { 0, 1, 3, 4 }, { 0, 1, 3, 4 }, { 0, 1, 3, 5 }, { 0, 2, 4, 5 }, { 0, 2, 4, 6 }, { 0, 2, 4, 6 }, { 0, 2, 5, 7 },
  { 0, 2, 5, 8 }, { 0, 3, 6, 8 }, { 0, 3, 6, 9 }, { 0, 3, 7, 10 }, { 0, 4, 8, 11 }, { 0, 4, 8, 12 }, { 0, 4, 9, 13 }, { 0, 5, 10, 14 },
  { 0, 5, 11, 16 }, { 0, 6, 12, 17 }, { 0, 6, 13, 19 }, { 0, 7, 14, 20 }, { 0, 8, 16, 22 }, { 0, 8, 16, 22 }, { 0, 8, 16, 22 }, { 0, 8, 16, 22 } };
static const int ALG[8][7] = { { 1, 2, 3, 0, 0, 0, 1 }, { 0, 5, 3, 0, 0, 0, 1 }, { 0, 2, 6, 0, 0, 0, 1 }, { 1, 0, 7, 0, 0, 0, 1 },
  { 1, 0, 3, 0, 1, 0, 1 }, { 1, 1, 1, 0, 1, 1, 1 }, { 1, 0, 0, 0, 1, 1, 1 }, { 0, 0, 0, 1, 1, 1, 1 } };
static const int LFO_MAX[8] = { 109, 78, 72, 68, 63, 45, 9, 6 };
static const int PM_SH[8][8] = { { 0x77, 0x77, 0x77, 0x77, 0x77, 0x77, 0x77, 0x77 }, { 0x77, 0x77, 0x77, 0x77, 0x72, 0x72, 0x72, 0x72 }, { 0x77, 0x77, 0x77, 0x72, 0x72, 0x72, 0x17, 0x17 }, { 0x77, 0x77, 0x72, 0x72, 0x17, 0x17, 0x12, 0x12 },
  { 0x77, 0x77, 0x72, 0x17, 0x17, 0x17, 0x12, 0x07 }, { 0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01 }, { 0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01 }, { 0x77, 0x77, 0x17, 0x12, 0x07, 0x07, 0x02, 0x01 } };
static const int OPM_NOTE[16] = { 0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 11 };
static const int DT2[4] = { 0, 384, 500, 608 };
static const int AMSH[4] = { 8, 3, 1, 0 };
static void tables(void) {
  if (tdone) return; tdone = 1;
  for (int i = 0; i < 256; i++) { double v = js_round(-m_log2(m_sin((i + 0.5) * PI / 512)) * 256); SIN[i] = (uint16_t)(v < 0xFFF ? v : 0xFFF); }
  for (int i = 0; i < 1024; i++) { int q = i & 0x100 ? ~i & 0xFF : i & 0xFF; WAVE[i] = (uint16_t)(SIN[q] | (i & 0x200 ? 0x8000 : 0)); }
  for (int i = 0; i < 256; i++) POW[i] = (uint16_t)(js_round(2048 * m_pow(2, -(i + 1) / 256.0)) - 1024);
  static const uint32_t I0[8] = { 0x00000000, 0x00000000, 0x10101010, 0x10101010, 0x10101010, 0x10101010, 0x11101110, 0x11101110 };
  static const uint32_t I1[16] = { 0x11111111, 0x21112111, 0x21212121, 0x22212221, 0x22222222, 0x42224222, 0x42424242, 0x44424442,
    0x44444444, 0x84448444, 0x84848484, 0x88848884, 0x88888888, 0x88888888, 0x88888888, 0x88888888 };
  int n = 0; for (int i = 0; i < 8; i++) INC[n++] = I0[i];
  for (int r = 8; r < 48; r += 4) { INC[n++] = 0x10101010; INC[n++] = 0x10111010; INC[n++] = 0x11101110; INC[n++] = 0x11111110; }
  for (int i = 0; i < 16; i++) INC[n++] = I1[i];
}
static inline int att2vol(int a) { return ((POW[a & 0xFF] | 0x400) << 2) >> (a >> 8); }
static inline int incOf(int rate, int i) { return (INC[rate] >> (4 * i)) & 15; }
static inline int dtOf(int dt, int kc) { int d = DT[kc & 31][dt & 3]; return dt & 4 ? -d : d; }
static inline int opnKc(int bf) { int f = (bf >> 7) & 15, n3 = (f & 8) ? ((f & 7) ? 1 : 0) : (f == 7 ? 1 : 0); return ((bf >> 10) & 15) << 1 | n3; }
/* the OPM's phase step for a 1/64-semitone index (memoised: the same pow as the script's) */
#define OPM_LO (-1024)
#define OPM_N 10240
static double opmTab[OPM_N]; static uint8_t opmOk[OPM_N];
static double opmStepF(int idx) {
  int j = idx - OPM_LO;
  if (j >= 0 && j < OPM_N) { if (!opmOk[j]) { opmOk[j] = 1; opmTab[j] = m_floor(440 * m_pow(2, (idx / 64.0 - (4 * 12 + 8)) / 12) * 64 * 1048576 / 3579545); } return opmTab[j]; }
  return m_floor(440 * m_pow(2, (idx / 64.0 - (4 * 12 + 8)) / 12) * 64 * 1048576 / 3579545);
}
/* the OPM LFO's waves (x 0-255): am, pm */
static int LWa(int w, int x) { return w == 0 ? 255 - x : w == 1 ? (x < 128 ? 255 : 0) : (x < 128 ? 255 - 2 * x : 2 * x - 256); }
static int LWp(int w, int x) { return w == 0 ? (x < 128 ? x : x - 256) : w == 1 ? (x < 128 ? 127 : -128) : (x < 64 ? 2 * x : x < 192 ? 255 - 2 * x : 2 * x - 512); }
enum { ATT, DEC, SUS, REL };

static void opReset(FOp *o) { memset(o, 0, sizeof *o); o->mul = 1; o->tl = 127; o->env = 0x3FF; o->st = REL; }
static void opUpdate(FOp *o, int kc) {
  o->kc = kc; int ksr = kc >> (o->ks ^ 3);
#define EFF(r) ((r) == 0 ? 0 : ((r) + ksr < 63 ? (r) + ksr : 63))
  o->rates[ATT] = EFF(o->ar * 2); o->rates[DEC] = EFF(o->d1r * 2); o->rates[SUS] = EFF(o->d2r * 2); o->rates[REL] = EFF(o->rr * 4 + 2);
#undef EFF
  o->sus = (o->sl | ((o->sl + 1) & 0x10)) << 5;
}
/* restart: the SSG-EG's loop; a key-on only on the key's edge (fm4.js attack) */
static void opAttack(FOp *o, int restart) {
  if (restart ? o->st == ATT : o->st != REL) return;
  o->st = ATT;
  if (!restart) { o->inv = !!(o->ssg & 8) && !!(o->ssg & 4); o->phase = 0; }
  if (o->rates[ATT] >= 62) o->env = 0;
}
static void opRelease(FOp *o) {
  if (o->st >= REL) return;
  o->st = REL;
  if (o->inv) { o->env = (0x200 - o->env) & 0x3FF; o->inv = 0; }
}
static void ssgClock(FOp *o) {
  if (!(o->env & 0x200)) return;
  int m = o->ssg & 7;
  if (m & 1) { o->inv = !!((m >> 2 ^ m >> 1) & 1); if (o->st != ATT) o->env = o->inv ? 0x200 : 0x3FF; }
  else { if (m & 2) o->inv = !o->inv; if (o->st == DEC || o->st == SUS) opAttack(o, 1); if (!(m & 2)) o->phase = 0; }
  if (o->st == REL) o->env = 0x3FF;
}
static void envClock(FOp *o, int cnt) {
  if (o->st == ATT && o->env == 0) o->st = DEC;
  if (o->st == DEC && o->env >= o->sus) o->st = SUS;
  /* (the script's cnt × 2^sh, at a multiple of 2048, and its bits above max(11, sh): read from cnt's own bits) */
  int rate = o->rates[o->st], sh = rate >> 2;
  if (sh < 11 && (cnt & ((1 << (11 - sh)) - 1))) return;
  int rel = (sh < 11 ? cnt >> (11 - sh) : cnt) & 7, inc = incOf(rate, rel);
  if (o->st == ATT) { if (rate < 62) o->env += (~o->env * inc) >> 4; if (o->env < 0) o->env = 0; }
  else {
    if (!(o->ssg & 8)) o->env += inc; else if (o->env < 0x200) o->env += 4 * inc;
    if (o->env >= 0x400) o->env = 0x3FF;
  }
}
static int envAtt(FOp *o, int am) {
  int r = o->env; if (o->inv) r = (0x200 - r) & 0x3FF;
  if (o->am) r += am;
  r += o->tl << 3;
  return r > 0x3FF ? 0x3FF : r;
}
static int opVol(FOp *o, int ph, int am) {
  if (o->env > 0x380) return 0;
  int s = WAVE[ph & 0x3FF], v = att2vol((s & 0x7FFF) + (envAtt(o, am) << 2));
  return s & 0x8000 ? -v : v;
}

static const int FS_DIV[5] = { 144, 72, 144, 144, 64 };
static const int NCH[5] = { 6, 3, 6, 6, 8 };
void fm4_reset(Fm4 *c) {
  int n = c->n; for (int i = 0; i < n * 4; i++) opReset(&c->op[i]);
  for (int k = 0; k < n; k++) { memset(&c->ch[k], 0, sizeof(FCh)); c->ch[k].l = 1; c->ch[k].r = 1; }
  c->next = 0; c->ecnt = 0; c->lfoC = 0; c->lfoAm = 0; c->lfoPm = 0; c->lfoRate = 0;
  c->lfrq = 0; c->amd = 0; c->pmd = 0; c->lw = 0; c->noise = 0; c->noiseLfsr = 1; c->noiseCnt = 0;
  c->dacOn = 0; c->dac = 0; c->mode6 = c->type != T_OPNA; c->lfoX = -1;
}
void fm4_init(Fm4 *c, int type, double clock, double unit, Blip *L, Blip *R) {
  tables(); memset(c, 0, sizeof *c);
  c->type = type; c->opm = type == T_OPM; c->L = L; c->R = R; c->clock = clock; c->n = NCH[type];
  c->step = unit * FS_DIV[type] / clock; c->g = 1; c->K = 0.16; fm4_reset(c);
}
static FOp *opAt(Fm4 *c, int ch, int s) { return &c->op[ch * 4 + s]; }
static void opsOf(Fm4 *c, int ch, FOp **O) { int b = ch * 4; O[0] = &c->op[b]; O[1] = &c->op[b + 2]; O[2] = &c->op[b + 1]; O[3] = &c->op[b + 3]; }
static void setOPN(Fm4 *c, int port, int r, int v) {
  if (r < 0x30) {
    if (port) return;
    if (r == 0x22) { if (c->type == T_OPN) return; c->lfoRate = v & 15; if (!(v & 8)) { c->lfoC = 0; c->lfoAm = 0; } }
    else if (r == 0x28) {
      int ch = v & 3; if (ch == 3) return; if (v & 4) ch += 3; if (ch >= c->n) return;
      if (c->type == T_OPN && (v & 4)) return;
      FOp *O[4]; opsOf(c, ch, O); for (int k = 0; k < 4; k++) { if (v & (0x10 << k)) opAttack(O[k], 0); else opRelease(O[k]); }
    }
    else if (r == 0x29 && c->type == T_OPNA) c->mode6 = !!(v & 0x80);
    else if (r == 0x2A) c->dac = (v & 0xFF) - 0x80;
    else if (r == 0x2B) c->dacOn = !!(v & 0x80);
    return;
  }
  int ch = (r & 3) == 3 ? -1 : (r & 3) + (port ? 3 : 0); if (ch < 0 || ch >= c->n) return;
  if (r < 0xA0) {
    FOp *o = opAt(c, ch, (r >> 2) & 3); FCh *C = &c->ch[ch];
    switch (r & 0xF0) {
      case 0x30: o->dt = (v >> 4) & 7; o->mul = v & 15; break;
      case 0x40: o->tl = v & 127; break;
      case 0x50: o->ks = v >> 6; o->ar = v & 31; break;
      case 0x60: o->am = v >> 7; o->d1r = v & 31; break;
      case 0x70: o->d2r = v & 31; break;
      case 0x80: o->sl = v >> 4; o->rr = v & 15; break;
      case 0x90: o->ssg = v & 15; break;
    }
    opUpdate(o, C->kc); return;
  }
  FCh *C = &c->ch[ch];
  switch (r & 0xFC) {
    case 0xA4: C->hi = v & 0x3F; break;
    case 0xA0: { C->fnum = ((C->hi & 7) << 8) | v; C->blk = (C->hi >> 3) & 7; C->kc = opnKc((C->blk << 11) | C->fnum); FOp *O[4]; opsOf(c, ch, O); for (int k = 0; k < 4; k++) opUpdate(O[k], C->kc); break; }
    case 0xB0: C->fb = (v >> 3) & 7; C->alg = v & 7; break;
    case 0xB4: if (c->type == T_OPN) break; C->l = v >> 7 & 1; C->r = v >> 6 & 1; C->ams = (v >> 4) & 3; C->pms = v & 7; break;
  }
}
static void setOPM(Fm4 *c, int r, int v) {
  if (r < 0x20) {
    if (r == 0x08) { int ch = v & 7; FOp *O[4]; opsOf(c, ch, O); static const int bit[4] = { 0x08, 0x10, 0x20, 0x40 }; for (int k = 0; k < 4; k++) { if (v & bit[k]) opAttack(O[k], 0); else opRelease(O[k]); } }
    else if (r == 0x0F) { c->noise = v; }
    else if (r == 0x18) c->lfrq = v;
    else if (r == 0x19) { if (v & 0x80) c->pmd = v & 127; else c->amd = v & 127; }
    else if (r == 0x1B) c->lw = v & 3;
    else if (r == 0x01 && (v & 2)) c->lfoC = 0;
    return;
  }
  int ch = r & 7;
  if (r < 0x40) {
    FCh *C = &c->ch[ch];
    switch (r & 0xF8) {
      case 0x20: C->r = v >> 7 & 1; C->l = v >> 6 & 1; C->fb = (v >> 3) & 7; C->alg = v & 7; break;
      case 0x28: { C->kc = v & 0x7F; FOp *O[4]; opsOf(c, ch, O); for (int k = 0; k < 4; k++) opUpdate(O[k], C->kc >> 2); break; }
      case 0x30: C->kf = v >> 2; break;
      case 0x38: C->pms = (v >> 4) & 7; C->ams = v & 3; break;
    }
    return;
  }
  FOp *o = opAt(c, ch, (r >> 3) & 3); FCh *C = &c->ch[ch];
  switch (r & 0xE0) {
    case 0x40: o->dt = (v >> 4) & 7; o->mul = v & 15; break;
    case 0x60: o->tl = v & 127; break;
    case 0x80: o->ks = v >> 6; o->ar = v & 31; break;
    case 0xA0: o->am = v >> 7; o->d1r = v & 31; break;
    case 0xC0: o->dt2 = v >> 6; o->d2r = v & 31; break;
    case 0xE0: o->sl = v >> 4; o->rr = v & 15; break;
  }
  opUpdate(o, C->kc >> 2);
}
void fm4_writeReg(Fm4 *c, int port, int r, int v, double t) { fm4_run(c, t); if (c->opm) setOPM(c, r, v); else setOPN(c, port, r, v); for (int k = 0; k < c->n; k++) c->ch[k].sok = 0; }
static int stepOf(Fm4 *c, FCh *C, FOp *o) {
  if (c->opm) {
    int idx = (C->kc >> 4) * 768 + OPM_NOTE[C->kc & 15] * 64 + C->kf + DT2[o->dt2];
    if (C->pms) idx += C->pms < 6 ? c->lfoPm >> (6 - C->pms) : c->lfoPm * (1 << (C->pms - 5));
    int s = (int)opmStepF(idx) + dtOf(o->dt, C->kc >> 2);
    if (s < 0) s += 0x20000; s &= 0x1FFFF;
    return o->mul ? s * o->mul : s >> 1;
  }
  int f = C->fnum << 1;
  if (C->pms && (c->lfoRate & 8)) {
    int pm = c->lfoPm, ab = pm < 0 ? -pm : pm, sh = PM_SH[C->pms][ab & 7], f7 = (C->fnum >> 4) & 127;
    int adj = (f7 >> (sh & 15)) + (f7 >> (sh >> 4)); if (C->pms > 5) adj <<= C->pms - 5; adj >>= 2;
    f = (f + (pm < 0 ? -adj : adj)) & 0xFFF;
  }
  int s = ((f << C->blk) >> 2) + dtOf(o->dt, C->kc); s &= 0x1FFFF;
  return o->mul ? s * o->mul : s >> 1;
}
static void lfo(Fm4 *c) {
  if (c->opm) {
    int L = c->lfrq; c->lfoC = (double)(((int64_t)c->lfoC + ((16 | (L & 15)) << (L >> 4))) % 1073741824);
    int x = toi32(m_floor(c->lfoC / 4194304)) & 255;
    int am, pm;
    if (c->lw == 3) { if (x != c->lfoX) { c->lfoN = toi32(m_random() * 256); c->lfoX = x; } am = c->lfoN; pm = am - 128; }
    else { am = LWa(c->lw, x); pm = LWp(c->lw, x); }
    c->lfoAm = (am * c->amd) >> 7; c->lfoPm = (pm * c->pmd) >> 7;
    return;
  }
  if (!(c->lfoRate & 8)) { c->lfoC = 0; c->lfoAm = 0; c->lfoPm = 0; return; }
  int sub = toi32(c->lfoC) & 0xFF; c->lfoC++;
  if (sub >= LFO_MAX[c->lfoRate & 7]) c->lfoC = (double)(toi32(c->lfoC) & ~0xFF) + 0x100;
  int am = (toi32(c->lfoC) >> 8) & 127; if (am & 64) am ^= 63; c->lfoAm = am << 1;
  int pm = (toi32(c->lfoC) >> 10) & 31; if (pm & 8) pm ^= 7; c->lfoPm = pm & 16 ? -(pm & 7) : pm & 7;
}
static int amOf(Fm4 *c, FCh *C) {
  if (!C->ams) return 0;
  return c->opm ? c->lfoAm << (C->ams - 1) : c->lfoAm >> AMSH[C->ams];
}
/* an operator at rest: released and at the envelope's floor, where the clocks leave it (SSG-EG too: it puts a released
   operator back at the floor) and it puts out nothing */
static inline int silent(const FOp *o) { return o->st == REL && o->env == 0x3FF; }
static void tick(Fm4 *c, double *out) {
  c->ecnt++; if ((toi32((double)c->ecnt) & 3) == 3) c->ecnt++;
  int e32 = toi32((double)c->ecnt); int eg = (e32 & 3) == 0, ec = e32 >> 2;
  lfo(c);
  if (c->opm && (c->noise & 0x80)) {
    if (++c->noiseCnt >= 32 - (c->noise & 31)) { c->noiseCnt = 0; int b = (c->noiseLfsr ^ (c->noiseLfsr >> 3)) & 1; c->noiseLfsr = (c->noiseLfsr >> 1) | (b << 16); }
  }
  double sL = 0, sR = 0; int m = c->mute, n = c->n, opn2 = c->type == T_OPN2;
  for (int ch = 0; ch < n; ch++) {
    if (c->type == T_OPNB && (ch == 0 || ch == 3)) continue;
    if (c->type == T_OPNA && !c->mode6 && ch >= 3) continue;
    FCh *C = &c->ch[ch]; FOp *O[4]; opsOf(c, ch, O);
    if (C->fb0 == 0 && C->fb1 == 0 && silent(O[0]) && silent(O[1]) && silent(O[2]) && silent(O[3])) {
      /* a channel at rest (every operator released to the floor): it would put out 0 till a key-on, which starts each
         operator it keys from phase 0 (what the skipped ticks would have moved does not reach the output) */
      int res = opn2 && ch == 5 && c->dacOn ? c->dac * 64 : 0; double v;
      if (opn2) { int w = res >> 5; w += w < 0 ? -2 : 3; v = w / 256.0; } else v = res / 8192.0;
      if (m >> ch & 1) continue;
      if (C->l) sL += v; if (C->r) sR += v;
      continue;
    }
    int am = amOf(c, C); const int *A = ALG[C->alg];
    /* the operators' phase steps, worked out again only when what they come from moved: a register (sok cleared) or,
       under PM, the LFO's PM */
    int pmk = C->pms && (c->opm || (c->lfoRate & 8)) ? c->lfoPm : 0x7FFFFFFF;
    if (!C->sok || pmk != C->spm) { for (int k = 0; k < 4; k++) O[k]->stp = stepOf(c, C, O[k]); C->sok = 1; C->spm = pmk; }
    for (int k = 0; k < 4; k++) {
      FOp *o = O[k];
      if (!c->opm) { if (o->ssg & 8) ssgClock(o); else o->inv = 0; }
      if (eg) envClock(o, ec);
      o->phase = (o->phase + o->stp) & 0xFFFFF;   /* (both ≥ 0: the remainder of the script's % 1048576) */
    }
    int fbm = C->fb ? (C->fb0 + C->fb1) >> (10 - C->fb) : 0;
    int o1 = opVol(O[0], (O[0]->phase >> 10) + fbm, am);
    C->fb0 = C->fb1; C->fb1 = o1;
    int out8[8] = { 0, o1, 0, 0, 0, 0, 0, 0 };
    out8[2] = opVol(O[1], (O[1]->phase >> 10) + (out8[A[0]] >> 1), am); out8[5] = out8[1] + out8[2];
    out8[3] = opVol(O[2], (O[2]->phase >> 10) + (out8[A[1]] >> 1), am); out8[6] = out8[1] + out8[3]; out8[7] = out8[2] + out8[3];
    int res;
    if (c->opm && ch == 7 && (c->noise & 0x80)) { FOp *o4 = O[3]; int a = o4->env > 0x380 ? 0 : att2vol(envAtt(o4, am) << 2); res = c->noiseLfsr & 1 ? a : -a; }
    else res = opVol(O[3], (O[3]->phase >> 10) + (out8[A[2]] >> 1), am);
    if (A[3]) res += o1 * 1;
    if (A[4]) res += out8[2];
    if (A[5]) res += out8[3];
    res = res > 8191 ? 8191 : res < -8192 ? -8192 : res;
    if (opn2 && ch == 5 && c->dacOn) res = c->dac * 64;
    double v;
    if (opn2) { int w = res >> 5; w += w < 0 ? -2 : 3; v = w / 256.0; }
    else v = res / 8192.0;
    if (m >> ch & 1) continue;
    if (C->l) sL += v; if (C->r) sR += v;
  }
  if (c->ext) { double e[2]; c->ext(c->extCtx, e); sL += e[0]; sR += e[1]; }
  out[0] = sL; out[1] = sR;
}
void fm4_run(Fm4 *c, double tEnd) {
  double st = c->step, h = st / 2;
  while (c->next < tEnd) {
    double o[2]; tick(c, o); double g = c->K * c->g;
    if (c->R) blip_imp2(c->L, c->R, c->next + h, o[0] * g, o[1] * g, st);
    else blip_imp(c->L, c->next + h, (c->type == T_OPN ? o[0] : (o[0] + o[1]) * 0.5) * g, st);
    c->next += st;
  }
}
void fm4_end(Fm4 *c, double len) { fm4_run(c, len); c->next -= len; }

/* a channel's level for the meters (0 - 1): its loudest carrier's envelope (0.09375 dB a step) */
double fm4_lv(Fm4 *c, int ch) {
  if (ch < 0 || ch >= c->n) return 0; FOp *O[4]; opsOf(c, ch, O); const int *A = ALG[c->ch[ch].alg & 7]; int e = 0x3FF;
  for (int j = 0; j < 4; j++) if (A[3 + j] && O[j]->env < e) e = O[j]->env;
  return e > 0x380 ? 0 : m_pow(10, -e * 0.09375 / 20);
}
