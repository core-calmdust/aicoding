/* PETTANTAN! – Dango Collector (ぺったんたん！) for the Mega Drive / Genesis. © 2026 CALMDUST */
#include "game.h"
s16 isin(u16 a) { return (s16)(ISIN((u8)(a >> 2)) >> 6); }
int main(void) {
  vdp_init();
  __asm__ volatile("move.w #0x2000, %sr");
  snd_init();
  PAD1_CTRL = 0x40; PAD1_DATA = 0x40;
#ifdef SONGTEST
  snd_play(SONGTEST); for (;;) wait_vblank();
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
    game_frame();
#ifdef TESTPLAN
    { static u16 it; u16 d = vframe - v0; if (it < 200) { SRAM_CTRL = 1; SRAM[(300 + it) * 2] = (u8)(d > 255 ? 255 : d); SRAM_CTRL = 0; } it++; }
#endif
    }
    wait_vblank();
  }
  return 0;
}
#ifdef TESTPLAN
#include TESTPLAN
#endif
