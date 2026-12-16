/* GHOST TRAIN (NEOGEO) — the screens around the play: the attract (title, cast, scores), the mode select, the story,
   the continue, the game over, the name entry (game.js stepAttract … commitEntry, js/modesel.js stepSelect). Their
   pictures are the browser's (scr.c); here only what they do. */
#include "gt.h"
#include "snd.h"
FrontSt FS;
u32 hi_score(void) { return sav_scores(S.gm)[0].s; }
/* the attract from its title (game.js attractState), the title song on */
void attract(void) {
  memset(&S, 0, sizeof S); S.mode = M_TITLE; S.t = 0; FS.hl = 255;
  snd_stop(); if (!svc_quiet()) snd_play(SONG_TITLE);   /* (DEMO SOUND OFF: a silent attract, svc.c) */
}
void new_game(u8 gm) {
  memset(&S, 0, sizeof S);
  S.gm = gm; S.mode = M_OPENING; S.t = 0; S.sp = 0; S.stage = 0; S.round = 1; S.score = 0; S.lives = dip_lv0; S.nextLife = EXT1;
  S.seed = 0x1234567UL ^ vframe; S.cont = svc_cont(2);   /* (the browser: 1 at first, 2 from the third play on; an arcade cabinet has its credits. The DIP's
     LIVES and CONTINUE: svc.c) */
  sav_add_play(gm);
  snd_stop(); snd_play(SONG_STORY);
#ifdef STAGETEST
  S.stage = STAGETEST; load_stage(1);
#endif
#ifdef SCRTEST   /* straight into a screen: 1 the continue, 2 the game over (then the name entry), 3 THE END, 4 the manor map
  before stage 6 (SCRTEST 4 + 10 k: before stage k + 1) */
  load_stage(1); S.mode = M_PLAY;
  if (SCRTEST == 1) { S.mode = M_CONTINUE; S.t = 0; S.cs = 0; S.lives = 0; }
  else if (SCRTEST == 2) { S.score = 12340; game_over(); }
  else if (SCRTEST == 3) { S.score = 123450; S.mode = M_GAMEOVER; S.t = 0; S.fin = 1; snd_stop(); snd_play(SONG_ENDING); }
  else { S.stage = SCRTEST >= 10 ? SCRTEST / 10 : 5; S.mode = M_MAP; S.t = 0; }
#endif
}
/* the tutorial: ten short lessons on the first course's theme, the first stage's song held across them (game.js startTutorial) */
static void start_tutorial(void) {
  memset(&S, 0, sizeof S);
  S.gm = GM_NORMAL; S.tut = 1; S.tut_i = 0; S.stage = 0; S.round = 1; S.lives = 3; S.nextLife = 0xFFFFFFFFUL; S.seed = 0x7654321UL ^ vframe;
  load_stage(1); snd_stop(); snd_play(SONG_ST1);
}
/* the mode select (game.js selectMode): the last mode played, or TUTORIAL for someone who never played */
static void select_mode(void) {
  u8 g = sav_lastgm();
  memset(&S, 0, sizeof S); S.mode = M_SELECT; S.t = 0;
  memset(&FS, 0, sizeof FS); FS.hl = 255; FS.selT = -1;
  FS.sel = !sav_plays() && !sav_tut() ? 3 : g == GM_EASY ? 0 : g == GM_ARCADE ? 2 : 1;
}
void end_tutorial(u8 done) {
  if (done) sav_set_tut();
  if (svc_coinop()) { attract(); return; }   /* (coin play: a credit's tutorial, then the title, as PETTANTAN!'s) */
  select_mode(); if (done) FS.sel = 1;
  snd_stop(); snd_play(SONG_TITLE);
}
/* title 660 frames, cast and the best 10 480 each; the best 10 turns NORMAL, ARCADE, EASY. START: the mode select */
void step_attract(void) {
  s16 len = S.mode == M_TITLE ? 660 : 480;
  if (pad_p & B_ST) {   /* (svc_gate took a credit, or kept START from coming here without one) */
    u8 fx = svc_fixed_mode(); snd_sfx(SFX_COIN);
    if (fx) { svc_skip = 1; new_game(fx == 1 ? GM_EASY : fx == 3 ? GM_ARCADE : GM_NORMAL); return; }   /* (GAME MODE fixed: no select) */
    if (svc_demo_off() && !snd_playing()) snd_play(SONG_TITLE);   /* (DEMO SOUND OFF: the song starts at the select) */
    select_mode(); return; }
  if (S.mode == M_TITLE && (pad_p & (B_LF | B_RT))) { sav_set_lang(!lang_ja); snd_sfx(SFX_MOVE); }   /* the language (as PETTANTAN!'s) */
  if (S.t > len) {
    S.mode = S.mode == M_TITLE ? M_CAST : S.mode == M_CAST ? M_SCORES : M_TITLE; S.t = 0;
    if (S.mode == M_SCORES) { static const u8 B[3] = { GM_NORMAL, GM_ARCADE, GM_EASY }; FS.turn = FS.turn >= 2 ? 0 : FS.turn + 1; FS.board = B[FS.turn]; FS.hl = 255; }
  }
}

/* ---- the mode select (js/modesel.js): up/down choose (the cursor slides there over 8 frames), A/START confirms and a
   52-frame scene plays before the game starts (A again skips it); 20 s to choose, ticking over the last 5 ---- */
#define GOLEN 52
/* the cursor's row × 256 (it slides from where it was) */
s16 sel_cur(void) {
  s16 to = (s16)FS.sel << 8;
  if (FS.selT < 0) return to;
  return FS.from + (s16)(((s32)(to - FS.from) * ez_out(ez_k(S.t - FS.selT, 0, 8))) >> 8);
}
void step_select(void) {
  u8 old = FS.sel;
  if (FS.go) {
    FS.go++;
    if (FS.go > GOLEN || ((pad_p & (B_JUMP | B_ST)) && FS.go > 10)) { u8 i = FS.sel; FS.go = 0; if (i == 3) start_tutorial(); else new_game(i == 0 ? GM_EASY : i == 2 ? GM_ARCADE : GM_NORMAL); }
    return;
  }
  FS.clk++;
  if (svc_sel_frames()) { s16 left = (s16)svc_sel_frames() - (s16)FS.clk;   /* (the DIP's SELECT TIME: 20 s, 10, 30 or none) */
    if (left > 0 && left <= 300 && !umod32_16(left, 60)) snd_sfx(SFX_TICK);
    if (left <= 0) { FS.go = 1; FS.forced = 1; snd_sfx(SFX_COIN); return; } }
  if (pad_p & (B_UP | B_LF)) FS.sel = (FS.sel + 3) & 3;
  if (pad_p & (B_DN | B_RT)) FS.sel = (FS.sel + 1) & 3;
  /* (as the browser: where the cursor is, worked out with the new row and the last change's time: it hops there) */
  if (old != FS.sel) { FS.from = sel_cur(); FS.old = old; FS.selT = S.t; snd_sfx(SFX_MOVE); }
  if ((pad_p & (B_JUMP | B_ST)) && S.t > 6) { FS.go = 1; snd_sfx(SFX_COIN); }
  else if (pad_p & B_LIGHT) attract();
}

/* ---- the story (game.js stepStory): a panel types out (2 frames a letter), A fills it, A again or 220 frames on
   turns to the next; the opening's START skips it all ---- */
void step_story(void) {
  s16 full = scr_story_full(), np = S.mode == M_OPENING ? 3 : 2; u8 a = (pad_p & B_JUMP) != 0;
  if (S.mode == M_OPENING && (pad_p & B_ST) && S.t > 10) { S.stage = 0; load_stage(1); return; }
  if (a && S.t < full) { S.t = full; return; }
  if ((a && S.t > full) || S.t > full + 220) {
    S.sp++; S.t = 0;
    if (S.sp >= np) {
      if (S.mode == M_OPENING) { S.stage = 0; load_stage(1); }
      else if (easy()) { S.mode = M_GAMEOVER; S.t = 0; S.fin = 1; snd_play(SONG_ENDING); }
      else { S.bonusRun = 1; S.caught0 = S.caught; load_stage(1); }   /* the parade, then the next round */
    }
  }
}
void game_over(void) { S.mode = M_GAMEOVER; S.t = 0; snd_stop(); snd_play(SONG_OVER); }
/* after the game over (or THE END): the name entry when the score makes the table, else back to the attract */
void after_game(void) {
  if (S.score > sav_scores(S.gm)[9].s) { const char *n = sav_name(); S.mode = M_ENTRY; S.t = 0; S.name[0] = n[0]; S.name[1] = n[1]; S.name[2] = n[2]; S.ni = 0; snd_stop(); snd_play(SONG_ENTRY); }
  else attract();
}
/* the name entry (game.js stepEntry): up/right the next letter, down/left the one before, A the next place, B back,
   START done; 20 s, then the name as it stands */
static const char AL[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ.-&*";   /* (& ♥, * ★) */
static void commit_entry(void) {
  u8 gm = S.gm; u32 sc = S.score; u8 row = sav_commit(gm, S.name, sc);
  attract(); S.mode = M_SCORES; FS.board = gm; FS.hl = row;
}
void step_entry(void) {
  u8 k = 0, n = sizeof AL - 1; s16 left = 1200 - S.t;
  while (k < n && AL[k] != S.name[S.ni]) k++;
  if (k >= n) k = 0;
  if (pad_p & (B_UP | B_RT)) { k = k + 1 >= n ? 0 : k + 1; snd_sfx(SFX_MOVE); }
  if (pad_p & (B_DN | B_LF)) { k = k ? k - 1 : n - 1; snd_sfx(SFX_MOVE); }
  S.name[S.ni] = AL[k];
  if (pad_p & B_ST) { snd_sfx(SFX_SELECT); commit_entry(); return; }
  if (pad_p & B_JUMP) { snd_sfx(SFX_SELECT); if (++S.ni >= 3) { commit_entry(); return; } }
  if ((pad_p & B_LIGHT) && S.ni) { S.ni--; snd_sfx(SFX_MOVE); }
  if (left > 0 && left <= 300 && !umod32_16(left, 60)) snd_sfx(SFX_TICK);
  if (left <= 0) commit_entry();
}
/* CONTINUE? (game.js stepContinue): left / right pick YES or NO, a tick each second; ten seconds, or B, and it is over */
void step_continue(void) {
  if (pad_p & (B_LF | B_RT)) { S.cs ^= 1; snd_sfx(SFX_MOVE); }
  if (umod32_16(S.t, 60) == 1) snd_sfx(SFX_TICK);
  if (pad_p & (B_JUMP | B_ST)) {
    if (!S.cs) { if (!svc_pay()) return;   /* (coin play: a credit; none, INSERT COIN, YES does nothing) */
      if (S.cont < 9) S.cont--; S.conts++; S.lives = dip_lv0; S.score = 0; S.nextLife = EXT1; snd_sfx(SFX_COIN); spawn_at(S.cp); S.mode = M_INTRO; S.t = 60; snd_play(SONG_START); return; }
    game_over(); return;
  }
  if ((pad_p & B_LIGHT) || S.t > 600) game_over();
}
s16 nw_extra(void) { return 0; }
