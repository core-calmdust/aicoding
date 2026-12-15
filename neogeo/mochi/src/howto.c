/* PETTANTAN! (NEOGEO) — HOW TO PLAY: the attract loop's demonstration of the tutorial (こあ2 2026-12-15「ネオジオの場合、
   ゲーム始まる前に自動で進むチュートリアル（デモ）みたいなのがあるといいかも」). After the title, a few of the tutorial's
   lessons play themselves from recorded pads (data/htpad.c, from data/howto.txt by tools/howto.js), the HUD reading
   HOW TO PLAY; each pass of the loop goes on with the next lessons (HT_SET), so all ten come round in turn. START
   (with a credit, or in free play) leaves it for the game as at the title; coins go in as anywhere else. Nothing is
   saved (not the tutorial's CLEARED, not the books), and DEMO SOUND OFF keeps it silent.
   Each lesson starts from the same state (its seed, frame 0) and plays its own recorded pad, a step for each of the
   game's frames, so it always plays the same. A test build with HTREC=1 plays one lesson with the pad
   tools/howto-rec.js puts in RAM instead (how the pads were found). */
#include "game.h"
#include "snd.h"
#include "ngdraw.h"
#include "gfx.h"
u8 svc_coinop(void), svc_credits(void), svc_quiet(void), svc_flash(void); void svc_noc(void);
extern void full_screen(void), load_stage(u8 fresh), scr_title_enter(void);
extern u8 snd_mute;
extern const u8 HT_PAD[];       /* data/htpad.c: each lesson's pad, (frames, buttons) pairs ending in 0 */
extern const u16 HT_OFF[];      /* where each lesson's pairs begin */

u8 ht_on;                       /* the demonstration is playing */
#ifdef HTREC
u8 ht_rec, ht_buf[1024];
#endif
static u8 ht_set, ht_first, ht_end, ht_lesson_now = 0xFF;
static const u8 *ht_p; static u8 ht_n, ht_prev;
/* the lessons each pass shows, in turn (about 15 s each): walking / jumping / ladders, the drum / dropping / the edges,
   the yokai (the tanuki, the wisp and the fan, the oni), the moon */
static const u8 HT_SETS[][2] = { { 0, 3 }, { 3, 6 }, { 6, 9 }, { 9, 10 } };
#define HT_NSETS (sizeof HT_SETS / sizeof HT_SETS[0])

static void ht_stop(void) {
  ht_on = 0; S.tut = 0; snd_mute = 0; ht_lesson_now = 0xFF;
}
/* a credit into the silent attract (svc.c svc_gate): the title, its song from the top */
void ht_wake(void) { if (ht_on) ht_stop(); snd_stop(); scr_title_enter(); }
/* the title's time is up: the demonstration in place of the cast, the cast after it */
void ht_start(void) {
  ht_first = HT_SETS[ht_set][0]; ht_end = HT_SETS[ht_set][1]; ht_set = (ht_set + 1) % HT_NSETS;
#ifdef HTREC
  ht_first = ht_rec; ht_end = ht_rec + 1;   /* (the recording: the lesson tools/howto-rec.js puts here) */
#endif
  snd_stop(); snd_mute = svc_quiet();
  S.stage = 0; S.round = 1; S.score = 0; S.lives = 3; S.nextLife = 1000000000UL; S.gm = GM_NORMAL; S.cont = 0; S.conts = 0;
  S.tut = 1; S.tut_i = ht_first; S.bon = 0; S.paused = 0; ht_on = 1; ht_lesson_now = 0xFF;
  load_stage(1); snd_play(DEF->music);
}
/* to the cast, as the title would have gone */
static void ht_finish(void) {
  ht_stop(); full_screen(); S.mode = M_CAST; S.t = 0;
  snd_stop(); if (!svc_quiet()) snd_play(MU_TITLE);
}
/* load_stage (game.c) at each lesson: 1 when the demonstration is over (the cast is up instead) */
u8 ht_lesson(void) {
  if (!ht_on) return 0;
  if (S.tut_i >= ht_end || S.tut_i == ht_lesson_now) { ht_finish(); return 1; }   /* (the same lesson again: a miss, never recorded) */
  ht_lesson_now = S.tut_i;
  S.seed = 0x50594E00UL + S.tut_i; S.frame = 0;
#ifdef HTREC
  ht_p = ht_buf;   /* (the recording: tools/howto-rec.js writes the pad being tried here) */
#else
  ht_p = HT_PAD + HT_OFF[S.tut_i];
#endif
  ht_n = 0; ht_prev = 0;
  return 0;
}
/* the tutorial's end (game.c end_tutorial): over, not saved */
u8 ht_tut_end(void) { if (!ht_on) return 0; ht_finish(); return 1; }

/* after pad_read: the player's START leaves for the game, the recorded pad plays */
void ht_pad(void) {
  u16 m;
  if (!ht_on) return;
  if (S.mode == M_CLEAR && S.t > 90) { ht_finish(); return; }   /* (the last lesson's TUTORIAL CLEAR: not its "pick a mode") */
  if (pad_p & B_ST) {
    if (svc_coinop() && !svc_credits()) svc_noc();   /* no credit: INSERT COIN flashes, the demonstration goes on */
    else {   /* the title's START, as if it were up (svc_gate takes the credit, scr_attract_step goes on to the select) */
      ht_stop(); snd_stop(); S.mode = M_TITLE; S.t = 0; S.bon = 0; S.paused = 0; return;
    }
  }
  {
    u16 sel = pad_p & B_SEL;   /* (SELECT is a coin in coin play) */
    /* one step of the pad a frame of the game (a frame the game runs late in still takes the next step: the pad is the
       game's own frames, so it plays the same however the slowdowns fall) */
    while (ht_p[0] && ht_n >= ht_p[0]) { ht_p += 2; ht_n = 0; }
    m = ht_p[0] ? ht_p[1] : 0; ht_n++;   /* (the buttons are the pad's own bits: B_UP..B_RT, B_B, B_C, B_A) */
    pad_p = (m & ~ht_prev) | sel; pad_r = ht_prev & ~m; pad_h = m; ht_prev = (u8)m;
  }
}

/* the HUD's word (draw.c): TUTORIAL 0; here HOW TO PLAY 1 taking turns with PUSH START 2 (INSERT COIN 3 without a
   credit in coin play, quicker while it is being asked for) */
u8 ht_word(void) {
  if (!ht_on) return 0;
  if (svc_flash()) return (vframe >> 3) & 1 ? 3 : 1;
  return (vframe >> 6) & 1 ? (svc_coinop() && !svc_credits() ? 3 : 2) : 1;
}
