/* PETTANTAN! (Mega Drive) — the game: a port of bitbox/games/mochi/game.js. Positions are FX (1/256 px) unless noted. */
#ifndef GAME_H
#define GAME_H
#include "md.h"
#include "phys.h"
#include "stages.h"
#include "canvas.h"
#include "spr.h"
#include "snd.h"

enum { M_TITLE, M_CAST, M_SCORES, M_SELECT, M_OPENING, M_ENDING, M_ESERVE, M_ETEAR, M_ENTRY,
       M_INTRO, M_READY, M_PLAY, M_DYING, M_CLEAR, M_CONTINUE, M_GAMEOVER, M_BINTRO, M_BPLAY, M_BEND };
enum { GM_EASY, GM_NORMAL, GM_ARCADE };
/* enemy states */
enum { ES_WAIT, ES_SPAWN, ES_WALK, ES_CLIMB, ES_STUN, ES_KICKED, ES_FALL, ES_FLY, ES_CROUCH, ES_ROLL, ES_HOP,
       ES_AIR, ES_WOB, ES_LAD };
#define WOB_T 48
#define ST_SINK 9
#define MAX_EN 16
#define MAX_DAR 6
#define MAX_FX 40
#define MAX_POPS 8
#define MAX_WINDS 3
typedef struct {
  u8 type, st, pre, used;
  s8 dir, cdir;
  s32 x, y, vx, vy;
  u16 t, wait, stunT;
  s16 hx, hy;                 /* home (px) */
  s16 tgtT; u8 cool;
  u8 has_tgt; s16 tgt_x; s8 tgt_lad; s8 tgt_dir;
  u8 lad_c; s16 lad_cx;
  s16 roll; u8 swoop; u16 hops; u8 over;
  s32 rel; u8 relset;
  /* daruma */
  s32 rot, spd; u8 hot, back, dead; s16 run, runFor, wt; s16 lastLad;
} Actor;
enum { FK_DUST, FK_SPARK, FK_LEAF, FK_SOUP };
typedef struct { u8 k, c; s16 t; s32 x, y, vx, vy; s16 ph; } Fx;
typedef struct { s32 x, y; s16 t; u8 col; char s[8]; } Pop;
typedef struct { s16 x, y; s8 dir; s16 t; u8 seed; } Wind;
typedef struct {
  u8 mode, gm, ja; u16 t;
  u8 stage, round, lives, cont, conts; u32 score, nextLife;
  u32 frame, stageF;
  u8 got[MAX_DANGO] __attribute__((aligned(2))); s16 bonus;   /* read 4 at a time */ u8 itemsShown, hurry, tmode; u8 fanGot[MAX_FANS];   /* tmode: TIME after a TIME OVER (not a bonus) */
  Player P; u8 inv; u8 fanT;
  Actor en[MAX_EN]; u8 nen; Actor dar[MAX_DAR];
  Fx fx[MAX_FX]; Pop pops[MAX_POPS]; Wind winds[MAX_WINDS];
  u8 chain, chainT, kick; u8 kickT; s16 pow; u8 gcd;
  u8 gust_on; s16 gust_x, gust_y; s8 gust_dir; s16 gust_t;
  u8 tg_st; u16 tg_t, tg_next;
  u8 moon_on; s16 moon_x, moon_y; u16 moon_t;
  u8 onibi_on; s32 ob_x, ob_y; s16 ob_stun; u16 ob_t;
  u8 item_on; s16 item_x, item_y, item_t; u8 item_kind;
  u16 clearT; u8 shake; u8 fin; u8 cs;
  /* CONTINUE? / GAME OVER as little scenes (the arcade's screens.js):
     YES (frames since, 0xFF none), the avalanche of bills (frames since it began, 0xFF none), when the count stopped
     (0xFFFF none), came through the avalanche, bills thrown */
  u8 cyes, crush, crushed, thrown; u16 cend;
  u8 sp, ec; u8 sel; u8 board; u8 hlrank;
  /* tutorial */
  u8 tut, tut_i, tut_ok, tut_hop, tut_kick; u16 tut_okT;
  /* bonus stage */
  u8 bon; s16 b_t; u8 b_n, b_res, b_lv; s32 b_aT; s16 b_sink; u8 b_on; u8 b_got[40]; u16 b_ph, b_inc; s8 b_off[N_SWAY_ROWS];
  s32 pad_d[3], pad_v[3];
  /* entry */
  char name[4]; u8 ni;
  u32 seed;
  u8 paused;
} State;
extern State S;
extern Level L;
extern const StageDef *DEF;
u16 rnd16(void);
s16 powT(void);
u8 mallet_cycle(const Mallet *m);           /* 0..65535 */
void game_init(void);
void game_frame(void);
/* screens.c */
void scr_title_enter(void);
void scr_attract_step(void);
void scr_attract_draw(void);
void scr_select_enter(void);
void scr_select_step(void);
void scr_entry_step(void);
void scr_story_step(void);
void scr_story_draw(void);
void scr_story_enter(void);
void after_game(void);
void new_game(u8 gm);
void start_tutorial(void);
void start_bonus(void);
s16 bonus_dx(u8 i);
void load_stage(u8 fresh);
/* save.c */
typedef struct { char n[4]; u32 s; } ScoreRow;
void sav_init(void);
ScoreRow *sav_scores(u8 gm);
void sav_commit(u8 gm, const char *name, u32 score);
u16 sav_plays(void); void sav_add_play(u8 gm);
u8 sav_tut(void); void sav_set_tut(void);
u8 sav_lastgm(void);
const char *sav_name(void);
u8 sav_lang(void); void sav_set_lang(u8 ja);
extern u8 screen_kind;
enum { SK_NONE, SK_PLAY, SK_FULL, SK_STORY, SK_SEL, SK_BOOT };   /* SK_BOOT: the BITBOX boot logo (boot.c) */   /* SK_SEL: the mode select (select.c: line scroll, the window plane) */
void play_screen(u8 lv);   /* lv = index into LEVEL_GFX */
void full_screen(void);
#endif
