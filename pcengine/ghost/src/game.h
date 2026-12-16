/* GHOST TRAIN (PC Engine): the game's shared state and the level in RAM (tools/level.js writes the level files). */
#pragma once
#include "hw.h"

/* ---- the level (copied into RAM at the start of a stage) ---- */
enum { LH_NRAILS, LH_H, LH_GOAL, LH_X1, LH_BOSSX, LH_LAP, LH_BOSS, LH_FLAGS, LH_MUSIC, LH_NCPS, LH_NWAVES, LH_NITEMS, LH_NGAPS,
       LH_TKMAX, LH_TOTAL, LH_NSIGNS, LH_ORAILS, LH_OSEGS, LH_OWAVES, LH_OITEMS, LH_OGAPS, LH_OCPS, LH_OSIGNS, LH_NSEG, LH_TUT,
       LH_THEME, LH_NTUPS, LH_OTUPS, LH_NDASH, LH_ODASH, LH_COUNT };
typedef struct { s16 x0, x1, y0, y1; u16 seg; u8 nseg, main, nnext, up, down, def; } LRail;
typedef struct { s16 xa, ya, dy; u16 w, inv; s16 k; } LSeg;
typedef struct { u16 x; u8 kind, gi; s16 y, p; } LWave;
typedef struct { u8 k, pad; u16 x; s16 y; } LItem;
typedef struct { u16 x, w; } LGap;
#define LVL_MAX 400                    /* ≥ packall.py's LVL_RAM (main.c checks) */
extern u8 lvl[LVL_MAX];                /* the header (and the rails and segments when the track's window has no room) */
extern const u8 *lvx;                  /* the rest stays in ROM after the track (MPR2/3): lvx + its header offset */
extern const u8 *lvr, *lvs;            /* where the rails and the segments are (lvl or lvx) */
#define LV(i) (((const u16 *)lvl)[i])
#define RAILS ((const LRail *)(lvr + LV(LH_ORAILS)))
#define SEGS(o) ((const LSeg *)(lvs + (o)))
#define WAVES ((const LWave *)(lvx + LV(LH_OWAVES)))
#define ITEMS ((const LItem *)(lvx + LV(LH_OITEMS)))
#define GAPS ((const LGap *)(lvx + LV(LH_OGAPS)))
#define CPS ((const s16 *)(lvx + LV(LH_OCPS)))
#define SIGNS ((const s16 *)(lvx + LV(LH_OSIGNS)))
#define TUPS ((const s16 *)(lvx + LV(LH_OTUPS)))
#define DASHES ((const s16 *)(lvx + LV(LH_ODASH)))   /* the BIG JUMP signs: x, y (the rail's top there) */
enum { W_SHEET, W_POP, W_PEEK, W_BAL, W_SPLASH, W_COMET, W_FRAME, W_SPIDER, W_COG, W_SHELL, W_HAND, W_BALLOON, W_IMP };
enum { I_TK, I_BAT, I_CANDY, I_APPLE };

/* ---- fixed point: positions and speeds s32 16.16 (FX); factors and slopes s16 4.12 ---- */
#define FX 16
#define V(v) ((s32)((v) * 65536.0 + ((v) < 0 ? -0.5 : 0.5)))
#define F(v) ((s16)((v) * 4096.0 + ((v) < 0 ? -0.5 : 0.5)))
#define PX(x) ((s16)((x) >> FX))           /* world px (floor) */
static inline s32 mulfx(s32 a, s16 k) { return muls16((s16)(a >> 4), k) >> 8; }   /* a (16.16, |a| < 8 px) · k (4.12) */

/* ---- the cart (physics.js) ---- */
typedef struct {
  s32 x, y;           /* world px 16.16 (y: the rail's height under the wheels) */
  s32 vx, vy;         /* px a frame 16.16 */
  s8 rail;            /* the rail it rides, -1 in the air */
  u8 coy, buf, jumping;
  u16 air;
  u8 inv;             /* frames the cart cannot be hurt */
} Cart;
/* physics events */
#define EV_JUMP 1
#define EV_LAND 2
#define EV_FORK 4
#define EV_OFF 8
#define EV_CLACK 16
/* input bits (the pad as the game reads it) */
#define IN_U 1
#define IN_D 2
#define IN_L 4
#define IN_R 8
#define IN_JP 16          /* jump pressed this frame */
#define IN_JH 32          /* jump held */
extern s32 sp_cruise, sp_fast, sp_slow;
void lvl_speeds(u8 round, u8 easy);
s32 rail_y(u8 ri, s32 x);                  /* the rail's height at x (16.16) */
extern s16 rail_s;                         /* and its slope there (4.12), set by rail_y */
/* the cart's step (cart.c, overlay bank 10): through these, in any bank */
void far(u8 bank, void (*f)(void));
extern Cart *phys_c; extern u8 phys_in, phys_ev; extern s16 phys_x;
void phys_step(void); void phys_new(void);
#define B_PHYS 10
static inline u8 cart_step(Cart *c, u8 in) { phys_c = c; phys_in = in; far(B_PHYS, phys_step); return phys_ev; }
static inline void cart_new(Cart *c, s16 x) { phys_c = c; phys_x = x; far(B_PHYS, phys_new); }
s16 rail_below(s16 x, s16 y);              /* the rail height (px) under x nearest at or below y - 1, or 0x7FFF */
#define FX_HALF (1L << 15)
