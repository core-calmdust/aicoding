/* GHOST TRAIN (PC Engine): the debug mode (こあ 2026-12-17: SELECT + II on the title, not RUN: the player's system
   answers it; simple, as the SFC's debug.s). A page of the font's letters on a plain screen: the stage (1-16, the bonus
   parade), the mode, the round, the lives to start with, no misses (ghosts and hazards do nothing, a fall puts the cart
   down past the gap: debug2.c), the music and the effects to hear; START GAME begins there, EXIT (or II) back to the
   title. Up / down a row, left / right its value, I to do it. The menu's state in o0 (the title's screens borrow it);
   the choices go into S when the game starts (debug2.c). Overlay bank 31 (main.c, after title_run sets front_res 2:
   front.c); the screen in bank 68 (debug3.c), a row's words in bank 66 (debug4.c): the card's page 0, set by the title. */
#include "play.h"
#include "snd.h"
#pragma clang section text=".rom_bank31" rodata=".rom_bank31.rodata"
#define SEC __attribute__((section(".rom_bank31.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern u8 o0[], front_res; extern volatile u8 vbl_count;
void front_leave(void), dbg_start(void), dbg_screen(void), dbg_row(void), pad_poll(void);
#define D o0                              /* D[0] the row; D[1 + k] row k's value; D[8] the row to draw (debug4.c) */
#define NR 9
static const u8 VMAX[7] SEC = { 16, 2, 8, 8, 1, MUS_ENTRY, SFX_TK0 };   /* (each value from 0) */
static void row(u8 k) { D[8] = k; far(66, dbg_row); }
void debug_run(void) {
  far(68, dbg_screen);
  for (;;) {
    u8 f = vbl_count; while (f == vbl_count) ;
    pad_poll();
    u8 k = D[0], n = pad_new;
    if (n & (P_U | P_D)) { D[0] = n & P_U ? (k ? k - 1 : NR - 1) : (k < NR - 1 ? k + 1 : 0); sfx(SFX_MOVE); row(k); row(D[0]); continue; }
    if (k < 7 && n & (P_L | P_R)) {
      u8 v = D[1 + k], m = VMAX[k]; D[1 + k] = n & P_R ? (v < m ? v + 1 : 0) : (v ? v - 1 : m); row(k); continue;
    }
    if (n & P_II || (k == 8 && n & P_I)) { sfx(SFX_SELECT); front_res = 0; break; }
    if (!(n & P_I)) continue;
    if (k == 5) music(D[6]);
    else if (k == 6) sfx(D[7]);
    else if (k == 7) { sfx(SFX_COIN); music_stop(); far(15, dbg_start); break; }
  }
  far(30, front_leave);
}
#pragma clang attribute pop
