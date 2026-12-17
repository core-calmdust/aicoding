/* GHOST TRAIN (PC Engine): EASY's THE END (game.js drawTheEnd: after the ending, the train's last lap under the
   fireworks, the ticket with the score; A / START from frame 150, else 900 frames), played from tools/theend.js
   (build/end.bin, spilled: SPILL_END; build/end.h): the background a movie (per frame the BAT words that change; from
   frame 149 it loops each 32 frames), its sprites (the train, the riders with the ROM's own bob, the lamps' rings),
   and the ROM's own: the sign's bulbs' chase (their palette entries), its letters' sweep and the lamps' flicker (BAT
   words), the ferris wheel (wheel.c, lit), the ticket (sprites: end3.c writes the score into them), the rockets
   (sprites behind the background) and the fireworks (the port's own: a spark a whole tile in an empty sky cell's BAT
   word, enda.s bank 8 over 2 frames, endd.s bank 7 fw_bat; rows 0-17 kept as a shadow of BAT words in VRAM). Bank 30. claude/pce-ghost-spec.md §6.13. */
#pragma clang section text=".rom_bank30" rodata=".rom_bank30.rodata"
#define TABSEC __attribute__((section(".rom_bank30.rodata")))
#include "end.h"
#include "snd.h"
#include "play.h"
#include "wheel.h"
#include "../build/end.h"
extern u8 pad, pad_new; void pad_poll(void);
extern volatile u8 vbl_count, spl_n;
#define SATB0 0x7E00
#define SATB1 0x7F00
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))

static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }
static void wfar(void (*f)(void)) { *(volatile u8 *)0xFFF0 = 0; cur_page = 0; far(WH_BANK, f); }
void te_decode(void), te_words(void), te_bulbs(void);   /* ende.s */
void te_spr(void), te_fill(void);   /* endc.s (bank 4) */
void fw_frame(void);   /* enda.s (bank 8) */
void fw_bat(void);   /* endd.s (bank 7) */

void end_run(void) {
  music(MUS_ENDING);
  far(9, te_load);
  for (;;) {
    pad_poll();
    u16 t = TE.t;
    if (t > 900 || (t > 150 && (pad_new & (P_I | P_RUN)))) break;
    /* the frame: its words into the shadow, the fireworks, the sprites */
    te_decode();
    TE.hot1 = 255; if (t > 50) { u8 h = TE.hh; if (h < 7) TE.hot1 = h; if (++TE.hc == 3) { TE.hc = 0; if (++TE.hh == 17) TE.hh = 0; } }   /* ((t − 50) / 3 % 17) */
    TE.phase = 0; te_words();
#ifndef NOFW
    far(8, fw_frame);
#endif
    WH.want = (TE.wcar + (u8)(TE.wacc >> 31)) & 31; if (!t) WH_LPH = 0; else if (!(t & 31) && ++WH_LPH == 3) WH_LPH = 0;   /* ((t >> 5) % 3) */
    wfar(wh_pick);   /* (it may make a step now: before the table's address is set) */
    far(4, te_spr);
    WH_LN = 64 - WH.n - TE.nspr; wfar(wh_lit); TE.nspr += WH_LN;
    if (TE.nspr + WH.n <= 64) { wfar(wh_sat); TE.nspr += WH.n; }
    far(4, te_fill);
    vreg(0x13, TE.sat); TE.sat ^= SATB0 ^ SATB1;
    if (!t) { vdc_cr = 0x00CC; vreg(5, vdc_cr); }
    /* the wheel's next step in what is left of the frame (not the set shown, nor the one picked now: WH_FLIP) */
    WH.until = 108; wfar(wh_work);
    fwait(); tmr_vbl();
    /* the blank: the fireworks' cells, the frame's words, the bulbs */
    if (t & 1) far(7, fw_bat);   /* (the sparks: a set made over 2 frames) */
    TE.phase = 1; te_words(); TE.hot = TE.hot1;
    if (t && !(t & 3)) { if (++TE.chase == 3) TE.chase = 0; te_bulbs(); }   /* ((t >> 2) % 3) */
    WH_FLIP = 0;
    TE.bob += TE_BOBK; { u32 w = TE.wacc + TE_WK; if (w < TE.wacc) TE.wcar++; TE.wacc = w; }
    TE.t++;
  }
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0050);                              /* BAT 64 × 64 */
  spl_n = 0;
}
