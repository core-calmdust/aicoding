/* GHOST TRAIN (NEOGEO) — the main loop: read the pad, step the game, draw it, hand the frame to the V-blank. */
#include "gt.h"
#include "spr.h"
#include "gfx.h"
#include "snd.h"
void ng_init(void); void pal_load(u16 pal0, const u16 *w, u16 npal); void draw_play(void); void hud_draw(void); void hud_reset(void); void hud_draw_dbg(void); extern u8 pal_flash;
void new_game(u8 gm);
u16 fr_max, fr_last;
int main(void) {
  u8 th = 255;
  ng_init();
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
  new_game(GM_NORMAL);
#ifdef PROF
  { extern void prof_init(void); prof_init(); }
#endif
  for (;;) {
#ifdef PERF
    { u16 l0 = REG_LINE; u16 v0 = vb_spent;
#endif
    pad_read();
    TM(1, game_step());
#ifdef CALIB
    TM(4, { u16 n = 999; __asm__ volatile("1: dbra %0,1b" : "+d"(n)); });
#endif
    if (L && L->theme != th) { th = L->theme; pal_load(BG_PAL0, TH_ART[th].pal, BG_NPAL); }
    spr_begin(); pal_dim = 0; memset(hud_cov, 0, sizeof hud_cov);
    if ((S.mode >= M_INTRO && S.mode <= M_CONTINUE) || (S.mode == M_GAMEOVER && !S.fin)) { TM(2, draw_play()); TM(0, hud_draw_dbg()); } else pal_flash = 0;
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
