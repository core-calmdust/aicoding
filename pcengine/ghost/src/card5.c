/* GHOST TRAIN (PC Engine): the stage card's ticket (game.js drawIntro): ADMIT ONE, the stage's name and its time par,
   under the sign; the conductor swoops in and punches it. The ticket is STAGE CLEAR's (ticket.c draws card7.c's
   list of its things into the world's own tiles under it, a row at a time from the top: it prints out); the world's columns
   under it are made again to take it away (cardC.c), before the sign's own columns (card2.c). Overlay bank 20: card_idle from main.c (what is left of each frame of the intro),
   card_cond (card6.c) from view.c. */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#include "../build/spill.h"
#pragma clang section text=".rom_bank20" rodata=".rom_bank20.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define T (S.t)
extern u8 tk_vr, tk_vc0, tk_vc1, tk_new; void card_again(void), card_line(void), tk_name(void), tki_place(void), tki_list(void), tki_words(void);
#define TRC CD.x0                        /* (the columns still to make again, cardC.c: card_begin is done with x0) */
#define SL 8
#ifndef TK_T0
#define TK_T0 16
#endif
#ifndef REDO_T
#define REDO_T 100
#endif
#ifndef PRINT_END
#define PRINT_END 100                   /* (the intro has no columns to make early: bg_idle's end, less a margin) */
#endif
static void ask(u8 r0, u8 r1, u8 c0, u8 c1) { tk_r0 = r0; tk_r1 = r1; tk_vc0 = tk_c0 = c0; tk_vc1 = c1; tk_vr = 1; tk_new |= 1; }
void card_idle(void) {
  u8 t = (u8)T;
  far(26, card_again);                   /* (a continue: the card again, cardB.c) */
  if (CD.on != 1 && !TRC) return;
  if (!tk_rows && t >= TK_T0 && spent() < 64) { far(17, tk_name); far(10, tki_place); far(23, tki_list); far(17, tki_words); if (!CD.again) ask(0, tk_rows - 1, 0, (u8)((tk_tw + 9) >> 3) - 1); TRC = 0; }
  far(28, card_line);                    /* (the line under it, the punch, taking it away: cardC.c) */
  if (tk_rows == 0xFF) return;
  /* after a miss (from 61) the line prints first, TRY AGAIN!, then the ticket (cardC.c has listed its things again) */
  if (CD.again == 1 && LN.ls >= 3) { CD.again = 2; tk_pr = 0; ask(0, tk_rows - 1, 0, (u8)((tk_tw + 9) >> 3) - 1); }
  /* the tiles asked for, in what is left of the frame */
  while (tk_vr && spent() < PRINT_END) {
    if (tk_pr <= tk_r0) tk_pr = tk_r0 + 1;   /* (its rows printed: drawn in place, and tk_clip's masks on them) */
    tk_lim = PRINT_END - 8; tk_c1 = tk_c0 + SL - 1; if (tk_c1 > tk_vc1) tk_c1 = tk_vc1;
    far(16, tk_step);
    if (tk_defer) { tk_defer = 0; return; }
    if (!tk_fin) continue;
    tk_c0 = tk_c1 + 1;
    if (tk_c0 > tk_vc1) { tk_c0 = tk_vc0; if (++tk_r0 > tk_r1) tk_vr = 0; }
  }
}
void tki_lshift(void) { for (u8 k = 0; k < nit; k++) IT[k].x -= 34 * 8; }   /* (the line's right half: cardC.c) */
/* the line's words (cardD.c), from their page (build/cardq.bin, spilled), to o1 + 64 (their letters o1[63]); then
   the stage's page again (its tiles) */
static const u8 SPL[] __attribute__((section(".rom_bank20.rodata"))) = SPILL_CARDQ;
extern u8 cur_page;
void card_quote(void) {
  u8 k = S.bonus ? 17 : CD.again ? 16 : S.stage, m3 = get3(), p = SPL[0], *d = o1 + 64, n = 0;
  if (p != 0xFF) *(volatile u8 *)(0xFFF0 + p) = 0;
  map3(SPL[1]);
  const u8 *q = (const u8 *)0x6000; q += q[k * 2] | (q[k * 2 + 1] << 8);
  while (q[n]) { d[n] = q[n]; n++; }
  o1[63] = n; *(volatile u8 *)(0xFFF0 + cur_page) = 0; map3(m3);
  /* when the two go (cardC.c): at REDO_T, a wide one earlier (a column a frame or so: done before 130, card2.c) */
  u8 w = (u8)((tk_tw + 9) >> 3); if (n + 4 > w) w = n + 4;
  LN.rt = w > 122 - REDO_T ? 122 - w : REDO_T;
}
#pragma clang attribute pop
