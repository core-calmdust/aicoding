/* PETTANTAN! – Dango Collector (ぺったんたん！) for the Mega Drive / Genesis. © 2026 CALMDUST */
#include "game.h"
#if defined SNDHASH || defined SNDBENCH
#include "music.h"
#endif
#ifdef SNDBENCH
u16 bench_done, bench_sg;
#endif
#ifndef BENCH0
#define BENCH0 0
#endif
s16 isin(u16 a) { return (s16)(ISIN((u8)(a >> 2)) >> 6); }
u16 hbuf_n = 999;
u16 frame_vf;   /* vframe when this frame's work began (draw.c amb_room) */
#ifdef DROPTEST
u16 drop_c[3];   /* blanks lost, play frames, late frames */
#endif
int main(void) {
  vdp_init();
  __asm__ volatile("move.w #0x2000, %sr");
  snd_init();
  PAD1_CTRL = 0x40; PAD1_DATA = 0x40;
#ifdef SONGTEST
  snd_play(SONGTEST); for (;;) wait_vblank();
#endif
#if defined SNDHASH || defined SNDBENCH   /* every song with effects over it, HURRY! and a pause; then stage 5's song in HURRY!
     with the fan blowing (the heaviest the driver gets in play); then effects alone. tools/sndhash.js reads the hash after
     each call. SNDBENCH: the same with the driver called back to back, interrupts off, to time it */
  { u16 sg, f, k = 0;
#ifdef SNDBENCH
#ifdef PROF   /* with the H-int sampler (the V-int does not run the driver in PROF builds) */
    { extern u32 big_ram[]; memset(big_ram + 9048, 0, 2048); vdp_reg(10, 3); }
#else
    __asm__ volatile("move.w #0x2700, %sr");
#endif
#endif
    for (sg = BENCH0; sg <= N_SONGS + 1; sg++) {
#ifdef SNDBENCH
      { extern u16 bench_sg; bench_sg = sg + 1; }
#endif
      if (sg < N_SONGS) snd_play(sg); else if (sg == N_SONGS) { snd_play(MU_PALACE); snd_tempo(294); } else snd_stop();
      for (f = 0; f < 1800; f++) {
        if (sg == N_SONGS) { if (f % 24 == 7) snd_sfx(SFX_FAN); }
        else if (f % 41 == 7) snd_sfx(k++ % N_SFXS);
        if (sg < N_SONGS) {
          if (f == 900) snd_tempo(300);
          if (f == 1500) snd_tempo(256);
          if (f == 1200) snd_pause(1);
          if (f == 1260) snd_pause(0);
        }
#ifdef SNDBENCH
        { extern void snd_vblank(void); snd_vblank(); }
#else
        { extern void snd_vblank(void); wait_vblank(); snd_vblank(); }
#endif
      }
    }
#ifdef SNDBENCH
    { extern u16 bench_done; bench_done = 1; for (;;) { } }
#endif
    for (;;) { extern void snd_vblank(void); wait_vblank(); snd_vblank(); } }
#endif
#if !defined NOBOOT && !defined TESTPLAN && !defined STAGETEST && !defined STORYTEST && !defined BENCH   /* (test builds start at the title as before) */
  { extern void boot_run(void); boot_run(); }   /* the BITBOX logo and sound logo (boot.c) */
#endif
  game_init();
#ifdef STORYTEST
  { extern void scr_story_enter(void); S.mode = M_ENDING; S.t = 0; S.ec = 1; scr_story_enter(); snd_play(MU_PALACE); }
#endif
  for (;;) {
    pad_read();
#ifdef TESTPLAN
    { extern void test_input(void); test_input(); }
#endif
    {
#ifdef TESTPLAN
    u16 v0 = vframe;
#endif
#ifdef PROF
    { extern void snd_vblank(void); snd_vblank(); }
#endif
#ifdef PROFLATE
    { extern u16 hbuf_n; hbuf_n = 0; }
#endif
    frame_vf = vframe;
#ifdef DROPTEST   /* tools/drops.js: blanks lost (frames shown twice) over the play frames, counted from the first */
    { extern u16 drop_c[3]; static u16 lv; static u8 ini; u16 v = vframe;
      if (S.mode == M_PLAY) { if (!ini) { drop_c[0] = drop_c[1] = drop_c[2] = 0; ini = 1; } else if (lv) { drop_c[0] += v - lv - 1; drop_c[1]++; if (v - lv > 1) drop_c[2]++; } lv = v; } else lv = 0; }
#endif
    game_frame();
#ifdef PROFLATE
    { extern u16 hbuf_n; extern u32 big_ram[]; u16 k, n = hbuf_n; hbuf_n = 999; if (vframe != v0) for (k = 0; k < n; k++) { u32 a = (big_ram[8800 + k] - PROFLATE_BASE) >> PROFLATE_SH; if (a < 1024) ((u16 *)(big_ram + 9048))[a]++; } }
#endif
#ifdef TESTPLAN
    /* SRAM 90..95: frames of play that ran past their V-blank, frames counted, the lowest stack pointer */
    { static u16 it, late, n; u16 d = vframe - v0; extern u16 minsp;
      if ((S.mode == M_PLAY || S.mode == M_BPLAY)) it++;
#ifdef VBTEST
      { extern u8 tm_on; tm_on = it >= 30 && it < 630 && (S.mode == M_PLAY || S.mode == M_BPLAY); }
#endif
      if (it >= 30 && it < 630 && (S.mode == M_PLAY || S.mode == M_BPLAY)) { n++; if (d) late++;
#ifdef VBTEST
        { extern u32 vb_sum, tm_acc[16]; extern u16 tm_n; u16 v = VDP_HV >> 8; tm_n++; v = v >= 0xE0 ? v - 0xE0 : v + 38; vb_sum += v + (u32)d * 262; }   /* lines from the blank to the end of the frame's work */
#endif
      }
      SRAM_CTRL = 1; SRAM[90 * 2] = late >> 8; SRAM[91 * 2] = late; SRAM[92 * 2] = n >> 8; SRAM[93 * 2] = n; SRAM[94 * 2] = minsp >> 8; SRAM[95 * 2] = minsp;
#ifdef VBTEST
      { extern u16 vb_max, vb_over; SRAM[96 * 2] = vb_max >> 8; SRAM[97 * 2] = vb_max; SRAM[98 * 2] = vb_over >> 8; SRAM[99 * 2] = vb_over; { extern u32 vb_sum; u16 a = n ? vb_sum / n : 0; SRAM[100 * 2] = a >> 8; SRAM[101 * 2] = a; }
        { extern u32 tm_acc[16]; extern u16 tm_n; u8 j; for (j = 0; j < 16; j++) { u16 a = tm_n ? (u16)(tm_acc[j] * 10 / tm_n) : 0; SRAM[(102 + j * 2) * 2] = a >> 8; SRAM[(103 + j * 2) * 2] = a; } } }
#endif
#if defined(VBTEST) || defined(SATHASH)   /* SATHASH: the sprite hash alone (VBTEST's timing code takes the stack into the bss) */
#ifdef VBTEST
      SRAM[173 * 2] = 0x5A;
#else
      SRAM[173 * 2] = 0x5B;
#endif
      if (it == 629) { extern u32 sat_hash; u8 q; for (q = 0; q < 4; q++) SRAM[(174 + q) * 2] = (u8)(sat_hash >> (q * 8)); }   /* every sprite table of the run */
#endif
      /* SRAM 166..169: the game's state at the end, to check that a change to the speed changed nothing that happens */
      if (it == 629) { u32 h = S.score ^ ((u32)S.seed << 3) ^ (u32)S.P.x ^ ((u32)S.P.y << 7); u8 q; for (q = 0; q < 4; q++) SRAM[(166 + q) * 2] = (u8)(h >> (q * 8)); }
      SRAM_CTRL = 0;
#ifdef PROF
      if (it == 60) { extern u32 big_ram[]; memset(big_ram + 9048, 0, 2048); vdp_reg(10, 3); }
      if (it == 560) { extern u32 big_ram[]; u16 *h = (u16 *)(big_ram + 9048); u16 j; vdp_reg(10, 0xFF); SRAM_CTRL = 1;
#ifdef PROFTOP
        for (j = 0; j < 62; j++) { u16 k, b = 0, bc = 0; for (k = 0; k < 1024; k++) if (h[k] > bc) { bc = h[k]; b = k; } h[b] = 0;
          SRAM[(260 + j * 4) * 2] = b >> 8; SRAM[(261 + j * 4) * 2] = b; SRAM[(262 + j * 4) * 2] = bc >> 8; SRAM[(263 + j * 4) * 2] = bc; }
#else
#ifdef PROFLATE
        for (j = 0; j < 250; j++) { u16 c = h[j] >> 2; SRAM[(260 + j) * 2] = c > 255 ? 255 : c; }
#else
        for (j = 0; j < 250; j++) { u16 c = (h[j * 4] + h[j * 4 + 1] + h[j * 4 + 2] + h[j * 4 + 3] + 7) >> 4; SRAM[(260 + j) * 2] = c > 255 ? 255 : c; }
#endif
#endif
        SRAM_CTRL = 0; }
#endif
    }
#endif
    }
    { extern void sway_mark(void); sway_mark(); }
    wait_vblank();
  }
  return 0;
}
#ifdef TESTPLAN
#include TESTPLAN
#endif
