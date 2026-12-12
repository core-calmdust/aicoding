/* PETTANTAN! (Mega Drive) — the screens around the game: title / cast / best 10 (the attract loop), mode select, name
   entry, THE END, and the story (opening, the throne, the two endings). Ports of game.js drawAttract, drawSelect,
   drawEntry, drawStory. Browser screens are 240 px tall; here they sit 8 px higher (the story 12 px). */
#include "game.h"
#include "gfx.h"
#include "texts.h"
#include "title.h"

#define FDY (-8)
extern u32 big_ram[];
static Canvas fc;                     /* the full-screen canvas */
static u16 fs_key;
void game_num(u32 v, char *o, u8 pad);

/* menu palettes: P0 and P1 hold the colours the menus draw with; P2, P3 stay the sprite palettes */
static const char MENU_P0[] = "0123567q89DEmxpC";
static const char MENU_P1[] = "01r4sFefihloyzAn";   /* slot 1 is the outline/shadow colour in every palette (cv_text shadows use it) */
static void set_menu_pal(void) {
  u8 i;
  for (i = 0; i < 16; i++) { char a = MENU_P0[i], b = MENU_P1[i]; pal_buf[i] = a == ' ' ? LETTER_MD[LIDX['I']] : LETTER_MD[LIDX[(u8)a]]; pal_buf[16 + i] = LETTER_MD[LIDX[(u8)b]]; }
  pal_buf[0] = 0; pal_buf[16] = 0;
  for (i = 0; i < 32; i++) pal_buf[32 + i] = PAL_SPR[i];
  pal_dirty = 1;
}
static u8 title_pal;
static u8 PCL_MENU[64], PCL_TITLE[64], pcl_ok;   /* cv_setup takes ~4 frames: each screen's table is made once */
static void menu_pcl(void) { if (!(pcl_ok & 1)) { cv_setup(0x0F); memcpy(PCL_MENU, PCL, 64); pcl_ok |= 1; } else memcpy(PCL, PCL_MENU, 64); cv_alt_reset(); }
static void title_pcl(void) { if (!(pcl_ok & 2)) { cv_setup(0x0F); memcpy(PCL_TITLE, PCL, 64); pcl_ok |= 2; } else memcpy(PCL, PCL_TITLE, 64); cv_alt_reset(); }
static void use_menu_pal(void) { if (title_pal) { set_menu_pal(); menu_pcl(); title_pal = 0; } }
void full_screen(void) {
  wait_vblank(); vdp_display(0);
  screen_kind = SK_FULL;
  set_menu_pal(); title_pal = 0;
  vdp_reg(18, 0); vdp_reg(17, 0);            /* no window */
  vdp_fill(VR_PLANEA, 0x1000, 0); vdp_fill(VR_PLANEB, 0x1000, 0);
  vdp_fill(VR_WINDOW, 0x100, 0);
  memset(planeA_shadow, 0, sizeof planeA_shadow);
  vdp_dma_now(VT_FONT * 32, FONT_TILES, 128 * 16);
  vdp_dma_now(VT_MISC * 32, MISC_TILES, 45 * 16);
  wait_vblank();
  menu_pcl();
  cv_init(&fc, VR_PLANEB, 0, 0, 40, 28, 1, big_ram, 0);
  spr_init(VT_SPR, 336);
  fs_key = 0xFFFF;
}
static void fs_show(void) { cv_flush(&fc); }
static void fs_on(void) { vdp_display(0); wait_vblank(); vdp_display(1); }   /* the full-canvas DMA goes up with the display off */

/* stars: game.js draws 60 (50 in the story) at fixed places, each dark one frame in seven (by 16-frame steps) */
static void stars(u8 n, s16 ymax, s16 dy, u16 t, u8 ca, u8 cb) {
  static s16 SX[60], SY[60]; static s16 sy_max; u8 i, ph = (t >> 4) % 7;
  if (sy_max != ymax) { for (i = 0; i < 60; i++) { SX[i] = (s16)((i * 97 + 13) % 320); SY[i] = (s16)((i * 61 + 7) % ymax); } sy_max = ymax; }
  for (i = 0; i < n; i++) { u8 on = ph != (u8)(7 - i % 7) % 7; cv_star(&fc, SX[i], SY[i] + dy, i % 3 ? ca : cb, on); }
}
/* ---- title / cast / scores ---- */
static u8 board_turn;
void scr_title_enter(void) { S.mode = M_TITLE; S.t = 0; S.tut = 0; S.bon = 0; S.paused = 0; full_screen(); snd_stop(); snd_play(MU_TITLE); }
void scr_attract_step(void) {
  u16 len = S.mode == M_TITLE ? 600 : 420;
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); scr_select_enter(); return; }
  if (S.mode == M_TITLE && (pad_p & (B_LF | B_RT))) { S.ja ^= 1; sav_set_lang(S.ja); snd_sfx(SFX_MOVE); fs_key = 0xFFFF; }
  if (S.t > len) {
    S.mode = S.mode == M_TITLE ? M_CAST : S.mode == M_CAST ? M_SCORES : M_TITLE; S.t = 0; fs_key = 0xFFFF;
    if (S.mode == M_SCORES) { board_turn = (board_turn + 1) % 3; S.board = board_turn == 0 ? GM_NORMAL : board_turn == 1 ? GM_ARCADE : GM_EASY; S.hlrank = 0xFF; }
  }
}
static void title_bg(void) {   /* the moon and the logo come ready-made (tools/title.js) */
  char b[48]; u8 n; const char *s; u16 i;
  const u16 *map = S.ja ? TITLE_MAP_JA : TITLE_MAP_EN; const u32 *tl = S.ja ? TITLE_TILES_JA : TITLE_TILES_EN;
  for (i = 0; i < 32; i++) pal_buf[i] = TITLE_PAL[i];
  pal_dirty = 1; title_pcl(); title_pal = 1;
  cv_clear(&fc);
  { u8 cx, cy; for (cy = 0; cy < TITLE_CH; cy++) for (cx = 0; cx < TITLE_CW; cx++) { u16 m = *map++, t;
    if (!m) continue;
    t = (u16)(TITLE_CY + cy) * 40 + TITLE_CX + cx;
    memcpy(fc.tiles + (t << 3), tl + (((m & 0x1FFF) - 1) << 3), 32); fc.tpal[t] = m >> 13; } }
  n = 0; s = "NORMAL "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_NORMAL)[0].s, b + n, 6); while (b[n]) n++; s = "  ARCADE "; while (*s) b[n++] = *s++; game_num(sav_scores(GM_ARCADE)[0].s, b + n, 6);
  cv_text(&fc, b, 160, 196 + FDY, PC('x'), 1, 1, 1);
  cv_text(&fc, "\003 2026 CALMDUST", 160, 222 + FDY, PC('8'), 1, 1, 1);
  cv_text(&fc, "FREE PLAY", 312, 222 + FDY, PC('9'), 2, 1, 0);
  cv_text(&fc, S.ja ? "\007 JP \006" : "\007 EN \006", 8, 222 + FDY, PC('9'), 0, 1, 0);
}
static void cast_row(u8 i) {
  static const char *const NM[6] = { "TSUKIMI", "KUROBANE", "YURARIN", "PONTAN", "AOBEE", "KORORIN" };
  static const char *const DS[6] = { "THE MOON RABBIT", "THE MOCHI KING'S BAILIFF", "HITODAMA - FAST, FOLLOWS YOU", "TANUKI - ROLLS AT YOU", "ONI - TOO BIG TO JUMP OVER", "DARUMA - JUMP OVER 100" };
  static const char CC[6] = { 'x', 'p', 'y', 'c', 'x', 'q' };
  s16 y = 40 + i * 28 + FDY;
  if (S.ja) { cv_wtext(&fc, TX_CAST_JA[i], 76, y - 4, PC(CC[i]), 0, -1); cv_text(&fc, DS[i], 76, y + 13, PC('8'), 0, 1, 1); }
  else { cv_text(&fc, NM[i], 76, y + 1, PC(CC[i]), 0, 1, 1); cv_text(&fc, DS[i], 76, y + 10, PC('8'), 0, 1, 1); }
}
static void score_row(u8 i, u16 t) {
  ScoreRow *R = sav_scores(S.board); s16 y = 44 + i * 17 + FDY; char b[8];
  u8 c = S.hlrank == i ? (((t >> 3) & 1) ? PC('m') : PC('7')) : i < 3 ? PC("mEn"[i]) : PC('6');
  b[0] = i == 9 ? '1' : ' '; b[1] = '0' + (i + 1) % 10; b[2] = '.'; b[3] = 0;
  cv_text(&fc, b, 76, y, c, 0, 1, 1); { char nm[4]; memcpy(nm, R[i].n, 3); nm[3] = 0; cv_text(&fc, nm, 116, y, c, 0, 1, 1); }
  game_num(R[i].s, b, 7); cv_text(&fc, b, 244, y, c, 2, 1, 1);
}
void scr_attract_draw(void) {
  u16 t = S.t; u16 key;
  spr_begin();
  if (S.mode == M_TITLE) {
    u8 i;
    key = 0x1000 | S.ja;
    if (fs_key != key) { title_bg(); fs_key = key; stars(60, 240, FDY, t, PC('3'), PC('5')); fs_show(); fs_on(); }
    if ((t & 15) == 0) { stars(60, 240, FDY, t, PC('3'), PC('5')); }
    /* PUSH START blinks */
    if ((t & 31) == 0) { cv_rect(&fc, 100, 176 + FDY, 120, 10, 0); if ((t >> 5) % 2 == 0) cv_text(&fc, "PUSH START", 160, 178 + FDY, PC('m'), 1, 1, 1); }
    spr_frame(F_PY_CHEER_X2, 92, 112 + FDY, 0);
    spr_frame(F_TG_IDLE0_X2 + ((t >> 4) & 1), 196, 96 + FDY, SF_H);
    for (i = 0; i < 5; i++) spr_frame(F_DANGO_P, 128 + i * 14, 140 + ((i + (t >> 3)) % 2) + FDY, 0);
  } else if (S.mode == M_CAST) {
    static const u16 FR[6] = { F_PY_STAND, F_TG_IDLE0, F_WISP0, F_TANUKI0, F_ONI0, F_DARUMA0 };
    static u8 drawn;
    u8 i, shown = 0;
    for (i = 0; i < 6; i++) if (t >= 20 + i * 30) shown = i + 1;
    key = 0x2000 | (S.ja << 5);
    if (fs_key != key) {
      use_menu_pal(); cv_clear(&fc);
      cv_text(&fc, "- CAST -", 160, 12 + FDY, PC('m'), 1, 2, 1);
      stars(60, 240, FDY, t, PC('3'), PC('5'));
      drawn = 0; fs_key = key; fs_show(); fs_on();
    }
    if (drawn < shown) { cast_row(drawn); drawn++; }
    else if (t == 221) { cv_text(&fc, "GET THE FAN - A = GUST", 160, 212 + FDY, PC('m'), 1, 1, 1); cv_text(&fc, "200  400  800  1600  3200", 160, 224 + FDY, PC('7'), 1, 1, 1); }
    else if ((t & 15) == 0) stars(60, 240, FDY, t, PC('3'), PC('5'));
    for (i = 0; i < drawn; i++) { s16 y = 40 + i * 28 + FDY; u16 f = FR[i];
      spr_frame(f, f == F_ONI0 || f == F_TG_IDLE0 ? 36 : 40, y - (f == F_ONI0 ? 8 : f == F_TG_IDLE0 ? 6 : 0), 0); }
  } else {
    key = 0x3000 | S.board;
    if (fs_key != key) {
      u8 i;
      use_menu_pal(); cv_clear(&fc);
      cv_text(&fc, "BEST 10", 160, 8 + FDY + 4, PC('m'), 1, 2, 1);
      cv_text(&fc, S.board == GM_ARCADE ? "ARCADE" : S.board == GM_EASY ? "EASY" : "NORMAL", 160, 28 + FDY + 2, S.board == GM_ARCADE ? PC('p') : S.board == GM_EASY ? PC('C') : PC('x'), 1, 1, 1);
      for (i = 0; i < 10; i++) score_row(i, t);
      stars(60, 240, FDY, t, PC('3'), PC('5'));
      fs_key = key; fs_show(); fs_on();
    } else if (S.hlrank < 10 && (t & 7) == 0) { cv_rect(&fc, 60, 44 + S.hlrank * 17 + FDY - 1, 200, 10, 0); score_row(S.hlrank, t); }
    else if ((t & 15) == 1) stars(60, 240, FDY, t, PC('3'), PC('5'));
  }
  fs_show();
  spr_end();
}

/* ---- mode select ---- */
void scr_select_enter(void) {
  u8 g = sav_lastgm(), fresh = !sav_plays() && !sav_tut();
  if (screen_kind != SK_FULL) full_screen();
  S.mode = M_SELECT; S.t = 0; S.sel = fresh ? 3 : g == GM_EASY ? 0 : g == GM_ARCADE ? 2 : 1; fs_key = 0xFFFF;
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
/* The four boxes are drawn once, in colour slots whose meaning the two palettes give: P0 = a box as it looks unselected,
   P1 = selected. Moving the cursor only changes which palette the box's cells use (no redrawing). For that the boxes sit
   4 px higher than the browser's, so that no cell row holds two boxes. */
#define SEL_Y0 (42 + FDY - 4)
static const char SEL_P0[] = "0109899m8";   /* 1 outline, 2 fill, 3 frame, 4 name, 5 line 2, 6 line 3, 7 heading, 8 footer */
static const char SEL_P1[] = "012mmx7m8";
static void sel_box(u8 i) {
  char c2[20] = "CONTINUE X ";
  const char *R[4][3] = { { "EASY", "CONTINUE X 2", "GENTLE YOKAI - 1 ROUND" }, { "NORMAL", c2, "UP TO 2" }, { "ARCADE", "NO CONTINUE", "+ KASA-OBAKE" }, { "TUTORIAL", "LEARN BY PLAYING", "10 SHORT LESSONS" } };
  s16 y = SEL_Y0 + i * 42;
  game_num(MIN(2, 1 + sav_plays() / 3), c2 + 11, 1);
  cv_rect(&fc, 48, y, 224, 38, 2);
  cv_frame(&fc, 48, y, 224, 38, 3);
  cv_text(&fc, R[i][0], 84, y + 5, 4, 0, 2, 1); cv_text(&fc, R[i][1], 84, y + 21, 5, 0, 1, 1); cv_text(&fc, R[i][2], 84, y + 29, 6, 0, 1, 1);
}
static void sel_mark(u8 i, u8 on) { s16 y = SEL_Y0 + i * 42; cv_tilepal(&fc, 6, y >> 3, 28, ((y + 37) >> 3) - (y >> 3) + 1, on); }
void scr_select_draw(void) {
  static u8 drawn_sel;
  u8 i; u16 key = 0x4000 | S.sel;
  spr_begin();
  if ((fs_key & 0xF000) != 0x4000) {
    for (i = 0; i < 16; i++) { pal_buf[i] = i < 9 ? LETTER_MD[LIDX[(u8)SEL_P0[i]]] : 0; pal_buf[16 + i] = i < 9 ? LETTER_MD[LIDX[(u8)SEL_P1[i]]] : 0; }
    pal_buf[0] = pal_buf[16] = 0; pal_dirty = 1; title_pal = 2;
    cv_clear(&fc);
    cv_text(&fc, "SELECT MODE", 160, 22 + FDY, 7, 1, 2, 1);
    for (i = 0; i < 4; i++) sel_box(i);
    cv_text(&fc, "B / START = GO", 160, 212 + FDY, 8, 1, 1, 1);
    sel_mark(S.sel, 1);
    fs_key = key; drawn_sel = S.sel; fs_show(); fs_on();
  } else if (fs_key != key) { sel_mark(drawn_sel, 0); sel_mark(S.sel, 1); drawn_sel = S.sel; fs_key = key; }
  spr_frame((S.t >> 4) & 1 ? F_PY_CHEER : F_PY_STAND, 58, SEL_Y0 + S.sel * 42 + 11, 0);
  fs_show();
  spr_end();
}

/* ---- name entry ---- */
static const char AL[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ.-\001\002";
void after_game(void) {
  ScoreRow *R = sav_scores(S.gm);
  if (S.score > R[9].s) {
    const char *nm = sav_name(); u8 i;
    full_screen();
    S.mode = M_ENTRY; S.t = 0; for (i = 0; i < 3; i++) S.name[i] = nm[i] ? nm[i] : 'A'; S.name[3] = 0; S.ni = 0; fs_key = 0xFFFF;
    snd_play(MU_ENTRY);
  } else { scr_title_enter(); }
}
static u8 al_ix(char c) { u8 i; for (i = 0; AL[i]; i++) if (AL[i] == c) return i; return 0; }
static void commit_entry(void) {
  ScoreRow *R; u8 i;
  sav_commit(S.gm, S.name, S.score);
  R = sav_scores(S.gm); S.hlrank = 0xFF;
  for (i = 0; i < 10; i++) if (R[i].s == S.score && R[i].n[0] == S.name[0] && R[i].n[1] == S.name[1] && R[i].n[2] == S.name[2]) { S.hlrank = i; break; }
  S.board = S.gm; S.mode = M_SCORES; S.t = 0; fs_key = 0xFFFF;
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
static void entry_letters(void) {
  u8 i;
  cv_rect(&fc, 130, 112 + FDY, 66, 26, 0);
  for (i = 0; i < 3; i++) { s16 x = 136 + i * 20; u8 on = i == S.ni; char c[2]; c[0] = S.name[i]; c[1] = 0; cv_text(&fc, c, x, 116 + FDY, on && ((S.t >> 3) & 1) ? PC('m') : PC('7'), 0, 2, 1); cv_rect(&fc, x, 134 + FDY, 14, 2, on ? PC('m') : PC('9')); }
}
void scr_entry_draw(void) {
  u16 key = 0x5000 | (S.ni << 8) | (((S.t >> 3) & 1) << 7) | (al_ix(S.name[0]) + al_ix(S.name[1]) * 3 + al_ix(S.name[2]) * 7) % 127;
  spr_begin();
  if ((fs_key & 0xF000) != 0x5000) {
    char b[16] = "SCORE ";
    use_menu_pal(); cv_clear(&fc);
    cv_text(&fc, "CONGRATULATIONS!", 160, 30 + FDY, PC('m'), 1, 2, 1);
    cv_text(&fc, "ENTER YOUR NAME", 160, 66 + FDY, PC('7'), 1, 1, 1);
    game_num(S.score, b + 6, 6); cv_text(&fc, b, 160, 84 + FDY, PC('x'), 1, 1, 1);
    entry_letters();
    cv_text(&fc, "\004\005 SELECT   B NEXT   A BACK", 160, 164 + FDY, PC('8'), 1, 1, 1); cv_text(&fc, "START = DONE", 160, 176 + FDY, PC('8'), 1, 1, 1);
    fs_key = key; fs_show(); fs_on();
  } else if (fs_key != key) { entry_letters(); fs_key = key; }
  spr_frame(F_PY_CHEER, 152, 190 + FDY, 0);
  fs_show();
  spr_end();
}

/* ---- THE END (EASY, after one round) ---- */
void scr_gameover_draw(void) {
  u16 key = 0x6000;
  spr_begin();
  if (screen_kind != SK_FULL) full_screen();
  if ((fs_key & 0xF000) != 0x6000) {
    char b[16] = "SCORE ";
    use_menu_pal(); cv_clear(&fc);
    { s16 w = cv_tw("THE END", 2) + 24; s16 y = 104 + 54 + FDY; cv_rect(&fc, 160 - w / 2, y, w, 26, PC_BLACK); cv_frame(&fc, 160 - w / 2, y, w, 26, PC('m')); cv_text(&fc, "THE END", 160, y + 6, PC('m'), 1, 2, 1); }
    cv_text(&fc, "THANK YOU FOR PLAYING!", 160, 196 + FDY, PC('x'), 1, 1, 1);
    game_num(S.score, b + 6, 6); cv_text(&fc, b, 160, 210 + FDY, PC('7'), 1, 1, 1);
    stars(60, 240, FDY, S.t, PC('3'), PC('5'));
    fs_key = key; fs_show(); fs_on();
  } else if ((S.t & 15) == 0) stars(60, 240, FDY, S.t, PC('3'), PC('5'));
  spr_frame((S.t >> 4) & 1 ? F_PY_CHEER_X2 : F_PY_STAND_X2, 144, 116 + FDY, 0);
  spr_frame(F_MOON_X4, 128, 40 + FDY, 0);
  fs_show();
  spr_end();
}

#ifdef BENCH
void bench(void) {
  u16 v0, k; u8 n = 0;
  full_screen();
#define B(expr) v0 = vframe; for (k = 0; k < 10; k++) { expr; } { u16 d = vframe - v0; SRAM_CTRL = 1; SRAM[(300 + n) * 2] = (u8)(d > 255 ? 255 : d); SRAM[(301 + n) * 2] = (u8)(d >> 8); SRAM_CTRL = 0; n += 2; }
  B(cv_clear(&fc))
  B(title_bg())
  B(cv_text(&fc, "NORMAL 030000  ARCADE 030000", 160, 188, PC('x'), 1, 1, 1))
  B(cv_text(&fc, "\003 2026 CALMDUST", 160, 222 + FDY, PC('8'), 1, 1, 1))
  B(stars(60, 240, FDY, k * 16, PC('3'), PC('5')))
  B(cv_flush(&fc))
  B(sel_box(1))
  for (;;) wait_vblank();
}
#endif
