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
static void stars(s16 dy, u16 t) {
  u8 i, ph = (u8)((t >> 4) % 7);
  for (i = 0; i < 60; i++) { s16 x = (s16)((i * 97 + 13) % 320), y = (s16)((i * 61 + 7) % 240) + dy; u8 k = (u8)((ph + i) % 7);
    if (k && y >= 0 && y < 224) spr_frame(i % 3 ? F_DOT0_3 : F_DOT0_5, x, y, 0); }
}
/* ---- title / cast / scores ---- */
static u8 board_turn, title_ja = 0xFF;
void scr_title_enter(void) { S.mode = M_TITLE; S.t = 0; S.tut = 0; S.bon = 0; S.paused = 0; full_screen(); title_ja = 0xFF; snd_stop(); snd_play(MU_TITLE); }
void scr_attract_step(void) {
  u16 len = S.mode == M_TITLE ? 600 : 420;
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); scr_select_enter(); return; }
  if (S.mode == M_TITLE && (pad_p & (B_LF | B_RT))) { S.ja ^= 1; sav_set_lang(S.ja); snd_sfx(SFX_MOVE); }
  if (S.t > len) {
    S.mode = S.mode == M_TITLE ? M_CAST : S.mode == M_CAST ? M_SCORES : M_TITLE; S.t = 0;
    if (S.mode == M_SCORES) { board_turn = (board_turn + 1) % 3; S.board = board_turn == 0 ? GM_NORMAL : board_turn == 1 ? GM_ARCADE : GM_EASY; S.hlrank = 0xFF; }
  }
}
static void score_row(u8 i, u16 t) {
  ScoreRow *R = sav_scores(S.board); s16 y = 44 + i * 17 + FDY; char b[8], nm[4];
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
    if ((t >> 5) % 2 == 0) spr_frame(F_M_PUSH, 0, 0, 0);
    s = "NORMAL "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_NORMAL)[0].s, b + n, 6); while (b[n]) n++; s = "  ARCADE "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_ARCADE)[0].s, b + n, 6);
    spr_text(b, 160, 196 + FDY, TP_x_, 1, 1, 1);
    spr_frame(F_PY_CHEER_X2, 92, 112 + FDY, 0);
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
      spr_frame(F_M_BEST, 0, 0, 0);
      spr_frame(S.board == GM_ARCADE ? F_M_BOARD_ARCADE : S.board == GM_EASY ? F_M_BOARD_EASY : F_M_BOARD_NORMAL, 0, 0, 0);
      for (i = 0; i < 10; i++) score_row(i, t);
    }
  }
  stars(FDY, t);
  spr_end();
}

/* ---- mode select ---- */
void scr_select_enter(void) {
  u8 g = sav_lastgm(), fresh = !sav_plays() && !sav_tut();
  if (screen_kind != SK_FULL) full_screen();
  bg_hide(); title_ja = 0xFF;
  S.mode = M_SELECT; S.t = 0; S.sel = fresh ? 3 : g == GM_EASY ? 0 : g == GM_ARCADE ? 2 : 1;
}
void scr_select_step(void) {
  if (pad_p & (B_UP | B_LF)) { S.sel = (S.sel + 3) % 4; snd_sfx(SFX_MOVE); }
  if (pad_p & (B_DN | B_RT)) { S.sel = (S.sel + 1) % 4; snd_sfx(SFX_MOVE); }
  if ((pad_p & (B_B | B_C | B_ST)) && S.t > 6) {
    snd_sfx(SFX_SELECT);
    if (S.sel == 3) { start_tutorial(); return; }
    new_game(S.sel == 0 ? GM_EASY : S.sel == 2 ? GM_ARCADE : GM_NORMAL);
  }
}
void scr_select_draw(void) {
  u8 i, cs = (u8)MIN(2, 1 + sav_plays() / 3);
  spr_begin();
  spr_frame((S.t >> 4) & 1 ? F_PY_CHEER : F_PY_STAND, 58, 42 + S.sel * 42 + 11 + FDY, 0);
  spr_frame(F_M_SEL, 0, 0, 0);
  for (i = 0; i < 4; i++) { u8 on = S.sel == i; u16 f = i == 0 ? F_M_SEL0_0 + on : i == 1 ? (on ? F_M_SEL1_1_1 : F_M_SEL1_0_1) + (cs - 1) : i == 2 ? F_M_SEL2_0 + on : F_M_SEL3_0 + on; spr_frame(f, 0, 0, 0); }
  spr_end();
}

/* ---- name entry ---- */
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
  snd_play(MU_TITLE);
}
void scr_entry_step(void) {
  u8 n = sizeof AL - 1, k = al_ix(S.name[S.ni]);
  if (pad_p & (B_UP | B_RT)) { k = (k + 1) % n; snd_sfx(SFX_MOVE); }
  if (pad_p & (B_DN | B_LF)) { k = (k + n - 1) % n; snd_sfx(SFX_MOVE); }
  S.name[S.ni] = AL[k];
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); commit_entry(); return; }
  if (pad_p & (B_B | B_C)) { snd_sfx(SFX_SELECT); S.ni++; if (S.ni >= 3) { commit_entry(); return; } }
  if ((pad_p & B_A) && S.ni > 0) { S.ni--; snd_sfx(SFX_MOVE); }
  if (S.t > 3600) commit_entry();
}
void scr_entry_draw(void) {
  u8 i; char b[16] = "SCORE ";
  spr_begin();
  for (i = 0; i < 3; i++) { s16 x = 136 + i * 20; u8 on = i == S.ni; char c[2]; c[0] = S.name[i]; c[1] = 0;
    spr_text(c, x, 116 + FDY, on && ((S.t >> 3) & 1) ? TP_m_ : TP_C7, 0, 2, 1); spr_frame(on ? F_M_BAR_M : F_M_BAR_9, x, 134 + FDY, 0); }
  game_num(S.score, b + 6, 6); spr_text(b, 160, 84 + FDY, TP_x_, 1, 1, 1);
  spr_frame(F_M_ENTRY, 0, 0, 0);
  spr_frame(F_PY_CHEER, 152, 190 + FDY, 0);
  spr_end();
}

/* ---- THE END (EASY, after one round) ---- */
void scr_gameover_draw(void) {
  char b[16] = "SCORE ";
  if (screen_kind != SK_FULL) full_screen();
  spr_begin();
  game_num(S.score, b + 6, 6); spr_text(b, 160, 210 + FDY, TP_C7, 1, 1, 1);
  spr_frame(F_M_END, 0, 0, 0);
  spr_frame((S.t >> 4) & 1 ? F_PY_CHEER_X2 : F_PY_STAND_X2, 144, 116 + FDY, 0);
  spr_frame(F_MOON_X4, 128, 40 + FDY, 0);
  stars(FDY, S.t);
  spr_end();
}
