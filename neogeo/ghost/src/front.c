/* GHOST TRAIN (NEOGEO) — the screens around the play: the attract (title, cast, scores), the mode select, the story,
   the continue, the game over, the name entry (game.js stepAttract … commitEntry). */
#include "gt.h"
#include "snd.h"
static u32 hiscore = 50000;
u32 hi_score(void) { return hiscore; }
void new_game(u8 gm) {
  memset(&S, 0, sizeof S);
  S.gm = gm; S.mode = M_OPENING; S.stage = 0; S.round = 1; S.score = 0; S.lives = 3; S.nextLife = EXT1;
#ifdef STAGETEST
  S.stage = STAGETEST;
#endif
  S.seed = 0x1234567UL ^ vframe; S.cont = 2;   /* (the browser: 1 at first, 2 from the third play on; an arcade cabinet has its credits) */
  load_stage(1);
#ifdef SCRTEST   /* straight into a screen: 1 the continue, 2 the game over */
  S.mode = M_PLAY;
  if (SCRTEST == 1) { S.mode = M_CONTINUE; S.t = 0; S.cs = 0; S.lives = 0; }
  else { S.score = 12340; game_over(); }
#endif
}
void step_attract(void) { }
void step_entry(void) { }
void step_select(void) { }
/* CONTINUE? (game.js stepContinue): left / right pick YES or NO, a tick each second; ten seconds, or B, and it is over */
void step_continue(void) {
  if (pad_p & (B_LF | B_RT)) { S.cs ^= 1; snd_sfx(SFX_MOVE); }
  if (umod32_16(S.t, 60) == 1) snd_sfx(SFX_TICK);
  if (pad_p & (B_JUMP | B_ST)) {
    if (!S.cs) { S.cont--; S.conts++; S.lives = 3; S.score = 0; S.nextLife = EXT1; snd_sfx(SFX_COIN); spawn_at(S.cp); S.mode = M_INTRO; S.t = 60; snd_play(SONG_START); return; }
    game_over(); return;
  }
  if ((pad_p & B_LIGHT) || S.t > 600) game_over();
}
void step_story(void) { load_stage(1); }
void game_over(void) { S.mode = M_GAMEOVER; S.t = 0; snd_stop(); snd_play(SONG_OVER); }
void after_game(void) { new_game(GM_NORMAL); }
void end_tutorial(u8 done) { (void)done; new_game(GM_NORMAL); }
s16 nw_extra(void) { return 0; }
