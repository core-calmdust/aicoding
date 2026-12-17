/* GHOST TRAIN (PC Engine): the ride's state — the ghosts, the shots, the sparks and pops, the score (game.js S). */
#pragma once
#include "game.h"

#define XOFF 640                  /* the background's world x = the course's x + 640 (tools/trackbin.js) */
#define PY 16                     /* the world's first screen line */
#define PH 212                    /* its height on screen */
#define CARTX 100
extern u8 it_lo;   /* play.c: the first item (by x) near the cart */

/* the HUD's colours (BG palette 15 and sprite palette 15; tools/defs.js HUD) */
enum { HC_1 = 1, HC_2, HC_3, HC_7, HC_M, HC_P, HC_X, HC_L, HC_8, HC_CC, HC_H, HC_S, HC_9, HC_N, HC_0 };

/* ghost kinds (game.js GH) */
enum { G_SHEET, G_POP, G_IMP, G_PEEK, G_BAL, G_SPLASH, G_COMET, G_FRAME, G_SPIDER, G_ORB, G_COUNT };
/* ghost states */
enum { GS_NONE, GS_FREE, GS_CAUGHT, GS_WAIT, GS_AIR, GS_FRAME, GS_FLY, GS_DROP, GS_YO, GS_SIT, GS_HOP, GS_DOWN, GS_FLOAT, GS_FIX };
typedef struct {
  s32 x, y, by;          /* 16.16; by: the line it bobs about (sheet, pop, bal), the water (splash) */
  s32 vx, vy;            /* 16.16 */
  s16 t;
  u8 k, st, ct, lit, gi; /* gi: its number on the stage (255: none) */
  u8 pack, n;            /* popcorn: its flock and the flock's size */
  u16 cap;               /* catch progress, half frames of light */
  u16 ph;                /* bob phase (1/65536 turn) */
  s16 a, b, c, d, e;     /* per kind: splash peak · frame fx fy t2 y0 yd · spider ty ry t0 ph · bal sx */
} Ghost;
#define MAXGH 14
extern Ghost gh[MAXGH];

/* shots (boss balls, orbs, cogs, shells, embers, hands) */
enum { SK_NONE, SK_BALL, SK_ORB, SK_COG, SK_SHELL, SK_EMBER, SK_HAND, SK_CELL, SK_FURN, SK_BOLT };
typedef struct {
  s32 x, y, vx, vy;      /* 16.16 */
  s16 t, a, b;           /* a, b: per kind (shell y0 by, hand phase, ember colour; a ball's target x, y) */
  u8 k, cap, c;
} Shot;
#define MAXSH 16
extern Shot sh[MAXSH];
/* the kinds that may be out (bit k: set when one is made, cleared by a pass over them that finds none): the passes over
   sh[] skip what is not there */
extern u16 sh_kinds;
#define SHK(k) (1u << (k))
#define SHK_STAGE (SHK(SK_HAND) | SHK(SK_COG) | SHK(SK_SHELL) | SHK(SK_EMBER))

/* sparks and floating words */
typedef struct { s16 x, y; s16 vx, vy; u8 xf, yf, t, c; } Spark;   /* world px + 1/256 px (xf, yf); vx, vy 8.8 */
#define MAXFX 22
extern Spark fx[MAXFX];
typedef struct { s32 x, y; u8 t, c, n; char s[11]; } Pop;  /* y 16.16; s: the words (10 at most; or s[0] < 32: LONGW[s[0]], view.c) */
#define MAXPOP 8
/* the words too long for a pop (view.c LONGW): pop_add() them by these codes */
#define LW_MIDNIGHT "\x01"
#define LW_CUCKOO "\x02"
#define LW_THUNDER "\x03"
#define LW_MANOR "\x04"
#define LW_SKIES "\x05"
#define LW_FALLS "\x06"
extern Pop pops[MAXPOP];

enum { M_INTRO, M_PLAY, M_DYING, M_CLEAR, M_CONTINUE, M_OVER, M_TCLEAR };   /* (M_TCLEAR: TUTORIAL CLEAR!, tut.c) */
typedef struct {
  u8 mode; u16 t;
  u8 stage, round, gm;   /* gm 0 normal, 1 easy, 2 arcade */
  u32 score, next_life;
  u8 lives, cont;
  u16 bat;               /* battery 8.8 (0 .. 100) */
  s16 aim;               /* the light's angle, 8.8 byte-turns (256 = a turn) */
  u8 lit, chain, lit_t;
  u8 tickets, tchain, tchain_t;
  u16 caught, uniq, caught0;
  u8 miss, why;
  s16 cp; u8 cpi, wi;
  u16 tplay;             /* frames ridden this stage */
  u8 tier_k; u16 tier_f; u16 tier_p; u8 tier_on;   /* a ghost tier reached: its plaque from frame tier_f */
  u16 tk_f; u8 tk_on;
  u8 shake, flash;
  u8 packs; u8 pack_caught[8];
  u16 stage_f;
  u8 tut, tut_i, tut_ok, tut_okt, tut_c, tut_bat;
  u8 bonus, bonus_out;
  s32 dvx, dvy; u8 rot;  /* the dying cart's tumble */
  u8 got[8];             /* items taken (bits) */
  u8 gotg[16];           /* the stage's ghosts caught once (bits) */
  u8 cog_q, shell_q; u16 cog_qt, shell_qt;
  u16 rng;
  u16 par;   /* this ride's par in seconds (game.js par(): the stage's × CRUISE / the cruise of EASY or the round) */
} State;
extern State S;
extern Cart C;
extern s32 cam_x, cam_y;
extern u16 frame;
extern u8 pad, pad_new;
extern s16 gspd;          /* the ghosts' speed (4.12) */
extern u16 cap_mul;       /* their catch time (4.12) */

/* input bits (main.c pad_read) */
#define P_U 1
#define P_R 2
#define P_D 4
#define P_L 8
#define P_I 16
#define P_II 32
#define P_SEL 64
#define P_RUN 128

static const u8 BIT[8] = { 1, 2, 4, 8, 16, 32, 64, 128 };
/* the dice, the rail under a point (math.c; the rest of the maths: fxmath.h) */
u8 rnd8(void);
s16 rb(s16 x, s16 y);                 /* rail_below in the course's coordinates (0x7FFF: none) */

/* the light (svc.c): this frame's lamp, the beam's reach */
extern s16 lamp_x, lamp_y, beam_len; extern u16 beam_half; extern u8 beam_on;
/* the overlays' entries */
void ghosts_step(void);                                                                     /* bank 6 */
void ghosts_spawn(void); extern LWave wave_arg; extern u8 wave_gi; extern Ghost *cg;        /* bank 9 */
void ghost_move2(void); void ghost_wait2(void); void ghost_lit2(void);
extern const u8 GH_R[G_COUNT];
void shots_step(void);                                                                      /* bank 7 */
#define B_PLAY 3
#define B_VIEW 4
#define B_HUD 5
/* the extends (game.js EXT1, EXTN, EXTLAST): 50000, 250000, 500000, 750000, 1000000, then no more */
#define EXT1 50000UL
#define ext_next(n) ((n) >= 1000000UL ? 0xFFFFFFFFUL : (n) == EXT1 ? 250000UL : (n) + 250000UL)
#define B_GHOST 6
#define B_SHOTS 7
#define B_SVC 8
#define B_GHOST2 9
#define B_SPAWN 11
void sparks(s32 x, s32 y, u8 n, u8 c);
void pop_add(s32 x, s32 y, u8 t, u8 c, const char *s);
void add_score(u16 n, s32 x, s32 y, u8 c);
void die(u8 why);
void flash_step(void); void dark_step(void);   /* (flash.c, flash.c, dark.c dark_step: bank 26) */
