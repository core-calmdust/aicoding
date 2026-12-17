/* GHOST TRAIN (PC Engine): the name's entry, the screen on and off (page code bank 67) and the stars' twinkle (66).
   claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank67" rodata=".rom_bank67.rodata"
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "../build/front.h"
#include "play.h"
#include "sel.h"
#include "rec.h"
#include "entry.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern volatile u8 vbl_count, spl_n;
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
void far(u8 bank, void (*f)(void));
void ent_sprites(void), clock_cells(void), slots_upload(void), fade_pals(void);   /* select3.c, select2.c, select4.c */
extern volatile u8 spl_ready; extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
__attribute__((section(".rom_bank67.rodata"))) static const u16 COLS[8] = { EN_COLS };   /* '0' '2' '4' 'x' '7' 'm' '8' ('9') */
static void pal(u8 i, u16 c) { VCE_ALO = i; VCE_AHI = 0; VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }
void en_pals(void) {   /* the letter chosen blinks 'm' / '7', its bar 'm'; the others '7', '9' */
  u8 k = (E_NI << 1) | ((E_T >> 3) & 1);
  if (k == E_PAL) return;
  E_PAL = k;
  for (u8 i = 0; i < 3; i++) { u8 on = i == E_NI; pal(C_L0 + i, COLS[on && (k & 1) ? 5 : 4]); pal(C_U0 + i, COLS[on ? 5 : 7]); }
}
void en_bands(void) { spl_line[0] = 0; spl_bx[0] = 0; spl_by[0] = 0 - 1; spl_col[0] = COLS[0]; spl_n = 1; spl_ready = 1; }
/* the screen: the background (entry.c), its palette, the sprites' first frame, the music; on */
void en_start(void) {
  E_HID = 0; E_T = 0; E_PAL = 255; E_TILE = BLANK + 1;
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  vaddr(0); for (u16 i = 0; i < 64 * 32; i++) vw(BLANK);
  vaddr(BLANK << 4); for (u8 i = 0; i < 16; i++) vw(0);
  far(68, en_all);
  VCE_ALO = 0; VCE_AHI = 0; for (u8 i = 0; i < 7; i++) { VCE_DLO = (u8)COLS[i]; VCE_DHI = (u8)(COLS[i] >> 8); }   /* (0 '0', 1 '2', 2 '4', 3 'x', 4 '7', 5 'm', 6 '8') */
  en_pals();
  /* the sprites: the select's (its palettes at full light, the clock anew, Stella) */
  Z.sat = SATB0; for (u8 i = 0; i < NSLOT; i++) Z.slot[i] = 255;
  Z.ck_sec = Z.ck_bar = Z.ck_red = 255; Z.lv = 0; Z.lv_shown = 0; Z.lv_sp = 255;
  far(BK_WIN, fade_pals);
  far(BK_SPR, ent_sprites); far(BK_TILE, slots_upload); far(BK_SPR, clock_cells); vreg(0x13, Z.sat ^ SATB0 ^ SATB1);
  music(MUS_ENTRY);
  vdc_cr = 0x0008; vreg(5, vdc_cr);
  { u8 f = vbl_count; while (f == vbl_count) ; }
  en_bands();
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
}
/* game.js commitEntry: the name, the board's BEST 10, saved; the title's round from that board's BEST 10, the row
   blinking (front.c title_run); the screen off, the VRAM cleared */
void en_end(void) {
  for (u8 i = 0; i < 3; i++) REC[1 + i] = E_NAME[i];
  far(16, rec_insert); far(16, rec_save);
  om[105] = rec_rank; om[106] = 0xA5; om[107] = 0x5A;
  vdc_cr = 0; vreg(5, 0); spl_n = 0;
  for (u8 i = 0; i < 64; i++) o1[i] = 0;
  vaddr(0); for (u16 i = 0; i < 1024; i++) { blk_src = o1; blk_len = 64; vdc_copy(); }
}
static inline __attribute__((always_inline)) u16 bat_read(u16 a) { vreg(1, a); vsel(2); u8 lo = VDC_LO, hi = VDC_HI; return lo | (hi << 8); }
__attribute__((section(".rom_bank66")))
/* the stars that change (the group hidden: ((t >> 4) + i) % 7 = 0): E_OLD's back, E_HID's out, where no text covers them */
void en_twinkle(void) {
  for (u8 o = 0; o < 240; o += 4) { u8 *s = ST + o, g = s[3] & 0x8F;
    if (g != E_OLD && g != E_HID) continue;
    u16 w = ((bat_read(((u16)s[1] << 6) | s[0]) & 0x0FFF) << 4) + (s[2] >> 3); u8 m = 0x80 >> (s[2] & 7), c = s[3] & 0x30;
    vreg(1, w); vsel(2); u8 lo = VDC_LO, hi = VDC_HI;
    if (g == E_HID) { lo &= ~m; hi &= ~m; } else if (c == 0x10) lo |= m; else hi |= m;
    vaddr(w); vw(lo | (hi << 8)); }
}
#pragma clang attribute pop
