/* GHOST TRAIN (PC Engine): the bosses (game.js bossStart, stepBoss, stepRing …, drawBoss). The fight's rules in bank 18
   (boss.c), its pictures in bank 19 (bossv.c). */
#pragma once
#include "play.h"
#define B_BOSS 18
#define B_BOSSV 19
#define B_RING 20
#define B_RINGB 21
#define B_CLOCK 22
enum { BK_NONE, BK_RING, BK_CLOCK, BK_STORM, BK_MANOR };          /* (level.js BOSS: LH_BOSS) */
enum { BS_ENTER, BS_CLOSED, BS_OPEN };                              /* MR. MIDNIGHT's */
enum { BS_SWING = 1, BS_CHIME };                                    /* KING CUCKOO's (after BS_ENTER) */
typedef struct {
  u8 k;                  /* the boss (BK_*; BK_NONE: not met yet this stage) */
  u8 st, wait, dead;     /* wait: game.js waitLap (after a miss: until the cart is back at bossX) */
  s16 t; u16 t2;         /* frames in this state; after the fall */
  s16 hp, max;           /* strength, tenths */
  s32 sx, sy;            /* where he is on the screen (the play area's px, 16.16) */
  u8 hit, cyc, wind, nth, pend, thr;   /* thr: a throw waits for its ride ahead (pred.c) */
  u8 tq;                 /* a throw under way, a ball a frame (ring.c): 0x80 | balls << 4 | the next */
  u8 kill;               /* his strength gone this frame (the boss's own bank asks boss.c), at cf_x, cf_y */
  s16 cf_x, cf_y;        /* … and the confetti's start (course px; their time: t2) */
  /* the pictures (bossv.c) */
  u8 von;                /* his VRAM and palettes are lent out */
  u16 vc0;               /* his first VRAM cell (the slots, then the bar's 8) */
  u8 vn;                 /* the cells kept */
  u8 pose;               /* the frame's pose (its blocks sent at the next frame's start) */
  u8 cur[16];            /* each slot's block in VRAM (255: none) */
  u8 bar_w, bar_cur;     /* the bar's lit px: wanted, in VRAM (255: not yet) */
  u8 fl_on;              /* the face's entries are white */
  u8 nup;                /* blocks to send at the next frame's start */
  /* his sprite-table entries: BSAT of his own before the moon's (sat_max lowered while he is lent), written again in a
     table only when what they show changed since that table last had them */
  u8 sat0, nsat;          /* (nsat: BSAT_RING or BSAT_CLOCK) */
  u16 kx[2]; u8 ky[2], kp[2];
  u8 xup;                 /* his extra blocks sent (bossv.c: KING CUCKOO's bob and glow) */
  s8 bx; u8 by;           /* KING CUCKOO: his bob from the pendulum's pivot (clock.c, for bossv.c) */
} Boss;
#define BSAT_RING 20            /* (the bar's 4, his 16 slots) */
#define BSAT_CLOCK 25           /* (the bar's 4, his 11 slots, behind them the bob, its glow's 4, the rod's 3, the weights' 2) */
/* KING CUCKOO's state in MR. MIDNIGHT's fields: the pendulum's angle (1/128 rad), its phase (1/65536 turn), the cogs
   still to kick out, when the last went (BS.t), one asked for (pred.c) */
#define ck_pa wind
#define ck_ph cf_y
#define ck_cog nth
#define ck_cogt thr
#define ck_pend pend
#define ck_pw tq               /* (his pose, and the house's shake + 1 << 4: clock.c for bossv.c) */
extern u8 scratch[];
#define CK_WP scratch[1]        /* (the weights' block: its palette and VRAM cell, bossv.c ck_behind for clock.c clock_back) */
#define CK_WC (*(u16 *)(scratch + 2))
extern Boss BS;
extern u8 boss_bank;     /* his pictures' first bank in the stage's page (0: none; main.c, from the world's table) */
void boss_begin(void); void boss_step(void); void boss_cam(void); void boss_respawn(void);   /* bank 18 */
extern s16 bs_x;         /* (boss_respawn: the x the cart comes back at) */
void boss_draw(void); void boss_upload(void); void boss_prep(void);                                               /* bank 19 */
void ring_step(void); void ring_juggle(void);                                                                       /* bank 20 */
void ring_balls(void);                                                                      /* bank 21 */
void clock_step(void); void clock_back(void); void clock_front(void);                       /* bank 22 */
static inline u8 boss_easy(void) { return S.gm == 1; }
/* pred.c: the ride ahead the boss asks for (pkind 3; 4 once made, until it is read) */
#define PN 52
extern u8 pkind, pred_req; extern u16 pf0; extern s16 ppx0; extern u8 pxo[PN]; extern u16 ppy[PN];
#define PXK(k) (ppx0 + (s16)(pxo[k] | ((ppy[k] >> 14) << 8)))
#define PY_(k) (ppy[k] & 0x0FFF)
#define PBAD(k) ((u8)(ppy[k] >> 12) & 3)
