/* BIT8YTE — the Famicom's own sound (RP2A03), apu.js: pulse ×2, triangle, noise, DPCM, event driven, through the
   console's non-linear mixer, as steps into a Blip. (The MMC5's pulses are these pulses, mmc5.c.) */
#include "chips.h"

static const int LEN[32] = { 10, 254, 20, 2, 40, 4, 80, 6, 160, 8, 60, 10, 14, 12, 26, 14, 12, 16, 24, 18, 48, 20, 96, 22, 192, 24, 72, 26, 16, 28, 32, 30 };
static const int DUTY[4][8] = { { 0, 1, 0, 0, 0, 0, 0, 0 }, { 0, 1, 1, 0, 0, 0, 0, 0 }, { 0, 1, 1, 1, 1, 0, 0, 0 }, { 1, 0, 0, 1, 1, 1, 1, 1 } };
static const double DUTYM[4] = { 0.125, 0.25, 0.5, 0.75 };
static const int NOISE[16] = { 4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068 };
static const int DMC[16] = { 428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54 };
static const int FC4[4] = { 7457, 14913, 22371, 29829 }, FC5[5] = { 7457, 14913, 22371, 29829, 37281 };
int apu_len(int i) { return LEN[i & 31]; }

/* ---- the channels ---- */
void ach_reset(ACh *c) {
  int kind = c->kind, second = c->second, mmc5 = c->mmc5; Apu *apu = c->apu;
  memset(c, 0, sizeof *c); c->kind = kind; c->second = second; c->mmc5 = mmc5; c->apu = apu;
  switch (kind) {
    case CH_PULSE: c->step = 0; c->per = 2; break;
    case CH_TRI: c->per = 1; break;
    case CH_NOISE: c->lfsr = 1; c->per = 4; break;
    case CH_DMC: c->per = DMC[0]; c->a0 = 0xC000; c->l0 = 1; c->addr = 0xC000; c->buf = -1; c->bits = 8; c->sil = 1; break;
  }
}
static int p_target(const ACh *c) { int x = c->timer >> c->swS; return c->swN ? c->timer - x - (c->second ? 0 : 1) : c->timer + x; }
static int p_muted(const ACh *c) { if (c->mmc5) return 0; return c->timer < 8 || (!c->swN && p_target(c) > 0x7FF); }
static int p_vol(const ACh *c) { return c->cvol ? c->V : c->decay; }
int ach_active(const ACh *c) {
  switch (c->kind) {
    case CH_PULSE: return c->len > 0 && !p_muted(c) && p_vol(c) > 0;
    case CH_TRI: return c->lin > 0 && c->len > 0 && c->timer >= 2;
    case CH_NOISE: return c->len > 0 && p_vol(c) > 0;
    default: return !(c->sil && c->buf < 0 && c->left == 0);
  }
}
double ach_level(const ACh *c) {
  switch (c->kind) {
    case CH_PULSE: return c->len > 0 && !p_muted(c) && DUTY[c->duty][c->step] ? p_vol(c) : 0;
    case CH_TRI: { static const int TRI[32] = { 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15 };
      return c->timer < 2 && c->lin > 0 && c->len > 0 ? 7.5 : TRI[c->step]; }
    case CH_NOISE: return c->len > 0 && !(c->lfsr & 1) ? p_vol(c) : 0;
    default: return c->dac;
  }
}
/* the declick's centre: [high, share] (returns 0 when silent) */
int ach_mean(const ACh *c, double *hi, double *sh) {
  if (!ach_active(c)) return 0;
  *hi = p_vol(c); *sh = c->kind == CH_PULSE ? DUTYM[c->duty] : 0.5; return 1;
}
static void dmc_fetch(ACh *d) {
  if (d->buf >= 0 || d->left == 0) return;
  int a = d->addr; d->buf = a >= 0xC000 ? d->apu->dmem[a - 0xC000] : 0x55; d->addr = d->addr == 0xFFFF ? 0x8000 : d->addr + 1;
  if (--d->left == 0 && d->loop) { d->addr = d->a0; d->left = d->l0; }
}
void ach_clock(ACh *c) {
  switch (c->kind) {
    case CH_PULSE: c->step = (c->step + 1) & 7; break;
    case CH_TRI: c->step = (c->step + 1) & 31; break;
    case CH_NOISE: { int fb = (c->lfsr & 1) ^ ((c->lfsr >> (c->mode ? 6 : 1)) & 1); c->lfsr = (c->lfsr >> 1) | (fb << 14); break; }
    default:
      if (!c->sil) { if (c->shift & 1) { if (c->dac <= 125) c->dac += 2; } else if (c->dac >= 2) c->dac -= 2; }
      c->shift >>= 1;
      if (--c->bits == 0) { c->bits = 8; if (c->buf < 0) c->sil = 1; else { c->sil = 0; c->shift = c->buf; c->buf = -1; dmc_fetch(c); } }
  }
}
static void ach_lazy(ACh *c, double n) {
  if (c->kind == CH_PULSE) c->step = (int)((int64_t)(c->step + n) & 7);
  else if (c->kind == CH_TRI) { if (ach_active(c)) c->step = (int)((int64_t)(c->step + n) & 31); }
}
void ach_wake(ACh *c, double t) { if (c->next < t) { double n = m_floor((t - c->next) / c->per) + 1; ach_lazy(c, n); c->next += n * c->per; } }
void ach_setTimer(ACh *c, int v) { c->timer = v; c->per = c->kind == CH_PULSE ? (v + 1) * 2 : v + 1; }
void ach_quarter(ACh *c) {
  if (c->kind == CH_PULSE || c->kind == CH_NOISE) {
    if (c->es) { c->es = 0; c->decay = 15; c->ed = c->V; } else if (c->ed == 0) { c->ed = c->V; if (c->decay > 0) c->decay--; else if (c->halt) c->decay = 15; } else c->ed--;
  } else if (c->kind == CH_TRI) { if (c->lrf) c->lin = c->lr; else if (c->lin > 0) c->lin--; if (!c->ctl) c->lrf = 0; }
}
void ach_half(ACh *c) {
  if (c->kind == CH_PULSE && !c->mmc5) {
    if (!c->halt && c->len > 0) c->len--;
    if (c->swD == 0 && c->swE && c->swS > 0 && !p_muted(c)) { int t = p_target(c); if (t >= 0) ach_setTimer(c, t); }
    if (c->swD == 0 || c->swR) { c->swD = c->swP; c->swR = 0; } else c->swD--;
  } else if (c->kind == CH_PULSE || c->kind == CH_NOISE) { if (!c->halt && c->len > 0) c->len--; }
  else if (c->kind == CH_TRI) { if (!c->ctl && c->len > 0) c->len--; }
}

/* ---- the chip ---- */
void apu_reset(Apu *a) {
  for (int i = 0; i < 5; i++) ach_reset(&a->ch[i]);
  a->fcMode = 0; a->fcStep = 0; a->fcNext = FC4[0]; a->fcBase = 0; a->out = 0; for (int i = 0; i < 5; i++) a->lv[i] = 0;
}
void apu_init(Apu *a, Blip *bus, const uint8_t *dmem) {
  memset(a, 0, sizeof *a); a->bus = bus; a->dmem = dmem; a->g = 1;
  a->ch[0].kind = CH_PULSE; a->ch[1].kind = CH_PULSE; a->ch[1].second = 1; a->ch[2].kind = CH_TRI; a->ch[3].kind = CH_NOISE; a->ch[4].kind = CH_DMC;
  for (int i = 0; i < 5; i++) a->ch[i].apu = a;
  apu_reset(a);
}
static double FP(double x) { return x > 0 ? 95.88 / (8128 / x + 100) : 0; }
static double FT(double x) { return x > 0 ? 159.79 / (1 / x + 100) : 0; }
static double mixNow(Apu *A) {
  int m = A->mute; const double *L = A->lv;
  double p = (m & 1 ? 0 : L[0]) + (m & 2 ? 0 : L[1]);
  double tnd = (m & 4 ? 0 : L[2]) / 8227 + (m & 8 ? 0 : L[3]) / 12241 + (m & 16 ? 0 : L[4]) / 22638;
  double o = (p > 0 ? 95.88 / (8128 / p + 100) : 0) + (tnd > 0 ? 159.79 / (1 / tnd + 100) : 0);
  if (A->dc) {
    double ha = 0, sa = 0, hb = 0, sb = 0; int a = m & 1 ? 0 : ach_mean(&A->ch[0], &ha, &sa), b = m & 2 ? 0 : ach_mean(&A->ch[1], &hb, &sb);
    double pa = a ? sa : 0, pb = b ? sb : 0; ha = a ? ha : 0; hb = b ? hb : 0;
    o -= pa * pb * FP(ha + hb) + pa * (1 - pb) * FP(ha) + (1 - pa) * pb * FP(hb);
    double nh = 0, ns = 0; int nm = m & 8 ? 0 : ach_mean(&A->ch[3], &nh, &ns);
    if (nm) { double r = (m & 4 ? 0 : L[2]) / 8227 + (m & 16 ? 0 : L[4]) / 22638; o -= ns * (FT(r + nh / 12241) - FT(r)); }
  }
  return o;
}
static void emit(Apu *A, double t) {
  for (int i = 0; i < 5; i++) A->lv[i] = ach_level(&A->ch[i]);
  double o = mixNow(A) * A->g; if (o != A->out) { blip_add(A->bus, t, o - A->out); A->out = o; }
}
static void refresh(Apu *A, double t) { for (int i = 0; i < 5; i++) { ACh *c = &A->ch[i]; int a = ach_active(c); if (a && !c->act) ach_wake(c, t); c->act = a; } }
static void fcTick(Apu *A, double t) {
  const int *seq = A->fcMode ? FC5 : FC4; int len = A->fcMode ? 5 : 4, k = A->fcStep;
  int q = !(A->fcMode && k == 3), h = A->fcMode ? (k == 1 || k == 4) : (k == 1 || k == 3);
  if (q) for (int i = 0; i < 5; i++) ach_quarter(&A->ch[i]);
  if (h) for (int i = 0; i < 5; i++) ach_half(&A->ch[i]);
  A->fcStep++;
  if (A->fcStep >= len) { A->fcStep = 0; A->fcBase += A->fcMode ? 37282 : 29830; }
  A->fcNext = A->fcBase + seq[A->fcStep];
  refresh(A, t);
}
static void run(Apu *A, double tEnd) {
  for (;;) {
    double tn = A->fcNext; ACh *w = 0;
    for (int i = 0; i < 5; i++) { ACh *c = &A->ch[i]; if (c->act && c->next < tn) { tn = c->next; w = c; } }
    if (tn >= tEnd) break;
    if (w) { ach_clock(w); w->next += w->per; if (w == &A->ch[4]) { if (!ach_active(w)) w->act = 0; } }
    else fcTick(A, tn);
    emit(A, tn);
  }
}
void apu_write(Apu *A, int a, int v, double t) {
  run(A, t);
  ACh *ch = a < 0x4004 ? &A->ch[0] : a < 0x4008 ? &A->ch[1] : 0;
  if (ch) {
    ach_wake(ch, t);
    switch (a & 3) {
      case 0: ch->duty = v >> 6; ch->halt = !!(v & 0x20); ch->cvol = !!(v & 0x10); ch->V = v & 15; break;
      case 1: ch->swE = !!(v & 0x80); ch->swP = (v >> 4) & 7; ch->swN = !!(v & 8); ch->swS = v & 7; ch->swR = 1; break;
      case 2: ach_setTimer(ch, (ch->timer & 0x700) | v); break;
      case 3: ach_setTimer(ch, (ch->timer & 0xFF) | ((v & 7) << 8)); if (ch->en) ch->len = LEN[v >> 3]; ch->step = 0; ch->es = 1; break;
    }
  } else {
    ACh *tri = &A->ch[2], *noi = &A->ch[3], *d = &A->ch[4];
    switch (a) {
      case 0x4008: tri->ctl = !!(v & 0x80); tri->lr = v & 0x7F; break;
      case 0x400A: ach_wake(tri, t); ach_setTimer(tri, (tri->timer & 0x700) | v); break;
      case 0x400B: ach_wake(tri, t); ach_setTimer(tri, (tri->timer & 0xFF) | ((v & 7) << 8)); if (tri->en) tri->len = LEN[v >> 3]; tri->lrf = 1; break;
      case 0x400C: noi->halt = !!(v & 0x20); noi->cvol = !!(v & 0x10); noi->V = v & 15; break;
      case 0x400E: ach_wake(noi, t); noi->mode = !!(v & 0x80); noi->per = NOISE[v & 15]; break;
      case 0x400F: if (noi->en) noi->len = LEN[v >> 3]; noi->es = 1; break;
      case 0x4010: ach_wake(d, t); d->loop = !!(v & 0x40); d->rate = v & 15; d->per = DMC[v & 15]; break;
      case 0x4011: d->dac = v & 0x7F; break;
      case 0x4012: d->a0 = 0xC000 + v * 64; break;
      case 0x4013: d->l0 = v * 16 + 1; break;
      case 0x4015:
        for (int i = 0; i < 4; i++) { ACh *c = &A->ch[i]; c->en = !!(v & (1 << i)); if (!c->en) c->len = 0; }
        if (!(v & 16)) d->left = 0;
        else if (d->left == 0) { ach_wake(d, t); d->addr = d->a0; d->left = d->l0; dmc_fetch(d); }
        break;
      case 0x4017: A->fcMode = v & 0x80 ? 1 : 0; A->fcStep = 0; A->fcBase = t; A->fcNext = t + (A->fcMode ? FC5 : FC4)[0];
        if (A->fcMode) { for (int i = 0; i < 5; i++) { ach_quarter(&A->ch[i]); ach_half(&A->ch[i]); } }
        break;
    }
  }
  refresh(A, t); emit(A, t);
}
void apu_end(Apu *A, double len) {
  run(A, len);
  for (int i = 0; i < 5; i++) A->ch[i].next -= len;
  A->fcNext -= len; A->fcBase -= len;
}
