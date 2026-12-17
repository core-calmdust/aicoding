/* GHOST TRAIN (PC Engine): the stage card after a miss (the intro starts again at 61, play.c play_continue): begun
   again (card.c card_begin, lit at once, its ticket punched) once the background's columns are back under the camera
   (bg_update brings them back a column a frame: the card's VRAM is the columns' out of sight). Overlay bank 26 (card5.c
   card_idle calls it each frame of the intro). */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank26" rodata=".rom_bank26.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
void card_begin(void);
void card_again(void) {
  if (S.t == 61 && CD.on != 1) CD.on = 3;
  if (CD.on != 3) return;
  s16 l = (s16)(camx >> 3) - 1; if (l < 0) l = 0;
  if (colL == l) { CD.again = 1; far(34, card_begin); }
}

extern s16 tk_cr; extern u16 tk_th; extern u8 tk_m0; void tk_clip(void);
#define TRC CD.x0
extern u8 sat_n;
void card_clips(void) {                  /* (view.c: the world's sprites off the ticket and off its line, tk_clip for each:
                                            the line's masks first, after the ticket's TK_NM entries; the line's rectangle
                                            is under the ticket's, so the ticket's pass leaves the line's masks alone) */
  u8 m = tk_m0, pr = tk_pr; s16 x = tk_x, y = tk_y, cr = tk_cr; u16 th = tk_th;
  s16 lw = LN.ls >= 3 ? LN.lw : 0;
  tk_x = (LN.lc0 << 3) - (s16)camx; tk_y = y + 41; tk_cr = lw; tk_pr = 3; tk_th = 15; tk_m0 = m + TK_NM;
  u8 n = sat_n; if (!lw) sat_n = 0; far(11, tk_clip); sat_n = n;   /* (nothing on show yet: its entries cleared, no sprites read) */
  tk_x = x; tk_y = y; tk_cr = cr; tk_pr = pr; tk_th = th; tk_m0 = m; far(11, tk_clip);
}

#pragma clang attribute pop
