/* GHOST TRAIN (NEOGEO) — the main loop: read the pad, step the game, draw it, hand the frame to the V-blank. */
#include "gt.h"
#include "spr.h"
#include "gfx.h"
#include "snd.h"
void ng_init(void); void pal_load(u16 pal0, const u16 *w, u16 npal); void pal_load_l(u16 pal0, const u16 *w, u16 npal, u8 lift); void draw_play(void); void hud_draw(void); void hud_reset(void); void hud_off(void); void bank_set(u8 b); extern u8 vb_bank; void layers_off(void); void hud_draw_dbg(void); extern u8 pal_flash;
void new_game(u8 gm);
u16 fr_max, fr_last;
int main(void) {
  u8 th = 255, play = 0; u16 lag_seen = 0;
  ng_init(); bank_set(0);
#ifndef NOSND
  snd_init();
#endif
#ifdef SFXTEST
  { u8 i, k; for (i = 0; i < N_SFX; i++) { snd_sfx(i); for (k = 0; k < 40; k++) wait_vblank(); } for (;;) wait_vblank(); }
#endif
#ifdef SONGTEST
  snd_play(SONGTEST - 1);   /* (1 = the first song: SONG_TITLE is 0) */
  for (;;) wait_vblank();
#endif
  sav_init();
  svc_init();   /* the soft DIP and the books (svc.c) */
#if !defined(STAGETEST) && !defined(SCRTEST) && !defined(NOBOOT)
  { extern void boot_run(void); boot_run(); }   /* the BITBOX boot logo (src/boot.c) */
#endif
#if defined(STAGETEST) || defined(SCRTEST)
  new_game(GM_NORMAL);
#else
  attract();
#endif
#ifdef PROF
  { extern void prof_init(void); prof_init(); }
#endif
  for (;;) {
#ifdef PERF
    { u16 l0 = REG_LINE; u16 v0 = vb_spent;
#endif
    pad_read();
#if !defined(STAGETEST) && !defined(SCRTEST)
    svc_poll();
    if (svc_want_test()) {   /* the TEST button: the test mode, then the board starts again (svc.c), as an MVS does */
      extern void boot_run(void); extern void hud_reset(void);
      svc_test(); ng_init(); bank_set(0); th = 255; play = 0; hud_reset();
#ifndef NOBOOT
      boot_run();
#endif
      attract(); continue;
    }
    svc_gate();
#endif
    TM(1, game_step());
#if !defined(STAGETEST) && !defined(SCRTEST)
    svc_track();
#endif
    /* a front screen that missed a frame (a heavy moment of the mode select or the title) catches up its clock: one more
       step, its buttons already taken, so that its motions keep the browser's pace (a frame of drawing dropped) */
    if (!play && lag != lag_seen && !(S.mode >= M_INTRO && S.mode <= M_CONTINUE) && !(S.mode == M_GAMEOVER && !S.fin)) { pad_p = 0; game_step(); }
    lag_seen = lag;
#ifdef CALIB
    TM(4, { u16 n = 999; __asm__ volatile("1: dbra %0,1b" : "+d"(n)); });
#endif
    /* the ride (the stage's palettes, its layers, the HUD) or a front screen (their own palettes in the stage's place) */
    play = (S.mode >= M_INTRO && S.mode <= M_CONTINUE) || (S.mode == M_GAMEOVER && !S.fin);
    if (!play) { if (th != 254) { th = 254; pal_load_l(BG_PAL0, SC_FRONT_PAL, BG_NPAL, 0); layers_off(); hud_off(); } }
    else if (L && L->theme != th) { th = L->theme; pal_load(BG_PAL0, TH_ART[th].pal, BG_NPAL); }
    spr_begin(); pal_dim = 0; memset(hud_cov, 0, sizeof hud_cov);
    if (play) { TM(2, draw_play()); TM(0, hud_draw_dbg()); vb_bank = 0; } else { pal_flash = 0; bank_set(1); TM(3, scr_front()); bank_set(0); vb_bank = 1; }
#ifdef PERF
    { u16 l1 = REG_LINE, d = (u16)((l1 >= l0 ? l1 - l0 : l1 + 264 - l0) - (u16)(vb_spent - v0)); fr_last = d; if (d > fr_max) fr_max = d; } }
#endif
    TM(5, spr_end());
    pal_dim_work();
    TM(6, path_idle());
    wait_vblank();
  }
  return 0;
}
