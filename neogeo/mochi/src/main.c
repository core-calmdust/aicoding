/* PETTANTAN! – Dango Collector (ぺったんたん！) for the NEOGEO. © 2026 CALMDUST */
#include "game.h"
#include "ngdraw.h"
#include "ng.h"
#ifdef PERF
u16 ml_lines;
#endif
u16 frame_vf;   /* vframe when this frame's work began (amb.c late) */
int main(void) {
  ng_init();
  snd_init();
#ifdef SFXTEST
  { u8 i, k; for (i = 0; i < N_SFX; i++) { snd_sfx(i); for (k = 0; k < 40; k++) wait_vblank(); } for (;;) wait_vblank(); }
#endif
#ifdef SONGTEST
  snd_play(SONGTEST);
#ifdef SONGHURRY
  snd_tempo(294);
#endif
  for (;;) wait_vblank();
#endif
#if !defined NOBOOT && !defined STAGETEST && !defined TESTPLAN_ON && !defined HELLO && !defined AMBTEST && !defined PERF
  { extern void boot_run(void); boot_run(); }   /* the BITBOX boot logo (src/boot.c) */
#endif
  { extern void svc_init(void); svc_init(); }   /* the soft DIP and the books (svc.c) */
  game_init();
  for (;;) {
    extern void svc_poll(void), svc_gate(void), svc_track(void), svc_test(void), boot_run(void); extern u8 svc_want_test(void);
    frame_vf = vframe;
#ifdef PERF
    extern u16 ml_lines; u16 l0 = REG_LINE, l1;
#endif
    svc_poll();
    if (svc_want_test()) {   /* the TEST button: the test mode, then the board starts again (svc.c) */
      svc_test(); ng_init();
#if !defined NOBOOT && !defined STAGETEST && !defined TESTPLAN_ON && !defined HELLO && !defined AMBTEST && !defined PERF
      boot_run();
#endif
      game_init(); continue;
    }
    pad_read();
    { extern void ht_pad(void); ht_pad(); }   /* HOW TO PLAY: the recorded pad (howto.c) */
    svc_gate();
    game_frame();
    svc_track();
#ifdef PERF
    l1 = REG_LINE; ml_lines = l1 >= l0 ? l1 - l0 : l1 + 264 - l0;
#endif
    wait_vblank();
  }
  return 0;
}
