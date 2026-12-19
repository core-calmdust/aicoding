/* GHOST TRAIN (NEOGEO) — the game's state and logic (the browser version's game.js, bitbox/games/ghost, in C with
   fixed point: claude/neogeo-ghost-spec.md). Names follow game.js so the two can be read side by side. */
#ifndef GT_H
#define GT_H
#include "md.h"
#include "fxm.h"
#include "stages.h"

/* ---- the cart (physics.js) ---- */
typedef struct { fx x, y, vx, vy; s8 rail; u8 coy, buf, jumping; u16 air; s16 inv; fx dvx, dvy; s16 rot; u8 sok; fx s; } Cart;   /* sok: s holds the rail's slope at x */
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
       POP_BOSS0, POP_BOSS1, POP_BOSS2, POP_BOSS3,
       POP_DIE0, POP_DIE1, POP_DIE2, POP_DIE3, POP_CUCKOO, POP_LIGHTIT, POP_SLOWFAST, POP_PAUSE, N_POP };
#define MAX_GH 32
#define MAX_SH 40
#define MAX_FX 64
#define MAX_POP 12
enum { WHY_FALL, WHY_GHOST };
enum { TR_TICKETS, TR_GHOSTS, TR_BATTERY, TR_TIME, TR_GHOSTBONUS, TR_NOMISS, TR_PERFECT, TR_ALLTK, TR_TIMEOVER };
#define TK_ALL 5000     /* ALL TICKETS: every ticket one ride can take (L->tkMax), paid at the station */
#define TIME_OVER 100   /* per second over par, taken back at the station (never more than the tally adds) */
typedef struct { fx x, y; u8 air; } CartPt;
#define CPATH_MAX 230
#define NPATH 7   /* (0-3 for anyone, 4-6 THUNDERHEAD's three ways) */
extern CartPt cpaths[NPATH][CPATH_MAX + 1]; extern u8 cpaths_n[NPATH];
#define cpath (cpaths[0])
#define cpath_n (cpaths_n[0])
/* who asks for a look ahead (path_get's owner) */
enum { PO_NONE, PO_COG, PO_SHELL, PO_FRAME, PO_RINGPOP, PO_RINGBALL, PO_CLOCKCOG, PO_STORM, PO_FURN, PO_MSHEET, PO_MDOOR };

/* ---- the boss (boss.c) ---- */
typedef struct { fx x, y; s16 t, T; u8 bolt; } Strike;   /* THUNDERHEAD's lightning: called at x, falls at t 0 */
#define MAX_STK 6
typedef struct {
  u8 k, st, dead, waitLap, hit, nth, pend, n, cog, dq, fpend, nstk, thr;
  s8 wo;
  s16 t, t2, cyc, wind, callT, cogT, dwind, dqt, fw, fn, open, next;
  fx sx, sy, wx, my, hp, max, core, coreMax, pa, ph;
  u8 win[3]; s16 wcap[3];
  Strike stk[MAX_STK];
  Shot fq; u8 hasfq;
} Boss;
/* frames a radian (the browser's sin(t / k)): the binary angle per frame */
#define PER(k) ((u16)(10430.378 / (k) + 0.5))

/* ---- the game ---- */
enum { M_TITLE, M_CAST, M_SCORES, M_SELECT, M_OPENING, M_ENDING, M_INTRO, M_PLAY, M_DYING, M_CLEAR, M_CONTINUE, M_GAMEOVER, M_ENTRY, M_MAP };
enum { GM_EASY, GM_NORMAL, GM_ARCADE };
typedef struct { u8 n, i, stars; u8 row[8]; u16 cnt[8]; u32 pts[8]; } Tally;
typedef struct {
  u8 mode, gm, stage, round, lives, cont, conts, lit, chain, why, cpi, sp, sel, cs, fin, dead;
  u8 tchain, shake, flash, bonusRun, bonusOut, miss, tickets, caught, caught0, uniq, wi, cogQ, shellQ, pack;
  u8 tut, tut_i, tut_ok, tut_c, tut_bat, tierK, tkFx, paused, pkW;
  s16 t, litT, tchainT, cogQt, shellQt, tut_okT;
  u16 frame, stageF, tPlay, tierF, tkF;
  u32 score, nextLife, seed, tierP;
  s16 aim;                 /* binary angle */
  fx bat;                  /* 0 .. 100 */
  fx cp;                   /* the checkpoint x */
  Cart C;
  fx camx, camy, wrapx;   /* wrapx: the boss loop's jumps back, taken out of the scenery's camera (game.js bgX) */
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
u8 path_get(u8 slot, u8 owner, u8 n, const Inp *in);   /* 1: cpaths[slot] holds the path from now (n + 1 points) */
void path_tick(void);
void path_idle(void);
void path_reset(void);
s8 clear_ahead(u8 owner, u8 n, const Inp *in);                 /* 1 clear, 0 not, -1 not known yet (ask again) */
u8 path_clear(u8 slot, s16 a, s16 b, s16 r);           /* cpaths[slot] a..b on whole rail, no broken rail within r px */
u8 gap_near(fx x0, fx x1);
void step_cam(void);
void shift_world(fx dx);
void step_bonus(void);
void step_tut(void);
void boss_draw(void);
u8 blink_at(u16 f);
void tally(void);
s16 par_sec(void);
u8 all_tk(void);
/* amb.c */
void amb_draw(void); void scr_intro(void); void scr_clear(void); void scr_continue(void); void scr_over(void);
extern u8 pal_dim; void pal_dim_work(void); extern u8 hud_cov[4][5];   /* the HUD's cells (rows 0, 1, 26, 27) a screen picture hides this frame (scr.c) */   /* the screens' dim of the ride (ngsys.c) */
extern u8 amb_flash;
u8 tier_n(u8 i);
u8 wk_of(u8 gk);
fx spd(void);
/* the cabinet's side (svc.c, as the NEOGEO PETTANTAN!'s): the soft DIP, coins and credits, the test mode */
void svc_init(void); void svc_poll(void); void svc_gate(void); void svc_track(void); void svc_test(void); u8 svc_want_test(void);
u8 svc_coinop(void); u8 svc_credits(void); u8 svc_flash(void); u8 svc_quiet(void); u8 svc_demo_off(void); u8 svc_diff(void);
u8 svc_pay(void); u8 svc_cont(u8 def); u8 svc_start_pause(void); u8 svc_fixed_mode(void); u32 svc_ext(u32 n); u16 svc_sel_frames(void);
extern s16 dip_rk8, dip_rk6; extern u8 dip_lv0, svc_skip;
fx cap_mul(void);
u8 easy(void);
#define EXT1 50000UL     /* the extends: 50000, 250000, 500000, 750000, 1000000 and no more (game.js EXT1, EXTN, EXTLAST) */
#define EXTN 250000UL
#define EXTLAST 1000000UL
#define boss_hp(n) (S.gm == GM_ARCADE ? (n) + (n) / 5 : (n))   /* ARCADE: the bosses' HP × 1.2 (game.js bossHp) */
u32 rng(void);
fx rngf(void);
/* boss.c */
void boss_start(void);
void boss_reset(void);
void boss_step(void);
void boss_shift(fx dx);
Shot *cog_launch(void);
u8 boss_pj_step(void);
void pj_put_pt(u8 slot, u8 i, const Cart *c);
void path_fresh(u8 slot);
Ghost *gh_new(u8 k);
/* save.c: the records on the memory card */
typedef struct { char n[4]; u32 s; } ScoreRow;
void sav_init(void);
ScoreRow *sav_scores(u8 gm);
u8 sav_commit(u8 gm, const char *name, u32 score);
u16 sav_plays(void);
void sav_add_play(u8 gm);
u8 sav_tut(void);
extern u8 lang_ja;   /* 1: the Japanese lines (the story, the stage card's line and NEW! plate, the cast, the lessons) */
void sav_set_lang(u8 ja);
void sav_set_tut(void);
u8 sav_lastgm(void);
const char *sav_name(void);
/* front.c: the screens around the play */
typedef struct { u8 board, turn, hl, sel, old, go, forced; s16 selT, from; u16 clk; } FrontSt;   /* the attract's board, the select's state */
extern FrontSt FS;
void attract(void);
void new_game(u8 gm);
s16 sel_cur(void);
/* scr.c: the front screens */
s16 scr_story_full(void);
void scr_front(void);
void scr_tutcap(s16 cy);
/* the browser's easings (BBCard k, out, inn, back) in 1/256 */
static inline s16 ez_k(s16 t, s16 a, s16 b) { return t <= a ? 0 : t >= b ? 256 : sdiv16((s32)(t - a) << 8, b - a); }
static inline s16 ez_out(s16 k) { u16 r = 256 - k, r2 = (u16)(mulu16(r, r) >> 8); return 256 - (s16)(mulu16(r2, r) >> 8); }
static inline s16 ez_inn(s16 k) { u16 k2 = (u16)(mulu16(k, k) >> 8); return (s16)(mulu16(k2, k) >> 8); }
static inline s16 ez_back(s16 k) { s16 q = k - 256, t1 = (s16)(muls16(q, q) >> 8), t2 = sdiv16(muls16(29, q), 10) + 486; return 256 + (s16)(muls16(t1, t2) >> 8); }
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
