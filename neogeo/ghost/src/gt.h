/* GHOST TRAIN (NEOGEO) — the game's state and logic (the browser version's game.js, bitbox/games/ghost, in C with
   fixed point: claude/neogeo-ghost-spec.md). Names follow game.js so the two can be read side by side. */
#ifndef GT_H
#define GT_H
#include "md.h"
#include "fxm.h"
#include "stages.h"

/* ---- the cart (physics.js) ---- */
typedef struct { fx x, y, vx, vy; s8 rail; u8 coy, buf, jumping; u16 air; s16 inv; fx dvx, dvy; s16 rot; } Cart;
/* phys.c */
typedef struct { fx y, s; } RailAt;
RailAt rail_at(const Rail *r, fx x);
fx rail_y(const Rail *r, fx x);
typedef struct { u8 l, r, u, d, jp, jh; } Inp;
#define EV_JUMP 1
#define EV_LAND 2
#define EV_FORK 4
#define EV_OFF 8
#define EV_CLACK 16
u8 phys_step(Cart *C, const Inp *in, const Course *L);
void phys_new_cart(Cart *C, const Course *L, fx x);
s8 rail_below(const Course *L, fx x, fx y, fx *ry);   /* the rail under x nearest below y (-1 none), its y */
extern fx spd_cruise, spd_fast, spd_slow;            /* the course's speeds this round (stages.js setSpeeds) */

/* ---- ghosts, shots, particles, pops ---- */
#define NOPOS ((fx)0x80000000)   /* no position (add_score without a pop) */
enum { GK_SHEET, GK_POP, GK_IMP, GK_PEEK, GK_BAL, GK_SPLASH, GK_COMET, GK_FRAME, GK_SPIDER, GK_ORB, N_GK };
typedef struct { u8 cap; u16 pts; u8 r; } GhDef;
extern const GhDef GH[N_GK];
enum { GS_NONE, GS_CAUGHT, GS_WAIT, GS_AIR, GS_SIT, GS_HOP, GS_DOWN, GS_FLOAT, GS_FRAME, GS_FLY, GS_DROP, GS_YO };
typedef struct {
  u8 k, st, lit, fix, i, n, gone, gi, pack; s16 t, t0, t2, ct, ph;
  fx x, y, by, cap, sp, vx, vy, peak, sx, fx_, fy, y0, yd, ty, ry;
} Ghost;
enum { SK_BALL, SK_ORB, SK_CELL, SK_FURN, SK_HAND, SK_SHELL, SK_EMBER, SK_COG, SK_BOLT, N_SK };
typedef struct {
  u8 k, gone, land, kind, hop, ride, c; s16 t, cap, T, bump, ph;
  fx x, y, vx, vy, g, sx, tx, ty, y0, by, ry, rot, lx;
} Shot;
typedef struct { u8 k, c; s16 t; fx x, y, vx, vy; } Fx;      /* k 0 spark, 1 confetti */
typedef struct { s16 t; u8 msg, c; fx x, y; u32 n; } Pop;   /* msg POP_*: a word, or a number (n) */
enum { POP_NUM, POP_GOTCHA, POP_CHECK, POP_POWER, POP_ALLCAUGHT, POP_1UP, POP_SPEEDUP, POP_OK, POP_TRYAGAIN, POP_OUTOFPOWER,
       POP_BOSS0, POP_BOSS1, POP_BOSS2, POP_BOSS3, N_POP };
#define MAX_GH 32
#define MAX_SH 40
#define MAX_FX 64
#define MAX_POP 12
enum { WHY_FALL, WHY_GHOST };
enum { TR_TICKETS, TR_GHOSTS, TR_BATTERY, TR_TIME, TR_GHOSTBONUS, TR_NOMISS, TR_PERFECT };
typedef struct { fx x, y; u8 air; } CartPt;
#define CPATH_MAX 170
extern CartPt cpath[CPATH_MAX + 1]; extern u8 cpath_n;

/* ---- the boss (boss.c) ---- */
typedef struct {
  u8 k, st, dead, waitLap, hit; s16 t, t2, hp, max, cyc;
  fx sx, sy, wx;
  s16 a[16]; fx f[12];   /* (each boss's own: see boss.c) */
} Boss;

/* ---- the game ---- */
enum { M_TITLE, M_CAST, M_SCORES, M_SELECT, M_OPENING, M_ENDING, M_INTRO, M_PLAY, M_DYING, M_CLEAR, M_CONTINUE, M_GAMEOVER, M_ENTRY, M_MAP };
enum { GM_EASY, GM_NORMAL, GM_ARCADE };
typedef struct { u8 n, i, stars; u8 row[8]; u16 cnt[8]; u32 pts[8]; } Tally;
typedef struct {
  u8 mode, gm, stage, round, lives, cont, conts, lit, chain, why, cpi, sp, sel, cs, fin, dead;
  u8 tchain, shake, flash, bonusRun, bonusOut, miss, tickets, caught, caught0, uniq, wi, cogQ, shellQ, pack;
  u8 tut, tut_i, tut_ok, tut_c, tut_bat, tierK;
  s16 t, litT, tchainT, cogQt, shellQt, tut_okT;
  u16 frame, stageF, tPlay, tierF;
  u32 score, nextLife, seed, tierP;
  s16 aim;                 /* binary angle */
  fx bat;                  /* 0 .. 100 */
  fx cp;                   /* the checkpoint x */
  Cart C;
  fx camx, camy;
  Ghost gh[MAX_GH]; u8 ngh;
  Shot sh[MAX_SH]; u8 nsh;
  Fx fxs[MAX_FX]; u8 nfx;
  Pop pops[MAX_POP]; u8 npop;
  u8 got[32];              /* items taken (bits) */
  u8 gotG[32];             /* the stage's ghosts caught (bits, for the ★ count) */
  u8 packCaught[64];
  Boss boss; u8 hasBoss;
  Tally tally;
  char name[3]; u8 ni;
} State;
extern State S;
extern const Course *L;
extern u8 L_ci;

/* game.c */
void game_step(void);
void load_stage(u8 fresh);
void spawn_at(fx x);
void spawn_wave(const Wave *w, u8 gi);
Shot *shot_new(u8 k);
void add_score(u32 n, fx x, fx y, u8 c);
void pop_add(u8 msg, fx x, fx y, s16 t, u8 c);
void sparks(fx x, fx y, u8 n, u8 c);
void die(u8 why);
fx beam_len(void);
u16 beam_half(void);
void lamp(fx *x, fx *y);
u8 in_beam(fx x, fx y, fx r);
u8 hits_cart(fx x, fx y, fx r);
u8 box_cart(fx x0, fx x1, fx y0, fx y1);
void cart_path(u8 n, const Inp *in);
u8 clear_ahead(u8 n, const Inp *in);
u8 gap_near(fx x0, fx x1);
void step_cam(void);
void shift_world(fx dx);
void step_bonus(void);
void step_tut(void);
void boss_draw(void);
u8 blink_at(u16 f);
void tally(void);
s16 par_sec(void);
u8 tier_n(u8 i);
u8 wk_of(u8 gk);
fx spd(void);
fx cap_mul(void);
u8 easy(void);
u32 rng(void);
fx rngf(void);
/* boss.c */
void boss_start(void);
void boss_reset(void);
void boss_step(void);
/* front.c: the screens around the play */
void step_attract(void);
void step_entry(void);
void step_select(void);
void step_continue(void);
void step_story(void);
void after_game(void);
void game_over(void);
void end_tutorial(u8 done);
s16 nw_extra(void);
#define JOY_U (pad_h & B_UP)
#define JOY_D (pad_h & B_DN)
#define JOY_L (pad_h & B_LF)
#define JOY_R (pad_h & B_RT)
#define CARTX 100
#define PH 212
#define SW 320
/* aim angles (game.js AIM: u -0.72, n -0.2, d 0.32 rad) */
#define AIM_U ANG(-0.72)
#define AIM_N ANG(-0.2)
#define AIM_D ANG(0.32)
#endif
