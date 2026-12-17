/* GHOST TRAIN (PC Engine): the stage card's ticket after its first print (card5.c card_idle, each frame of the intro):
   the line under it (drawIntro's: its words on a dark bar, cardD.c lists it; printed by ticket.c like the ticket, two
   halves when it is wider than ticket.c's 34 columns), the conductor's punch at 64 (card6.c), and from 90 both taken away
   (cardE.c). Overlay bank 28. */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank28" rodata=".rom_bank28.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
extern u8 tk_vr, tk_vc0, tk_vc1, tk_new; extern u16 tk_mcell;
void tki_litems(void), tki_lshift(void), tki_list(void), tki_words(void), tki_hole(void), card_away(void), card_redo1(void);
#define TRC CD.x0
#ifndef RM_END
#define RM_END 96
#endif
__attribute__((noinline)) static void ask(u8 r1, u8 c0, u8 c1) { tk_r0 = 0; tk_r1 = r1; tk_vc0 = tk_c0 = c0; tk_vc1 = c1; tk_vr = 1; tk_new |= 1; }
void card_line(void) {
  u8 t = (u8)S.t;
  if (tk_rows == 0xFF) {                 /* (the next column as soon as one is done, in what is left of the frame: bg_idle) */
    while (TRC && spent() < RM_END) { if (job_step == 255) far(19, card_redo1); bg_idle(); }
    if (!TRC) tk_mcell = 0xFFFF; return;
  }
  if (!tk_rows) return;
  if (t >= 108) { far(19, card_away); return; }   /* (late, as after a miss: away before the sign's VRAM goes back at 111, card2.c) */
  if (tk_vr) return;                     /* (printing) */
  u8 ls = LN.ls;
  if (ls == 0) {                         /* the line: its own place, under the ticket */
    if (t < 46) return;
    far(24, tki_litems); tk_wc0 = LN.lc0; tk_wr0 = LN.tr0 + 5;
    u8 n = LN.lnc; ask(2, 0, (n > 34 ? 34 : n) - 1); LN.ls = 1; return;
  }
  if (ls == 1 && LN.lnc > 34) {          /* (its right half) */
    far(20, tki_lshift); tk_wc0 += 34; ask(2, 0, LN.lnc - 35); LN.ls = 2; return;
  }
  if (ls < 3) {                          /* (the ticket's things again, for the punch) */
    tk_wc0 = LN.tc0; tk_wr0 = LN.tr0; far(23, tki_list); far(17, tki_words); tk_new = 2; LN.lw = LN.lnc << 3; LN.ls = 3; return;
  }
  if (ls == 3) {
    if (S.bonus || CD.again) { LN.ls = 4; return; }   /* (punched already) */
    if (t < 64) return;
    far(23, tki_hole); u8 c = (u8)((tk_tw - 20) >> 3); ask(1, c, c + 1); LN.ls = 4; return;   /* (card6.c's punch) */
  }
  if (t >= LN.rt) far(19, card_away);   /* (cardD.c) */
}

#pragma clang attribute pop
