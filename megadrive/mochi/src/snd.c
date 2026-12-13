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
#define PSG_P (*(volatile u8 *)0xC00011)
/* SNDHASH test builds (main.c): every byte for the chips goes into a running hash, so a faster driver can be checked
   write for write against the old one (tools/sndhash.js) */
#ifdef SNDHASH
u32 snd_h, snd_lines, snd_hd[64]; u16 snd_nc;   /* the hash, the driver's lines summed over the run, the hash as each call ended (by snd_nc & 63) */
static u16 sh_line(void) { u16 v = *(volatile u16 *)0xC00008 >> 8; return v >= 0xE0 ? v - 0xE0 : v + 38; }
void sh_add(u8 b) { snd_h = (snd_h << 5) + snd_h + b; }
__attribute__((used)) void sh_add3(u32 p, u32 r, u32 v) { sh_add(p); sh_add(r); sh_add(v); }   /* (snd68k's own writes) */
#define PSG_W(b) do { u8 b_ = (b); PSG_P = b_; sh_add(0xA5); sh_add(b_); } while (0)
#else
#define sh_add(b)
#define PSG_W(b) (PSG_P = (b))
#endif
#define BANKR (*(volatile u8 *)0xA06000)

enum { K_P, K_V, K_S, K_T, K_N, K_D };
typedef struct {
  const SndInst *in; u8 kind, on, rel, gate, vol, iv, ia, ip, id, vibd, vibs, vibp, duty, out;
  s8 arp; u8 chg; s16 pitch, pacc;   /* chg: something an FM channel reads has changed since its last frame (snd68k) */
  /* the stream */
  const u8 *base; u16 pos, wait, delay; u8 sinst, svol, sgate, svd, svs, live, svo, vo;
  /* hardware state */
  u8 kon, keyed, hw_patch, hw_tl; u16 hw_freq;
} Voice;
#define N_MUS 10
static Voice mus[N_MUS] __attribute__((used)), sfx[3];
/* V1 (index 5) plays on PSG tone 3; 8 and 9 are the Mega Drive's own parts on PSG tones 1 and 2 (an effect cuts in) */
static const u8 MKIND[N_MUS] = { K_P, K_P, K_T, K_N, K_D, K_V, K_V, K_S, K_V, K_V };
static const SndSong *song; static u16 tick; static u8 hurry, h_on, h_f, h_n; static u8 playing, paused, sfx_pri[3], sfx_live[3];
static u8 drum_go __attribute__((used)); static u16 drum_ptr __attribute__((used)), drum_len __attribute__((used));   /* (snd68k writes them too) */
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
static const s8 oct_tab[OCT_N] __attribute__((used)) = { -5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-5,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-4,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,8,8,8,8 };
static const u8 sem_tab[OCT_N] __attribute__((used)) = { 0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48,64,80,96,112,128,144,160,176,0,16,32,48 };
static inline s16 oct_of(s16 p, u16 *sub) {
  s16 n = p >> 4;
  if ((u16)n >= OCT_N) { u32 q = divu_w((u32)(u16)(p - 960 + 192 * 32), 192); *sub = q >> 16; return (s16)(u16)q - 32; }   /* (out of the table: never in the songs) */
  *sub = sem_tab[n] + (p & 15); return oct_tab[n];
}
static const u8 out_tab[16][16] __attribute__((used)) = { {0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0}, {0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1}, {0,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2}, {0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3}, {0,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4}, {0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5}, {0,1,1,2,2,2,3,3,4,4,4,5,5,6,6,6}, {0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,7}, {0,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8}, {0,1,2,2,3,3,4,5,5,6,6,7,8,8,9,9}, {0,1,2,2,3,4,4,5,6,6,7,8,8,9,10,10}, {0,1,2,3,3,4,5,6,6,7,8,9,9,10,11,11}, {0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12}, {0,1,2,3,4,5,6,7,7,8,9,10,11,12,13,13}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,14}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15} };   /* the worklet's round(iv × vol / 15) */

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
static u8 yq[96] __attribute__((used)), *yq_p __attribute__((used)) = yq;   /* port (0 / 2), register, value */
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
#ifdef SNDBENCH
  yq_p = yq; return;   /* (timing the driver back to back: the Z80 could not keep up) */
#endif
  if (!left && !(fin && (drum_go || paused))) return;   /* most frames: nothing new for the chip */
#ifdef SNDHASH
  { u8 *b; for (b = yq; b < yq_p; b++) sh_add(*b ^ 0x3C); }
#endif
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
      zv[4] = n & 255; zv[5] = n >> 8; zv[6] = a & 255; zv[7] = a >> 8; zv[ZV_GO] = 1; drum_go = 0; sh_add(0x5A); sh_add(n); sh_add(n >> 8); sh_add(a); sh_add(a >> 8); if (paused) drum_len = 0;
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
/* ym: the write joins the queue (ym_s in snd68k below: no stack frame, d0-d2 kept; gcc's call cost ~250 cycles a write,
   and a patch change is ~30 writes); a full queue goes to the Z80 first (yq_full) */
static __attribute__((noinline, used)) void yq_full(void) { yq_flush(0); }
static inline __attribute__((always_inline)) void ym(u8 port, u8 reg, u8 val) {   /* port: 0 or 2 */
  register u8 d0 __asm__("d0") = port, d1 __asm__("d1") = reg, d2 __asm__("d2") = val;
  __asm__ volatile("jsr ym_s" : : "d"(d0), "d"(d1), "d"(d2) : "a0", "cc", "memory");
  sh_add(port); sh_add(reg); sh_add(val);
#ifdef BUSTEST
  bt_n++;
#endif
}
static const u8 OPOFS[4] = { 0, 8, 4, 12 };   /* op1..op4 -> register offset (S1 S3 S2 S4 order in the map) */
/* the stereo field: lead, bass, saw (brass) and drums in the middle, the accompaniment left, the VRC6 voice right */
static const u8 PAN[6] = { 0xC0, 0x80, 0xC0, 0x40, 0xC0, 0xC0 };
/* fm_off_c / fm_out_c put their writes on the queue themselves, through a pointer held in a register (YQ: ~40 cycles a
   write against ~250 for a call to ym — a patch change is 30 writes, and a section change can change every channel's);
   the queue still goes to the Z80 at the same points (when exactly full), so the chip gets the same bytes */
#ifdef BUSTEST
#define BT_N bt_n++
#else
#define BT_N
#endif
#define YQ(pt, rg, vl) do { u8 pt_ = (pt), rg_ = (rg), vl_ = (vl); if (q == yq + sizeof yq) { yq_p = q; yq_full(); q = yq; } q[0] = pt_; q[1] = rg_; q[2] = vl_; q += 3; sh_add(pt_); sh_add(rg_); sh_add(vl_); BT_N; } while (0)
#define YQC(rg, vl) YQ(cp, (rg) + cc, vl)   /* a channel register (cp: port 0 / 2, cc: the channel within it) */
/* the PSG keeps what it was told: write only changes (each write is a trip through the VDP's bus) */
static u8 psg_lv[4] = { 0xFF, 0xFF, 0xFF, 0xFF }; static u16 psg_lp[3] = { 0xFFFF, 0xFFFF, 0xFFFF };
static void psg_vol(u8 c, u8 att) {
  att &= 15; if (psg_lv[c] == att) return; psg_lv[c] = att; PSG_W(0x90 | (c << 5) | att); }
static void psg_tone(u8 c, u16 per) { if (per > 1023) per = 1023; if (!per) per = 1; if (psg_lp[c] == per) return; psg_lp[c] = per; PSG_W(0x80 | (c << 5) | (per & 15)); PSG_W(per >> 4); }

#ifdef SNDPROF
static u32 sp_acc[6]; static u16 sp_n, sp_c; static u16 sp_t;
static u16 sp_line(void) { u16 v = *(volatile u16 *)0xC00008 >> 8; return v >= 0xE0 ? v - 0xE0 : v + 38; }
#define SP(k) { u16 t_ = sp_line(); if (sp_c >= 1100) { u16 d_ = t_ - sp_t; if (d_ > 32768) d_ += d_ > 65528 ? 6 : 262; sp_acc[k] += d_; } sp_t = t_; }   /* (play only: from the 1100th call; the V counter runs 0xE5-0xEA twice in the blank) */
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
static inline __attribute__((always_inline)) void voff(Voice *v) { v->on = 0; v->out = 0; v->chg = 1; }
/* The voices' sequencers, in snd68k below: stream (one tick of the song's bytes: a note triggers the voice with the
   instrument, volume, gate, vibrato and patch the stream set; 0x80 instrument · 0x81 volume · 0x82 vibrato depth, speed ·
   0x83 gate · 0x84 delay between notes · 0x85 wait · 0x86 end · 0x88 FM patch · else a jump) and frame (the instrument's
   envelopes: the gate counts down to the release, then the volume, arpeggio and pitch rows of SND_SEQ step — a row is n,
   values ×n, next ×n, next after the release ×n — and the vibrato turns). They were C until the driver took ~44 lines of
   the frame (こあ「NEOGEOで遊ぶとメガドラのフレーム落ちが気になる」); tools/sndhash.js checks a change byte for byte. */
static inline __attribute__((always_inline)) u8 stream(Voice *v) {
  register Voice *a0 __asm__("a0") = v; register u32 d0 __asm__("d0");
  __asm__ volatile("jsr v_stream" : "=d"(d0), "+a"(a0) : : "d1", "d2", "a1", "a2", "memory", "cc"); return d0;
}
static inline __attribute__((always_inline)) void music_voices(void) {
  __asm__ volatile("jsr v_music" : : : "d0", "d1", "d2", "d3", "d4", "d5", "a0", "a1", "a2", "memory", "cc");
}
static inline __attribute__((always_inline)) void frame(Voice *v) {
  register Voice *a0 __asm__("a0") = v;
  __asm__ volatile("jsr v_frame" : "+a"(a0) : : "d0", "d1", "d2", "d3", "d4", "a1", "a2", "memory", "cc");
}
static inline __attribute__((always_inline)) s16 p16(Voice *v) {   /* pitch in 1/16 semitones */
  s16 p = (v->pitch + v->arp) * 16 + v->pacc;
  if (v->vibd) p += v->vibd < 4 ? SND_VIB[v->vibd][v->vibp] : divs_w((s16)SND_SIN[v->vibp] * v->vibd, 127);   /* (a table for the depths the songs use) */
  return p;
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
  memset(v, 0, sizeof *v); v->kind = k; v->hw_patch = p; v->keyed = ky; v->hw_freq = f; v->hw_tl = tl; v->chg = 1; }
static inline __attribute__((always_inline)) void step_music(void) {
  u8 c;
  if (tick >= song->len) {
    if (song->loop < 0) { playing = 0; for (c = 0; c < N_MUS; c++) voff(&mus[c]); drum_len = 0; drum_go = 1; return; }
    tick = song->loop; au_pos = song->au_lp;
  }
  au_tick();
  music_voices();   /* each voice's stream tick, then its frame (snd68k v_music) */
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
#define V1_ATT 3   /* the PSG echo voice, against the FM */
#define NZ_ATT 1
#define H_ATT 3    /* the second voice under the melody (PSG tone 1) */
#define S_ATT 2    /* the high broken-chord figure (PSG tone 2) */   /* music noise (hats, cymbals) */
/* An FM channel's frame (snd68k fm_step_s): what it should hold — the patch (the stream's or the instrument's), the
   frequency from the pitch (+ arpeggio, pitch envelope, vibrato; worked out only when it moves), the level (stream
   volume + patch level + ducking under effects + TRIM) — and then fm_out_c for whatever differs from the chip. A channel
   whose voice changed nothing it reads (Voice.chg, set by stream/frame) and has no timed change waiting is skipped. */
static u16 fm_fr[5] __attribute__((used)); static s16 fm_lp[5] __attribute__((used)) = { -32768, -32768, -32768, -32768, -32768 };
static __attribute__((noinline, used)) void fm_off_c(u8 ch, Voice *v) { u8 *q = yq_p; YQ(0, 0x28, ch >= 3 ? ch + 1 : ch); yq_p = q; v->keyed = 0; v->kon = 0; }
static __attribute__((noinline, used)) void fm_out_c(u8 ch, Voice *v, u8 pi, u8 tl) {
  u16 fr = fm_fr[ch]; const FmPatch *p = &SND_PATCH[pi]; u8 *q = yq_p, cp = ch >= 3 ? 2 : 0, cc = ch >= 3 ? ch - 3 : ch, kc = ch >= 3 ? ch + 1 : ch, o, car;
  if (pi != v->hw_patch) {   /* the patch: key off first */
    if (v->keyed) { YQ(0, 0x28, kc); v->keyed = 0; }
    for (o = 0, car = p->car; o < 4; o++, car >>= 1) {
      const u8 *r = p->op[o]; u8 of = OPOFS[o];
      YQC(0x30 + of, r[0]); YQC(0x40 + of, car & 1 ? 127 : r[1]);
      YQC(0x50 + of, r[2]); YQC(0x60 + of, r[3]); YQC(0x70 + of, r[4]); YQC(0x80 + of, r[5]);
    }
    YQC(0xB0, p->algfb);
    YQC(0xB4, (p->lfo & 0xC0) ? p->lfo : PAN[ch] | p->lfo);   /* a voice may set its own place */
    YQC(0x90, 0); YQC(0x98, 0); YQC(0x94, 0); YQC(0x9C, 0);
    { Auto *a = &au[ch]; a->hw_md = a->hw_ard = a->hw_drd = 0; a->dirty = 1; a->hw_fb = p->algfb; a->hw_b4 = (p->lfo & 0xC0) ? p->lfo : PAN[ch] | p->lfo; a->hw_ssg = 0; }
    v->hw_patch = pi; v->hw_tl = 0xFF;
  }
  if (fr != v->hw_freq) { YQC(0xA4, fr >> 8); YQC(0xA0, fr & 0xFF); v->hw_freq = fr; }
  if (tl != v->hw_tl) {   /* the carriers: their own level + volume */
    for (o = 0, car = p->car; o < 4; o++, car >>= 1) if (car & 1) { u16 l = p->op[o][1] + tl; YQC(0x40 + OPOFS[o], l > 127 ? 127 : l); }
    v->hw_tl = tl;
  }
  if (au[ch].dirty) { Auto *a = &au[ch]; s8 md = a->base; u8 x;   /* only after a change */
    a->dirty = 0;
    if (md != a->hw_md) { a->hw_md = md;
      for (o = 0, car = p->car; o < 4; o++, car >>= 1) if (!(car & 1)) { s16 t = p->op[o][1] + md; YQC(0x40 + OPOFS[o], t < 0 ? 0 : t > 127 ? 127 : t); } }
    if (a->ard != a->hw_ard || a->drd != a->hw_drd) { a->hw_ard = a->ard; a->hw_drd = a->drd;
      for (o = 0, car = p->car; o < 4; o++, car >>= 1) if (!(car & 1)) { const u8 *r = p->op[o]; s8 ar = (r[2] & 31) + a->ard, dr = (r[3] & 31) + a->drd;
        YQC(0x50 + OPOFS[o], (r[2] & 0xC0) | (ar < 1 ? 1 : ar > 31 ? 31 : ar)); YQC(0x60 + OPOFS[o], (r[3] & 0x80) | (dr < 0 ? 0 : dr > 31 ? 31 : dr)); } }
    { s8 f = (s8)(p->algfb >> 3) + a->fbd; x = (p->algfb & 7) | ((f < 0 ? 0 : f > 7 ? 7 : f) << 3); }
    if (x != a->hw_fb) { YQC(0xB0, x); a->hw_fb = x; }
    { u8 s = a->sens != 255 ? a->sens : p->lfo & 0x37; if (a->vc) s &= 0x30;
      x = (a->pan ? a->pan : (p->lfo & 0xC0) ? p->lfo & 0xC0 : PAN[ch]) | s; }
    if (x != a->hw_b4) { YQC(0xB4, x); a->hw_b4 = x; }
    if (a->ssg != a->hw_ssg) { a->hw_ssg = a->ssg; for (o = 0, car = p->car; o < 4; o++, car >>= 1) if (!(car & 1)) YQC(0x90 + OPOFS[o], a->ssg); } }
  if (v->kon || !v->keyed) { if (v->keyed) YQ(0, 0x28, kc); YQ(0, 0x28, 0xF0 | kc); v->keyed = 1; v->kon = 0; }
  yq_p = q;
}
static inline __attribute__((always_inline)) void fm_step(u8 ch, Voice *v, u8 duck) {
  register Voice *a0 __asm__("a0") = v; register Auto *a1 __asm__("a1") = &au[ch]; register u32 d0 __asm__("d0") = ch, d1 __asm__("d1") = duck;
  __asm__ volatile("jsr fm_step_s" : "+a"(a0), "+a"(a1), "+d"(d0), "+d"(d1) : : "d2", "d3", "d4", "d5", "d6", "d7", "a2", "memory", "cc");
}
/* ---- snd68k: the driver's hot paths in assembly (gcc's code for these was ~44 lines of the frame) ----
   Voice: in 0 · kind 4 on 5 rel 6 gate 7 vol 8 iv 9 ia 10 ip 11 vibd 13 vibs 14 vibp 15 out 17 arp 18 chg 19 · pitch 20 pacc 22 ·
          chg 19 · base 24 · pos 28 wait 30 delay 32 · sinst 34 svol 35 sgate 36 svd 37 svs 38 live 39 svo 40 vo 41 · kon 42 keyed 43
          hw_patch 44 hw_tl 45 hw_freq 46 (checked below with _Static_assert).  SndInst: vol 0 arp 2 pit 4 · rel 10.
   Auto: vd 10 vc 11 dirty 12. */
_Static_assert(__builtin_offsetof(Voice, kind) == 4 && __builtin_offsetof(Voice, out) == 17 && __builtin_offsetof(Voice, arp) == 18 && __builtin_offsetof(Voice, chg) == 19 &&
  __builtin_offsetof(Voice, pitch) == 20 && __builtin_offsetof(Voice, pacc) == 22 && __builtin_offsetof(Voice, base) == 24 &&
  __builtin_offsetof(Voice, pos) == 28 && __builtin_offsetof(Voice, wait) == 30 && __builtin_offsetof(Voice, delay) == 32 &&
  __builtin_offsetof(Voice, sinst) == 34 && __builtin_offsetof(Voice, live) == 39 && __builtin_offsetof(Voice, svo) == 40 &&
  __builtin_offsetof(Voice, vo) == 41 && __builtin_offsetof(Voice, kon) == 42 && __builtin_offsetof(Voice, hw_patch) == 44 &&
  __builtin_offsetof(Voice, hw_tl) == 45 && __builtin_offsetof(Voice, hw_freq) == 46 && sizeof(Voice) == 48, "snd68k: Voice");
_Static_assert(__builtin_offsetof(SndInst, rel) == 10 && sizeof(SndInst) == 12, "snd68k: SndInst");
_Static_assert(__builtin_offsetof(Auto, vd) == 10 && __builtin_offsetof(Auto, vc) == 11 && __builtin_offsetof(Auto, dirty) == 12, "snd68k: Auto");
__asm__(
"   .pushsection .text\n"
"ym_s:\n"   /* d0 port, d1 register, d2 value: onto the queue */
"   move.l  yq_p,%a0\n"
"   cmp.l   #yq+96,%a0\n"
"   bne.s   1f\n"
"   movem.l %d0-%d2/%a1,-(%sp)\n"
"   jsr     yq_full\n"
"   movem.l (%sp)+,%d0-%d2/%a1\n"
"   lea     yq,%a0\n"
"1: move.b  %d0,(%a0)+\n"
"   move.b  %d1,(%a0)+\n"
"   move.b  %d2,(%a0)+\n"
"   move.l  %a0,yq_p\n"
"   rts\n"
"   .even\n"
/* u8 v_stream(a0 = v): one tick of the voice's stream (see the C stream). Out d0: 0 ended. Uses d1 d2 a1 a2. */
"v_stream:\n"
"   move.l  24(%a0), %d0\n"
"   beq     .Lsv0\n"
"   tst.b   39(%a0)\n"
"   beq     .Lsv0\n"
"   move.l  %d0, %a1\n"
"   move.w  30(%a0), %d0\n"
"   beq     1f\n"
"   subq.w  #1, %d0\n"
"   move.w  %d0, 30(%a0)\n"
"   beq     1f\n"
"   moveq   #1, %d0\n"
"   rts\n"
"1: moveq   #0, %d1\n"
"   move.w  28(%a0), %d1\n"            /* pos (d1.l = pos: the indexes stay unsigned) */
".Lsnext:\n"
"   moveq   #0, %d0\n"
"   move.b  0(%a1,%d1.l), %d0\n"
"   addq.w  #1, %d1\n"
"   tst.b   %d0\n"
"   bmi     .Lscmd\n"
"   move.w  %d1, 28(%a0)\n"           /* a note: trigger(v, d0) */
"   moveq   #0, %d2\n"
"   move.b  34(%a0), %d2\n"
"   mulu.w  #12, %d2\n"
"   lea     SND_INST, %a2\n"
"   adda.l  %d2, %a2\n"
"   move.l  %a2, (%a0)\n"
"   move.b  40(%a0), 41(%a0)\n"       /* vo = svo, gate = sgate, vol = svol, vibd = svd, vibs = svs */
"   move.b  36(%a0), 7(%a0)\n"
"   move.b  37(%a0), 13(%a0)\n"
"   move.b  38(%a0), 14(%a0)\n"
"   move.b  #1, 19(%a0)\n"            /* chg */
"   clr.b   6(%a0)\n"                  /* rel = iv = ia = ip = id = 0, pacc = 0, on = 1 */
"   clr.l   8(%a0)\n"
"   clr.b   12(%a0)\n"
"   move.b  35(%a0), 8(%a0)\n"
"   clr.w   22(%a0)\n"
"   move.b  #1, 5(%a0)\n"
"   move.w  32(%a0), 30(%a0)\n"       /* wait = delay */
"   cmp.b   #5, 4(%a0)\n"
"   bne     2f\n"
"   cmp.b   #6, %d0\n"                 /* the drums: the Z80 plays the sample */
"   bcc     3f\n"
"   lsl.w   #2, %d0\n"
"   lea     SND_DRUM_OFF, %a2\n"
"   move.w  0(%a2,%d0.w), drum_ptr\n"
"   move.w  2(%a2,%d0.w), drum_len\n"
"   move.b  #1, drum_go\n"
"3: moveq   #1, %d0\n"
"   rts\n"
"2: move.w  %d0, 20(%a0)\n"           /* pitch = note, kon = 1 */
"   move.b  #1, 42(%a0)\n"
"   moveq   #1, %d0\n"
"   rts\n"
".Lscmd:\n"
"   cmp.b   #0x80, %d0\n"
"   bne     1f\n"
"   move.b  0(%a1,%d1.l), 34(%a0)\n"  /* sinst */
"   addq.w  #1, %d1\n"
"   bra     .Lsnext\n"
"1: cmp.b   #0x81, %d0\n"
"   bne     1f\n"
"   move.b  0(%a1,%d1.l), 35(%a0)\n"  /* svol */
"   addq.w  #1, %d1\n"
"   bra     .Lsnext\n"
"1: cmp.b   #0x82, %d0\n"
"   bne     1f\n"
"   move.b  0(%a1,%d1.l), 37(%a0)\n"  /* svd, svs */
"   move.b  1(%a1,%d1.l), 38(%a0)\n"
"   addq.w  #2, %d1\n"
"   bra     .Lsnext\n"
"1: cmp.b   #0x83, %d0\n"
"   bne     1f\n"
"   move.b  0(%a1,%d1.l), 36(%a0)\n"  /* sgate */
"   addq.w  #1, %d1\n"
"   bra     .Lsnext\n"
"1: cmp.b   #0x88, %d0\n"
"   bne     1f\n"
"   move.b  0(%a1,%d1.l), 40(%a0)\n"  /* svo */
"   addq.w  #1, %d1\n"
"   bra     .Lsnext\n"
"1: move.b  1(%a1,%d1.l), %d2\n"      /* the little-endian word after the command */
"   lsl.w   #8, %d2\n"
"   move.b  0(%a1,%d1.l), %d2\n"
"   cmp.b   #0x84, %d0\n"
"   bne     1f\n"
"   move.w  %d2, 32(%a0)\n"           /* delay */
"   addq.w  #2, %d1\n"
"   bra     .Lsnext\n"
"1: cmp.b   #0x85, %d0\n"
"   bne     1f\n"
"   move.w  %d2, 30(%a0)\n"           /* wait */
"   addq.w  #2, %d1\n"
"   tst.w   %d2\n"
"   beq     .Lsnext\n"
"   move.w  %d1, 28(%a0)\n"
"   moveq   #1, %d0\n"
"   rts\n"
"1: cmp.b   #0x86, %d0\n"
"   bne     1f\n"
"   clr.b   39(%a0)\n"                 /* the end */
"   move.w  %d1, 28(%a0)\n"
".Lsv0:\n"
"   moveq   #0, %d0\n"
"   rts\n"
"1: moveq   #0, %d1\n"                 /* a jump */
"   move.w  %d2, %d1\n"
"   bra     .Lsnext\n"
/* v_music: v_stream then v_frame for each of the 10 music voices (a voice's stream and frame touch only that voice and
   the drum start, so this order plays the same as all the streams first). Uses d0-d5 a0-a2. */
"v_music:\n"
"   lea     mus, %a0\n"
"   moveq   #9, %d5\n"
"1: bsr     v_stream\n"
"   bsr     v_frame\n"
"   lea     48(%a0), %a0\n"
"   dbra    %d5, 1b\n"
"   rts\n"
/* v_frame(a0 = v): the envelopes' frame (see the C frame). Uses d0-d4 a1 a2. */
"v_frame:\n"
"   cmp.b   #5, 4(%a0)\n"
"   beq     9f\n"
"   tst.b   5(%a0)\n"
"   bne     1f\n"
"   clr.b   17(%a0)\n"
"9: rts\n"
"1: move.l  (%a0), %a1\n"             /* in */
"   move.b  7(%a0), %d0\n"
"   beq     2f\n"
"   subq.b  #1, %d0\n"
"   move.b  %d0, 7(%a0)\n"
"   bne     2f\n"
"   move.l  %a1, %d1\n"                /* the gate ran out: release */
"   beq     .Lfoff\n"
"   move.b  10(%a1), %d1\n"
"   cmp.b   #-1, %d1\n"
"   beq     .Lfoff\n"
"   move.b  #1, 6(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"   move.b  %d1, 9(%a0)\n"
"2: moveq   #15, %d2\n"                /* iv */
"   moveq   #0, %d0\n"
"   move.w  (%a1), %d0\n"
"   cmp.w   #-1, %d0\n"
"   beq     3f\n"
"   lea     SND_SEQ, %a2\n"
"   adda.l  %d0, %a2\n"
"   moveq   #0, %d1\n"
"   move.b  (%a2)+, %d1\n"             /* n */
"   move.b  9(%a0), %d4\n"             /* the old index */
"   moveq   #0, %d0\n"
"   move.b  %d4, %d0\n"
"   cmp.w   %d1, %d0\n"
"   bcs     4f\n"
"   move.w  %d1, %d0\n"
"   subq.w  #1, %d0\n"
"4: move.b  0(%a2,%d0.w), %d2\n"      /* the value */
"   adda.w  %d1, %a2\n"
"   move.b  6(%a0), %d3\n"
"   beq     5f\n"
"   adda.w  %d1, %a2\n"                /* released: the other next-row */
"5: move.b  0(%a2,%d0.w), %d0\n"
"   move.b  %d0, 9(%a0)\n"
"   tst.b   %d3\n"
"   beq     3f\n"
"   cmp.b   %d4, %d0\n"
"   bne     3f\n"
"   tst.b   %d2\n"
"   bne     3f\n"
".Lfoff:\n"
"   clr.b   5(%a0)\n"
"   clr.b   17(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"   rts\n"
"3: and.w   #15, %d2\n"                /* out = out_tab[iv][vol] */
"   lsl.w   #4, %d2\n"
"   move.b  8(%a0), %d0\n"
"   and.w   #15, %d0\n"
"   or.w    %d0, %d2\n"
"   lea     out_tab, %a2\n"
"   move.b  0(%a2,%d2.w), 17(%a0)\n"
"   moveq   #0, %d0\n"                 /* arp (a change marks chg) */
"   move.w  2(%a1), %d0\n"
"   cmp.w   #-1, %d0\n"
"   bne     1f\n"
"   tst.b   18(%a0)\n"
"   beq     6f\n"
"   clr.b   18(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"   bra     6f\n"
"1:\n"
"   lea     SND_SEQ, %a2\n"
"   adda.l  %d0, %a2\n"
"   moveq   #0, %d1\n"
"   move.b  (%a2)+, %d1\n"
"   moveq   #0, %d0\n"
"   move.b  10(%a0), %d0\n"
"   cmp.w   %d1, %d0\n"
"   bcs     7f\n"
"   move.w  %d1, %d0\n"
"   subq.w  #1, %d0\n"
"7: move.b  0(%a2,%d0.w), %d3\n"
"   cmp.b   18(%a0), %d3\n"
"   beq.s   1f\n"
"   move.b  %d3, 18(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"1: adda.w  %d1, %a2\n"
"   move.b  0(%a2,%d0.w), 10(%a0)\n"
"6: moveq   #0, %d0\n"                 /* the pitch envelope */
"   move.w  4(%a1), %d0\n"
"   cmp.w   #-1, %d0\n"
"   beq     8f\n"
"   lea     SND_SEQ, %a2\n"
"   adda.l  %d0, %a2\n"
"   moveq   #0, %d1\n"
"   move.b  (%a2)+, %d1\n"
"   moveq   #0, %d0\n"
"   move.b  11(%a0), %d0\n"
"   cmp.w   %d1, %d0\n"
"   bcc     8f\n"
"   move.b  0(%a2,%d0.w), %d3\n"
"   beq.s   1f\n"
"   ext.w   %d3\n"
"   add.w   %d3, 22(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"1:\n"
"   adda.w  %d1, %a2\n"
"   move.b  0(%a2,%d0.w), 11(%a0)\n"
"8: tst.b   13(%a0)\n"                 /* vibrato */
"   beq     9f\n"
"   move.b  14(%a0), %d0\n"
"   add.b   %d0, %d0\n"
"   add.b   %d0, %d0\n"
"   beq.s   9f\n"
"   add.b   %d0, 15(%a0)\n"
"   move.b  #1, 19(%a0)\n"
"9: rts\n"
/* fm_step_s(a0 = v, a1 = &au[ch], d0 = ch, d1 = duck): see the C fm_step. Uses d2-d7 a2 (and fm_out_c's d0 d1 a0 a1). */
"FMTRIM: .byte 8, 13, 10, 16, 23, 0\n"   /* all 3 dB down for headroom (こあ「音割れ」): two carriers at full level clip inside the YM2612's channel */
"fm_step_s:\n"
"   tst.b   19(%a0)\n"                 /* nothing it reads has changed: the chip already holds it */
"   bne.s   1f\n"
"   tst.b   12(%a1)\n"
"   bne.s   1f\n"
"   rts\n"
"1: clr.b   19(%a0)\n"
"   tst.b   5(%a0)\n"
"   beq     .Lmoff\n"
"   tst.b   6(%a0)\n"
"   bne     .Lmoff\n"
"   tst.b   paused\n"
"   bne     .Lmoff\n"
"   tst.l   (%a0)\n"
"   beq     .Lmoff\n"
"   tst.b   42(%a0)\n"                 /* a key-on: the late vibrato starts counting */
"   beq     1f\n"
"   move.b  10(%a1), %d2\n"
"   beq     1f\n"
"   move.b  %d2, 11(%a1)\n"
"   move.b  #1, 12(%a1)\n"
"1: moveq   #0, %d3\n"                 /* d3 = pi, d4 = its level offset */
"   move.b  41(%a0), %d3\n"
"   cmp.b   #-1, %d3\n"
"   beq     2f\n"
"   lea     SND_VLV, %a2\n"
"   move.b  0(%a2,%d3.w), %d4\n"
"   ext.w   %d4\n"
"   bra     3f\n"
"2: moveq   #0, %d2\n"
"   move.b  34(%a0), %d2\n"
"   add.w   %d2, %d2\n"
"   lea     SND_IPATCH, %a2\n"
"   move.b  0(%a2,%d2.w), %d3\n"
"   move.b  1(%a2,%d2.w), %d4\n"
"   ext.w   %d4\n"
"3: moveq   #0, %d2\n"                 /* d5 = tl = TLV[vol] + offset + duck + trim, 0..127 */
"   move.b  8(%a0), %d2\n"
"   lea     SND_TLV, %a2\n"
"   moveq   #0, %d5\n"
"   move.b  0(%a2,%d2.w), %d5\n"
"   add.w   %d4, %d5\n"
"   add.w   %d1, %d5\n"
"   lea     FMTRIM, %a2\n"
"   move.b  0(%a2,%d0.w), %d2\n"
"   add.w   %d2, %d5\n"
"   bge     4f\n"
"   moveq   #0, %d5\n"
"4: cmp.w   #127, %d5\n"
"   ble     5f\n"
"   moveq   #127, %d5\n"
"5: move.w  20(%a0), %d2\n"           /* d2 = p16: (pitch + arp) * 16 + pacc + vibrato */
"   move.b  18(%a0), %d6\n"
"   ext.w   %d6\n"
"   add.w   %d6, %d2\n"
"   lsl.w   #4, %d2\n"
"   add.w   22(%a0), %d2\n"
"   moveq   #0, %d6\n"
"   move.b  13(%a0), %d6\n"
"   beq     6f\n"
"   moveq   #0, %d7\n"
"   move.b  15(%a0), %d7\n"
"   cmp.b   #4, %d6\n"
"   bcc     7f\n"
"   lsl.w   #8, %d6\n"
"   lea     SND_VIB, %a2\n"
"   adda.w  %d6, %a2\n"
"   move.b  0(%a2,%d7.w), %d6\n"
"   ext.w   %d6\n"
"   add.w   %d6, %d2\n"
"   bra     6f\n"
"7: lea     SND_SIN, %a2\n"
"   move.b  0(%a2,%d7.w), %d7\n"
"   ext.w   %d7\n"
"   muls.w  %d6, %d7\n"
"   divs.w  #127, %d7\n"
"   add.w   %d7, %d2\n"
"6: move.w  %d0, %d6\n"               /* d6 = ch * 2 */
"   add.w   %d6, %d6\n"
"   lea     fm_lp, %a2\n"
"   cmp.w   0(%a2,%d6.w), %d2\n"
"   beq     .Lmheld\n"
"   move.w  %d2, 0(%a2,%d6.w)\n"      /* a new pitch: the block and F-number */
"   move.w  %d2, %d7\n"
"   asr.w   #4, %d7\n"
"   cmp.w   #160, %d7\n"
"   bcc     8f\n"
"   lea     sem_tab, %a2\n"
"   moveq   #0, %d4\n"
"   move.b  0(%a2,%d7.w), %d4\n"
"   and.w   #15, %d2\n"
"   add.w   %d2, %d4\n"                /* d4 = the step in the octave */
"   lea     oct_tab, %a2\n"
"   move.b  0(%a2,%d7.w), %d7\n"
"   ext.w   %d7\n"
"   addq.w  #4, %d7\n"                 /* d7 = the block */
"   bra     9f\n"
"8: add.w   #5184, %d2\n"             /* (out of the table: never in the songs) p - 960 + 192 * 32 */
"   moveq   #0, %d7\n"
"   move.w  %d2, %d7\n"
"   divu.w  #192, %d7\n"
"   move.l  %d7, %d4\n"
"   swap    %d4\n"
"   sub.w   #28, %d7\n"
"9: add.w   %d4, %d4\n"
"   lea     SND_FNUM, %a2\n"
"   move.w  0(%a2,%d4.w), %d4\n"
"   tst.w   %d7\n"
"   bge     1f\n"
"2: lsr.w   #1, %d4\n"
"   addq.w  #1, %d7\n"
"   bne     2b\n"
"1: cmp.w   #7, %d7\n"
"   ble     1f\n"
"   moveq   #7, %d7\n"
"1: moveq   #11, %d2\n"
"   lsl.w   %d2, %d7\n"
"   and.w   #0x7FF, %d4\n"
"   or.w    %d4, %d7\n"
"   lea     fm_fr, %a2\n"
"   move.w  %d7, 0(%a2,%d6.w)\n"
".Lmheld:\n"                            /* anything for the chip? */
"   cmp.b   44(%a0), %d3\n"
"   bne     .Lmout\n"
"   cmp.b   45(%a0), %d5\n"
"   bne     .Lmout\n"
"   tst.b   12(%a1)\n"
"   bne     .Lmout\n"
"   tst.b   42(%a0)\n"
"   bne     .Lmout\n"
"   tst.b   43(%a0)\n"
"   beq     .Lmout\n"
"   lea     fm_fr, %a2\n"
"   move.w  0(%a2,%d6.w), %d2\n"
"   cmp.w   46(%a0), %d2\n"
"   bne     .Lmfreq\n"
"   rts\n"
".Lmfreq:\n"                            /* only the frequency moved (vibrato, slides): fm_out_c's two writes, here */
"   move.w  %d2, 46(%a0)\n"
"   moveq   #0, %d7\n"                 /* d7 port, d4 register, d5 value */
"   move.b  %d0, %d4\n"
"   cmp.b   #3, %d4\n"
"   bcs     1f\n"
"   subq.b  #3, %d4\n"
"   moveq   #2, %d7\n"
"1: add.b   #0xA4, %d4\n"
"   move.w  %d2, %d5\n"
"   lsr.w   #8, %d5\n"
"   bsr     .Lyq3\n"
"   subq.b  #4, %d4\n"
"   move.b  %d2, %d5\n"
".Lyq3:\n"                              /* YQ(d7, d4, d5) */
"   move.l  yq_p, %a2\n"
"   cmp.l   #yq+96, %a2\n"
"   bne     2f\n"
"   movem.l %d0-%d1/%a0-%a1, -(%sp)\n"
"   jsr     yq_full\n"
"   movem.l (%sp)+, %d0-%d1/%a0-%a1\n"
"   lea     yq, %a2\n"
"2: move.b  %d7, (%a2)+\n"
"   move.b  %d4, (%a2)+\n"
"   move.b  %d5, (%a2)+\n"
"   move.l  %a2, yq_p\n"
#ifdef BUSTEST
"   addq.w  #1, bt_n\n"
#endif
#ifdef SNDHASH
"   movem.l %d0-%d1/%a0-%a1, -(%sp)\n"
"   move.l  %d5, -(%sp)\n"
"   move.l  %d4, -(%sp)\n"
"   move.l  %d7, -(%sp)\n"
"   jsr     sh_add3\n"
"   lea     12(%sp), %sp\n"
"   movem.l (%sp)+, %d0-%d1/%a0-%a1\n"
#endif
"   rts\n"
".Lmout:\n"                             /* fm_out_c(ch, v, pi, tl) */
"   move.l  %d5, -(%sp)\n"
"   move.l  %d3, -(%sp)\n"
"   move.l  %a0, -(%sp)\n"
"   move.l  %d0, -(%sp)\n"
"   jsr     fm_out_c\n"
"   lea     16(%sp), %sp\n"
"   rts\n"
".Lmoff:\n"
"   tst.b   43(%a0)\n"
"   bne     1f\n"
"   clr.b   42(%a0)\n"
"   rts\n"
"1: move.l  %a0, -(%sp)\n"            /* fm_off_c(ch, v): key off */
"   move.l  %d0, -(%sp)\n"
"   jsr     fm_off_c\n"
"   addq.l  #8, %sp\n"
"   rts\n"
"   .popsection\n");
static s16 psg_pp[3] = { -32768, -32768, -32768 };   /* the pitch each tone was last set for */
static inline __attribute__((always_inline)) void psg_voice(u8 ch, Voice *v, u8 on, s8 att) {   /* SFX pulses on PSG tone 0, 1 · V1 on tone 2 */
  if (!on || !v->out || paused) { psg_vol(ch, 15); return; }
  { s16 p = p16(v);
    if (p != psg_pp[ch]) { u16 sub; s16 o = oct_of(p, &sub); u16 per = SND_PSGP[sub]; s16 sh = 4 + o;   /* held notes skip this */
      psg_pp[ch] = p; psg_tone(ch, sh >= 0 ? per >> sh : (u16)MIN(1023, (u32)per << -sh)); } }
  { s8 a = (att < 0 ? SND_PSGV[v->out] : SND_PSGT[v->out] + att); psg_vol(ch, a > 15 ? 15 : a); }
}
#ifdef SNDHASH
static void snd_vblank2(void);
#endif
void snd_vblank(void) {
#ifndef SNDHASH
  u8 busy, duck; Voice *nz;
#endif
  if (!song && !sfx_live[0] && !sfx_live[1] && !sfx_live[2]) return;
#ifdef SNDPROF
  sp_t = sp_line();
#endif
#ifdef SNDHASH
  { u16 t0 = sh_line(), d; snd_vblank2(); d = sh_line() - t0; if (d > 32768) d += d > 65528 ? 6 : 262; snd_lines += d; snd_hd[snd_nc & 63] = snd_h; snd_nc++; return; }
}
static void snd_vblank2(void) {
  u8 busy, duck; Voice *nz;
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
  { static u8 l_duck, l_pause; if (duck != l_duck || paused != l_pause) { l_duck = duck; l_pause = paused; mus[0].chg = mus[1].chg = mus[2].chg = mus[6].chg = mus[7].chg = 1; } }   /* (fm_step's skip) */
  SP(2)
  if (lfo_reg != hw_lfo) { ym(0, 0x22, lfo_reg); hw_lfo = lfo_reg; }
  fm_step(0, &mus[0], duck); fm_step(1, &mus[1], duck); fm_step(2, &mus[2], duck); fm_step(3, &mus[6], duck); fm_step(4, &mus[7], duck);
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
    if (ctl != nctl) { PSG_W(ctl); nctl = ctl; }   /* writing it restarts the noise generator */
    if (sf && idx != nper) { psg_tone(2, SND_NOISE[idx]); nper = idx; psg_pp[2] = -32768; } else if (!sf) nper = 0xFF;
    if (sf) { psg_vol(2, 15); psg_vol(3, SND_PSGV[nz->out]); }
    else { u8 a = SND_PSGT[nz->out] + NZ_ATT; psg_vol(3, a > 15 ? 15 : a); }
  } else psg_vol(3, 15);
  SP(5)
#ifdef SNDPROF
  if (sp_c < 1100) sp_c++; else if (++sp_n == 1024) { u8 j; SRAM_CTRL = 1; for (j = 0; j < 6; j++) { u16 a = (u16)(sp_acc[j] * 10 / 1024); SRAM[(330 + j * 2) * 2] = a >> 8; SRAM[(331 + j * 2) * 2] = a; } SRAM_CTRL = 0; }
#endif
}
