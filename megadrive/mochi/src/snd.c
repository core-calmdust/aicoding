/* PETTANTAN! (Mega Drive) — the sound driver: a port of the browser's chip worklet (bitbox/js/chip-worklet.js) sequencer
   and envelopes, run once per V-blank, playing the Famicom + VRC6 voices on the Mega Drive's chips:
     music (arranged for FM, tools/fmvoices.js): P1 P2 → FM 1, 2 · triangle (bass) → FM 3 · V2 → FM 4 · saw → FM 5 ·
            drums → FM 6 as DAC (the Z80 plays the samples) · V1 → PSG tone 3 · noise (hats, cymbals) → PSG noise
     FM voices use the YM2612's own envelopes: key on at each note, key off when the note's gate runs out.
     SFX    pulse, pulse → PSG tone 1, 2 · noise → PSG noise (it takes the noise from the music while it sounds)
     the arrangement moves over time (tools/fmvoices.js AUTO, こあ「Falcomの曲のように時間軸によってサウンドに変化が」):
            each song carries a list of timed changes per FM channel — the modulators' level ramping over a section (the
            tone opening up), the modulators' attack and decay (a brass swell on each note, a bright pick), feedback, the stereo place, the
            LFO depths and a vibrato that comes in late, SSG-EG on the modulators, the LFO's rate
   Song data, instruments, patches and tables: data/music.c (tools/music.js). */
#include "md.h"
#include "snd.h"
#include "music.h"

#define YM_A0 (*(volatile u8 *)0xA04000)
#define YM_D0 (*(volatile u8 *)0xA04001)
#define YM_A1 (*(volatile u8 *)0xA04002)
#define YM_D1 (*(volatile u8 *)0xA04003)
#define PSG   (*(volatile u8 *)0xC00011)
#define BANKR (*(volatile u8 *)0xA06000)

enum { K_P, K_V, K_S, K_T, K_N, K_D };
typedef struct {
  const SndInst *in; u8 kind, on, rel, gate, vol, iv, ia, ip, id, vibd, vibs, vibp, duty, out;
  s8 arp; s16 pitch, pacc;
  /* the stream */
  const u8 *base; u16 pos, wait, delay; u8 sinst, svol, sgate, svd, svs, live, svo, vo;
  /* hardware state */
  u8 kon, keyed, hw_patch, hw_tl; u16 hw_freq;
} Voice;
#define N_MUS 10
static Voice mus[N_MUS], sfx[3];
/* V1 (index 5) plays on PSG tone 3; 8 and 9 are the Mega Drive's own parts on PSG tones 1 and 2 (an effect cuts in) */
static const u8 MKIND[N_MUS] = { K_P, K_P, K_T, K_N, K_D, K_V, K_V, K_S, K_V, K_V };
static const SndSong *song; static u16 tick; static u8 hurry, h_on, h_f, h_n; static u8 playing, paused, sfx_pri[3], sfx_live[3];
static u8 drum_go; static u16 drum_ptr, drum_len;
/* the arrangement's motion, per FM channel (lead, accompaniment, bass, V2, saw): see au_set for the ops */
typedef struct {
  s8 base, tg, fbd, ard, drd;   /* modulator level offset now / ramping to, feedback +-, modulator attack / decay rate +- */
  u8 rt, rc, pan, sens, ssg, vd, vc, dirty;   /* ramp frames per step, place, LFO depths, SSG-EG, vibrato delay, to write */
  s8 hw_md, hw_ard, hw_drd; u8 hw_fb, hw_b4, hw_ssg;   /* what the chip holds */
} Auto;
static Auto au[5]; static u16 au_pos; static u8 lfo_reg = 0x09, hw_lfo = 0x09;

/* The 68000's own divides: gcc sends every int division to a ~600-cycle library call, and the driver runs in the V-blank */
static inline u32 divu_w(u32 n, u16 d) { __asm__("divu.w %1,%0" : "+d"(n) : "dmi"(d)); return n; }   /* quotient low, remainder high */
static inline s16 divs_w(s32 n, s16 d) { __asm__("divs.w %1,%0" : "+d"(n) : "dmi"(d)); return (s16)n; }
/* pitch (1/16 semitones) -> octave from 960 (floored) and the step 0..191 inside it */
/* by tables (the divu cost ~140 cycles a call, several calls a voice a frame): note n = p >> 4 -> octave from note 60, 16 x (n - 60) mod 12 */
#define OCT_N 160
static const s8 oct_tab[OCT_N] = { -5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,8,8,8,8 };
static const u8 sem_tab[OCT_N] = { 0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48 };
static inline s16 oct_of(s16 p, u16 *sub) {
  s16 n = p >> 4;
  if ((u16)n >= OCT_N) { u32 q = divu_w((u32)(u16)(p - 960 + 192 * 32), 192); *sub = q >> 16; return (s16)(u16)q - 32; }   /* (out of the table: never in the songs) */
  *sub = sem_tab[n] + (p & 15); return oct_tab[n];
}
static const u8 out_tab[16][16] = { {0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0}, {0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1}, {0,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2}, {0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3}, {0,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4}, {0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5}, {0,1,1,2,2,2,3,3,4,4,4,5,5,6,6,6}, {0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,7}, {0,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8}, {0,1,2,2,3,3,4,5,5,6,6,7,8,8,9,9}, {0,1,2,2,3,4,4,5,6,6,7,8,8,9,10,10}, {0,1,2,3,3,4,5,6,6,7,8,9,9,10,11,11}, {0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12}, {0,1,2,3,4,5,6,7,7,8,9,10,11,12,13,13}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,14}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15} };   /* the worklet's round(iv × vol / 15) */

/* ---- hardware ---- */
static void z80_take(void) { Z80_BUSREQ = 0x100; while (Z80_BUSREQ & 0x100) { } }
static void z80_give(void) { Z80_BUSREQ = 0; }
/* At the start only (the Z80 still held): straight to the chip */
static void ym_now(u8 port, u8 reg, u8 val) {
  while (YM_A0 & 0x80) { }
  if (port) { YM_A1 = reg; YM_D1 = val; } else { YM_A0 = reg; YM_D0 = val; }
}
/* Every other YM2612 write goes through the Z80 (tools/zdriver.js): the frame's writes gather here, then yq_flush copies
   them into the Z80's queue with the Z80 held only for the copy, and the Z80 makes one a sample between its DAC bytes.
   (こあ「タイトルでスネアがバツっと」: writing the chip from here meant holding the Z80 — and the drums — up to 76 lines.) */
#define ZV_GO 0
#define ZV_QR 8
#define ZV_QW 10
static u8 yq[96], *yq_p = yq;   /* port (0 / 2), register, value */
static const u8 DIV3[256] = {
#define D3(n) (n) / 3, (n + 1) / 3, (n + 2) / 3, (n + 3) / 3, (n + 4) / 3, (n + 5) / 3, (n + 6) / 3, (n + 7) / 3
#define D3x(n) D3(n), D3(n + 8), D3(n + 16), D3(n + 24)
  D3x(0), D3x(32), D3x(64), D3x(96), D3x(128), D3x(160), D3x(192), D3x(224)
#undef D3x
#undef D3
};
#ifdef BUSTEST
u16 bt_n, bt_max, bt_lines, bt_wait;
#endif
static void yq_flush(u8 fin) {
  u8 *s = yq; u16 left = DIV3[(u8)(yq_p - yq)]; volatile u8 *zv = Z80_RAM + Z80_VARS, *zq = Z80_RAM + Z80_QPAGE * 256;
  if (!left && !(fin && (drum_go || paused))) return;   /* most frames: nothing new for the chip */
  for (;;) {
    u16 w, k;
#ifdef BUSTEST
    u16 v0 = *(volatile u16 *)0xC00008;
#endif
    z80_take();
    w = zv[ZV_QW]; k = DIV3[(u8)(zv[ZV_QR] - w - 1)];   /* room: one byte stays free, so QR = QW only when empty */
    if (k > left) k = left;
    left -= k;
    if (k) __asm__ volatile("subq.w #1,%2\n1:\tmove.b (%0)+,(%3,%1.w)\n\taddq.b #1,%1\n\tmove.b (%0)+,(%3,%1.w)\n\taddq.b #1,%1\n\tmove.b (%0)+,(%3,%1.w)\n\taddq.b #1,%1\n\tdbra %2,1b"
      : "+a"(s), "+d"(w), "+d"(k) : "a"(zq) : "memory");
    zv[ZV_QW] = w;
    if (!left && fin && (drum_go || paused)) {
      u16 n = paused ? 0 : drum_len, a = 0x8000 + drum_ptr;
      zv[4] = n & 255; zv[5] = n >> 8; zv[6] = a & 255; zv[7] = a >> 8; zv[ZV_GO] = 1; drum_go = 0; if (paused) drum_len = 0;
    }
    z80_give();
#ifdef BUSTEST
    { u16 v1 = *(volatile u16 *)0xC00008, a0 = v0 >> 8, a1 = v1 >> 8; a0 = a0 >= 0xE0 ? a0 - 0xE0 : a0 + 38; a1 = a1 >= 0xE0 ? a1 - 0xE0 : a1 + 38;
      if (a1 >= a0) { u8 ln = a1 - a0; if (ln > bt_lines) bt_lines = ln; } }
#endif
    if (!left) break;
    { u8 i; for (i = 0; i < 120; i++) __asm__ volatile("nop"); }   /* full (a patch change or two): let it play a few */
#ifdef BUSTEST
    bt_wait++;
#endif
  }
  yq_p = yq;
}
static __attribute__((noinline)) void ym(u8 port, u8 reg, u8 val) {   /* port: 0 or 2 */
  u8 *q = yq_p;
  if (q == yq + sizeof yq) { yq_flush(0); q = yq; }
  q[0] = port; q[1] = reg; q[2] = val; yq_p = q + 3;
#ifdef BUSTEST
  bt_n++;
#endif
}
static void ymc(u8 ch, u8 reg, u8 val) { if (ch >= 3) ym(2, reg + ch - 3, val); else ym(0, reg + ch, val); }   /* a channel register, ch 0..5 */
static const u8 OPOFS[4] = { 0, 8, 4, 12 };   /* op1..op4 -> register offset (S1 S3 S2 S4 order in the map) */
/* the stereo field: lead, bass, saw (brass) and drums in the middle, the accompaniment left, the VRC6 voice right */
static const u8 PAN[6] = { 0xC0, 0x80, 0xC0, 0x40, 0xC0, 0xC0 };
static void fm_patch(u8 ch, u8 pi) {
  const FmPatch *p = &SND_PATCH[pi]; u8 o;
  for (o = 0; o < 4; o++) {
    const u8 *r = p->op[o]; u8 of = OPOFS[o];
    ymc(ch, 0x30 + of, r[0]); ymc(ch, 0x40 + of, (p->car >> o) & 1 ? 127 : r[1]);
    ymc(ch, 0x50 + of, r[2]); ymc(ch, 0x60 + of, r[3]); ymc(ch, 0x70 + of, r[4]); ymc(ch, 0x80 + of, r[5]);
  }
  ymc(ch, 0xB0, p->algfb);
  ymc(ch, 0xB4, (p->lfo & 0xC0) ? p->lfo : PAN[ch] | p->lfo);   /* a voice may set its own place */
  for (o = 0; o < 4; o++) ymc(ch, 0x90 + OPOFS[o], 0);
  { Auto *a = &au[ch]; a->hw_md = a->hw_ard = a->hw_drd = 0; a->dirty = 1; a->hw_fb = p->algfb; a->hw_b4 = (p->lfo & 0xC0) ? p->lfo : PAN[ch] | p->lfo; a->hw_ssg = 0; }
}
static void fm_tl(u8 ch, u8 pi, u8 add) {   /* the carriers: their own level + volume */
  const FmPatch *p = &SND_PATCH[pi]; u8 o;
  for (o = 0; o < 4; o++) if ((p->car >> o) & 1) { u16 a = p->op[o][1] + add; ymc(ch, 0x40 + OPOFS[o], a > 127 ? 127 : a); }
}
static void fm_key(u8 ch, u8 on) { ym(0, 0x28, (on ? 0xF0 : 0) | (ch >= 3 ? ch + 1 : ch)); }
/* the PSG keeps what it was told: write only changes (each write is a trip through the VDP's bus) */
static u8 psg_lv[4] = { 0xFF, 0xFF, 0xFF, 0xFF }; static u16 psg_lp[3] = { 0xFFFF, 0xFFFF, 0xFFFF };
static void psg_vol(u8 c, u8 att) {
  att &= 15; if (psg_lv[c] == att) return; psg_lv[c] = att; PSG = 0x90 | (c << 5) | att; }
static void psg_tone(u8 c, u16 per) { if (per > 1023) per = 1023; if (!per) per = 1; if (psg_lp[c] == per) return; psg_lp[c] = per; PSG = 0x80 | (c << 5) | (per & 15); PSG = per >> 4; }

#ifdef SNDPROF
static u32 sp_acc[6]; static u16 sp_n; static u16 sp_t;
static u16 sp_line(void) { u16 v = *(volatile u16 *)0xC00008 >> 8; return v >= 0xE0 ? v - 0xE0 : v + 38; }
#define SP(k) { u16 t_ = sp_line(); sp_acc[k] += t_ - sp_t; sp_t = t_; }
#else
#define SP(k)
#endif
void snd_init(void) {
  u16 i; u8 c, o;
  /* the Z80's reset line also resets the YM2612: pulse it first, then set the YM up */
  Z80_BUSREQ = 0x100; Z80_RESET = 0; for (i = 0; i < 64; i++) __asm__ volatile("nop");
  Z80_RESET = 0x100; while (Z80_BUSREQ & 0x100) { }
  for (i = 0; i < sizeof SND_Z80; i++) Z80_RAM[i] = SND_Z80[i];
  for (i = 0; i < 16; i++) Z80_RAM[Z80_VARS + i] = 0;
  { u32 a = (u32)SND_DRUMS >> 15; for (i = 0; i < 9; i++) { BANKR = (u8)(a & 1); a >>= 1; } }
  ym_now(0, 0x22, 0x09); ym_now(0, 0x27, 0); ym_now(0, 0x2B, 0x80);   /* LFO on, 5.56 Hz */
  for (c = 0; c < 6; c++) {
    ym_now(0, 0x28, c >= 3 ? c + 1 : c);
    for (o = 0; o < 4; o++) { u8 pt = c >= 3, r = (c >= 3 ? c - 3 : c) + OPOFS[o]; ym_now(pt, 0x40 + r, 127); ym_now(pt, 0x50 + r, 31); ym_now(pt, 0x60 + r, 0); ym_now(pt, 0x70 + r, 0); ym_now(pt, 0x80 + r, 0x0F); ym_now(pt, 0x90 + r, 0); }
    ym_now(c >= 3, 0xB4 + (c >= 3 ? c - 3 : c), 0xC0);
  }
  for (c = 0; c < 4; c++) psg_vol(c, 15);
  z80_give();   /* the Z80 starts at 0 (it has been held since the reset) */
  for (c = 0; c < N_MUS; c++) { mus[c].kind = MKIND[c]; mus[c].hw_patch = 0xFF; }
  sfx[0].kind = sfx[1].kind = K_P; sfx[2].kind = K_N;
#ifdef SNDTEST
  psg_tone(0, 254); psg_vol(0, 0);
#endif
}

/* ---- the worklet's voice logic ---- */
static inline void seq_step(u16 id, u8 *i, u8 released, u8 *val) {   /* SND_SEQ row: n, vals×n, next×n, next-after-release×n */
  const u8 *r = SND_SEQ + id; u8 n = r[0], k = *i < n ? *i : n - 1;
  *val = r[1 + k]; *i = r[1 + n + (released ? n : 0) + k];
}
static inline __attribute__((always_inline)) void voff(Voice *v) { v->on = 0; v->out = 0; }
static inline __attribute__((always_inline)) void release(Voice *v) { if (v->in && v->in->rel != 255) { v->rel = 1; v->iv = v->in->rel; } else voff(v); }
static inline __attribute__((always_inline)) void trigger(Voice *v, u8 note) {
  u8 was = v->on && v->out > 0;
  v->in = &SND_INST[v->sinst]; v->vo = v->svo; v->gate = v->sgate; v->vol = v->svol; v->vibd = v->svd; v->vibs = v->svs;
  v->rel = 0; v->iv = v->ia = v->ip = v->id = 0; v->pacc = 0; v->on = 1;
  if (v->kind == K_D) { if (note < 6) { drum_ptr = SND_DRUM_OFF[note][0]; drum_len = SND_DRUM_OFF[note][1]; drum_go = 1; } return; }
  v->pitch = note;
  (void)was; v->kon = 1;   /* FM: every note strikes the envelope again */
}
static inline __attribute__((always_inline)) void frame(Voice *v) {
  const SndInst *in = v->in; u8 iv = 15, val;
  if (v->kind == K_D) return;
  if (!v->on) { v->out = 0; return; }
  if (v->gate) { v->gate--; if (!v->gate) { release(v); if (!v->on) return; } }
  if (in->vol != 0xFFFF) { u8 old = v->iv; seq_step(in->vol, &v->iv, v->rel, &val); iv = val; if (v->rel && v->iv == old && val == 0) { voff(v); return; } }
  v->out = out_tab[iv & 15][v->vol & 15];
  v->arp = 0;
  if (in->arp != 0xFFFF) { seq_step(in->arp, &v->ia, 0, &val); v->arp = (s8)val; }
  if (in->pit != 0xFFFF) { const u8 *r = SND_SEQ + in->pit; u8 n = r[0]; if (v->ip < n) { v->pacc += (s8)r[1 + v->ip]; v->ip = r[1 + n + v->ip]; } }
  if (v->vibd) v->vibp += v->vibs * 4;
}
static inline __attribute__((always_inline)) s16 p16(Voice *v) {   /* pitch in 1/16 semitones */
  s16 p = (v->pitch + v->arp) * 16 + v->pacc;
  if (v->vibd) p += v->vibd < 4 ? SND_VIB[v->vibd][v->vibp] : divs_w((s16)SND_SIN[v->vibp] * v->vibd, 127);   /* (a table for the depths the songs use) */
  return p;
}
/* one tick of a stream: returns 0 when the stream has ended */
static inline __attribute__((always_inline)) u8 stream(Voice *v) {
  const u8 *d = v->base;
  if (!d || !v->live) return 0;
  if (v->wait) { v->wait--; if (v->wait) return 1; }
  for (;;) {
    u8 b = d[v->pos++];
    if (b < 0x80) { trigger(v, b); v->wait = v->delay; return 1; }
    switch (b) {
      case 0x80: v->sinst = d[v->pos++]; break;
      case 0x81: v->svol = d[v->pos++]; break;
      case 0x82: v->svd = d[v->pos]; v->svs = d[v->pos + 1]; v->pos += 2; break;
      case 0x83: v->sgate = d[v->pos++]; break;
      case 0x84: v->delay = d[v->pos] | (d[v->pos + 1] << 8); v->pos += 2; break;
      case 0x85: v->wait = d[v->pos] | (d[v->pos + 1] << 8); v->pos += 2; if (v->wait) return 1; break;
      case 0x86: v->live = 0; return 0;
      case 0x88: v->svo = d[v->pos++]; break;
      default: v->pos = d[v->pos] | (d[v->pos + 1] << 8); break;
    }
  }
}
/* one timed change: cmd = FM channel << 4 | op (channel 7: the whole chip) */
static void au_set(u8 cmd, u8 val) {
  Auto *a; u8 ch = cmd >> 4;
  if (ch == 7) { lfo_reg = val; return; }   /* the LFO: 0x08 | rate */
  a = &au[ch]; a->dirty = 1;
  switch (cmd & 15) {
    case 0: a->base = a->tg = (s8)val; break;   /* modulator level offset (0.75 dB steps; + darker, - brighter) */
    case 1: a->rt = val ? val : 1; a->rc = 0; break;   /* frames per step of the ramp */
    case 2: a->tg = (s8)val; a->rc = 0; break;   /* ramp to */
    case 3: a->fbd = (s8)val; break;   /* feedback against the voice's own */
    case 4: a->pan = val; break;   /* 0x80 left, 0x40 right, 0xC0 middle, 0: the voice's / channel's own */
    case 5: a->sens = val; break;   /* ams << 4 | pms, 255: the voice's own */
    case 6: a->ssg = val; break;   /* SSG-EG on the modulators (0 off) */
    case 7: a->vd = val; break;   /* frames from a key-on before the LFO vibrato comes in */
    case 8: a->ard = (s8)val; break;   /* the modulators' attack rate +- (slower: each note swells brighter, a brass "bwah") */
    case 9: a->drd = (s8)val; break;   /* their first decay rate +- (faster: a bright pick that mellows) */
  }
}
static void au_reset(void) {
  u8 c; for (c = 0; c < 5; c++) { Auto *a = &au[c]; a->base = a->tg = a->fbd = a->ard = a->drd = 0; a->rt = 1; a->rc = 0; a->dirty = 1; a->pan = 0; a->sens = 255; a->ssg = 0; a->vd = a->vc = 0; }
  lfo_reg = 0x09; au_pos = 0;
}
static inline __attribute__((always_inline)) void au_tick(void) {
  const u8 *a = song->au;
  if (!a) return;
  a += au_pos << 2;
  while (((a[0] << 8) | a[1]) == tick) { au_set(a[2], a[3]); a += 4; au_pos++; }
}
static void reset_voice(Voice *v) { u8 k = v->kind, p = v->hw_patch, ky = v->keyed; u16 f = v->hw_freq; u8 tl = v->hw_tl;
  memset(v, 0, sizeof *v); v->kind = k; v->hw_patch = p; v->keyed = ky; v->hw_freq = f; v->hw_tl = tl; }
static inline __attribute__((always_inline)) void step_music(void) {
  u8 c;
  if (tick >= song->len) {
    if (song->loop < 0) { playing = 0; for (c = 0; c < N_MUS; c++) voff(&mus[c]); drum_len = 0; drum_go = 1; return; }
    tick = song->loop; au_pos = song->au_lp;
  }
  au_tick();
  for (c = 0; c < N_MUS; c++) stream(&mus[c]);
#ifdef SNDTEST
  if (tick < 8) { SRAM_CTRL = 1; SRAM[(300 + tick * 4) * 2] = mus[0].on; SRAM_CTRL = 0; }
#endif
  for (c = 0; c < N_MUS; c++) frame(&mus[c]);
#ifdef SNDTEST
  if (tick < 8) { SRAM_CTRL = 1; SRAM[(301 + tick * 4) * 2] = mus[0].on; SRAM[(302 + tick * 4) * 2] = mus[0].out; SRAM[(303 + tick * 4) * 2] = mus[0].iv; SRAM_CTRL = 0; }
#endif
  tick++;
}
static inline __attribute__((always_inline)) u8 step_sfx(void) {
  u8 i, busy = 0;
  for (i = 0; i < 3; i++) {
    Voice *v = &sfx[i];
    if (sfx_live[i]) { busy = 1; if (!stream(v) && !v->on) sfx_live[i] = 0; }
    frame(v);
    if (sfx_live[i] && !v->live && !v->on && !v->out) sfx_live[i] = 0;
    if (!sfx_live[i]) sfx_pri[i] = 0;
  }
  return busy;
}

/* ---- the API (called from the main loop: the V-blank must not run the driver halfway through a change) ---- */
#define CS_BEGIN u16 sr_; __asm__ volatile("move.w %%sr,%0\n move.w #0x2700,%%sr" : "=d"(sr_));
#define CS_END __asm__ volatile("move.w %0,%%sr" : : "d"(sr_));
void snd_play(u8 n) {
  u8 c; const SndSong *s = &SND_SONG[n]; CS_BEGIN
  song = s; tick = 0; hurry = h_on = 0; paused = 0; playing = 1;
  for (c = 0; c < N_MUS; c++) { Voice *v = &mus[c]; reset_voice(v); v->base = s->ch[c] == 0xFFFF ? 0 : s->data; v->pos = s->ch[c]; v->live = v->base != 0;   /* pos counts from the song's start: the loop's jumps (music.js encode) name places in the whole song. With base at the channel's own start every channel but the first jumped into another's bytes at the loop (こあ「BGMが2周目でバグる」) */
#ifdef SOLO
    if (c != SOLO) v->live = 0;
#endif
  }
  au_reset();
  drum_len = 0; drum_go = 1;
  CS_END
}
void snd_stop(void) { u8 c; CS_BEGIN playing = 0; for (c = 0; c < N_MUS; c++) voff(&mus[c]); drum_len = 0; drum_go = 1; CS_END }
void snd_sfx(u8 id) {
  const SndSfx *s = &SND_SFX[id]; u8 i; CS_BEGIN
  for (i = 0; i < 3; i++) {
    Voice *v = &sfx[i];
    if (s->ch[i] == 0xFFFF) continue;
    if (sfx_live[i] && s->pri < sfx_pri[i]) continue;
    reset_voice(v); v->base = s->data + s->ch[i]; v->live = 1; sfx_live[i] = 1; sfx_pri[i] = s->pri;
  }
  CS_END
}
/* HURRY! (the browser: tempo × 1.15). Ticks are frames, so × 1.15 put the 16ths 5 and 6 frames apart in turn — the
   beat stumbled (こあ「音楽のリズムが不安定」). Instead each 16th takes one frame less (t16 - 1 frames for t16 ticks:
   × 1.14 to × 1.25 by song), so the grid stays even and only the notes between 16ths round to a frame. It starts on
   the next 16th so the grid lines up. */
void snd_tempo(u16 t) { hurry = t != 256; if (!hurry) h_on = 0; }
void snd_pause(u8 on) { paused = on; }
u8 snd_playing(void) { return playing; }

/* ---- once per frame ---- */
static const u8 TRIM[5] = { 8, 13, 10, 16, 23 };   /* all 3 dB down for headroom (こあ「音割れ」): two carriers at full level clip inside the YM2612's channel */   /* per FM channel (lead, accompaniment, bass, V2, saw) */
#define V1_ATT 3   /* the PSG echo voice, against the FM */
#define NZ_ATT 1
#define H_ATT 3    /* the second voice under the melody (PSG tone 1) */
#define S_ATT 2    /* the high broken-chord figure (PSG tone 2) */   /* music noise (hats, cymbals) */
/* what a channel should hold this frame, worked out before the Z80's bus is taken (the drums stall while it is held) */
static u8 fm_on[5], fm_pi[5], fm_tlv[5]; static u16 fm_fr[5]; static s16 fm_lp[5] = { -32768, -32768, -32768, -32768, -32768 };
static inline __attribute__((always_inline)) void fm_calc(u8 ch, Voice *v, u8 duck) {
  u8 pi, tl; s16 p;
  if (!v->on || v->rel || paused || !v->in) { fm_on[ch] = 0; return; }
  fm_on[ch] = 1;
  if (v->kon && au[ch].vd) { Auto *a = &au[ch]; a->vc = a->vd; a->dirty = 1; }
  pi = v->vo != 255 ? v->vo : SND_IPATCH[v->sinst][0];
  p = p16(v);
  if (p != fm_lp[ch]) { u16 sub; s16 o = oct_of(p, &sub); s16 bl = 4 + o; u16 fn = SND_FNUM[sub];   /* held notes skip this */
    fm_lp[ch] = p; while (bl < 0) { fn >>= 1; bl++; } if (bl > 7) bl = 7; fm_fr[ch] = (bl << 11) | (fn & 0x7FF); }
  { s16 t = SND_TLV[v->vol] + (v->vo != 255 ? SND_VLV[pi] : SND_IPATCH[v->sinst][1]) + duck + TRIM[ch]; tl = t < 0 ? 0 : t > 127 ? 127 : t; }
  fm_pi[ch] = pi; fm_tlv[ch] = tl;
}
static inline __attribute__((always_inline)) void fm_out(u8 ch, Voice *v) {
  u8 pi, tl; u16 fr;
  if (!fm_on[ch]) {
    if (v->keyed) { fm_key(ch, 0); v->keyed = 0; }
    v->kon = 0;
    return;
  }
  pi = fm_pi[ch]; tl = fm_tlv[ch]; fr = fm_fr[ch];
  if (pi != v->hw_patch) { if (v->keyed) { fm_key(ch, 0); v->keyed = 0; } fm_patch(ch, pi); v->hw_patch = pi; v->hw_tl = 0xFF; }
  if (fr != v->hw_freq) { ymc(ch, 0xA4, fr >> 8); ymc(ch, 0xA0, fr & 0xFF); v->hw_freq = fr; }
  if (tl != v->hw_tl) { fm_tl(ch, pi, tl); v->hw_tl = tl; }
  if (au[ch].dirty) { Auto *a = &au[ch]; const FmPatch *p = &SND_PATCH[pi]; s8 md = a->base; u8 o, x;   /* only after a change */
    a->dirty = 0;
    if (md != a->hw_md) { a->hw_md = md;
      for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) { s16 t = p->op[o][1] + md; ymc(ch, 0x40 + OPOFS[o], t < 0 ? 0 : t > 127 ? 127 : t); } }
    if (a->ard != a->hw_ard || a->drd != a->hw_drd) { a->hw_ard = a->ard; a->hw_drd = a->drd;
      for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) { const u8 *r = p->op[o]; s8 ar = (r[2] & 31) + a->ard, dr = (r[3] & 31) + a->drd;
        ymc(ch, 0x50 + OPOFS[o], (r[2] & 0xC0) | (ar < 1 ? 1 : ar > 31 ? 31 : ar)); ymc(ch, 0x60 + OPOFS[o], (r[3] & 0x80) | (dr < 0 ? 0 : dr > 31 ? 31 : dr)); } }
    { s8 f = (s8)(p->algfb >> 3) + a->fbd; x = (p->algfb & 7) | ((f < 0 ? 0 : f > 7 ? 7 : f) << 3); }
    if (x != a->hw_fb) { ymc(ch, 0xB0, x); a->hw_fb = x; }
    { u8 s = a->sens != 255 ? a->sens : p->lfo & 0x37; if (a->vc) s &= 0x30;
      x = (a->pan ? a->pan : (p->lfo & 0xC0) ? p->lfo & 0xC0 : PAN[ch]) | s; }
    if (x != a->hw_b4) { ymc(ch, 0xB4, x); a->hw_b4 = x; }
    if (a->ssg != a->hw_ssg) { a->hw_ssg = a->ssg; for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) ymc(ch, 0x90 + OPOFS[o], a->ssg); } }
  if (v->kon || !v->keyed) { if (v->keyed) fm_key(ch, 0); fm_key(ch, 1); v->keyed = 1; v->kon = 0; }
}
static s16 psg_pp[3] = { -32768, -32768, -32768 };   /* the pitch each tone was last set for */
static inline __attribute__((always_inline)) void psg_voice(u8 ch, Voice *v, u8 on, s8 att) {   /* SFX pulses on PSG tone 0, 1 · V1 on tone 2 */
  if (!on || !v->out || paused) { psg_vol(ch, 15); return; }
  { s16 p = p16(v);
    if (p != psg_pp[ch]) { u16 sub; s16 o = oct_of(p, &sub); u16 per = SND_PSGP[sub]; s16 sh = 4 + o;   /* held notes skip this */
      psg_pp[ch] = p; psg_tone(ch, sh >= 0 ? per >> sh : (u16)MIN(1023, (u32)per << -sh)); } }
  { s8 a = (att < 0 ? SND_PSGV[v->out] : SND_PSGT[v->out] + att); psg_vol(ch, a > 15 ? 15 : a); }
}
void snd_vblank(void) {
  u8 busy, duck; Voice *nz;
  if (!song && !sfx_live[0] && !sfx_live[1] && !sfx_live[2]) return;
#ifdef SNDPROF
  sp_t = sp_line();
#endif
  if (playing && !paused) {
    if (!h_on) { step_music(); if (hurry && song->t16 > 1 && tick % song->t16 == 0) { h_on = 1; h_f = 0; h_n = 0; } }
    else {   /* frame h_f of the t16 - 1 that play one 16th: the ticks up to floor(h_f × t16 / (t16 - 1)) */
      u8 t = song->t16, want = (u8)divu_w((u16)(++h_f) * t, t - 1);
      while (h_n < want && playing) { step_music(); h_n++; }
      if (h_f == t - 1) h_f = h_n = 0;
    }
  }
  SP(0)
  busy = step_sfx();
  duck = busy ? 2 : 0;
  SP(1)
  if (playing && !paused) { u8 c; for (c = 0; c < 5; c++) { Auto *a = &au[c];
    if (a->base != a->tg && ++a->rc >= a->rt) { a->rc = 0; a->base += a->base < a->tg ? 1 : -1; a->dirty = 1; }
    if (a->vc && !--a->vc) a->dirty = 1; } }
  fm_calc(0, &mus[0], duck); fm_calc(1, &mus[1], duck); fm_calc(2, &mus[2], duck); fm_calc(3, &mus[6], duck); fm_calc(4, &mus[7], duck);
  SP(2)
  if (lfo_reg != hw_lfo) { ym(0, 0x22, lfo_reg); hw_lfo = lfo_reg; }
  fm_out(0, &mus[0]); fm_out(1, &mus[1]); fm_out(2, &mus[2]); fm_out(3, &mus[6]); fm_out(4, &mus[7]);
  SP(3)
  yq_flush(1);
  SP(4)
#ifdef BUSTEST
  if (bt_n > bt_max) bt_max = bt_n;
  { static u32 sum; static u16 fr; sum += bt_n; fr++; if (!(fr & 255)) { SRAM_CTRL = 1; SRAM[305 * 2] = (u8)(sum / fr); SRAM_CTRL = 0; } }
  bt_n = 0; SRAM_CTRL = 1; SRAM[300 * 2] = bt_max >> 8; SRAM[301 * 2] = bt_max; SRAM[302 * 2] = bt_lines; SRAM[303 * 2] = bt_wait >> 8; SRAM[304 * 2] = bt_wait; SRAM_CTRL = 0;
#endif
#ifdef SNDTEST
  { static u16 n; if (n < 50) { SRAM_CTRL = 1; SRAM[(400 + n) * 2] = (u8)mus[0].pos | (mus[0].live << 7); SRAM[(450 + n) * 2] = mus[0].on | (mus[0].out << 1) | (mus[0].gate << 5); SRAM_CTRL = 0; } n++; }
#endif
  /* tones 1 and 2: the music's own parts, unless an effect is sounding there */
  if (sfx_live[0]) psg_voice(0, &sfx[0], 1, -1); else psg_voice(0, &mus[8], 1, H_ATT);
  if (sfx_live[1]) psg_voice(1, &sfx[1], 1, -1); else psg_voice(1, &mus[9], 1, S_ATT);
  /* SFX noise clocks the noise from tone 3 (its pitch): the V1 voice gives tone 3 up while it sounds */
  psg_voice(2, &mus[5], !(sfx_live[2] && sfx[2].out), V1_ATT);
  nz = sfx_live[2] ? &sfx[2] : (!paused ? &mus[3] : 0);
  if (nz && nz->out) {
    u8 idx = (u8)MAX(0, MIN(15, nz->pitch + nz->arp)), sf = nz == &sfx[2];
    static u8 nctl = 0xFF, nper = 0xFF;
    /* music: the three fixed rates (hats high, cymbals and swells lower) */
    u8 ctl = 0xE0 | (nz->in && nz->in->mode ? 0 : 4) | (sf ? 3 : idx < 2 ? 0 : idx < 6 ? 1 : 2);
    if (ctl != nctl) { PSG = ctl; nctl = ctl; }   /* writing it restarts the noise generator */
    if (sf && idx != nper) { psg_tone(2, SND_NOISE[idx]); nper = idx; psg_pp[2] = -32768; } else if (!sf) nper = 0xFF;
    if (sf) { psg_vol(2, 15); psg_vol(3, SND_PSGV[nz->out]); }
    else { u8 a = SND_PSGT[nz->out] + NZ_ATT; psg_vol(3, a > 15 ? 15 : a); }
  } else psg_vol(3, 15);
  SP(5)
#ifdef SNDPROF
  if (++sp_n == 1024) { u8 j; SRAM_CTRL = 1; for (j = 0; j < 6; j++) { u16 a = (u16)(sp_acc[j] * 10 / 1024); SRAM[(330 + j * 2) * 2] = a >> 8; SRAM[(331 + j * 2) * 2] = a; } SRAM_CTRL = 0; }
#endif
}
