/* BIT8YTE — the OPLL FM core (vrc7.js): the VRC7 (6 channels, its own instruments) and the YM2413 (9 channels or 6 and
   the rhythm section), at 3.58 MHz / 72, each output a band-limited impulse (Blip.imp).

   The FM core follows emu2413 (v1.5.9 for the melodic part, the rhythm section as in v1.7.1), under the MIT License:

     emu2413 — https://github.com/digital-sound-antiques/emu2413 — Copyright (c) 2001-2019 Mitsutaka Okazaki
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
     documentation files (the "Software"), to deal in the Software without restriction, including without limitation
     the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
     permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright
     notice and this permission notice shall be included in all copies or substantial portions of the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
     THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
     AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
     TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
     SOFTWARE.

   The VRC7 instrument ROM is Nuke.YKT's dump, the YM2413's the one emu2413 carries. */
#include "chips.h"

static const uint8_t ROM[15][8] = {
  { 0x03, 0x21, 0x05, 0x06, 0xE8, 0x81, 0x42, 0x27 }, { 0x13, 0x41, 0x14, 0x0D, 0xD8, 0xF6, 0x23, 0x12 },
  { 0x11, 0x11, 0x08, 0x08, 0xFA, 0xB2, 0x20, 0x12 }, { 0x31, 0x61, 0x0C, 0x07, 0xA8, 0x64, 0x61, 0x27 },
  { 0x32, 0x21, 0x1E, 0x06, 0xE1, 0x76, 0x01, 0x28 }, { 0x02, 0x01, 0x06, 0x00, 0xA3, 0xE2, 0xF4, 0xF4 },
  { 0x21, 0x61, 0x1D, 0x07, 0x82, 0x81, 0x11, 0x07 }, { 0x23, 0x21, 0x22, 0x17, 0xA2, 0x72, 0x01, 0x17 },
  { 0x35, 0x11, 0x25, 0x00, 0x40, 0x73, 0x72, 0x01 }, { 0xB5, 0x01, 0x0F, 0x0F, 0xA8, 0xA5, 0x51, 0x02 },
  { 0x17, 0xC1, 0x24, 0x07, 0xF8, 0xF8, 0x22, 0x12 }, { 0x71, 0x23, 0x11, 0x06, 0x65, 0x74, 0x18, 0x16 },
  { 0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02 }, { 0x61, 0x63, 0x0C, 0x00, 0x94, 0xC0, 0x33, 0xF6 },
  { 0x21, 0x72, 0x0D, 0x00, 0xC1, 0xD5, 0x56, 0x06 } };
static const uint8_t ROM_2413[15][8] = {
  { 0x71, 0x61, 0x1E, 0x17, 0xD0, 0x78, 0x00, 0x17 }, { 0x13, 0x41, 0x1A, 0x0D, 0xD8, 0xF7, 0x23, 0x13 },
  { 0x13, 0x01, 0x99, 0x00, 0xF2, 0xC4, 0x21, 0x23 }, { 0x11, 0x61, 0x0E, 0x07, 0x8D, 0x64, 0x70, 0x27 },
  { 0x32, 0x21, 0x1E, 0x06, 0xE1, 0x76, 0x01, 0x28 }, { 0x31, 0x22, 0x16, 0x05, 0xE0, 0x71, 0x00, 0x18 },
  { 0x21, 0x61, 0x1D, 0x07, 0x82, 0x81, 0x11, 0x07 }, { 0x33, 0x21, 0x2D, 0x13, 0xB0, 0x70, 0x00, 0x07 },
  { 0x61, 0x61, 0x1B, 0x06, 0x64, 0x65, 0x10, 0x17 }, { 0x41, 0x61, 0x0B, 0x18, 0x85, 0xF0, 0x81, 0x07 },
  { 0x33, 0x01, 0x83, 0x11, 0xEA, 0xEF, 0x10, 0x04 }, { 0x17, 0xC1, 0x24, 0x07, 0xF8, 0xF8, 0x22, 0x12 },
  { 0x61, 0x50, 0x0C, 0x05, 0xD2, 0xF5, 0x40, 0x42 }, { 0x01, 0x01, 0x55, 0x03, 0xE9, 0x90, 0x03, 0x02 },
  { 0x41, 0x41, 0x89, 0x03, 0xF1, 0xE4, 0xC0, 0x13 } };
static const uint8_t RHY_2413[3][8] = { { 0x01, 0x01, 0x18, 0x0F, 0xDF, 0xF8, 0x6A, 0x6D }, { 0x01, 0x01, 0x00, 0x00, 0xC8, 0xD8, 0xA7, 0x68 }, { 0x05, 0x01, 0x00, 0x00, 0xF8, 0xAA, 0x59, 0x55 } };

/* ---------------- tables ---------------- */
#define PG_WIDTH 1024
#define DP_WIDTH (1 << 19)
#define DP_BASE_BITS 9
#define EG_STEP 0.375
#define EG_MUTE 127
#define EG_MAX (EG_MUTE - 4)
#define DAMPER_RATE 12
static uint16_t EXPT[256], FULLSIN[PG_WIDTH], HALFSIN[PG_WIDTH]; static const uint16_t *WAVES[2] = { FULLSIN, HALFSIN };
static const int PM[8][8] = { { 0, 0, 0, 0, 0, 0, 0, 0 }, { 0, 0, 1, 0, 0, 0, -1, 0 }, { 0, 1, 2, 1, 0, -1, -2, -1 }, { 0, 1, 3, 1, 0, -1, -3, -1 },
  { 0, 2, 4, 2, 0, -2, -4, -2 }, { 0, 2, 5, 2, 0, -2, -5, -2 }, { 0, 3, 6, 3, 0, -3, -6, -3 }, { 0, 3, 7, 3, 0, -3, -7, -3 } };
static int AM[210];
static const int EGS[4][8] = { { 0, 1, 0, 1, 0, 1, 0, 1 }, { 0, 1, 0, 1, 1, 1, 0, 1 }, { 0, 1, 1, 1, 0, 1, 1, 1 }, { 0, 1, 1, 1, 1, 1, 1, 1 } };
static const int ML[16] = { 1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 20, 24, 24, 30, 30 };
static int TLL[128][64][4];
static int tdone = 0;
static void tables(void) {
  if (tdone) return; tdone = 1;
  for (int x = 0; x < 256; x++) EXPT[x] = (uint16_t)js_round((m_pow(2, x / 256.0) - 1) * 1024);
  for (int x = 0; x < PG_WIDTH / 4; x++) FULLSIN[x] = (uint16_t)js_round(-m_log2(m_sin((x + 0.5) * PI / (PG_WIDTH / 4) / 2)) * 256);
  for (int x = 0; x < PG_WIDTH / 4; x++) FULLSIN[PG_WIDTH / 4 + x] = FULLSIN[PG_WIDTH / 4 - x - 1];
  for (int x = 0; x < PG_WIDTH / 2; x++) FULLSIN[PG_WIDTH / 2 + x] = 0x8000 | FULLSIN[x];
  for (int x = 0; x < PG_WIDTH / 2; x++) HALFSIN[x] = FULLSIN[x];
  for (int x = PG_WIDTH / 2; x < PG_WIDTH; x++) HALFSIN[x] = 0xFFF;
  { int n = 0; for (int v = 0; v <= 12; v++) for (int i = 0; i < 8; i++) AM[n++] = v;   /* 104 */
    AM[n++] = 13; AM[n++] = 13; AM[n++] = 13;
    for (int v = 12; v >= 0 && n < 210; v--) for (int i = 0; i < 8 && n < 210; i++) AM[n++] = v; }
  static const double KL0[16] = { 0, 9, 12, 13.875, 15, 16.125, 16.875, 17.625, 18, 18.75, 19.125, 19.5, 19.875, 20.25, 20.625, 21 };
  for (int bf = 0; bf < 128; bf++) { int fn = bf & 15, blk = bf >> 4;
    for (int tl = 0; tl < 64; tl++) for (int kl = 0; kl < 4; kl++) {
      if (kl == 0) TLL[bf][tl][kl] = tl << 1;
      else { int tmp = (int)m_trunc(KL0[fn] * 2 - 6 * (7 - blk)); TLL[bf][tl][kl] = tmp <= 0 ? tl << 1 : (int)m_trunc((tmp >> (3 - kl)) / EG_STEP) + (tl << 1); }
    } }
}
enum { ATTACK, DECAY, SUSTAIN, RELEASE, DAMP };
static Patch NULL_PATCH;
static void dumpToPatch(const uint8_t *d, Patch *m, Patch *c) {
  m->AM = d[0] >> 7 & 1; m->PM = d[0] >> 6 & 1; m->EG = d[0] >> 5 & 1; m->KR = d[0] >> 4 & 1; m->ML = d[0] & 15; m->KL = d[2] >> 6 & 3; m->TL = d[2] & 63; m->FB = d[3] & 7; m->WS = d[3] >> 3 & 1; m->AR = d[4] >> 4; m->DR = d[4] & 15; m->SL = d[6] >> 4; m->RR = d[6] & 15;
  c->AM = d[1] >> 7 & 1; c->PM = d[1] >> 6 & 1; c->EG = d[1] >> 5 & 1; c->KR = d[1] >> 4 & 1; c->ML = d[1] & 15; c->KL = d[3] >> 6 & 3; c->TL = 0; c->FB = 0; c->WS = d[3] >> 4 & 1; c->AR = d[5] >> 4; c->DR = d[5] & 15; c->SL = d[7] >> 4; c->RR = d[7] & 15;
}
static int lookupExp(int i) { int t = EXPT[(i & 0xFF) ^ 0xFF] + 1024, res = t >> ((i & 0x7F00) >> 8); return ((i & 0x8000) ? ~res : res) * 2; }

static void sreset(OSlot *s, int n) {
  memset(s, 0, sizeof *s); s->type = n & 1;
  s->wave = FULLSIN; s->eg = RELEASE; s->egOut = EG_MUTE; s->p = &NULL_PATCH;
}
static int srate(OSlot *s) {
  if (!(s->type & 1) && !s->key) return 0;
  Patch *p = s->p;
  switch (s->eg) { case ATTACK: return p->AR; case DECAY: return p->DR; case SUSTAIN: return p->EG ? 0 : p->RR;
    case RELEASE: return s->sus ? 5 : p->EG ? p->RR : 7; case DAMP: return DAMPER_RATE; default: return 0; }
}
static void commit(OSlot *s) {
  int u = s->upd; Patch *p = s->p;
  if (u & 1) s->wave = WAVES[p->WS];
  if (u & 2) s->tll = TLL[s->bf >> 5][s->type & 1 ? s->volume : p->TL][p->KL];
  if (u & 4) { int k = s->bf >> 8; s->rks = p->KR ? k : k >> 2; }
  if (u & 12) {
    int r = srate(s);
    if (r == 0) { s->egShift = 0; s->rh = 0; s->rl = 0; s->upd = 0; return; }
    int x = r + (s->rks >> 2); s->rh = x < 15 ? x : 15; s->rl = s->rks & 3;
    s->egShift = s->eg == ATTACK ? (s->rh > 0 && s->rh < 12 ? 13 - s->rh : 0) : (s->rh < 13 ? 13 - s->rh : 0);
  }
  s->upd = 0;
}
static int attackStep(OSlot *s, int c) {
  switch (s->rh) { case 12: return 4 - EGS[s->rl][(c & 0xC) >> 1]; case 13: return 3 - EGS[s->rl][(c & 0xC) >> 1];
    case 14: return 2 - EGS[s->rl][(c & 0xC) >> 1]; case 0: case 15: return 0; default: return EGS[s->rl][(c >> s->egShift) & 7] ? 4 : 0; }
}
static int decayStep(OSlot *s, int c) {
  switch (s->rh) { case 0: return 0; case 13: return EGS[s->rl][((c & 0xC) >> 1) | (c & 1)]; case 14: return EGS[s->rl][(c & 0xC) >> 1] + 1;
    case 15: return 2; default: return EGS[s->rl][(c >> s->egShift) & 7]; }
}
static void sstart(OSlot *s) { int x = s->p->AR + (s->rks >> 2); if ((x < 15 ? x : 15) == 15) { s->eg = DECAY; s->egOut = 0; } else s->eg = ATTACK; s->upd |= 8; }
static void envelope(OSlot *s, OSlot *buddy, int c) {
  int mask = (1 << s->egShift) - 1;
  if (s->eg == ATTACK) {
    if (s->egOut > 0 && s->rh > 0 && (c & mask & ~3) == 0) { int st = attackStep(s, c); if (st > 0) { int e = s->egOut - (s->egOut >> st) - 1; s->egOut = e > 0 ? e : 0; } }
  } else if (s->rh > 0 && (c & mask) == 0) { int e = s->egOut + decayStep(s, c); s->egOut = e < EG_MUTE ? e : EG_MUTE; }
  switch (s->eg) {
    case DAMP: if (s->egOut >= EG_MAX && (c & mask) == 0) { sstart(s); if (s->type & 1) { if (!s->pgKeep) s->phase = 0; if (buddy && !buddy->pgKeep) buddy->phase = 0; } } break;
    case ATTACK: if (s->egOut == 0) { s->eg = DECAY; s->upd |= 8; } break;
    case DECAY: if ((s->egOut >> 3) == s->p->SL) { s->eg = SUSTAIN; s->upd |= 8; } break;
  }
}
static void phaseStep(OSlot *s, uint32_t pmPhase) {
  int pm = s->p->PM ? PM[(s->fnum >> 6) & 7][(pmPhase >> 10) & 7] : 0;
  s->phase = (s->phase + ((((s->fnum & 0x1FF) * 2 + pm) * ML[s->p->ML]) << s->blk >> 2)) & (DP_WIDTH - 1);
  s->pgOut = s->phase >> DP_BASE_BITS;
}
static int lin(OSlot *s, int h, int am) { if (s->egOut > EG_MAX) return 0; int e = s->egOut + s->tll + am; return lookupExp(h + ((e < EG_MUTE ? e : EG_MUTE) << 4)); }

/* ---------------- the chip ---------------- */
#define STEP 36
#define K (0.15 / 2047)
#define SLOT_BD1 12
#define SLOT_HH 14
#define SLOT_SD 15
#define SLOT_TOM 16
#define SLOT_CYM 17
#define bit(x, n) (((x) >> (n)) & 1)
static OSlot *mod(Opll *c, int ch) { return &c->slot[ch << 1]; }
static OSlot *car(Opll *c, int ch) { return &c->slot[(ch << 1) | 1]; }
static void setPatch(Opll *c, int ch, int n) { c->pn[ch] = (uint8_t)n; mod(c, ch)->p = &c->patch[n * 2]; car(c, ch)->p = &c->patch[n * 2 + 1]; mod(c, ch)->upd |= 255; car(c, ch)->upd |= 255; }
void opll_reset(Opll *c) {
  int n = c->n;
  memset(c->reg, 0, sizeof c->reg); c->adr = 0; for (int i = 0; i < 2 * n; i++) sreset(&c->slot[i], i);
  int np = 2; c->patch[0] = NULL_PATCH; c->patch[1] = NULL_PATCH;
  for (int i = 0; i < c->nrom; i++) { dumpToPatch(c->rom[i], &c->patch[np], &c->patch[np + 1]); np += 2; }
  if (c->rhy) for (int i = 0; i < 3; i++) { dumpToPatch(c->rhy[i], &c->patch[np], &c->patch[np + 1]); np += 2; }
  memset(c->pn, 0, sizeof c->pn); c->keys = 0; c->egc = 0; c->pmP = 0; c->amP = 0; c->lfoAm = 0;
  c->rhythm = 0; c->noise = 1; c->shortNoise = 0; c->next = 0; c->out = 0;
  for (int ch = 0; ch < n; ch++) setPatch(c, ch, 0);
}
void opll_init(Opll *c, Bus bus, int vrc7) {
  tables(); memset(c, 0, sizeof *c); c->bus = bus; c->g = 1;
  if (vrc7) { c->n = 6; c->rom = ROM; c->nrom = 15; c->rhy = 0; } else { c->n = 9; c->rom = ROM_2413; c->nrom = 15; c->rhy = RHY_2413; }
  opll_reset(c);
}
static void userChanged(Opll *c, int sel, int flags) { for (int ch = 0; ch < c->n; ch++) if (c->pn[ch] == 0) (sel ? car(c, ch) : mod(c, ch))->upd |= flags; }
static void keyStatus(Opll *c) {
  int k = 0; for (int ch = 0; ch < c->n; ch++) if (c->reg[0x20 + ch] & 0x10) k |= 3 << (ch * 2);
  int r14 = c->reg[0x0E];
  if (c->rhythm) {
    if (r14 & 0x10) k |= 3 << SLOT_BD1;
    if (r14 & 0x01) k |= 1 << SLOT_HH;
    if (r14 & 0x08) k |= 1 << SLOT_SD;
    if (r14 & 0x04) k |= 1 << SLOT_TOM;
    if (r14 & 0x02) k |= 1 << SLOT_CYM;
  }
  int ch = c->keys ^ k;
  for (int i = 0; i < 2 * c->n; i++) if (ch >> i & 1) {
    OSlot *s = &c->slot[i];
    if (k >> i & 1) { s->key = 1; s->eg = DAMP; s->upd |= 8; } else { s->key = 0; if (s->type & 1) { s->eg = RELEASE; s->upd |= 8; } }
  }
  c->keys = k;
}
static void rhythmMode(Opll *c) {
  int on = (c->reg[0x0E] >> 5) & 1; if (on == c->rhythm) return;
  OSlot *S = c->slot;
  if (on) {
    S[SLOT_HH].type = 3; S[SLOT_HH].pgKeep = 1; S[SLOT_SD].type = 3; S[SLOT_TOM].type = 3; S[SLOT_CYM].type = 3; S[SLOT_CYM].pgKeep = 1;
    setPatch(c, 6, 16); setPatch(c, 7, 17); setPatch(c, 8, 18);
    S[SLOT_HH].volume = ((c->reg[0x37] >> 4) & 15) << 2; S[SLOT_HH].upd |= 2;
    S[SLOT_TOM].volume = ((c->reg[0x38] >> 4) & 15) << 2; S[SLOT_TOM].upd |= 2;
  } else {
    S[SLOT_HH].type = 0; S[SLOT_HH].pgKeep = 0; S[SLOT_SD].type = 1; S[SLOT_TOM].type = 0; S[SLOT_CYM].type = 1; S[SLOT_CYM].pgKeep = 0;
    setPatch(c, 6, c->reg[0x36] >> 4); setPatch(c, 7, c->reg[0x37] >> 4); setPatch(c, 8, c->reg[0x38] >> 4);
  }
  c->rhythm = on;
}
static void setFnum(Opll *c, int ch, int f) { OSlot *S[2] = { mod(c, ch), car(c, ch) }; for (int i = 0; i < 2; i++) { OSlot *s = S[i]; s->fnum = f; s->bf = (s->bf & 0xE00) | (f & 0x1FF); s->upd |= 14; } }
static void setReg(Opll *c, int r, int d) {
  if (r >= 0x40) return;
  int n = c->n;
  c->reg[r] = (uint8_t)d; Patch *P0 = &c->patch[0], *P1 = &c->patch[1];
  switch (r) {
    case 0: case 1: { Patch *p = r ? P1 : P0; p->AM = d >> 7 & 1; p->PM = d >> 6 & 1; p->EG = d >> 5 & 1; p->KR = d >> 4 & 1; p->ML = d & 15; userChanged(c, r, 12); break; }
    case 2: P0->KL = d >> 6 & 3; P0->TL = d & 63; userChanged(c, 0, 2); break;
    case 3: P1->KL = d >> 6 & 3; P1->WS = d >> 4 & 1; P0->WS = d >> 3 & 1; P0->FB = d & 7; userChanged(c, 0, 1); userChanged(c, 1, 3); break;
    case 4: case 5: { Patch *p = r == 4 ? P0 : P1; p->AR = d >> 4; p->DR = d & 15; userChanged(c, r - 4, 8); break; }
    case 6: case 7: { Patch *p = r == 6 ? P0 : P1; p->SL = d >> 4; p->RR = d & 15; userChanged(c, r - 6, 8); break; }
    case 0x0E: if (c->rhy) { rhythmMode(c); keyStatus(c); } break;
    default:
      if (r >= 0x10 && r < 0x10 + n) { int ch = r - 0x10; setFnum(c, ch, d + ((c->reg[0x20 + ch] & 1) << 8)); }
      else if (r >= 0x20 && r < 0x20 + n) {
        int ch = r - 0x20; setFnum(c, ch, ((d & 1) << 8) + c->reg[0x10 + ch]);
        OSlot *S[2] = { mod(c, ch), car(c, ch) }; for (int i = 0; i < 2; i++) { OSlot *s = S[i]; s->blk = (d >> 1) & 7; s->bf = (s->blk << 9) | (s->bf & 0x1FF); s->upd |= 14; }
        OSlot *cr = car(c, ch); cr->sus = (d >> 5) & 1; cr->upd |= 8;
        OSlot *md = mod(c, ch); if (md->type & 1) { md->sus = (d >> 5) & 1; md->upd |= 8; }
        keyStatus(c);
      } else if (r >= 0x30 && r < 0x30 + n) {
        int ch = r - 0x30;
        if (c->rhythm && r >= 0x36) {
          if (r == 0x37) { OSlot *s = mod(c, 7); s->volume = ((d >> 4) & 15) << 2; s->upd |= 2; }
          else if (r == 0x38) { OSlot *s = mod(c, 8); s->volume = ((d >> 4) & 15) << 2; s->upd |= 2; }
        } else setPatch(c, ch, d >> 4);
        OSlot *cr = car(c, ch); cr->volume = (d & 15) << 2; cr->upd |= 2;
      }
  }
}
static void noiseStep(Opll *c, int n) { uint32_t x = c->noise; for (int i = 0; i < n; i++) { if (x & 1) x ^= 0x800200; x >>= 1; } c->noise = x; }
static int melodic(Opll *c, int ch, int am) {
  OSlot *md = &c->slot[ch << 1], *cr = &c->slot[(ch << 1) | 1];
  int fb = md->p->FB > 0 ? (md->o1 + md->o0) >> (9 - md->p->FB) : 0;
  md->o1 = md->o0; md->o0 = lin(md, md->wave[(md->pgOut + fb) & (PG_WIDTH - 1)], md->p->AM ? am : 0);
  int fm = md->o0;
  cr->o1 = cr->o0; cr->o0 = lin(cr, cr->wave[(cr->pgOut + 2 * (fm >> 1)) & (PG_WIDTH - 1)], cr->p->AM ? am : 0);
  return cr->o0;
}
static int tick(Opll *c) {
  c->pmP = c->pmP + 1; c->amP = c->amP + 1; c->lfoAm = AM[(c->amP >> 6) % 210];
  c->egc = (c->egc + 1) & 0xFFFF;
  OSlot *S = c->slot; int R = c->rhythm, am = c->lfoAm, m = c->mute, n = c->n;
  if (c->rhy) { int h = S[SLOT_HH].pgOut, y = S[SLOT_CYM].pgOut; c->shortNoise = (bit(h, 2) ^ bit(h, 7)) | (bit(h, 3) ^ bit(y, 5)) | (bit(y, 3) ^ bit(y, 5)); }
  for (int i = 0; i < 2 * n; i++) { OSlot *s = &S[i], *b = s->type == 3 ? 0 : &S[i ^ 1]; if (s->upd) commit(s); envelope(s, b, c->egc); phaseStep(s, c->pmP); }
  int sum = 0, mel = R ? 6 : n;
  for (int ch = 0; ch < mel; ch++) { int o = -(melodic(c, ch, am)) >> 1; if (!(m >> ch & 1)) sum += o; }
  if (R) {
    int bd = melodic(c, 6, am);
    if (c->rhy) noiseStep(c, 14);
    OSlot *hs = &S[SLOT_HH]; int hh = lin(hs, c->shortNoise ? (c->noise & 1 ? hs->wave[0x2D0] : hs->wave[0x234]) : (c->noise & 1 ? hs->wave[0x34] : hs->wave[0xD0]), 0);
    OSlot *ss = &S[SLOT_SD]; int sd = lin(ss, ss->wave[bit(ss->pgOut, 8) ? (c->noise & 1 ? 0x300 : 0x200) : (c->noise & 1 ? 0 : 0x100)], 0);
    noiseStep(c, 2);
    OSlot *ts = &S[SLOT_TOM]; int tom = lin(ts, ts->wave[ts->pgOut], 0);
    OSlot *cs = &S[SLOT_CYM]; int cym = lin(cs, cs->wave[c->shortNoise ? 0x300 : 0x100], 0);
    noiseStep(c, 2);
    int rs = bd + hh + sd + tom + cym;
    if (!(m >> 9 & 1)) sum += rs;
  } else { if (c->rhy) noiseStep(c, 18); }
  return sum;
}
void opll_run(Opll *c, double tEnd) {
  while (c->next < tEnd) {
    double o = tick(c) * K * c->g;
    bus_imp(&c->bus, c->next + STEP / 2.0, o, STEP);
    c->next += STEP;
  }
}
void opll_writeReg(Opll *c, int r, int v, double t) { opll_run(c, t); setReg(c, r, v); }
void opll_writePort(Opll *c, int a, int v, double t) {
  opll_run(c, t);
  if (c->n == 6) { if (a == 0x9010) c->adr = v; else if (a == 0x9030) setReg(c, c->adr, v); }
  else { if (a == 0x7C) c->adr = v; else if (a == 0x7D) setReg(c, c->adr, v); }
}
void opll_end(Opll *c, double len) { opll_run(c, len); c->next -= len; }

/* a channel's level for the meters (0 - 1): its carrier's envelope */
double opll_lv(Opll *c, int ch) { if (ch < 0 || ch >= c->n) return 0; int e = c->slot[(ch << 1) | 1].egOut; return e > EG_MAX ? 0 : m_pow(10, -e * EG_STEP / 20); }
