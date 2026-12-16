/* PETTANTAN! (NEOGEO) — the screens around the game: title / cast / best 10 (the attract loop), mode select, name entry,
   THE END. game.js drawAttract, drawSelect, drawEntry: the fixed parts are frames made from the browser's own drawing
   (tools/ngart3.js), the scores and names are sprite text, the stars are dots. Browser screens are 240 px tall; here
   they sit 8 px higher (as on the Mega Drive). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"

#define FDY (-8)
void game_num(u32 v, char *o, u8 pad);

void full_screen(void) {
  spr_begin(); spr_end(); wait_vblank();
  bg_hide(); fix_clear_now();
  screen_kind = SK_FULL;
}
/* 60 stars at the browser's places, each dark one 16-frame step in seven (behind everything: draw them last) */
/* (their places and twinkles worked out once: three divisions a star every frame cost the title most of a frame) */
static s16 st_x[60], st_y[60]; static u8 st_k[60], st_ok;
static void stars(s16 dy, u16 t) {
  u8 i, ph = (u8)umod32_16(t >> 4, 7);
  if (!st_ok) { for (i = 0; i < 60; i++) { st_x[i] = (s16)((i * 97 + 13) % 320); st_y[i] = (s16)((i * 61 + 7) % 240); st_k[i] = i % 7; } st_ok = 1; }
  for (i = 0; i < 60; i++) { s16 y = st_y[i] + dy; u8 k = ph + st_k[i]; if (k >= 7) k -= 7;
    if (k && y >= 0 && y < 224) spr_frame(i % 3 ? F_DOT0_3 : F_DOT0_5, st_x[i], y, 0); }
}
/* ---- title / cast / scores ---- */
static u8 board_turn, title_ja = 0xFF;
u8 svc_coinop(void), svc_credits(void), svc_flash(void), svc_quiet(void);
void scr_title_enter(void) { S.mode = M_TITLE; S.t = 0; S.tut = 0; S.bon = 0; S.paused = 0; full_screen(); title_ja = 0xFF; snd_stop(); if (!svc_quiet()) snd_play(MU_TITLE); }   /* (DEMO SOUND OFF: silent, svc.c) */
void scr_attract_step(void) {
  u16 len = S.mode == M_TITLE ? 600 : 420;
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); scr_select_enter(); return; }
  if (S.mode == M_TITLE && (pad_p & (B_LF | B_RT))) { S.ja ^= 1; sav_set_lang(S.ja); snd_sfx(SFX_MOVE); }
  if (S.t > len) {
    if (S.mode == M_TITLE) { extern void ht_start(void); ht_start(); return; }   /* HOW TO PLAY, then the cast (howto.c) */
    S.mode = S.mode == M_CAST ? M_SCORES : M_TITLE; S.t = 0;
    if (S.mode == M_SCORES) { board_turn = (board_turn + 1) % 3; S.board = board_turn == 0 ? GM_NORMAL : board_turn == 1 ? GM_ARCADE : GM_EASY; S.hlrank = 0xFF; }
  }
}
/* the best 10 sits 14 px lower than the browser's (whose top is the screen's top here): centred, with room above it
   (こあ 2026-12-16「上にピッタリくっついているので、中央寄せな感じで上に少し余裕を」) */
#define BEST_DY 14
static void score_row(u8 i, u16 t) {
  ScoreRow *R = sav_scores(S.board); s16 y = 44 + i * 17 + FDY + BEST_DY; char b[8], nm[4];
  static const u8 TOP[3] = { TP_m_, TP_E, TP_n_ };
  u8 c = S.hlrank == i ? (((t >> 3) & 1) ? TP_m_ : TP_C7) : i < 3 ? TOP[i] : TP_C6;
  b[0] = i == 9 ? '1' : ' '; b[1] = '0' + (i + 1) % 10; b[2] = '.'; b[3] = 0;
  spr_text(b, 76, y, c, 0, 1, 1); memcpy(nm, R[i].n, 3); nm[3] = 0; spr_text(nm, 116, y, c, 0, 1, 1);
  game_num(R[i].s, b, 7); spr_text(b, 244, y, c, 2, 1, 1);
}
void scr_attract_draw(void) {
  u16 t = S.t; u8 i;
  spr_begin();
  if (S.mode == M_TITLE) {
    char b[48]; u8 n = 0; const char *s;
    if (title_ja != S.ja) { title_ja = S.ja; bg_show(NG_PIC[S.ja ? PIC_TITLE_JA : PIC_TITLE_EN], 1); }
    /* PUSH START, or INSERT COIN in coin play without a credit (faster when START was refused); FREE PLAY or CREDIT nn
       bottom right (the arcade's BB.startTxt / coinTxt) */
    if (svc_coinop() && !svc_credits()) { if (((t >> (svc_flash() ? 3 : 5)) & 1) == 0) spr_text("INSERT COIN", 160, 178 + FDY, TP_m_, 1, 1, 1); }
    else if ((t >> 5) % 2 == 0) spr_frame(F_M_PUSH, 0, 0, 0);
    if (svc_coinop()) { char c[12] = "CREDIT "; u8 k = svc_credits(); c[7] = '0' + k / 10; c[8] = '0' + k % 10; c[9] = 0; spr_text(c, 312, 222 + FDY, TP_C9, 2, 1, 0); }
    else spr_text("FREE PLAY", 312, 222 + FDY, TP_C9, 2, 1, 0);
    /* the rank over it when the DIP is off NORMAL, as the arcade's titles (core.js rankLine; こあ2 2026-12-16「ランクを変えた時に
       タイトル画面にランクが表示されるように（AC、ネオジオ）」) */
    if (svc_diff() != 3) {
      static const char *const RN[8] = { "EASIEST", "EASIER", "EASY", "NORMAL", "HARD", "HARDER", "VERY HARD", "HARDEST" };
      char r[24] = "RANK "; u8 k = 5; const char *q = RN[svc_diff() & 7]; r[k++] = '1' + (svc_diff() & 7); r[k++] = ' '; while (*q) r[k++] = *q++; r[k] = 0;
      spr_text(r, 312, 212 + FDY, TP_C9, 2, 1, 0);
    }
    s = "NORMAL "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_NORMAL)[0].s, b + n, 6); while (b[n]) n++; s = "  ARCADE "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_ARCADE)[0].s, b + n, 6);
    spr_text(b, 160, 196 + FDY, TP_x_, 1, 1, 1);
    /* Tsukimi's hands go up and down with Kurobane's blink (the same beat, (t >> 4) & 1; こあ2 2026-12-13) */
    spr_frame((t >> 4) & 1 ? F_PY_CHEER1_X2 : F_PY_CHEER_X2, 92, 112 + FDY, 0);
    spr_frame(F_TG_IDLE0_X2 + ((t >> 4) & 1), 196, 96 + FDY, SF_H);
    for (i = 0; i < 5; i++) spr_frame(F_DANGO_P, 128 + i * 14, 140 + ((i + (t >> 3)) % 2) + FDY, 0);
  } else {
    if (title_ja != 0xFE) { title_ja = 0xFE; bg_hide(); }
    if (S.mode == M_CAST) {
      static const u16 FR[6] = { F_PY_STAND, F_TG_IDLE0, F_WISP0, F_TANUKI0, F_ONI0, F_DARUMA0 };
      spr_frame(F_M_CAST, 0, 0, 0);
      for (i = 0; i < 6; i++) { s16 y = 40 + i * 28 + FDY; u16 f = FR[i];
        if (t < 20 + i * 30) break;
        spr_frame((S.ja ? F_M_CAST_JA0 : F_M_CAST_EN0) + i, 0, 0, 0);
        spr_frame(f, f == F_ONI0 || f == F_TG_IDLE0 ? 36 : 40, y - (f == F_ONI0 ? 8 : f == F_TG_IDLE0 ? 6 : 0), 0); }
      if (t > 220) spr_frame(F_M_CAST_FOOT, 0, 0, 0);
    } else {
      spr_frame(F_M_BEST, 0, BEST_DY, 0);
      spr_frame(S.board == GM_ARCADE ? F_M_BOARD_ARCADE : S.board == GM_EASY ? F_M_BOARD_EASY : F_M_BOARD_NORMAL, 0, BEST_DY, 0);
      for (i = 0; i < 10; i++) score_row(i, t);
    }
  }
  stars(FDY, t);
  spr_end();
}

/* ---- mode select: select.c ---- */

/* ---- name entry ---- */
/* 20 s to enter it, on the mode select's clock (select.c ms_clock), ticking over the last 5; at 0 the name is taken as it
   stands (the arcade's js/modesel.js entryTick, こあ 2026-12-16) */
#define ENTRY_T (20 * 60)
void ms_clock(u16 f, u16 lim);
static const char AL[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ.-\001\002";
void after_game(void) {
  ScoreRow *R = sav_scores(S.gm);
  if (S.score > R[9].s) {
    const char *nm = sav_name(); u8 i;
    full_screen();
    S.mode = M_ENTRY; S.t = 0; for (i = 0; i < 3; i++) S.name[i] = nm[i] ? nm[i] : 'A'; S.name[3] = 0; S.ni = 0;
    snd_play(MU_ENTRY);
  } else { scr_title_enter(); }
}
static u8 al_ix(char c) { u8 i; for (i = 0; AL[i]; i++) if (AL[i] == c) return i; return 0; }
static void commit_entry(void) {
  ScoreRow *R; u8 i;
  sav_commit(S.gm, S.name, S.score);
  R = sav_scores(S.gm); S.hlrank = 0xFF;
  for (i = 0; i < 10; i++) if (R[i].s == S.score && R[i].n[0] == S.name[0] && R[i].n[1] == S.name[1] && R[i].n[2] == S.name[2]) { S.hlrank = i; break; }
  S.board = S.gm; S.mode = M_SCORES; S.t = 0;
  if (svc_quiet()) snd_stop(); else snd_play(MU_TITLE);
}
void scr_entry_step(void) {
  u8 n = sizeof AL - 1, k = al_ix(S.name[S.ni]);
  if (pad_p & (B_UP | B_RT)) { k = (k + 1) % n; snd_sfx(SFX_MOVE); }
  if (pad_p & (B_DN | B_LF)) { k = (k + n - 1) % n; snd_sfx(SFX_MOVE); }
  S.name[S.ni] = AL[k];
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); commit_entry(); return; }
  if (pad_p & (B_B | B_C)) { snd_sfx(SFX_SELECT); S.ni++; if (S.ni >= 3) { commit_entry(); return; } }
  if ((pad_p & B_A) && S.ni > 0) { S.ni--; snd_sfx(SFX_MOVE); }
  if (S.t >= ENTRY_T) { commit_entry(); return; }
  { u16 left = ENTRY_T - S.t; if (left <= 300 && umod32_16(left, 60) == 0) snd_sfx(SFX_TICK); }
}
void scr_entry_draw(void) {
  u8 i; char b[16] = "SCORE ";
  spr_begin();
  ms_clock(S.t < ENTRY_T ? ENTRY_T - S.t : 0, ENTRY_T);
  for (i = 0; i < 3; i++) { s16 x = 136 + i * 20; u8 on = i == S.ni; char c[2]; c[0] = S.name[i]; c[1] = 0;
    spr_text(c, x, 116 + FDY, on && ((S.t >> 3) & 1) ? TP_m_ : TP_C7, 0, 2, 1); spr_frame(on ? F_M_BAR_M : F_M_BAR_9, x, 134 + FDY, 0); }
  game_num(S.score, b + 6, 6); spr_text(b, 160, 84 + FDY, TP_x_, 1, 1, 1);
  spr_frame(F_M_ENTRY, 0, 0, 0);
  spr_frame(F_PY_CHEER, 152, 190 + FDY, 0);
  spr_end();
}

/* THE END: between.c */
