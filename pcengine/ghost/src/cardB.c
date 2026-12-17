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

#pragma clang attribute pop
