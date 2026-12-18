/* BIT8YTE — the other hardware put together (render.js's CS.MACHINES: gb.js, pce.js, msx.js, md.js, opn.js, x68k.js,
   sid.js, spc.js, paula.js, bubble.js, psx.js), one machine per renderer. */
#include "chips.h"
#define GB_CLOCK 4194304.0
#define PCE_CLOCK 3579545.0
#define PAULA_CLOCK 3546895.0
#define MD_CLOCK 7670453.0
#define SN_CLOCK 3579545.0
#define OPM_CLOCK 4000000.0
#define PCM8_K 0.24
static const double OPN_CLOCK[3] = { 3993600, 7987200, 8000000 };   /* YM2203, YM2608, YM2610 */

typedef struct MdM { Fm4 fm; Sn psg; PcmList pcm; Pcm *ds; int di; double dat, ddt; } MdM;
typedef struct SmsM { Sn psg; Opll opll; } SmsM;
typedef struct MsxM { Ay psg; Scc scc; Opll opll; } MsxM;
typedef struct OpnM { int type; Fm4 fm; Ay ssg; AdpcmA ada; AdpcmB adb; int hasA, hasB, sub; double aL, aR; } OpnM;
typedef struct X68 { Fm4 fm; Pcm8 pcm; double pt, ps, po; Blip *pL, *pR; } X68;
typedef struct BblM { Ay ay1, ay2; K5289 k; int flt; double y; float *tmp; int tmpN; } BblM;
struct Mach {
  int hw; Blip *L, *R; int chips;
  union { Gb gb; Pce pce; MsxM msx; MdM md; SmsM sms; OpnM opn; X68 x; Sid sid; Sdsp dsp; Paula pa; BblM bb; Spu spu; } u;
};

double mach_clock(int hw) { return hw == HW_GB ? GB_CLOCK : hw == HW_PCE ? PCE_CLOCK : hw == HW_AMIGA ? PAULA_CLOCK : CPU_CLOCK; }

/* the OPN family's samples in with the FM's outputs: ADPCM-A held over three outputs, ADPCM-B at half */
static void opnExt(void *ctx, double *lr) {
  OpnM *o = (OpnM *)ctx; double l = 0, r = 0, e[2];
  if (o->hasA) { if (o->sub == 0) { adpa_step(&o->ada, e); o->aL = e[0]; o->aR = e[1]; } o->sub = (o->sub + 1) % 3; l += o->aL; r += o->aR; }
  if (o->hasB) { adpb_tick(&o->adb, e); l += e[0] * 0.5; r += e[1] * 0.5; }
  lr[0] = l / 16384; lr[1] = r / 16384;
}

Mach *mach_new(int hw, Blip *L, Blip *R) {
  Mach *M = (Mach *)b8_alloc(sizeof(Mach)); M->hw = hw; M->L = L; M->R = R;
  Bus bl = { L, 0 }, br = { R, 0 }, both = { L, R };
  switch (hw) {
    case HW_GB: gb_init(&M->u.gb, L, R); break;
    case HW_PCE: pce_init(&M->u.pce, L, R); break;
    case HW_MSX: ay_init(&M->u.msx.psg, bl, 0); scc_init(&M->u.msx.scc, L); opll_init(&M->u.msx.opll, bl, 0); break;
    case HW_MD: fm4_init(&M->u.md.fm, T_OPN2, MD_CLOCK, CPU_CLOCK, L, R); sn_init(&M->u.md.psg, L, R, SN_CLOCK, CPU_CLOCK); M->u.md.psg.K = 0.05 * 2.2; break;
    case HW_SMS: sn_init(&M->u.sms.psg, L, R, SN_CLOCK, CPU_CLOCK); opll_init(&M->u.sms.opll, both, 0); break;
    case HW_PC88: case HW_PC98: case HW_AES: {
      OpnM *o = &M->u.opn; int i = hw - HW_PC88; o->type = hw == HW_PC88 ? T_OPN : hw == HW_PC98 ? T_OPNA : T_OPNB;
      int mono = o->type == T_OPN;
      fm4_init(&o->fm, o->type, OPN_CLOCK[i], CPU_CLOCK, L, mono ? 0 : R);
      ay_init(&o->ssg, mono ? bl : both, OPN_CLOCK[i] / 4); o->ssg.kk = 2;
      o->hasA = !mono; if (o->hasA) adpa_init(&o->ada, 6);
      o->hasB = !mono; if (o->hasB) adpb_init(&o->adb, o->type == T_OPNA ? 5 : 8);
      o->fm.ext = opnExt; o->fm.extCtx = o; break;
    }
    case HW_X68K: { X68 *x = &M->u.x; fm4_init(&x->fm, T_OPM, OPM_CLOCK, CPU_CLOCK, L, R); pcm8_init(&x->pcm); x->pcm.g = 1; x->ps = CPU_CLOCK / 15625; x->pL = L; x->pR = R; break; }
    case HW_C64: sid_init(&M->u.sid, L, 0, CPU_CLOCK); break;
    case HW_SFC: sdsp_init(&M->u.dsp, L, R, CPU_CLOCK); break;
    case HW_PS1: spu_init(&M->u.spu, L, R, CPU_CLOCK); break;
    case HW_AMIGA: paula_init(&M->u.pa, L, R); break;
    case HW_BUBBLE: { BblM *b = &M->u.bb; double clk = 14318180.0 / 8; ay_init(&b->ay1, bl, clk); ay_init(&b->ay2, br, clk); k5289_init(&b->k, L); b->ay1.kk = b->ay2.kk = 1.2; break; }
  }
  return M;
}
void mach_free(Mach *M) {
  switch (M->hw) {
    case HW_MD: pcm_unref(M->u.md.ds); plist_clear(&M->u.md.pcm); b8_free(M->u.md.pcm.e); break;
    case HW_PC88: case HW_PC98: case HW_AES: pcm_unref(M->u.opn.ada.rom); pcm_unref(M->u.opn.adb.rom); break;
    case HW_X68K: for (int k = 0; k < 8; k++) pcm_unref(M->u.x.pcm.ch[k].d); plist_clear(&M->u.x.pcm.wav); b8_free(M->u.x.pcm.wav.e); break;
    case HW_SFC: sdsp_free(&M->u.dsp); break;
    case HW_PS1: spu_free(&M->u.spu); break;
    case HW_AMIGA: paula_free(&M->u.pa); break;
    case HW_BUBBLE: b8_free(M->u.bb.tmp); break;
  }
  b8_free(M);
}
int mach_mono(Mach *M) { return M->hw == HW_MSX || M->hw == HW_C64 || M->hw == HW_BUBBLE || M->hw == HW_PC88; }
int mach_has_filter(Mach *M) { return M->hw == HW_AMIGA; }
int mach_nslots(Mach *M) {
  switch (M->hw) { case HW_MSX: case HW_SMS: case HW_BUBBLE: return 3; case HW_MD: case HW_PC88: case HW_PC98: case HW_AES: case HW_X68K: return 2; default: return 1; }
}
/* render.js ROUTE */
void mach_route(Mach *M, Blip *S[4][2]) {
  switch (M->hw) {
    case HW_GB: M->u.gb.L = S[0][0]; M->u.gb.R = S[0][1]; break;
    case HW_PCE: M->u.pce.L = S[0][0]; M->u.pce.R = S[0][1]; break;
    case HW_MSX: { Bus a = { S[0][0], 0 }, c = { S[2][0], 0 }; M->u.msx.psg.bus = a; M->u.msx.scc.bus = S[1][0]; M->u.msx.opll.bus = c; break; }
    case HW_MD: M->u.md.fm.L = S[0][0]; M->u.md.fm.R = S[0][1]; M->u.md.psg.L = S[1][0]; M->u.md.psg.R = S[1][1]; break;
    case HW_SMS: { Bus b = { S[2][0], S[2][1] }; M->u.sms.psg.L = S[1][0]; M->u.sms.psg.R = S[1][1]; M->u.sms.opll.bus = b; break; }
    case HW_PC88: case HW_PC98: case HW_AES: {
      OpnM *o = &M->u.opn; int mono = o->type == T_OPN; Bus b = { S[1][0], mono ? 0 : S[1][1] };
      o->fm.L = S[0][0]; if (!mono) o->fm.R = S[0][1]; o->ssg.bus = b; break;
    }
    case HW_X68K: M->u.x.fm.L = S[0][0]; M->u.x.fm.R = S[0][1]; M->u.x.pL = S[1][0]; M->u.x.pR = S[1][1]; break;
    case HW_C64: M->u.sid.L = S[0][0]; break;
    case HW_SFC: M->u.dsp.L = S[0][0]; M->u.dsp.R = S[0][1]; break;
    case HW_PS1: M->u.spu.L = S[0][0]; M->u.spu.R = S[0][1]; break;
    case HW_AMIGA: M->u.pa.L = S[0][0]; M->u.pa.R = S[0][1]; break;
    case HW_BUBBLE: { Bus a = { S[0][0], 0 }, b = { S[1][0], 0 }; M->u.bb.ay1.bus = a; M->u.bb.ay2.bus = b; M->u.bb.k.bus = S[2][0]; break; }
  }
}
int mach_slot_has_filter(Mach *M, int i) { return M->hw == HW_BUBBLE && i == 1; }
/* the bubble's second AY's slot through its switchable low pass (bubble.js slotFilter) */
void mach_slot_filter(Mach *M, int i, float *B, int n, double sr) {
  if (M->hw != HW_BUBBLE || i != 1) return;
  BblM *b = &M->u.bb;
  if (!b->flt) { b->y = n > 0 ? B[n - 1] : 0; return; }
  double lpf = 1 / (2 * PI * 1194 * 33e-9), a = 1 - m_exp(-2 * PI * lpf / sr), y = b->y;
  for (int k = 0; k < n; k++) { y += a * (B[k] - y); B[k] = (float)y; }
  b->y = y;
}

void mach_set_chips(Mach *M, int flags, int paulaSep) {
  int was = M->chips; M->chips = flags;
  switch (M->hw) {
    case HW_MSX: if ((flags & C_SCC) && !(was & C_SCC)) scc_reset(&M->u.msx.scc); if ((flags & C_OPLL) && !(was & C_OPLL)) opll_reset(&M->u.msx.opll); break;
    case HW_MD: if ((flags & C_SN) && !(was & C_SN)) sn_reset(&M->u.md.psg); break;
    case HW_SMS: if ((flags & C_OPLL) && !(was & C_OPLL)) opll_reset(&M->u.sms.opll); break;
    case HW_C64: { int m = !!(flags & C_SID8580); if (m != M->u.sid.m8580) sid_setModel(&M->u.sid, m); break; }
    case HW_AMIGA: { double p = paulaSep / 100.0; M->u.pa.sep = p < 0 ? 0 : p > 1 ? 1 : p; break; }
  }
}
/* the declick (render.js setDeclick: the machine, its .psg, .scc and .fm) */
void mach_set_dc(Mach *M, int on) {
  switch (M->hw) {
    case HW_GB: M->u.gb.dc = on; break;
    case HW_PCE: M->u.pce.dc = on; break;
    case HW_MSX: M->u.msx.psg.dc = on; M->u.msx.scc.dc = on; break;
    case HW_MD: M->u.md.psg.dc = on; break;
    case HW_SMS: M->u.sms.psg.dc = on; break;
    case HW_C64: M->u.sid.dc = on; break;
    case HW_SFC: M->u.dsp.dc = on; break;
    case HW_PS1: M->u.spu.dc = on; break;
    case HW_AMIGA: M->u.pa.dc = on; break;
    case HW_BUBBLE: M->u.bb.ay1.dc = M->u.bb.ay2.dc = M->u.bb.k.dc = on; break;
  }
}
/* the mute bits in CS.MACHINES' order of ids */
void mach_set_mute(Mach *M, int m) {
  switch (M->hw) {
    case HW_GB: M->u.gb.mute = m; break;
    case HW_PCE: M->u.pce.mute = m; break;
    case HW_MSX: M->u.msx.psg.mute = m & 7; M->u.msx.scc.mute = (m >> 3) & 31; M->u.msx.opll.mute = ((m >> 8) & 511) | (((m >> 17) & 1) << 9); break;
    case HW_MD: M->u.md.fm.mute = (m & 63) | ((m >> 6 & 1) << 5); M->u.md.psg.mute = (m >> 7) & 15; break;
    case HW_SMS: M->u.sms.psg.mute = m & 15; M->u.sms.opll.mute = ((m >> 4) & 511) | (((m >> 13) & 1) << 9); break;
    case HW_PC88: M->u.opn.fm.mute = m & 7; M->u.opn.ssg.mute = (m >> 3) & 7; break;
    case HW_PC98: M->u.opn.fm.mute = m & 63; M->u.opn.ssg.mute = (m >> 6) & 7; M->u.opn.ada.mute = (m >> 9) & 1 ? 63 : 0; M->u.opn.adb.mute = (m >> 10) & 1; break;
    case HW_AES: M->u.opn.fm.mute = ((m & 3) << 1) | ((m >> 2 & 3) << 4); M->u.opn.ssg.mute = (m >> 4) & 7; M->u.opn.ada.mute = (m >> 7) & 63; M->u.opn.adb.mute = (m >> 13) & 1; break;
    case HW_X68K: M->u.x.fm.mute = m & 255; M->u.x.pcm.mute = (m >> 8) & 255; break;
    case HW_C64: M->u.sid.mute = m & 7; break;
    case HW_SFC: M->u.dsp.mute = m & 255; break;
    case HW_PS1: M->u.spu.mute = m & 0xFFFFFF; break;
    case HW_AMIGA: M->u.pa.mute = m & 15; break;
    case HW_BUBBLE: M->u.bb.ay1.mute = m & 7; M->u.bb.ay2.mute = (m >> 3) & 7; M->u.bb.k.mute = (m >> 6) & 3; break;
  }
}
/* the bus faders (render.js setBus): G_M0 .. G_M3 by machine */
void mach_set_g(Mach *M, int slot, double g) {
  int s = slot - G_M0;
  switch (M->hw) {
    case HW_GB: if (s == 0) M->u.gb.g = g; break;
    case HW_PCE: if (s == 0) M->u.pce.g = g; break;
    case HW_MSX: if (s == 0) M->u.msx.psg.g = g; else if (s == 1) M->u.msx.scc.g = g; else if (s == 2) M->u.msx.opll.g = g; break;
    case HW_MD: if (s == 0) M->u.md.fm.g = g; else if (s == 1) M->u.md.psg.g = g; break;
    case HW_SMS: if (s == 1) M->u.sms.psg.g = g; else if (s == 2) M->u.sms.opll.g = g; break;
    case HW_PC88: case HW_PC98: case HW_AES: if (s == 0) M->u.opn.fm.g = g; else if (s == 1) M->u.opn.ssg.g = g; break;
    case HW_X68K: if (s == 0) M->u.x.fm.g = g; else if (s == 1) M->u.x.pcm.g = g; break;
    case HW_C64: if (s == 0) M->u.sid.g = g; break;
    case HW_SFC: if (s == 0) M->u.dsp.g = g; break;
    case HW_PS1: if (s == 0) M->u.spu.g = g; break;
    case HW_AMIGA: if (s == 0) M->u.pa.g = g; break;
    case HW_BUBBLE: if (s == 0) M->u.bb.ay1.g = g; else if (s == 1) M->u.bb.ay2.g = g; else if (s == 2) M->u.bb.k.g = g; break;
  }
}
/* the sample data: 1 the MD's DAC bytes (a = rate, b = loop); 10 / 11 the OPN family's ADPCM-A / ADPCM-B ROM; 12 the
   OPNA's rhythm table (12 ints); 20 a PCM8 sample (floats, a = rate); 30 BRR (a = the loop's block); 40 Paula's bytes
   (a = the repeat's start, b = its end); 50 SPU-ADPCM (a = its blocks). len < 0: an empty entry of the library (kept as one, so the numbers hold). */
void mach_pcm_clear(Mach *M) {
  switch (M->hw) {
    case HW_MD: plist_clear(&M->u.md.pcm); break;
    case HW_X68K: plist_clear(&M->u.x.pcm.wav); break;
    case HW_SFC: plist_clear(&M->u.dsp.smp); break;
    case HW_PS1: plist_clear(&M->u.spu.smp); break;
    case HW_AMIGA: plist_clear(&M->u.pa.smp); break;
  }
}
void mach_pcm_add(Mach *M, int kind, const void *data, int len, double a, double b, double c) {
  int sz = kind == 20 ? 4 : kind == 12 ? 4 : 1;
  Pcm *p = len < 0 ? 0 : pcm_new(data, len * sz, len, a, b, c);
  switch (kind) {
    case 1: if (M->hw == HW_MD) { plist_push(&M->u.md.pcm, p); return; } break;
    case 10: if (M->u.opn.hasA) { pcm_unref(M->u.opn.ada.rom); M->u.opn.ada.rom = p; return; } break;
    case 11: if (M->u.opn.hasB) { pcm_unref(M->u.opn.adb.rom); M->u.opn.adb.rom = p; return; } break;
    case 12: if (M->u.opn.hasA && p && len >= 12) { const int32_t *T = (const int32_t *)p->d.p; for (int i = 0; i < 6; i++) { M->u.opn.ada.tab[i][0] = T[i * 2]; M->u.opn.ada.tab[i][1] = T[i * 2 + 1]; } M->u.opn.ada.hasTab = 1; } break;
    case 20: if (M->hw == HW_X68K) { plist_push(&M->u.x.pcm.wav, p); return; } break;
    case 30: if (M->hw == HW_SFC) { plist_push(&M->u.dsp.smp, p); return; } break;
    case 40: if (M->hw == HW_AMIGA) { plist_push(&M->u.pa.smp, p); return; } break;
    case 50: if (M->hw == HW_PS1) { plist_push(&M->u.spu.smp, p); return; } break;
  }
  pcm_unref(p);
}

/* ---------------- the MD's DAC stream ---------------- */
static void mdStream(MdM *d, double t) {
  if (!d->ds) return;
  while (d->dat < t) {
    Pcm *s = d->ds;
    if (d->di >= s->len) { int lp = (int)s->b; if (s->b >= 0 && s->b < s->len) d->di = lp; else { double at = d->dat; pcm_unref(d->ds); d->ds = 0; fm4_writeReg(&d->fm, 0, 0x2A, 0x80, at); return; } }
    fm4_writeReg(&d->fm, 0, 0x2A, s->d.u8[d->di++], d->dat); d->dat += d->ddt;
  }
}
/* ---------------- the OPN family's registers ---------------- */
static void rhyReg(OpnM *o, int r, int v) {
  AdpcmA *A = &o->ada;
  if (r == 0x10) adpa_key(A, v & 63, !!(v & 0x80));
  else if (r == 0x11) A->tl = v & 63;
  else if (r >= 0x18 && r < 0x1E) { ACha *C = &A->ch[r - 0x18]; C->l = v >> 7 & 1; C->r = v >> 6 & 1; C->il = v & 31; }
}
static void aReg(OpnM *o, int r, int v) {
  AdpcmA *A = &o->ada; int i = r & 7;
  if (r == 0x00) { adpa_key(A, v & 63, !!(v & 0x80)); return; }
  if (r == 0x01) { A->tl = v & 63; return; }
  if (i > 5) return;
  ACha *C = &A->ch[i];
  if (r >= 0x08 && r < 0x10) { C->l = v >> 7 & 1; C->r = v >> 6 & 1; C->il = v & 31; }
  else if (r >= 0x10 && r < 0x18) C->s = (C->s & 0xFF00) | v;
  else if (r >= 0x18 && r < 0x20) C->s = (C->s & 0xFF) | (v << 8);
  else if (r >= 0x20 && r < 0x28) C->e = (C->e & 0xFF00) | v;
  else if (r >= 0x28 && r < 0x30) C->e = (C->e & 0xFF) | (v << 8);
}
static void bReg(OpnM *o, int r, int v, int opna) {
  AdpcmB *B = &o->adb;
  if (!opna && r >= 2) r = (r <= 5 || (r >= 9 && r <= 11)) ? r : -1;
  switch (r) {
    case 0: if ((v & 1) || !(v & 0x80)) { B->on = 0; B->out = 0; } else { B->rep = !!(v & 0x10); adpb_start(B); } break;
    case 1: B->l = v >> 7 & 1; B->r = v >> 6 & 1; break;
    case 2: B->s = (B->s & 0xFF00) | v; break;
    case 3: B->s = (B->s & 0xFF) | (v << 8); break;
    case 4: B->e = (B->e & 0xFF00) | v; break;
    case 5: B->e = (B->e & 0xFF) | (v << 8); break;
    case 9: B->dn = (B->dn & 0xFF00) | v; break;
    case 10: B->dn = (B->dn & 0xFF) | (v << 8); break;
    case 11: B->lv = v; break;
  }
}
static void opnWrite(OpnM *o, int a, int v, double t) {
  int k = a >> 16, r = a & 0xFFFF, port = k - 9; if (port < 0 || port > 1) return;
  if (port == 0 && r < 0x10) { ay_setReg(&o->ssg, r, v, t); return; }
  int T = o->type;
  if (T == T_OPNA && port == 0 && r >= 0x10 && r < 0x20) { fm4_run(&o->fm, t); rhyReg(o, r, v); return; }
  if (T == T_OPNA && port == 1 && r < 0x11) { fm4_run(&o->fm, t); bReg(o, r, v, 1); return; }
  if (T == T_OPNB && port == 0 && r >= 0x10 && r < 0x1D) { fm4_run(&o->fm, t); bReg(o, r - 0x10, v, 0); return; }
  if (T == T_OPNB && port == 1 && r < 0x30) { fm4_run(&o->fm, t); aReg(o, r, v); return; }
  fm4_writeReg(&o->fm, port, r, v, t);
}
/* ---------------- the X68K's PCM: the chip's output held from sample to sample, in the middle ---------------- */
static void runPcm(Mach *M, double t) {
  X68 *x = &M->u.x; double st = x->ps;
  while (x->pt < t) {
    double o = pcm8_step(&x->pcm) * PCM8_K * x->pcm.g;
    if (o != x->po) { double d = o - x->po; blip_add(x->pL, x->pt, d); if (x->pR) blip_add(x->pR, x->pt, d); x->po = o; }
    x->pt += st;
  }
}

void mach_write(Mach *M, int a, int v, double t) {
  int k = a >> 16, r = a & 0xFFFF;
  switch (M->hw) {
    case HW_GB: gb_write(&M->u.gb, a, v, t); break;
    case HW_PCE: pce_write(&M->u.pce, a, v, t); break;
    case HW_MSX:
      if (k == 6) ay_setReg(&M->u.msx.psg, r, v, t);
      else if (k == 7) { if (M->chips & C_SCC) scc_writeReg(&M->u.msx.scc, r, v, t); }
      else if (k == 5) { if (M->chips & C_OPLL) opll_writeReg(&M->u.msx.opll, r, v, t); }
      break;
    case HW_MD: {
      MdM *d = &M->u.md;
      if (k == 0x8) { mdStream(d, t); sn_setReg(&d->psg, r, v, t); }
      else if (k == 0x9 || k == 0xA) { mdStream(d, t); fm4_writeReg(&d->fm, k - 9, r, v, t); }
      else if (k == 0xB) {
        mdStream(d, t); Pcm *s = v == 0xFFFF ? 0 : plist_get(&d->pcm, v);
        pcm_unref(d->ds); d->ds = 0;
        if (s && s->len) { d->ds = pcm_ref(s); d->di = 0; d->dat = t; d->ddt = CPU_CLOCK / s->a; }
      }
      break;
    }
    case HW_SMS:
      if (k == 0x8) sn_setReg(&M->u.sms.psg, r, v, t);
      else if (k == 0x5) { if (M->chips & C_OPLL) opll_writeReg(&M->u.sms.opll, r, v, t); }
      break;
    case HW_PC88: case HW_PC98: case HW_AES: opnWrite(&M->u.opn, a, v, t); break;
    case HW_X68K:
      if (k == 0xD) { if (r < 256) fm4_writeReg(&M->u.x.fm, 0, r, v, t); else if (r == 0x119) fm4_writeReg(&M->u.x.fm, 0, 0x19, v, t); }
      else if (k == 0xE) { runPcm(M, t); pcm8_write(&M->u.x.pcm, r, v); }
      break;
    case HW_C64: if (k == 0xF) sid_write(&M->u.sid, r, v, t); break;
    case HW_SFC: if (k == 0xB) sdsp_write(&M->u.dsp, a & 0x7F, v, t); break;
    case HW_PS1: if (k == 0x13) spu_write(&M->u.spu, r, v, t); break;
    case HW_AMIGA: if (k == 0xC) paula_write(&M->u.pa, a & 0xFF, v, t); break;
    case HW_BUBBLE: {
      BblM *b = &M->u.bb;
      if (k == 0x11) {
        Ay *ay = r >> 8 ? &b->ay2 : &b->ay1; int x = r & 255; ay_setReg(ay, x, v, t);
        if ((r >> 8) && (x == 14 || x == 15)) k5289_control(&b->k, x - 14, v, t);
      } else if (k == 0x12) { if (r == 0x2000) b->flt = v ? 1 : 0; else k5289_write(&b->k, r, v, t); }
      break;
    }
  }
}
void mach_end(Mach *M, double len) {
  switch (M->hw) {
    case HW_GB: gb_end(&M->u.gb, len); break;
    case HW_PCE: pce_end(&M->u.pce, len); break;
    case HW_MSX:
      ay_end(&M->u.msx.psg, len);
      if (M->chips & C_SCC) scc_end(&M->u.msx.scc, len);
      if (M->chips & C_OPLL) opll_end(&M->u.msx.opll, len); else M->u.msx.opll.next = 0;
      break;
    case HW_MD: {
      MdM *d = &M->u.md;
      mdStream(d, len); if (d->ds) d->dat -= len;
      fm4_end(&d->fm, len);
      if (M->chips & C_SN) sn_end(&d->psg, len); else { sn_run(&d->psg, len); for (int k = 0; k < 4; k++) d->psg.nx[k] -= len; }
      break;
    }
    case HW_SMS:
      sn_end(&M->u.sms.psg, len);
      if (M->chips & C_OPLL) opll_end(&M->u.sms.opll, len); else M->u.sms.opll.next = 0;
      break;
    case HW_PC88: case HW_PC98: case HW_AES: fm4_end(&M->u.opn.fm, len); ay_end(&M->u.opn.ssg, len); break;
    case HW_X68K: fm4_end(&M->u.x.fm, len); runPcm(M, len); M->u.x.pt -= len; break;
    case HW_C64: sid_end(&M->u.sid, len); break;
    case HW_SFC: sdsp_end(&M->u.dsp, len); break;
    case HW_PS1: spu_end(&M->u.spu, len); break;
    case HW_AMIGA: paula_end(&M->u.pa, len); break;
    case HW_BUBBLE: ay_end(&M->u.bb.ay1, len); ay_end(&M->u.bb.ay2, len); k5289_end(&M->u.bb.k, len); break;
  }
}
void mach_filter(Mach *M, float *T, int n, int side, double sr) {
  if (M->hw == HW_AMIGA) paula_filter(&M->u.pa, T, n, side, sr);
}

/* a channel's level for the meters (0 - 1), where the chip's own envelope rings on after the note: kind 1 the OPLL,
   2 the four-operator FM, 3 the SID, 4 the S-DSP, 5 the SPU; ch the chip's channel. -1: none */
double mach_lv(Mach *M, int kind, int ch) {
  switch (kind) {
    case 1: if (M->hw == HW_MSX) return opll_lv(&M->u.msx.opll, ch); if (M->hw == HW_SMS) return opll_lv(&M->u.sms.opll, ch); break;
    case 2: if (M->hw == HW_MD) return fm4_lv(&M->u.md.fm, ch); if (M->hw == HW_PC88 || M->hw == HW_PC98 || M->hw == HW_AES) return fm4_lv(&M->u.opn.fm, ch); if (M->hw == HW_X68K) return fm4_lv(&M->u.x.fm, ch); break;
    case 3: if (M->hw == HW_C64 && ch >= 0 && ch < 3) { SVoice *v = &M->u.sid.v[ch]; return (v->ctrl >> 4) ? v->env / 255.0 : 0; } break;
    case 4: if (M->hw == HW_SFC && ch >= 0 && ch < 8) return M->u.dsp.v[ch].env / 2047.0; break;
    case 5: if (M->hw == HW_PS1 && ch >= 0 && ch < 24) return M->u.spu.v[ch].env / 32767.0; break;
  }
  return -1;
}
