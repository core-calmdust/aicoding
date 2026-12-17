/* GHOST TRAIN (PC Engine): the stage card's ticket (game.js drawIntro): ADMIT ONE, the stage's name and its time par,
   under the sign; the conductor swoops in and punches it. The ticket is STAGE CLEAR's (ticket.c draws card7.c's
   list of its things into the world's own tiles under it, a row at a time from the top: it prints out); the world's columns
   under it are made again to take it away (bg_redo, from its right: it is pulled out to the left), before the sign's
   own columns (card2.c). Overlay bank 20: card_idle from main.c (what is left of each frame of the intro),
   card_cond (card6.c) from view.c. */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank20" rodata=".rom_bank20.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define T (S.t)
extern u8 tk_vr, tk_vc0, tk_vc1, tk_new; void card_again(void), tk_name(void), tki_place(void), tki_list(void), tki_words(void), tki_hole(void);
extern u8 om[], o0[]; extern u16 tk_mcell;
#define TRC CD.x0                        /* (the ticket's columns still to make again: card_begin is done with x0) */
#define SL 8
#ifndef REDO_T
#define REDO_T 90
#endif
static u8 fresh(void) { return !(S.bonus || CD.again); }
static void ask(u8 r0, u8 r1, u8 c0, u8 c1) { tk_r0 = r0; tk_r1 = r1; tk_vc0 = tk_c0 = c0; tk_vc1 = c1; tk_vr = 1; tk_new |= 1; }
static u8 ncol(void) { return (u8)((tk_tw + 2 + 7) >> 3); }
void card_idle(void) {
  u8 t = (u8)T;
  far(26, card_again);                   /* (a continue: the card again, cardB.c) */
  if (CD.on != 1 && !TRC) return;
  if (!tk_rows && t >= 26) { far(17, tk_name); far(10, tki_place); far(23, tki_list); far(17, tki_words); ask(0, tk_rows - 1, 0, ncol() - 1); TRC = 0; }
  if (t == 64 && fresh() && !tk_vr) { far(23, tki_hole); u8 c = (u8)((tk_tw - 20) >> 3); ask(0, 1, c, c + 1); }   /* (the hole: card_cond's punch) */
  /* away from 90: its columns made again, one after the other (bg_idle does the work) */
  if (t >= REDO_T && tk_rows && !tk_vr) {
    if (tk_rows != 0xFF) {               /* (the overlay zero again: the columns' drawing reads and clears it, fast.s) */
      u8 i = 0; do { om[i] = 0; o0[i] = 0; o0[256 + i] = 0; o1[i] = 0; } while (++i);
      TRC = ncol(); tk_rows = 0xFF;
    }
    if (TRC && job_step == 255) { TRC--; bg_redo_rows(tk_wc0 + TRC, tk_wr0, tk_wr0 + 5); }
    tk_cr = (s16)(TRC + 1) << 3;         /* (the masks: on what is left of it, tk_clip) */
    if (!TRC) tk_mcell = 0xFFFF;         /* (gone: no masks, view.c) */
    return;
  }
  /* the tiles asked for, in what is left of the frame */
  while (tk_vr && spent() < 100) {
    if (tk_pr <= tk_r0) tk_pr = tk_r0 + 1;   /* (its rows printed: drawn in place, and tk_clip's masks on them) */
    tk_lim = 92; tk_c1 = tk_c0 + SL - 1; if (tk_c1 > tk_vc1) tk_c1 = tk_vc1;
    far(16, tk_step);
    if (tk_defer) { tk_defer = 0; return; }
    if (!tk_fin) continue;
    tk_c0 = tk_c1 + 1;
    if (tk_c0 > tk_vc1) { tk_c0 = tk_vc0; if (++tk_r0 > tk_r1) tk_vr = 0; }
  }
}
#pragma clang attribute pop
