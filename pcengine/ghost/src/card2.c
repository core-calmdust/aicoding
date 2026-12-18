/* GHOST TRAIN (PC Engine): the stage card's frames (card.c): the bulbs' chase, its VRAM given back when it has gone,
   the columns it borrowed made again. Overlay bank 25 (play.c calls card_step in M_INTRO). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank25" rodata=".rom_bank25.rodata"
#include "../build/sign.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define SEI() __asm__ volatile("sei")
#define CLI() __asm__ volatile("cli")
#define T (S.t)

void card_begin(void);   /* card.c (bank 34) */
extern u8 bm_dirty; void card_away(void), card_redo1(void); extern u16 tk_mcell; extern u8 sp_full, frame8;
static void give_back(void) {            /* the cells spr_reserve took, the cache's again (bossv.c's, without a flush) */
  u8 n = CD.res; if (!n) return;
  u8 s0 = sc_nt;
  for (u8 s = nslot; s-- > s0; ) { slot_key[s + n] = slot_key[s]; slot_age[s + n] = slot_age[s]; }
  for (u8 s = s0; s < s0 + n; s++) { slot_key[s] = 0xFFFF; slot_age[s] = 0; }
  u8 i = 0; do { u8 v = hslot[i]; if (v != 255 && v >= s0) hslot[i] = v + n; } while (++i);
  sc_nt += n; nslot += n; CD.res = 0; sp_full = frame8;   /* (spr.c take(): slots free again this frame) */
  bm_dirty = 1;                          /* (the ticket's palette 11: the flashlight's lit palettes again, main.c beam_pals) */
}

static void bulbs(void) {                /* the chase: phase p lit when (p + t / 4) % 3 != 0 (clear.c sign_bulbs) */
  u8 c = (u8)(T >> 2) % 3;
  for (u8 j = 0; j < 3; j++) {
    SEI(); VCE_ALO = (u8)(((SIGN_PAL + j) << 4) + 10); VCE_AHI = 1;
    for (u8 p = 0; p < 6; p++) { u8 q = p >> 1, lit = q + c != 0 && q + c != 3; u16 v = lit ? (p & 1 ? SIGN_BULB_HOT : SIGN_BULB_ON) : SIGN_BULB_OFF; VCE_DLO = (u8)v; VCE_DHI = (u8)(v >> 8); }
    CLI();
  }
}
static u8 redo_next(void) {              /* the next column to make again (0: none left) */
  if (CD.redo & 2) { CD.redo &= ~2; bg_redo(colR); return 1; }
  if (CD.redo & 1) { CD.redo &= ~1; bg_redo(colL); return 1; }
  col_top = colR; CD.on = 0; return 0;   /* (and bg_idle makes colR + 1 early again) */
}
void card_step(void) {
  u8 t = (u8)T;
  if (t == 1) { CD.again = 0; far(34, card_begin); }   /* (a continue starts at 61: card5.c card_idle begins it again) */
  if (CD.on == 1) {
    if (!(t & 3) || t == 61) bulbs();
    if (t > 110) CD.on = 2;               /* gone (its VRAM back once the ticket's paper tiles are off the screen) */
  }
  if (CD.on == 2) {
    if (t >= 130) {   /* (the ride starts: the ticket and its line away now, cardE.c, then the rest) */
      if (tk_rows && tk_rows != 0xFF) far(19, card_away);
      if (tk_rows == 0xFF) while (CD.x0) { bg_settle(); far(19, card_redo1); }
      tk_mcell = 0xFFFF; bg_settle(); give_back(); do bg_settle(); while (redo_next()); bg_settle(); }
    else if (job_step == 255 && !CD.x0) { give_back(); redo_next(); }   /* (the columns made again, one after the other: bg_idle does the work) */
  }
}

#pragma clang attribute pop
