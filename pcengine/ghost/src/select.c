/* GHOST TRAIN (PC Engine): the mode select, the park's ticket booth (bitbox/games/ghost/select.js, js/modesel.js): its
   frame, its choice, the background's animation and the plate (page code bank 64). The tiles the ROM makes and their
   words: select2.c, selecta.s (65); the sprites: select3.c (66). Its data: the card's page 0 from SEL_BANK
   (tools/select.js → build/select.bin, select.h). Its RAM: sel.h. claude/pce-ghost-spec.md §6.8. */
#pragma clang section text=".rom_bank64" rodata=".rom_bank64.rodata"
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "play.h"
#include "sel.h"
extern u8 pad, pad_new; void pad_poll(void);
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
void far(u8 bank, void (*f)(void));

#define PROF (*(volatile u8 *)0x1800)   /* (marks for tools/run.js: 1 the blank, 3 its work done, 2 the frame's) */
static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }

extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
/* a patch (tools/select.js patch): runs of BAT words; returns past its end */
static const u8 *patch(const u8 *p) {
  u8 n = *p++;
  while (n--) { u16 a = R16(p); u8 k = p[2]; p += 3; vaddr(a);
    if (k >= 3) { blk_src = p; blk_len = (u16)k * 2; vdc_copy(); p += blk_len; }
    else while (k--) { VDC_LO = p[0]; VDC_HI = p[1]; p += 2; } }
  return p;
}
static const u8 *patch_skip(const u8 *p) { u8 n = *p++; while (n--) p += 3 + (u16)p[2] * 2; return p; }
static void patch_ref(u8 b, u16 o, u8 i) { const u8 *e = at3(b, o) + i * 3; u8 bb = e[0]; u16 oo = R16(e + 1); patch(at3(bb, oo)); }

/* ---- the background's animation (tools/select.js anim): per group its frames from s + 1 on in a period of p, each
   phase's patch; before that the intro's patches (frame, patch) ---- */
#define GPH(i) (*(u16 *)(ZG + (i) * 5))
#define GAT(i) (*(u16 *)(ZG + (i) * 5 + 2))
#define GK(i) (ZG[(i) * 5 + 4])
#define IN_O (*(u16 *)(o0 + 450))
#define IN_N (o0[452])
static void anim_step(u16 fr) {
  for (u8 i = 0; i < SL_NGRP; i++) {
    const u8 *e = at3(SL_GRP_B, SL_GRP_O) + i * 3; u8 b = e[0]; u16 o = R16(e + 1);
    const u8 *h = at3(b, o); u8 s0 = h[0], n = h[3]; u16 p = R16(h + 1);
    if (fr <= s0) continue;
    if (fr == s0 + 1) { GPH(i) = 1; GK(i) = 0; GAT(i) = 4; if (n && !(h[4] | h[5])) { GK(i) = 1; GAT(i) = (u16)(patch(h + 6) - h); map3(SB(b)); } }
    else if (++GPH(i) == p) { GPH(i) = 0; GK(i) = 0; GAT(i) = 4; }
    if (GK(i) < n) { const u8 *q = h + GAT(i); if (R16(q) == GPH(i)) { GAT(i) = (u16)(patch(q + 2) - h); GK(i)++; } }
  }
  /* (the intro's: in order of their frames, the next one's offset and those left kept: IN_O, IN_N) */
  if (fr < 128) { const u8 *b = at3(SL_INTRO_B, SL_INTRO_O), *q;
    if (fr == 0 || IN_N == 255) { IN_N = b[0]; IN_O = 1; }
    while (IN_N) { q = b + IN_O; u8 t = *q++; if (t > fr) break;
      q = t == fr ? patch(q) : patch_skip(q); map3(SB(SL_INTRO_B)); IN_O = (u16)(q - b); IN_N--; } }
}

/* ---- the plate: the mode's name, BEST, CONTINUE (the TUTORIAL's NEW! blinking) ---- */
static void plate(void) {
  u8 p = Z.sel * 2 + (Z.sel == 3 ? ((Z.t >> 4) & 1) : 0);
  if (p == Z.plate) return;
  Z.plate = p;
  patch_ref(SL_PLATE_B, SL_PLATE_O, p);
  if (Z.sel < 3) far(BK_WIN, nums_show);
}

/* ---- the raster's bands: the backdrop's colour (VCE 0) by lines: the sky, the window's 'I', the sky under the wheel,
   the ground (faded with the rest: select2.c fade_pals) ---- */
#define sl_col ((u16 *)(o0 + 368))
static void bands(void) {
  spl_line[0] = 0;          spl_bx[0] = 0; spl_by[0] = 0 - 1;            spl_col[0] = sl_col[0];
  spl_line[1] = WR_R0 * 8;  spl_bx[1] = 0; spl_by[1] = WR_R0 * 8 - 1;    spl_col[1] = sl_col[1];
  spl_line[2] = SL_WHEEL_Y; spl_bx[2] = 0; spl_by[2] = SL_WHEEL_Y - 1;   spl_col[2] = sl_col[2];
  spl_line[3] = SL_SKY_Y;   spl_bx[3] = 0; spl_by[3] = SL_SKY_Y - 1;     spl_col[3] = sl_col[3];
  spl_n = 4; spl_ready = 1;
}

/* ---- the frame's logic (modesel.js stepSelect) ---- */
static void step(void) {
  pad_poll();
  if (Z.go) {
    if (++Z.go > 52 || ((pad_new & (P_I | P_RUN)) && Z.go > 10)) Z.done = 1;
    return;
  }
  Z.clk++;
  u16 left = Z.clk < 1200 ? 1200 - Z.clk : 0;
  if (left && left <= 300) { u16 q = left; while (q >= 60) q -= 60; if (!q) sfx(SFX_TICK); }
  if (!left) { Z.go = 1; Z.forced = 1; sfx(SFX_COIN); return; }
  u8 o = Z.sel;
  if (pad_new & (P_U | P_L)) Z.sel = (Z.sel + 3) & 3;
  if (pad_new & (P_D | P_R)) Z.sel = (Z.sel + 1) & 3;
  if (o != Z.sel) { Z.old = o; Z.since = 0; Z.from = Z.cur; Z.tk_clear = o; sfx(SFX_MOVE); }
  if (pad_new & (P_I | P_RUN)) { Z.go = 1; sfx(SFX_COIN); }
  else if (pad_new & P_II) Z.done = 2;
}

/* the inn easing ×240 / 8 of k(gf, a, a + 20), and ×200 / 8, ×30 / 8 (rounded as the browser's dots, then to cells) */
static u8 cells_of(u16 px) { return (u8)((px + 4) >> 3); }
static u16 inn_k(u8 gf, u8 a, u16 mul) {   /* round(inn(k(gf, a, a + 20)) × mul) */
  if (gf <= a) return 0; u8 d = gf - a; if (d >= 20) return mul;
  u16 c = (u16)d * d; u32 v = mulu16(c * d, mul);   /* d³ × mul / 8000 */
  return (u16)((v + 4000) / 8000);
}

/* what shows this frame: the tickets, the curtains, the fade */
static void state(void) {
  u8 gf = Z.go;
  Z.tk_s = Z.sel;
  Z.tk_d = Z.since < 4 ? 4 - Z.since : 0;
  Z.tk_look = gf > 16 ? 2 : gf > 6 ? 1 : 0;
  Z.slide = gf ? cells_of(inn_k(gf, 2, 240)) : 0;
  Z.fcol = gf > 16 ? cells_of(inn_k(gf, 24, 200)) : 0;
  Z.frow = gf > 16 ? cells_of(inn_k(gf, 24, 30)) : 0;
  Z.wstate = Z.since < 18 ? Z.since : 18;
  Z.show = Z.since < 9 ? Z.old : Z.sel;
  /* the fade: in over the first 16 frames, the go's dim from gf 30 to 50 */
  if (Z.f < 16) Z.lv = 16 - (u8)Z.f;
  else if (gf > 30) { u8 k = gf >= 50 ? 20 : gf - 30; Z.lv = (u8)((k * 16 + 10) / 20); }
  else Z.lv = 0;
}

/* the records (best scores, continues, the tutorial cleared) and the first choice: the last mode played, a fresh start the
   TUTORIAL (game.js selectMode, contStock: min(2, 1 + plays / 3), EASY 2) */
static void sel_records(void) {
  Z.rec_cont[0] = 2; Z.rec_cont[1] = Z.rec_cont[2] = 1;
  for (u8 m = 0; m < 3; m++) Z.rec_best[m][0] = 0x05;   /* (the boards' first till a score beats it: game.js scores, LMI 50000; the saved ones: TODO with the ranking) */
  Z.sel = S.tut == 2 ? 1 : 3;   /* (after the tutorial: NORMAL, game.js endTutorial) */
}

/* the select (after the title's START): front_res 1 with S.gm, S.cont set (front_leave done), or 0 back to the attract */
extern u8 front_res; void front_leave(void);
/* the sprite table made this loop shown from the next blank: set at the loop's end, so that a slow loop (past a blank)
   never shows it before the blank that sends its looks' cells */
static void sat_show(void) { vreg(0x13, Z.sat ^ SATB0 ^ SATB1); }
void select_run(void) {
  for (u16 i = 0; i < 512; i++) o0[i] = 0;
  for (u16 i = 0; i < 256; i++) om[i] = 0;
  sel_records();            /* (and Z.sel: the last mode chosen, or on a fresh start the TUTORIAL) */
  Z.old = Z.sel; Z.since = 255; Z.cur = Z.from = (u16)Z.sel << 8; Z.t = SL_T0; Z.clk = SL_T0; Z.lv = 16; Z.lv_shown = 255; Z.lv_sp = 255; Z.fh = 0; Z.plate = 255; IN_N = 255;
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  far(BK_TILE, sl_load_vram);
  state(); far(BK_WIN, fade_pals); far(BK_WIN, fade_pals);
  far(BK_WIN, nums_make);   /* (every mode's: the screen is off) */
  plate();
  far(BK_SPR, spr_frame); sat_show();
  far(BK_TILE, tk_prepare); far(BK_WIN, win_prepare);
  vdc_cr = 0x0008; vreg(5, vdc_cr);             /* the blank's interrupt only (the screen still off) */
  fwait();
  far(BK_TILE, tk_bat); far(BK_WIN, win_bat);
  bands();
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
  for (;;) {
    /* ---- the blank: what this frame shows (its sets made, its sprite table sent) ---- */
    fwait(); tmr_vbl(); PROF = 1;
    if (Z.lv != Z.lv_shown || Z.lv != Z.lv_sp) far(BK_WIN, fade_pals);
    bands();
    far(BK_TILE, slots_upload);
    far(BK_WIN, win_bat);
    far(BK_TILE, tk_bat);
    anim_step(Z.f);
    plate();
    if (Z.go == 1) patch(at3(SL_NOHINT_B, SL_NOHINT_O));
    if (Z.ck_do) far(BK_SPR, clock_cells);
    if (Z.done) break;
    PROF = 3;
    /* ---- the next frame ---- */
    Z.f++; Z.t++;
    if (Z.since < 255) Z.since++;
    step();                  /* (a change: since 0 this frame) */
    if (Z.go == 1) far(BK_WIN, nums_keep);   /* (before the go's sprites take the numbers' cells) */
    state();
    far(BK_TILE, tk_prepare);
    far(BK_SPR, ride_step);
    far(BK_WIN, win_prepare);
    far(BK_TILE, wheel_go);  /* (before the table: its step picked, made if need be) */
    far(BK_SPR, spr_frame);
    sat_show();
    PROF = 2;
  }
  vdc_cr = 0; vreg(5, 0);
  spl_n = 0;
  /* (the VRAM cleared: the stage's loading counts on the cells it does not load being empty, as after the title's) */
  for (u8 i = 0; i < 64; i++) om[i] = 0;
  vaddr(0); for (u16 i = 0; i < 1024; i++) { blk_src = om; blk_len = 64; vdc_copy(); }
  front_res = Z.done == 1;
  if (front_res) {
    __attribute__((section(".rom_bank64.rodata"))) static const u8 GM[4] = { 1, 0, 2, 0 };   /* (row → S.gm; the TUTORIAL rides as NORMAL) */
    S.gm = GM[Z.sel]; S.cont = Z.rec_cont[Z.sel < 3 ? Z.sel : 1];
    S.tut = Z.sel == 3 ? 3 : 0; S.tut_i = 0;   /* (the TUTORIAL: main.c, tut.c; 3: its music to start) */
    far(30, front_leave);
  }
}
