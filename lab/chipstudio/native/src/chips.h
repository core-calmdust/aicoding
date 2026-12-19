/* BIT8YTE — the chips' state (each file's struct, as the script's object of the same name). */
#ifndef CHIPS_H
#define CHIPS_H
#include "b8.h"

/* ---------------- the 2A03 (apu.c) ---------------- */
enum { CH_PULSE, CH_TRI, CH_NOISE, CH_DMC };
struct Apu;
typedef struct ACh {
  int kind, second, mmc5; struct Apu *apu;
  int duty, step, timer, per; double next; int en, halt, cvol, V, len, es, ed, decay, swE, swP, swN, swS, swD, swR, act;
  int ctl, lr, lin, lrf;                    /* triangle */
  int lfsr, mode;                           /* noise */
  int rate, loop, dac, a0, l0, addr, left, buf, shift, bits, sil;   /* DMC */
} ACh;
typedef struct Apu {
  Blip *bus; const uint8_t *dmem; ACh ch[5]; double lv[5]; int mute; int dc; double g;
  int fcMode, fcStep; double fcNext, fcBase, out;
} Apu;
void apu_init(Apu *a, Blip *bus, const uint8_t *dmem);
void apu_reset(Apu *a);
void apu_write(Apu *a, int addr, int v, double t);
void apu_end(Apu *a, double len);
int apu_len(int i);
void ach_reset(ACh *c); int ach_active(const ACh *c); double ach_level(const ACh *c); int ach_mean(const ACh *c, double *hi, double *sh);
void ach_clock(ACh *c); void ach_wake(ACh *c, double t); void ach_setTimer(ACh *c, int v); void ach_quarter(ACh *c); void ach_half(ACh *c);

/* ---------------- VRC6 (vrc6.c) ---------------- */
typedef struct VCh { int kind; int duty, mode, V, timer, en, step, per; double next; int act; int rate, acc, k; } VCh;
typedef struct Vrc6 { Blip *bus; VCh ch[3]; int mute, dc; double g; int halt, shift; double out; } Vrc6;
void vrc6_init(Vrc6 *c, Blip *bus); void vrc6_reset(Vrc6 *c);
void vrc6_write(Vrc6 *c, int a, int v, double t); void vrc6_end(Vrc6 *c, double len);

/* ---------------- FDS (fds.c) ---------------- */
typedef struct Fds {
  Blip *bus; int mute, dc; double g;
  uint8_t wave[64]; int wmOk; double wm; uint8_t mtab[32]; int mw;
  int pitch, halt, envOff, wacc, wpos; int vDirect, vUp, vSpd, vGain; double vT; int mDirect, mUp, mSpd, mGain; double mT;
  int cnt, mf, mHalt, macc, mpos, wren, mvol, espd; double next, out, hold; int lastG;
} Fds;
void fds_init(Fds *c, Blip *bus); void fds_reset(Fds *c);
void fds_write(Fds *c, int a, int v, double t); void fds_end(Fds *c, double len);

/* ---------------- MMC5 (mmc5.c) ---------------- */
typedef struct Mmc5 { Blip *bus; ACh ch[2]; int pcm; double fq, out; int mute, dc; double g; } Mmc5;
void mmc5_init(Mmc5 *c, Blip *bus); void mmc5_reset(Mmc5 *c);
void mmc5_write(Mmc5 *c, int a, int v, double t); void mmc5_end(Mmc5 *c, double len);

/* ---------------- N163 (n163.c) ---------------- */
typedef struct NCache { int o, L, g; double m; } NCache;
typedef struct N163 {
  Blip *bus; int mute, dc; double g;
  uint8_t ram[128]; int adr, inc; double next; int cur; double out; float chl[8], chm[8]; int gen; NCache cache[8]; int mux;
} N163;
void n163_init(N163 *c, Blip *bus); void n163_reset(N163 *c);
void n163_write(N163 *c, int a, int v, double t); void n163_writeRam(N163 *c, int r, int v, double t); void n163_end(N163 *c, double len);

/* ---------------- Sunsoft 5B (s5b.c) ---------------- */
typedef struct S5b {
  Blip *bus; int mute, dc; double g;
  uint8_t reg[16]; int adr, tc[3], tb[3], nc, lfsr, nb, ec, es, eh, ehold, nh; double next, out;
} S5b;
void s5b_init(S5b *c, Blip *bus); void s5b_reset(S5b *c);
void s5b_setReg(S5b *c, int r, int v, double t); void s5b_write(S5b *c, int a, int v, double t); void s5b_end(S5b *c, double len);

#endif

/* ---------------- the OPLL core: VRC7 and YM2413 (vrc7.c) ---------------- */
typedef struct Patch { int AM, PM, EG, KR, ML, KL, TL, FB, WS, AR, DR, SL, RR; } Patch;
typedef struct OSlot {
  int type; const uint16_t *wave; int phase, o0, o1, eg, egShift, rks, tll, key, sus, bf, blk, fnum, volume, pgOut, egOut;
  Patch *p; int upd, rh, rl, pgKeep;
} OSlot;
typedef struct Opll {
  Bus bus; int n; int nrom; const uint8_t (*rom)[8]; const uint8_t (*rhy)[8]; int mute; double g;
  uint8_t reg[0x40]; int adr; OSlot slot[18]; Patch patch[38]; uint8_t pn[9];
  int keys, egc; uint32_t pmP, amP; int lfoAm, rhythm; uint32_t noise; int shortNoise; double next, out;
} Opll;
void opll_init(Opll *c, Bus bus, int vrc7);
void opll_reset(Opll *c);
void opll_writeReg(Opll *c, int r, int v, double t);
void opll_writePort(Opll *c, int a, int v, double t);   /* VRC7 $9010 / $9030, OPLL $7C / $7D */
void opll_run(Opll *c, double tEnd);
void opll_end(Opll *c, double len);

/* ---------------- the other hardware (machines.c): one machine per renderer, by its id ---------------- */
enum { HW_FC = 0, HW_GB, HW_PCE, HW_MSX, HW_MD, HW_SMS, HW_PC88, HW_PC98, HW_AES, HW_X68K, HW_C64, HW_SFC, HW_AMIGA, HW_BUBBLE, HW_PS1, HW_N };
/* the chips' bus faders (Renderer.setBus), by slot */
enum { G_2A03, G_VRC6, G_VRC7, G_FDS, G_MMC5, G_N163, G_5B, G_M0, G_M1, G_M2, G_M3 };
/* chips switched on (proj.chips): bits */
enum { C_VRC6 = 1, C_VRC7 = 2, C_FDS = 4, C_MMC5 = 8, C_N163 = 16, C_5B = 32, C_SCC = 64, C_OPLL = 128, C_SN = 256, C_SID8580 = 512 };
struct Mach;
typedef struct Mach Mach;
double mach_clock(int hw);
Mach *mach_new(int hw, Blip *L, Blip *R);
void mach_free(Mach *M);
int mach_mono(Mach *M);
void mach_write(Mach *M, int a, int v, double t);
void mach_end(Mach *M, double len);
int mach_has_filter(Mach *M);
/* each chip onto its slot's buffers (S[i][0] left, S[i][1] right or 0; render.js ROUTE), the slots a machine has, the
   slots read through a filter of the machine's first (the bubble's second AY: mach_slot_filter) */
void mach_route(Mach *M, Blip *S[4][2]);
int mach_nslots(Mach *M);
int mach_slot_has_filter(Mach *M, int i);
void mach_slot_filter(Mach *M, int i, float *B, int n, double sr);
/* ---------------- the buses' DAC models (dac.c, dac.js) ---------------- */
#define DAC_NC 64
typedef struct Dac { double C[DAC_NC]; double S[2][9]; uint32_t rng[2]; double hc[6], hs[6]; double mixC, gC, gT; int on, fast; } Dac;
void dac_init(Dac *d, int seed);
void dac_run(Dac *d, float *A, float *B, int n);
void mach_filter(Mach *M, float *T, int n, int side, double sr);
void mach_set_mute(Mach *M, int m);
void mach_set_chips(Mach *M, int flags, int paulaSep);
void mach_set_dc(Mach *M, int on);
void mach_set_g(Mach *M, int slot, double g);
double mach_lv(Mach *M, int kind, int ch);
double opll_lv(Opll *c, int ch);
/* the sample data a machine plays (the page prepares it: pcm.js / opn.js / x68k.js / spc.js / paula.js) */
void mach_pcm_clear(Mach *M);
void mach_pcm_add(Mach *M, int kind, const void *data, int len, double a, double b, double c);

/* ---------------- the GB's APU (gb.c) ---------------- */
typedef struct GCh {
  int k, en, dac, per; double next; int step, x, duty, len, lenOn, vol, env0, envUp, pace, envT, lfsr, shrt, stopped, shift, samp;
  int swPace, swDown, swStep, swT, swOn, shadow;
} GCh;
typedef struct Gb {
  Blip *L, *R; GCh ch[4]; uint8_t wave[16]; int mute, dc; double g;
  int on, nr50, nr51; double fsNext; int fsStep; double outL, outR, next; int wmS; double wmV;
} Gb;
void gb_init(Gb *c, Blip *L, Blip *R); void gb_write(Gb *c, int a, int v, double t); void gb_end(Gb *c, double len);

/* ---------------- the PC Engine's PSG (pce.c) ---------------- */
typedef struct PCh { int k; uint8_t wave[32]; int freq, on, dda, al, lal, ral, idx, dv, noi, nf, lfsr; double next; int wmOk; double wm; } PCh;
typedef struct Pce { Blip *L, *R; PCh ch[6]; int mute, dc; double g; int sel, mL, mR, lfoF, lfoC; double outL, outR; } Pce;
void pce_init(Pce *c, Blip *L, Blip *R); void pce_write(Pce *c, int a, int v, double t); void pce_end(Pce *c, double len);

/* ---------------- sample data shared by reference (a channel keeps playing what it started on) ---------------- */
typedef struct Pcm { int rc, len; double a, b, c; union { uint8_t *u8; int8_t *s8; float *f; void *p; } d; } Pcm;
Pcm *pcm_new(const void *data, int bytes, int len, double a, double b, double c);
static inline Pcm *pcm_ref(Pcm *p) { if (p) p->rc++; return p; }
void pcm_unref(Pcm *p);
typedef struct PcmList { Pcm **e; int n, cap; } PcmList;
void plist_push(PcmList *L, Pcm *p);
void plist_clear(PcmList *L);
static inline Pcm *plist_get(const PcmList *L, int i) { return i >= 0 && i < L->n ? L->e[i] : 0; }

/* ---------------- the AY-3-8910 PSG and the SCC (msx.c) ---------------- */
typedef struct Ay {
  Bus bus; int mute, dc; double g, kk, st;
  uint8_t reg[16]; int tc[3], tb[3], nc, nh, lfsr, nb, ec, eh, es, ehold; double next, out;
} Ay;
void ay_init(Ay *c, Bus bus, double clock); void ay_reset(Ay *c);
void ay_setReg(Ay *c, int r, int v, double t); void ay_end(Ay *c, double len);
typedef struct Scc {
  Blip *bus; int mute, dc; double g;
  int8_t wave[128]; int wmOk[4]; double wm[4]; uint16_t freq[5]; uint8_t vol[5]; int keys; uint8_t idx[5]; double nx[5], out;
} Scc;
void scc_init(Scc *c, Blip *bus); void scc_reset(Scc *c);
void scc_writeReg(Scc *c, int a, int v, double t); void scc_end(Scc *c, double len);

/* ---------------- the SN76489 (sn76489.c) ---------------- */
typedef struct Sn {
  Blip *L, *R; double u; int mute, dc; double g, K;
  int per[3], att[4], ctl, st, out[4]; double nx[4]; int lfsr, nff; double oL, oR;
} Sn;
void sn_init(Sn *c, Blip *L, Blip *R, double clock, double unit); void sn_reset(Sn *c);
void sn_setReg(Sn *c, int r, int v, double t); void sn_run(Sn *c, double tEnd); void sn_end(Sn *c, double len);

/* ---------------- the four-operator FM (fm4.c) ---------------- */
enum { T_OPN2, T_OPN, T_OPNA, T_OPNB, T_OPM };
typedef struct FOp {
  int dt, mul, tl, ks, ar, am, d1r, d2r, sl, rr, ssg, dt2; int phase, env, st, key, inv, rates[4], sus, kc, stp;
} FOp;
typedef struct FCh { int fnum, blk, kc, kf, alg, fb, l, r, ams, pms, fb0, fb1, hi, spm, sok; } FCh;
typedef struct Fm4 {
  int type, opm, n; Blip *L, *R; double clock, step; int mute; double g, K;
  FOp op[32]; FCh ch[8]; double next; int64_t ecnt; double lfoC; int lfoAm, lfoPm, lfoRate, lfrq, amd, pmd, lw, noise, noiseLfsr, noiseCnt;
  int dacOn, dac, mode6, lfoX, lfoN;
  void (*ext)(void *ctx, double *lr); void *extCtx;
} Fm4;
void fm4_init(Fm4 *c, int type, double clock, double unit, Blip *L, Blip *R); void fm4_reset(Fm4 *c);
double fm4_lv(Fm4 *c, int ch);
void fm4_writeReg(Fm4 *c, int port, int r, int v, double t); void fm4_run(Fm4 *c, double tEnd); void fm4_end(Fm4 *c, double len);

/* ---------------- the OPN family's sample players (opn.c) ---------------- */
typedef struct ACha { int on, a, end, acc, si, il, l, r, s, e, out; } ACha;
typedef struct AdpcmA { int n; Pcm *rom; int tab[6][2], hasTab, mute, tl; ACha ch[6]; } AdpcmA;
typedef struct AdpcmB { int sh; Pcm *rom; int mute, on, rep, s, e, dn, lv, l, r, a, end, pos, acc, prev, step; double out; } AdpcmB;
void adpa_init(AdpcmA *c, int n); void adpa_key(AdpcmA *c, int bits, int off); void adpa_step(AdpcmA *c, double *lr);
void adpb_init(AdpcmB *c, int sh); void adpb_start(AdpcmB *c); void adpb_tick(AdpcmB *c, double *lr);

/* ---------------- the X68K's PCM driver (x68k.c) ---------------- */
typedef struct P8Ch { int on; Pcm *d; double pos, inc; int vol, n; } P8Ch;
typedef struct Oki { int v, i; } Oki;
typedef struct Pcm8 { PcmList wav; int mute; double g; P8Ch ch[8]; Oki st, dst; double out; int nib; } Pcm8;
void pcm8_init(Pcm8 *c); void pcm8_write(Pcm8 *c, int r, int v); double pcm8_step(Pcm8 *c);

/* ---------------- the SID (sid.c) ---------------- */
typedef struct SVoice { int acc, freq, pw, ctrl, ad, sr, env, st, rc, ec, lfsr, msbUp; double mean; } SVoice;
typedef struct Sid {
  Blip *L; double u, step; int mute, dc; double g, K; SVoice v[3]; int m8580;
  int fc, res, route, mode, vol, off3; double lp, bp, next, o, f1, q;
} Sid;
void sid_init(Sid *c, Blip *L, int m8580, double unit); void sid_setModel(Sid *c, int m8580);
void sid_write(Sid *c, int r, int v, double t); void sid_end(Sid *c, double len);

/* ---------------- the SFC's S-DSP (spc.c) ---------------- */
typedef struct DVoice {
  int16_t buf[16]; int vl, vr, pitch, srcn, a1, a2, gain, env, mode, cnt; Pcm *B; int blk, bp, p1, p2, h0, h1, h2, h3, frac, delay, out, stop, first, cl, cr, fd;
} DVoice;
typedef struct Sdsp {
  Blip *L, *R; DVoice v[8], gv[8]; double step, next, oL, oR; int mute, dc; double g, K; PcmList smp;
  uint8_t r[128]; int mvl, mvr, evl, evr, efb, fir[8], eon, non, pmon, koff, flg, noise, ncnt, edl, edlW;
  int16_t *eb; int ebLen, ep; int fhL[8], fhR[8], fp, o16L, o16R;
} Sdsp;
void sdsp_init(Sdsp *c, Blip *L, Blip *R, double clock); void sdsp_write(Sdsp *c, int r, int v, double t); void sdsp_end(Sdsp *c, double len); void sdsp_free(Sdsp *c);

/* ---------------- the PS1's SPU (psx.c) ---------------- */
typedef struct PVoice { int vl, vr, pitch, srcn, a1, a2, env, ph, cnt, blk, lpB, bp, p1, p2, h0, h1, h2, h3, ctr, out, stop, first; int16_t buf[28]; Pcm *B; } PVoice;
typedef struct Spu {
  Blip *L, *R; PVoice v[24]; double step, next, oL, oR; int mute, dc; double g, K; PcmList smp;
  int mvl, mvr, evl, evr, pmon, non, eon, attr, nlv, ntm, rv[32], esa; int16_t *rb; int rbN, ra;
  int32_t dnL[39], dnR[39], upL[39], upR[39]; int hp, odd, o16L, o16R;
} Spu;
void spu_init(Spu *c, Blip *L, Blip *R, double clock); void spu_write(Spu *c, int a, int v, double t); void spu_end(Spu *c, double len); void spu_free(Spu *c);

/* ---------------- the Amiga's Paula (paula.c) ---------------- */
typedef struct PaCh { Pcm *P, *pend, *sel; int pos, end; double next; int per, vol, on; double out; int fade; double fv; } PaCh;
typedef struct Paula {
  Blip *L, *R; PaCh c[4]; PcmList smp; int mute, dc; double g, K, sep; int led; double lf[2][4], ledSr, b0, b1, b2, a1, a2;
} Paula;
void paula_init(Paula *c, Blip *L, Blip *R); void paula_write(Paula *c, int r, int v, double t); void paula_end(Paula *c, double len);
void paula_filter(Paula *c, float *T, int n, int side, double sr); void paula_free(Paula *c);

/* ---------------- the K005289 (bubble.c) ---------------- */
typedef struct K5289 { Blip *bus; int mute, dc; double g, st; uint8_t prom[512]; uint16_t latch[2]; uint8_t ctl[2], step[2]; double nx[2], out; } K5289;
void k5289_init(K5289 *c, Blip *bus); void k5289_control(K5289 *c, int k, int v, double t); void k5289_write(K5289 *c, int r, int v, double t); void k5289_end(K5289 *c, double len);
