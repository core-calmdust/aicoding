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
enum { GK_SHEET, GK_POP, GK_IMP, GK_PEEK, GK_BAL, GK_SPLASH, GK_COMET, GK_FRAME, GK_SPIDER, GK_ORB, N_GK };
enum { GS_NONE, GS_CAUGHT, GS_WAIT, GS_AIR, GS_SIT, GS_HOP, GS_DOWN, GS_FLOAT, GS_FRAME, GS_FLY, GS_DROP, GS_YO };
typedef struct {
  u8 k, st, lit, fix, i, n, gone; u8 gi; u16 pack; s16 t, t0, t2, ct;
  fx x, y, by, cap, ph, sp, vx, vy, peak, sx, fx_, fy, y0, yd, ty, ry;
} Ghost;
enum { SK_BALL, SK_ORB, SK_CELL, SK_FURN, SK_HAND, SK_SHELL, SK_EMBER, SK_COG, SK_BOLT, N_SK };
typedef struct {
  u8 k, gone, land, kind, hop, ride, c; s16 t, cap, T, bump, ph;
  fx x, y, vx, vy, g, sx, tx, ty, y0, by, rot, lx;
} Shot;
typedef struct { u8 k, c; s16 t; fx x, y, vx, vy; } Fx;      /* k 0 spark, 1 confetti */
typedef struct { s16 t; u8 msg, c; fx x, y; u32 n; } Pop;   /* msg POP_*: a word, or a number (n) */
enum { POP_NUM, POP_GOTCHA, POP_CHECK, POP_POWER, POP_ALLCAUGHT, POP_1UP, POP_SPEEDUP, POP_OK, POP_TRYAGAIN, POP_OUTOFPOWER,
       POP_BOSS0, POP_BOSS1, POP_BOSS2, POP_BOSS3, POP_WIN0, POP_WIN1, POP_WIN2, POP_WIN3, N_POP };
#define MAX_GH 32
#define MAX_SH 40
#define MAX_FX 64
#define MAX_POP 12

/* ---- the boss (boss.c) ---- */
typedef struct {
  u8 k, st, dead, waitLap, lap, hit; s16 t, t2, hp, max, cyc;
  fx sx, sy, wx;
  /* (each boss's own: see boss.c) */
  s16 a[16]; fx f[12];
} Boss;

/* ---- the game ---- */
enum { M_TITLE, M_CAST, M_SCORES, M_SELECT, M_OPENING, M_ENDING, M_INTRO, M_PLAY, M_DYING, M_CLEAR, M_CONTINUE, M_GAMEOVER, M_ENTRY, M_MAP };
enum { GM_EASY, GM_NORMAL, GM_ARCADE };
typedef struct { u8 n; u8 row[8]; u16 cnt[8]; u32 pts[8]; u8 stars; } Tally;
typedef struct {
  u8 mode, gm, stage, round, lives, cont, conts, lit, chain, dead, why, cpi, sp, sel, cs, fin;
  u8 tchain, shake, flash, bonusRun, bonusOut, miss, tickets, caught, caught0, uniq, wi, cogQ, shellQ, tut_i, tut_ok, tut_c, tut_bat;
  s16 t, t_ok, litT, tchainT, cogQt, shellQt, tierK, tierF;
  u16 frame, stageF, tPlay, pack;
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
  u8 got[64];              /* items taken (bits) */
  u8 gotG[32];             /* the stage's ghosts caught (bits, for the ★ count) */
  u8 packCaught[64];
  Boss boss; u8 hasBoss;
  Tally tally; u8 tallyI;
} State;
extern State S;
extern const Course *L;
extern u8 L_ci;           /* the course index of L */

/* game.c */
void game_init(void);
void game_frame(void);
void load_stage(u8 fresh);
void spawn_at(fx x);
void add_score(u32 n, fx x, fx y, u8 c);
void pop_add(u8 msg, fx x, fx y, s16 t, u8 c);
void sparks(fx x, fx y, u8 n, u8 c);
void die(u8 why);
fx beam_len(void);
u16 beam_half(void);
void lamp(fx *x, fx *y);
u8 in_beam(fx x, fx y, fx r);
u8 hits_cart(fx x, fx y, fx r);
fx spd(void);
fx cap_mul(void);
u8 easy(void);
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
