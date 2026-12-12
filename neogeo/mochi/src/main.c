/* PETTANTAN! – Dango Collector (ぺったんたん！) for the NEOGEO. © 2026 CALMDUST */
#include "game.h"
#include "ngdraw.h"
#include "ng.h"
#ifdef PERF
u16 ml_lines;
#endif
#ifdef SPRBENCH
u16 bench_r[4];
#endif
int main(void) {
  ng_init();
  snd_init();
#ifdef SPRBENCH
  { extern u16 bench_r[4]; u16 i, l0, l1; const u16 F[4] = { 179, 53, 54, 0 };
    u8 j; for (j = 0; j < 4; j++) { __asm__ volatile("move.w #0x2700,%sr"); spr_begin(); l0 = REG_LINE; for (i = 0; i < 100; i++) { spr_begin(); spr_frame(F[j], 100, 100, 0); } l1 = REG_LINE; bench_r[j] = l1 >= l0 ? l1 - l0 : l1 + 264 - l0; __asm__ volatile("move.w #0x2000,%sr"); } }
#endif
#ifdef SFXTEST
  { u8 i, k; for (i = 0; i < N_SFX; i++) { snd_sfx(i); for (k = 0; k < 40; k++) wait_vblank(); } for (;;) wait_vblank(); }
#endif
#ifdef SONGTEST
  snd_play(SONGTEST); for (;;) wait_vblank();
#endif
  game_init();
  for (;;) {
#ifdef PERF
    extern u16 ml_lines; u16 l0 = REG_LINE, l1;
#endif
    pad_read();
    game_frame();
#ifdef PERF
    l1 = REG_LINE; ml_lines = l1 >= l0 ? l1 - l0 : l1 + 264 - l0;
#endif
    wait_vblank();
  }
  return 0;
}
