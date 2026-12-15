/* GHOST TRAIN (NEOGEO) — the screens around the play: the attract (title, cast, scores), the mode select, the story,
   the continue, the game over, the name entry (game.js stepAttract … commitEntry). */
#include "gt.h"
#include "snd.h"
static u32 hiscore = 50000;
u32 hi_score(void) { return hiscore; }
void new_game(u8 gm) {
  memset(&S, 0, sizeof S);
  S.gm = gm; S.mode = M_OPENING; S.stage = 0; S.round = 1; S.score = 0; S.lives = 3; S.nextLife = 20000;
#ifdef STAGETEST
  S.stage = STAGETEST;
#endif
  S.seed = 0x1234567UL ^ vframe; S.cont = gm == GM_ARCADE ? 0 : 2;
  load_stage(1);
}
void step_attract(void) { }
void step_entry(void) { }
void step_select(void) { }
void step_continue(void) {
  if (pad_p & (B_JUMP | B_ST)) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = 20000; spawn_at(S.cp); S.mode = M_INTRO; S.t = 60; snd_play(SONG_START); return; }
  if (S.t > 600) game_over();
}
void step_story(void) { load_stage(1); }
void game_over(void) { S.mode = M_GAMEOVER; S.t = 0; snd_stop(); snd_play(SONG_OVER); }
void after_game(void) { new_game(GM_NORMAL); }
void end_tutorial(u8 done) { (void)done; new_game(GM_NORMAL); }
s16 nw_extra(void) { return 0; }
