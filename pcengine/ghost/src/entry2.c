/* GHOST TRAIN (PC Engine): the name's entry after a game that made its board's BEST 10 (game.js afterGame, stepEntry,
   drawEntry, commitEntry; js/modesel.js entryTick: 20 s). Page code bank 65; its background entry.c (68), its sprites
   the select's (select3.c ent_sprites: the clock, Stella cheering; their data and palettes). claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank65" rodata=".rom_bank65.rodata"
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "../build/front.h"
#include "play.h"
#include "sel.h"
#include "rec.h"
#include "entry.h"
#define SEC __attribute__((section(".rom_bank65.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u8 pad, pad_new; void pad_poll(void);
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
void far(u8 bank, void (*f)(void));
void ent_sprites(void), clock_cells(void), slots_upload(void), fade_pals(void);   /* select3.c, select2.c, select4.c */
#define PROF (*(volatile u8 *)0x1800)   /* (marks for tools/run.js: 1 the blank, 2 the frame's work done) */
static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }
SEC static const u16 COLS[8] = { EN_COLS };   /* '0' '2' '4' 'x' '7' 'm' '8' '9' */
SEC static const u8 AL[30] = { 'A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','.','-',129,128 };

static void set_name(void) { for (u8 i = 0; i < 3; i++) EC[ET[5 + i].at] = E_NAME[i]; }
static void pal(u8 i, u16 c) { VCE_ALO = i; VCE_AHI = 0; VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }
void en_pals(void) {   /* the letter chosen blinks 'm' / '7', its bar 'm'; the others '7', '9' */
  u8 k = (E_NI << 1) | ((E_T >> 3) & 1);
  if (k == E_PAL) return;
  E_PAL = k;
  for (u8 i = 0; i < 3; i++) { u8 on = i == E_NI; pal(C_L0 + i, COLS[on && (k & 1) ? 5 : 4]); pal(C_U0 + i, COLS[on ? 5 : 7]); }
}
void en_bands(void) { spl_line[0] = 0; spl_bx[0] = 0; spl_by[0] = 0 - 1; spl_col[0] = COLS[0]; spl_n = 1; spl_ready = 1; }
static void sat_show(void) { vreg(0x13, Z.sat ^ SATB0 ^ SATB1); }

static void entry(void) {
  far(29, en_setup); far(22, en_stars); far(67, en_start);
  for (;;) {
    fwait(); tmr_vbl(); PROF = 1;
    en_bands();
    far(BK_TILE, slots_upload);
    if (Z.ck_do) far(BK_SPR, clock_cells);
    en_pals();
    /* ---- the next frame (game.js stepEntry) ---- */
    E_T++; Z.clk++;
    if (!(E_T & 15)) { u8 h = E_HID; E_OLD = h; E_HID = h ? h - 1 : 6; far(66, en_twinkle); }   /* ((t >> 4) + i) % 7 = 0: i % 7 = (7 − k) % 7 */
    pad_poll();
    u8 k = 0; while (AL[k] != E_NAME[E_NI]) k++;
    u8 ch = 0, done = 0;
    if (pad_new & (P_U | P_R)) { k = k == 29 ? 0 : k + 1; ch = 1; }
    if (pad_new & (P_D | P_L)) { k = k ? k - 1 : 29; ch = 1; }
    if (ch) { sfx(SFX_MOVE); E_NAME[E_NI] = AL[k]; }
    if (pad_new & P_RUN) { sfx(SFX_SELECT); done = 1; }
    else if (pad_new & P_I) { sfx(SFX_SELECT); if (++E_NI >= 3) done = 1; }
    else if ((pad_new & P_II) && E_NI) { E_NI--; sfx(SFX_MOVE); }
    u16 left = Z.clk < 1200 ? 1200 - Z.clk : 0;   /* (js/modesel.js limTick: 20 s, ticking over the last 5) */
    if (left && left <= 300) { u16 q = left; while (q >= 60) q -= 60; if (!q) sfx(SFX_TICK); }
    if (!left) done = 1;
    if (done) break;
    if (ch) { set_name(); PROF = 0x35; far(68, en_name); PROF = 0x36; }
    far(BK_SPR, ent_sprites); sat_show();
    PROF = 2;
  }
  far(67, en_end);
}

/* after a game (front.c title_run): its score into its board's BEST 10 if over the tenth (game.js afterGame) */
void entry_run(void) {
  if (!S.tut) {
    far(16, rec_load);
    if (S.score > rec_score(REC_ROW(S.gm, 9))) entry();
  }
  S.score = 0;
}
#pragma clang attribute pop
