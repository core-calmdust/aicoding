/* PETTANTAN! (NEOGEO) — the sound driver, on the Z80: the Mega Drive version's driver (megadrive/mochi/src/snd.c: the
   browser worklet's sequencer and envelopes) ticking at 60 Hz on the YM2610's timer A, playing the parts on:
     FM 1-4   lead (P1) · accompaniment (P2) · bass (triangle) · counter-voice (V2), with the Mega Drive's FM voices and
              their timed changes (each note keys the chip's own envelopes)
     ADPCM-B  the VRC6 saw: a looped band-limited saw, pitched by delta-N, its level following the volume envelopes
     ADPCM-A  the drum kit on channels 0 / 1 in turn, the hats and cymbals on 2 / 3
     SSG A-C  the second voice under the melody · the broken-chord figure · the VRC6 pulse-1 echo; an effect takes A, B
              (pulses) or C (noise) while it sounds
   Commands from the 68000 (one byte each, through the latch: z80/crt0.s queues them):
     0x03 silence · 0x10+n play song n · 0x20 stop · 0x21 / 0x22 pause on / off · 0x23 / 0x24 HURRY on / off ·
     0x40+n effect n · anything else (0x01, 0x7F from a BIOS) is ignored
   Data: build/zdata.c (tools/ngmusic.js). */
#include "zdata.h"

__sfr __at 0x04 YM_A0;
__sfr __at 0x05 YM_D0;
__sfr __at 0x06 YM_A1;
__sfr __at 0x07 YM_D1;
__sfr __at 0x0C REPLY;

volatile __at(0xF800) u8 cmdq[256];
volatile __at(0xF900) u8 cmd_w;

/* the address each write chose, for the timer IRQ (crt0.s) to put back: it is set before the address goes out */
volatile u8 y_port = 0x04, y_addr, tick_pend;
static void ya(u8 r, u8 v) { while (YM_A0 & 0x80) { } y_port = 0x04; y_addr = r; YM_A0 = r; YM_D0 = v; }
static void yb(u8 r, u8 v) { while (YM_A0 & 0x80) { } y_port = 0x06; y_addr = r; YM_A1 = r; YM_D1 = v; }

enum { K_P, K_V, K_S, K_T, K_N, K_D };
typedef struct {
  const SndInst *in; u8 kind, on, rel, gate, vol, iv, ia, ip, vibd, vibs, vibp, out;
  s8 arp; s16 pitch, pacc;
  const u8 *base; u16 pos, wait, delay; u8 sinst, svol, sgate, svd, svs, live, svo, vo;
  u8 kon, keyed, hw_patch, hw_tl; u16 hw_freq;
  u8 sslide, slide; s16 sl;   /* portamento: the stream's speed ($89), this note's, and how far (1/16 semitones) the pitch still is from the note */
} Voice;
#define N_MUS 10
static Voice mus[N_MUS], sfx[3];
static const u8 MKIND[N_MUS] = { K_P, K_P, K_T, K_N, K_D, K_V, K_V, K_S, K_V, K_V };
static const SndSong *song; static u16 tick; static u8 hurry, h_on, h_f, h_n, playing, paused, sfx_pri[3], sfx_live[3];
/* the arrangement's motion, per FM channel (lead, accompaniment, bass, V2): see au_set */
typedef struct {
  s8 base, tg, fbd, ard, drd;
  u8 rt, rc, pan, sens, ssg, vd, vc, dirty;
  s8 hw_md, hw_ard, hw_drd; u8 hw_fb, hw_b4, hw_ssg;
} Auto;
static u8 sb_on, sb_lp, sb_lv; static u16 sb_dn;   /* the saw on ADPCM-B: playing, which loop, level, delta-N */
static Auto au[4]; static u16 au_pos; static u8 lfo_reg, hw_lfo;

/* ---- the chip ---- */
/* FM channel c (0..3) -> YM2610 channels 1, 2 (port A) and 4, 5 (port B): register offset 1 / 2 */
static void fmw(u8 c, u8 reg, u8 v) { reg += 1 + (c & 1); if (c & 2) yb(reg, v); else ya(reg, v); }
static const u8 KEYC[4] = { 1, 2, 5, 6 };
static const u8 OPOFS[4] = { 0, 8, 4, 12 };
/* lead, bass in the middle, the accompaniment left, the counter-voice right (the Mega Drive's places) */
static const u8 PAN[4] = { 0xC0, 0x80, 0xC0, 0x40 };
static void fm_key(u8 c, u8 on) { ya(0x28, (on ? 0xF0 : 0) | KEYC[c]); }
static void fm_patch(u8 c, u8 pi) {
  const FmPatch *p = &SND_PATCH[pi]; u8 o;
  for (o = 0; o < 4; o++) {
    const u8 *r = p->op[o]; u8 of = OPOFS[o];
    fmw(c, 0x30 + of, r[0]); fmw(c, 0x40 + of, (p->car >> o) & 1 ? 127 : r[1]);
    fmw(c, 0x50 + of, r[2]); fmw(c, 0x60 + of, r[3]); fmw(c, 0x70 + of, r[4]); fmw(c, 0x80 + of, r[5]);
    fmw(c, 0x90 + of, 0);
  }
  fmw(c, 0xB0, p->algfb);
  { u8 b4 = (p->lfo & 0xC0) ? p->lfo : PAN[c] | p->lfo; Auto *a = &au[c]; fmw(c, 0xB4, b4);
    a->hw_md = a->hw_ard = a->hw_drd = 0; a->dirty = 1; a->hw_fb = p->algfb; a->hw_b4 = b4; a->hw_ssg = 0; }
}
static void fm_tl(u8 c, u8 pi, u8 add) {
  const FmPatch *p = &SND_PATCH[pi]; u8 o;
  for (o = 0; o < 4; o++) if ((p->car >> o) & 1) { u16 t = p->op[o][1] + add; fmw(c, 0x40 + OPOFS[o], t > 127 ? 127 : (u8)t); }
}
/* SSG: write only changes */
static u8 ssg_lv[3], ssg_mix; static u16 ssg_tp[3];
static void ssg_vol(u8 c, u8 l) { if (ssg_lv[c] != l) { ssg_lv[c] = l; ya(8 + c, l); } }
static void ssg_tone(u8 c, u16 tp) { if (tp > 4095) tp = 4095; if (!tp) tp = 1; if (ssg_tp[c] != tp) { ssg_tp[c] = tp; ya(c * 2, tp & 255); ya(c * 2 + 1, tp >> 8); } }
static void ssg_mixer(u8 m) { if (ssg_mix != m) { ssg_mix = m; ya(7, m); } }
/* ADPCM-A: channel ch plays sample s at level lv (0..31) */
static u8 aa_cur[6];
static void aa_play(u8 ch, u8 s, u8 lv) {
  const u8 *a = SND_AA[s];
  yb(0x00, 0x80 | (1 << ch));
  if (aa_cur[ch] != s) { aa_cur[ch] = s; yb(0x10 + ch, a[0]); yb(0x18 + ch, a[1]); yb(0x20 + ch, a[2]); yb(0x28 + ch, a[3]); }
  yb(0x08 + ch, 0xC0 | lv);
  yb(0x00, 1 << ch);
}
static void aa_stop(u8 ch) { yb(0x00, 0x80 | (1 << ch)); }

/* pitch (1/16 semitones) -> octave from note 60 (floored) and the step 0..191 inside it: by tables of the semitone
   (a division loop here was a large part of the tick) */
static u8 oct_sub;
static s8 oct_of(s16 p) {
  u16 q; u8 n;
  p += 1536 - 960;                       /* 8 octaves up: never negative for the pitches the songs use */
  if (p < 0) p = 0; else if (p > 4095) p = 4095;
  q = (u16)p; n = (u8)(q >> 4);
  oct_sub = (u8)(SEM16[n] | (q & 15));
  return (s8)(OCT12[n] - 8);
}
static const u8 out_tab[16][16] = { {0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0}, {0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1}, {0,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2}, {0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3}, {0,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4}, {0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5}, {0,1,1,2,2,2,3,3,4,4,4,5,5,6,6,6}, {0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,7}, {0,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8}, {0,1,2,2,3,3,4,5,5,6,6,7,8,8,9,9}, {0,1,2,2,3,4,4,5,6,6,7,8,8,9,10,10}, {0,1,2,3,3,4,5,6,6,7,8,9,9,10,11,11}, {0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12}, {0,1,2,3,4,5,6,7,7,8,9,10,11,12,13,13}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,14}, {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15} };

/* ---- the worklet's voice logic (as the Mega Drive's) ---- */
static u8 drum_go, drum_n, drum_ch, nz_go, nz_s, nz_lv, nz_ch, nz_live;
static void voff(Voice *v) { v->on = 0; v->out = 0; }
static void release(Voice *v) { if (v->in && v->in->rel != 255) { v->rel = 1; v->iv = v->in->rel; } else voff(v); }
static void trigger(Voice *v, u8 note) {
  u8 was = v->on && v->out;
  v->in = &SND_INST[v->sinst]; v->vo = v->svo; v->gate = v->sgate; v->vol = v->svol; v->vibd = v->svd; v->vibs = v->svs;
  v->rel = 0; v->iv = v->ia = v->ip = 0; v->pacc = 0; v->on = 1;
  if (v->kind == K_D) { if (note < N_DRUMS) { drum_n = note; drum_go = 1; } return; }
  if (v->kind == K_N && v == &mus[3]) { u8 s = SND_NZS[v->sinst]; if (s != 255) { nz_s = s; nz_lv = SND_ALV[v->vol & 15]; nz_go = 1; } }
  /* portamento (the worklet's slide): from where the sounding note's pitch is, toward the new one at slide/16 semitone a frame */
  if (v->sslide && was) { s16 d = v->sl + ((s16)v->pitch - (s16)note) * 16; v->sl = d > 1536 ? 1536 : d < -1536 ? -1536 : d; v->slide = v->sslide; }
  else { v->sl = 0; v->slide = 0; }
  v->pitch = note; v->kon = 1;
}
/* frame and stream (below) run for every voice every tick: by hand, with IX on the voice (SDCC's code for them took
   most of the tick and the driver fell behind the 60 Hz timer: the tempo slowed and wobbled, こあ 2026-12-12). The
   offsets are Voice's (checked by VOICE_OFS below); they call back into C through sv / snote. */
Voice *sv; u8 snote;
void rel_g(void) { release(sv); }
void trig_g(void) { trigger(sv, snote); }
static void frame(Voice *v) __naked {
  (void)v;
  __asm
    push ix
    push iy
    push hl
    pop ix
    ld a, 2 (ix)
    cp a, #5
    jp z, fr_ret
    ld a, 3 (ix)
    or a, a
    jr nz, fr_on
    ld 13 (ix), a
    jp fr_ret
fr_on:
    ld a, 5 (ix)
    or a, a
    jr z, fr_ng
    dec a
    ld 5 (ix), a
    jr nz, fr_ng
    ld (_sv), ix
    call _rel_g
    ld a, 3 (ix)
    or a, a
    jp z, fr_ret
fr_ng:
    ld l, 0 (ix)
    ld h, 1 (ix)
    push hl
    pop iy
    ld c, #15
    ld l, 0 (iy)
    ld h, 1 (iy)
    ld a, l
    and a, h
    inc a
    jr z, fr_nov
    ld de, #_SND_SEQ
    add hl, de
    ld b, (hl)
    inc hl
    ld a, 7 (ix)
    cp a, b
    jr c, fr_k1
    ld a, b
    dec a
fr_k1:
    ld e, a
    ld d, #0
    add hl, de
    ld c, (hl)
    ld e, b
    add hl, de
    ld a, 4 (ix)
    or a, a
    jr z, fr_nr
    add hl, de
fr_nr:
    ld a, (hl)
    ld e, 7 (ix)
    ld 7 (ix), a
    ld d, a
    ld a, 4 (ix)
    or a, a
    jr z, fr_nov
    ld a, d
    cp a, e
    jr nz, fr_nov
    ld a, c
    or a, a
    jr nz, fr_nov
    xor a, a
    ld 3 (ix), a
    ld 13 (ix), a
    jp fr_ret
fr_nov:
    ld a, c
    and a, #15
    rlca
    rlca
    rlca
    rlca
    ld e, a
    ld a, 6 (ix)
    and a, #15
    or a, e
    ld e, a
    ld d, #0
    ld hl, #_out_tab
    add hl, de
    ld a, (hl)
    ld 13 (ix), a
    ld l, 2 (iy)
    ld h, 3 (iy)
    ld a, l
    and a, h
    inc a
    jr nz, fr_arp
    ld 14 (ix), #0
    jr fr_pit
fr_arp:
    ld de, #_SND_SEQ
    add hl, de
    ld b, (hl)
    inc hl
    ld a, 8 (ix)
    cp a, b
    jr c, fr_k2
    ld a, b
    dec a
fr_k2:
    ld e, a
    ld d, #0
    add hl, de
    ld a, (hl)
    ld 14 (ix), a
    ld e, b
    add hl, de
    ld a, (hl)
    ld 8 (ix), a
fr_pit:
    ld l, 4 (iy)
    ld h, 5 (iy)
    ld a, l
    and a, h
    inc a
    jr z, fr_vib
    ld de, #_SND_SEQ
    add hl, de
    ld b, (hl)
    inc hl
    ld a, 9 (ix)
    cp a, b
    jr nc, fr_vib
    ld e, a
    ld d, #0
    add hl, de
    ld a, (hl)
    ld e, a
    rla
    sbc a, a
    ld d, a
    push hl
    ld l, 17 (ix)
    ld h, 18 (ix)
    add hl, de
    ld 17 (ix), l
    ld 18 (ix), h
    pop hl
    ld e, b
    ld d, #0
    add hl, de
    ld a, (hl)
    ld 9 (ix), a
fr_vib:
    ld a, 10 (ix)
    or a, a
    jr z, fr_ret
    ld a, 11 (ix)
    add a, a
    add a, a
    add a, 12 (ix)
    ld 12 (ix), a
fr_ret:
    pop iy
    pop ix
    ret
  __endasm;
}
static s16 p16(Voice *v) {
  s16 p = (v->pitch + v->arp) * 16 + v->pacc + v->sl;
  if (v->vibd) p += SND_VIB[v->vibd > 3 ? 2 : v->vibd - 1][v->vibp];
  return p;
}
static u8 stream(Voice *v) __naked {
  (void)v;
  __asm
    push ix
    push iy
    push hl
    pop ix
    ld c, 19 (ix)
    ld b, 20 (ix)
    ld a, c
    or a, b
    jp z, st_r0
    ld a, 32 (ix)
    or a, a
    jp z, st_r0
    ld l, 23 (ix)
    ld h, 24 (ix)
    ld a, l
    or a, h
    jp z, st_go
    dec hl
    ld 23 (ix), l
    ld 24 (ix), h
    ld a, l
    or a, h
    jp z, st_go
st_r1:
    ld a, #1
    pop iy
    pop ix
    ret
st_r0:
    xor a, a
    pop iy
    pop ix
    ret
st_go:
    ld l, 21 (ix)
    ld h, 22 (ix)
    add hl, bc
st_lp:
    ld a, (hl)
    inc hl
    cp a, #0x80
    jp nc, st_cmd
    ld (_snote), a
    call st_save
    ld (_sv), ix
    call _trig_g
    ld a, 25 (ix)
    ld 23 (ix), a
    ld a, 26 (ix)
    ld 24 (ix), a
    jp st_r1
st_cmd:
    sub a, #0x80
    jp nz, st_c1
    ld a, (hl)
    inc hl
    ld 27 (ix), a
    jp st_lp
st_c1:
    dec a
    jp nz, st_c2
    ld a, (hl)
    inc hl
    ld 28 (ix), a
    jp st_lp
st_c2:
    dec a
    jp nz, st_c3
    ld a, (hl)
    inc hl
    ld 30 (ix), a
    ld a, (hl)
    inc hl
    ld 31 (ix), a
    jp st_lp
st_c3:
    dec a
    jp nz, st_c4
    ld a, (hl)
    inc hl
    ld 29 (ix), a
    jp st_lp
st_c4:
    dec a
    jp nz, st_c5
    ld a, (hl)
    inc hl
    ld 25 (ix), a
    ld a, (hl)
    inc hl
    ld 26 (ix), a
    jp st_lp
st_c5:
    dec a
    jp nz, st_c6
    ld a, (hl)
    inc hl
    ld 23 (ix), a
    ld e, a
    ld a, (hl)
    inc hl
    ld 24 (ix), a
    or a, e
    jp z, st_lp
    call st_save
    jp st_r1
st_c6:
    dec a
    jp nz, st_c8
    ld 32 (ix), #0
    call st_save
    jp st_r0
st_c8:
    sub a, #2
    jp nz, st_c9
    ld a, (hl)
    inc hl
    ld 33 (ix), a
    jp st_lp
st_c9:
    dec a
    jp nz, st_jmp
    ld a, (hl)
    inc hl
    ld 41 (ix), a
    jp st_lp
st_jmp:
    ld e, (hl)
    inc hl
    ld d, (hl)
    ld l, c
    ld h, b
    add hl, de
    jp st_lp
st_save:
    or a, a
    sbc hl, bc
    ld 21 (ix), l
    ld 22 (ix), h
    ret
  __endasm;
}
/* the offsets frame and stream use */
typedef char VOICE_OFS[(__builtin_offsetof(Voice, out) == 13 && __builtin_offsetof(Voice, pacc) == 17 && __builtin_offsetof(Voice, base) == 19
  && __builtin_offsetof(Voice, pos) == 21 && __builtin_offsetof(Voice, wait) == 23 && __builtin_offsetof(Voice, delay) == 25
  && __builtin_offsetof(Voice, sinst) == 27 && __builtin_offsetof(Voice, live) == 32 && __builtin_offsetof(Voice, svo) == 33
  && __builtin_offsetof(Voice, svd) == 30 && __builtin_offsetof(Voice, sgate) == 29 && __builtin_offsetof(Voice, vibp) == 12
  && __builtin_offsetof(Voice, sslide) == 41) ? 1 : -1];
static void au_set(u8 cmd, u8 val) {
  Auto *a; u8 ch = cmd >> 4;
  if (ch == 7) { lfo_reg = val; return; }
  if (ch > 3) return;   /* (the saw's: on the Mega Drive's fifth FM channel, here the ADPCM-B) */
  a = &au[ch]; a->dirty = 1;
  switch (cmd & 15) {
    case 0: a->base = a->tg = (s8)val; break;
    case 1: a->rt = val ? val : 1; a->rc = 0; break;
    case 2: a->tg = (s8)val; a->rc = 0; break;
    case 3: a->fbd = (s8)val; break;
    case 4: a->pan = val; break;
    case 5: a->sens = val; break;
    case 6: a->ssg = val; break;
    case 7: a->vd = val; break;
    case 8: a->ard = (s8)val; break;
    case 9: a->drd = (s8)val; break;
  }
}
static void au_reset(void) {
  u8 c; for (c = 0; c < 4; c++) { Auto *a = &au[c]; a->base = a->tg = a->fbd = a->ard = a->drd = 0; a->rt = 1; a->rc = 0; a->dirty = 1; a->pan = 0; a->sens = 255; a->ssg = 0; a->vd = a->vc = 0; }
  lfo_reg = 0x09; au_pos = 0;
}
static void au_tick(void) {
  const u8 *a = (const u8 *)song->au;
  if (!song->au) return;
  a += au_pos << 2;
  while (((a[0] << 8) | a[1]) == tick) { au_set(a[2], a[3]); a += 4; au_pos++; }
}
static void reset_voice(Voice *v) {
  u8 k = v->kind, p = v->hw_patch, ky = v->keyed, tl = v->hw_tl; u16 f = v->hw_freq; u8 *b = (u8 *)v, n = sizeof *v;
  while (n--) *b++ = 0;
  v->kind = k; v->hw_patch = p; v->keyed = ky; v->hw_freq = f; v->hw_tl = tl;
}
static void silence_all(void) {
  u8 c; for (c = 0; c < N_MUS; c++) voff(&mus[c]);
  drum_go = nz_go = 0; yb(0x00, 0xBF); nz_live = 0; ya(0x10, 0x01); ya(0x10, 0x00); ya(0x1B, 0); sb_on = 0;
}
static void step_music(void) {
  u8 c;
  if (tick >= song->len) {
    if (song->loop < 0) { playing = 0; silence_all(); return; }
    tick = song->loop; au_pos = song->au_lp;
  }
  au_tick();
  for (c = 0; c < N_MUS; c++) stream(&mus[c]);
  for (c = 0; c < N_MUS; c++) frame(&mus[c]);
  for (c = 0; c < N_MUS; c++) { Voice *v = &mus[c]; s16 d = v->slide;   /* the portamentos' step */
    if (!v->sl) continue; if (v->sl > 0) v->sl = v->sl > d ? v->sl - d : 0; else v->sl = v->sl < -d ? v->sl + d : 0; }
  tick++;
}
static u8 step_sfx(void) {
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

/* ---- the commands ---- */
static u8 bank_n;
static void bank(void) { __asm__("ld a, (_bank_n)\n ld b, a\n ld c, #0x0B\n in a, (c)"); }
static void play(u8 n) {
  u8 c; const SndSong *s = &SND_SONG[n];
  silence_all();
  bank_n = s->bank; bank();
  song = s; tick = 0; hurry = h_on = 0; paused = 0; playing = 1;
  for (c = 0; c < N_MUS; c++) { Voice *v = &mus[c]; reset_voice(v); v->base = s->ch[c] == 0xFFFF ? 0 : (const u8 *)s->data; v->pos = s->ch[c]; v->live = v->base != 0;
#ifdef SOLO
    if (c != SOLO) v->live = 0;
#endif
  }
  au_reset();
}
static void stop(void) { playing = 0; silence_all(); }
static void sfx_go(u8 id) {
  const SndSfx *s = &SND_SFX[id]; u8 i;
  for (i = 0; i < 3; i++) {
    Voice *v = &sfx[i];
    if (s->ch[i] == 0xFFFF) continue;
    if (sfx_live[i] && s->pri < sfx_pri[i]) continue;
    reset_voice(v); v->base = s->data + s->ch[i]; v->live = 1; sfx_live[i] = 1; sfx_pri[i] = s->pri;
  }
}

/* ---- once a tick ---- */
/* the mix (tools/ngmusic.js MIX): SND_TRIM per FM channel, the SSG parts' attenuation in 1.5 dB steps (V1_ATT, H_ATT,
   S_ATT, FX_ATT), the drums' ADPCM-A level DRUM_LV */
static u8 fm_on[4], fm_pi[4], fm_tlv[4]; static u16 fm_fr[4]; static s16 fm_lp[4];
static void fm_calc(u8 ch, Voice *v, u8 duck) {
  u8 pi; s16 p, t;
  if (!v->on || v->rel || paused || !v->in) { fm_on[ch] = 0; return; }
  fm_on[ch] = 1;
  if (v->kon && au[ch].vd) { Auto *a = &au[ch]; a->vc = a->vd; a->dirty = 1; }
  pi = v->vo != 255 ? v->vo : (u8)SND_IPATCH[v->sinst][0];
  p = p16(v);
  if (p != fm_lp[ch]) { s8 o = oct_of(p); s8 bl = 4 + o; u16 fn = SND_FNUM[oct_sub];
    fm_lp[ch] = p; while (bl < 0) { fn >>= 1; bl++; } if (bl > 7) bl = 7; fm_fr[ch] = ((u16)bl << 11) | (fn & 0x7FF); }
  t = SND_TLV[v->vol] + (v->vo != 255 ? SND_VLV[pi] : SND_IPATCH[v->sinst][1]) + duck + SND_TRIM[ch];
  fm_pi[ch] = pi; fm_tlv[ch] = t < 0 ? 0 : t > 127 ? 127 : (u8)t;
}
static void fm_out(u8 ch, Voice *v) {
  u8 pi, tl; u16 fr;
  if (!fm_on[ch]) { if (v->keyed) { fm_key(ch, 0); v->keyed = 0; } v->kon = 0; return; }
  pi = fm_pi[ch]; tl = fm_tlv[ch]; fr = fm_fr[ch];
  if (pi != v->hw_patch) { if (v->keyed) { fm_key(ch, 0); v->keyed = 0; } fm_patch(ch, pi); v->hw_patch = pi; v->hw_tl = 0xFF; }
  if (fr != v->hw_freq) { fmw(ch, 0xA4, fr >> 8); fmw(ch, 0xA0, fr & 0xFF); v->hw_freq = fr; }
  if (tl != v->hw_tl) { fm_tl(ch, pi, tl); v->hw_tl = tl; }
  if (au[ch].dirty) { Auto *a = &au[ch]; const FmPatch *p = &SND_PATCH[pi]; s8 md = a->base; u8 o, x;
    a->dirty = 0;
    if (md != a->hw_md) { a->hw_md = md;
      for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) { s16 t = p->op[o][1] + md; fmw(ch, 0x40 + OPOFS[o], t < 0 ? 0 : t > 127 ? 127 : (u8)t); } }
    if (a->ard != a->hw_ard || a->drd != a->hw_drd) { a->hw_ard = a->ard; a->hw_drd = a->drd;
      for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) { const u8 *r = p->op[o]; s8 ar = (r[2] & 31) + a->ard, dr = (r[3] & 31) + a->drd;
        fmw(ch, 0x50 + OPOFS[o], (r[2] & 0xC0) | (ar < 1 ? 1 : ar > 31 ? 31 : ar)); fmw(ch, 0x60 + OPOFS[o], (r[3] & 0x80) | (dr < 0 ? 0 : dr > 31 ? 31 : dr)); } }
    { s8 f = (s8)(p->algfb >> 3) + a->fbd; x = (p->algfb & 7) | ((f < 0 ? 0 : f > 7 ? 7 : f) << 3); }
    if (x != a->hw_fb) { fmw(ch, 0xB0, x); a->hw_fb = x; }
    { u8 s = a->sens != 255 ? a->sens : p->lfo & 0x37; if (a->vc) s &= 0x30;
      x = (a->pan ? a->pan : (p->lfo & 0xC0) ? p->lfo & 0xC0 : PAN[ch]) | s; }
    if (x != a->hw_b4) { fmw(ch, 0xB4, x); a->hw_b4 = x; }
    if (a->ssg != a->hw_ssg) { a->hw_ssg = a->ssg; for (o = 0; o < 4; o++) if (!((p->car >> o) & 1)) fmw(ch, 0x90 + OPOFS[o], a->ssg); } }
  if (v->kon || !v->keyed) { if (v->keyed) fm_key(ch, 0); fm_key(ch, 1); v->keyed = 1; v->kon = 0; }
}
/* the saw on ADPCM-B: one of three loops (256 / 128 / 64 samples a cycle), the longest the chip can still play fast enough */
static u16 dn_at(u16 d, s8 sh) {   /* d × 2^sh, 65535 if it does not fit */
  if (sh < 0) return d >> -sh;
  while (sh--) { if (d >= 32768u) return 65535u; d <<= 1; }
  return d;
}
static void saw_out(Voice *v, u8 duck) {
  u8 lv, sub; s8 o; u16 dn;
  if (!v->on || !v->out || paused) { if (sb_on) { ya(0x1B, 0); ya(0x10, 0x01); sb_on = 0; sb_lv = 0; } v->kon = 0; return; }
  o = oct_of(p16(v)); sub = oct_sub;
  if (v->kon || !sb_on) {   /* the loop for this note: the longest cycle that still plays below 47.5 kHz */
    for (sb_lp = 0; sb_lp < 2; sb_lp++) if (dn_at(SND_DN[sub], o + 2 - sb_lp) < 56000u) break;
  }
  dn = dn_at(SND_DN[sub], o + 2 - sb_lp);
  lv = SND_BLV[v->out]; if (duck) lv -= lv >> 2;
  if (v->kon || !sb_on) { const u8 *a = SND_AB[sb_lp];
    ya(0x1B, 0); ya(0x10, 0x01); ya(0x12, a[0]); ya(0x13, a[1]); ya(0x14, a[2]); ya(0x15, a[3]); ya(0x19, dn & 255); ya(0x1A, dn >> 8); ya(0x1B, lv); ya(0x10, 0x90);
    sb_on = 1; sb_lv = lv; sb_dn = dn; v->kon = 0; return; }
  if (dn != sb_dn) { ya(0x19, dn & 255); ya(0x1A, dn >> 8); sb_dn = dn; }
  if (lv != sb_lv) { ya(0x1B, lv); sb_lv = lv; }
}
static s16 ssg_pp[3];
static void ssg_voice(u8 ch, Voice *v, u8 att) {
  if (!v->out || paused) { ssg_vol(ch, 0); return; }
  { s16 p = p16(v);
    if (p != ssg_pp[ch]) { s8 o = oct_of(p); u16 tp = SND_SSGP[oct_sub]; s8 sh = 4 + o;
      ssg_pp[ch] = p; if (sh >= 0) tp >>= sh; else { while (sh++ < 0) tp = tp >= 2048 ? 4095 : tp << 1; } ssg_tone(ch, tp); } }
  ssg_vol(ch, SND_SSGV[att][v->out]);
}
static void tick_all(void) {
  u8 busy, duck;
  if (playing && !paused) {
    if (!h_on) { step_music(); if (hurry && song->t16 > 1 && tick % song->t16 == 0) { h_on = 1; h_f = 0; h_n = 0; } }
    else { u8 t = song->t16, want = (u8)((u16)(++h_f) * t / (t - 1));
      while (h_n < want && playing) { step_music(); h_n++; }
      if (h_f == t - 1) h_f = h_n = 0; }
  }
  busy = step_sfx();
  duck = busy ? 2 : 0;
  if (playing && !paused) { u8 c; for (c = 0; c < 4; c++) { Auto *a = &au[c];
    if (a->base != a->tg && ++a->rc >= a->rt) { a->rc = 0; a->base += a->base < a->tg ? 1 : -1; a->dirty = 1; }
    if (a->vc && !--a->vc) a->dirty = 1; } }
  fm_calc(0, &mus[0], duck); fm_calc(1, &mus[1], duck); fm_calc(2, &mus[2], duck); fm_calc(3, &mus[6], duck);
  if (lfo_reg != hw_lfo) { ya(0x22, lfo_reg); hw_lfo = lfo_reg; }
  fm_out(0, &mus[0]); fm_out(1, &mus[1]); fm_out(2, &mus[2]); fm_out(3, &mus[6]);
  saw_out(&mus[7], duck);
  /* the drums and hats */
  if (drum_go) { drum_go = 0; if (!paused) { drum_ch ^= 1; aa_play(drum_ch, drum_n, DRUM_LV); } }
  if (nz_go) { nz_go = 0; if (!paused) { nz_ch = nz_ch == 2 ? 3 : 2; aa_play(nz_ch, nz_s, nz_lv); nz_live = 1; } }
  else if (nz_live && !mus[3].on) { aa_stop(nz_ch); nz_live = 0; }   /* a gate shorter than the sample cuts it, as on the Famicom */
  /* SSG: A, B the music's own parts unless an effect sounds there; C the echo, or the effects' noise */
  ssg_voice(0, sfx_live[0] ? &sfx[0] : &mus[8], sfx_live[0] ? FX_ATT : H_ATT);
  ssg_voice(1, sfx_live[1] ? &sfx[1] : &mus[9], sfx_live[1] ? FX_ATT : S_ATT);
  if (sfx_live[2] && sfx[2].out) {
    s16 q = sfx[2].pitch + sfx[2].arp; u8 idx = q < 0 ? 0 : q > 15 ? 15 : (u8)q;
    ssg_mixer(0x1C); ya(6, SND_SNZ[idx]); ssg_vol(2, SND_SSGV[FX_ATT][sfx[2].out]);
  } else { ssg_mixer(0x38); ssg_voice(2, &mus[5], V1_ATT); }
}

/* ---- the 68000's commands ---- */
static u8 cmd_r;
static void command(u8 b) {
  if (b == 0x03) { stop(); sfx_live[0] = sfx_live[1] = sfx_live[2] = 0; }
  else if (b >= 0x10 && b < 0x10 + N_SONGS) play(b - 0x10);
  else if (b == 0x20) stop();
  else if (b == 0x21) { paused = 1; yb(0x00, 0xBF); nz_live = 0; }
  else if (b == 0x22) paused = 0;
  else if (b == 0x23) hurry = 1;
  else if (b == 0x24) hurry = h_on = 0;
  else if (b >= 0x40 && b < 0x40 + N_SFXS) sfx_go(b - 0x40);
}
#ifdef SNDPROF
volatile unsigned prof_ticks, prof_idle;   /* (tests: build.sh SNDPROF=1) ticks, and idle passes of the main loop */
#endif
void main(void) {
  u8 c;
  /* the chip: all quiet, timer A at 60 Hz (926 FM samples of 8 MHz / 144: 16.668 ms) */
  for (c = 0; c < 4; c++) { u8 o; fm_key(c, 0); for (o = 0; o < 4; o++) { fmw(c, 0x40 + OPOFS[o], 127); fmw(c, 0x80 + OPOFS[o], 0xFF); } }
  for (c = 0; c < 14; c++) ya(c, 0);
  ssg_mix = 0xFF; ssg_mixer(0x38);
  yb(0x00, 0xBF); yb(0x01, 0x3F); ya(0x10, 0x01); ya(0x10, 0x00); ya(0x11, 0xC0); ya(0x1C, 0x00);
  for (c = 0; c < 6; c++) aa_cur[c] = 0xFF;
  for (c = 0; c < N_MUS; c++) { mus[c].kind = MKIND[c]; mus[c].hw_patch = 0xFF; }
  sfx[0].kind = sfx[1].kind = K_P; sfx[2].kind = K_N;
  for (c = 0; c < 4; c++) fm_lp[c] = -32768;
  for (c = 0; c < 3; c++) ssg_pp[c] = -32768;
  hw_lfo = 0; lfo_reg = 0x09; au_reset();
  ya(0x24, (1024 - 926) >> 2); ya(0x25, (1024 - 926) & 3); ya(0x27, 0x15);
  tick_pend = 0;
  cmd_r = cmd_w;
  __asm__("out (0x08), a");   /* the NMI on */
  __asm__("ei");               /* the timer IRQ on */
  REPLY = 0x80;
  for (;;) {
    while (cmd_r != cmd_w) command(cmdq[cmd_r++]);
    if (tick_pend) {   /* a tick (or more, after a long one: none is lost) */
      __asm__("di"); tick_pend--; __asm__("ei");
#ifdef SNDPROF
      ya(0x0E, 30);
#endif
      tick_all();
#ifdef SNDPROF
      prof_ticks++; ya(0x0E, 9);   /* (the start and end of the tick, for the test core's write log) */
#endif
    }
#ifdef SNDPROF
    else prof_idle++;
#endif
  }
}
