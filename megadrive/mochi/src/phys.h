/* PETTANTAN! (Mega Drive) — the level grid and Tsukimi's movement, a fixed-point port of bitbox/games/mochi/physics.js.
   Positions and speeds are 1/256 px (FX). Shared with tools/reach.c, so the reach check runs this exact code. */
#ifndef PHYS_H
#define PHYS_H
#ifdef HOST
#include <stdint.h>
typedef uint8_t u8; typedef int8_t s8; typedef uint16_t u16; typedef int16_t s16; typedef uint32_t u32; typedef int32_t s32;
#define ABS(x) ((x) < 0 ? -(x) : (x))
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#else
#include "md.h"
#endif

#define FX(v) ((s32)((v) * 256))
#define PX(v) ((v) >> 8)
enum { T_E, T_SOLID, T_PLAT, T_LTOP, T_LAD, T_POLE, T_CONVL, T_CONVR, T_STICKY, T_BLINK, T_SPIKE };
#define LW 40
#define LH 28
#define WRAPW FX(320)

/* tuning (physics.js K, ×256) */
#define K_WALK 410
#define K_WALK_STICKY 179
#define K_START 256
#define K_ACC 77
#define K_DEC 72
#define K_SKID 115
#define K_AIR_ACC 77
#define K_AIR_DRAG 10
#define K_AIR_RUN 410
#define K_JUMP 1178
#define K_JUMP_STICKY 883
#define K_G_UP 92
#define K_G_APEX 46
#define K_G_CUT 218
#define K_G_DOWN 141
#define K_MAXFALL 1280
#define K_SPRING 1216
#define K_G_SPR_UP 54
#define K_G_SPR_APEX 33
#define K_G_SPR_DOWN 87
#define K_SPR_MAXFALL 973
#define K_CLIMB 294
#define K_POLE_HOP 783
#define K_COYOTE 6
#define K_BUFFER 8
#define K_HALFW 4
#define K_FOOT 3
#define K_BODY 13
#define K_CONV 141

#define MAX_SPRINGS 4
#define MAX_CLOUDS 4
#define MAX_DANGO 48
#define MAX_LADDERS 12
#define MAX_POLES 4
#define MAX_MALLETS 4
#define MAX_SPAWNS 8
#define MAX_FANS 2

typedef struct { s16 x, y; u8 hit; } Spring;                       /* px */
typedef struct { s16 x0, y0, x1, y1, w, period; s32 x, y, dx, dy; } Cloud;   /* x,y,dx,dy FX (y whole px) */
typedef struct { s16 x, y; } Pt;
typedef struct { u8 c; s16 cx, top, bot; } Ladder;
typedef struct { u8 c, r0, r1; } Pole;
typedef struct { s16 x, y; u8 phase; } Mallet;
typedef struct { u8 type; s16 x, y; s8 dir; } Spawn;
typedef struct {
  u8 g[LW * LH];
  u8 nspring, ncloud, ndango, nladder, npole, nmallet, nspawn, nfan, nitem;
  Spring spring[MAX_SPRINGS]; Cloud cloud[MAX_CLOUDS]; Pt dango[MAX_DANGO]; Ladder ladder[MAX_LADDERS]; Pole pole[MAX_POLES];
  Mallet mallet[MAX_MALLETS]; Spawn spawn[MAX_SPAWNS]; Pt fan[MAX_FANS]; Pt item;
  Pt start, perch;
  u8 blinkOn;
} Level;

enum { ST_GROUND, ST_AIR, ST_LAD, ST_POLE };
typedef struct {
  s32 x, y, vx, vy, dropY;
  u8 st, coy, buf, hop, spr, skid, grabCool;
  s8 face, pole;          /* pole: index or -1 */
  u8 lad_c; s16 lad_cx;
  u16 airT;
} Player;
typedef struct { u8 l, r, u, d, jp, jh; } Input;
#define EV_JUMP 1
#define EV_LAND 2
#define EV_STEP 4
#define EV_SPRING 8
#define EV_CLIMB 16
#define EV_GRAB 32
#define EV_DROP 64
#define EV_PIT 128

/* stage build ops (data/stages.c) */
enum { OP_END, OP_FLOOR, OP_BLOCK, OP_LADDER, OP_POLE, OP_SPIKE, OP_SPRING, OP_CLOUD, OP_DANGO, OP_ITEM, OP_FAN, OP_ENEMY, OP_MALLET };
enum { EN_WISP, EN_TANUKI, EN_ONI, EN_CROW, EN_DARUMA, EN_KASA };

void lv_make(Level *L, const s16 *ops);
u8 tile_at_far(const Level *L, s16 c, s16 r);
/* the common case inline (on the map): rows are 40 = 32 + 8 cells */
extern const u16 ROW40[LH];   /* r * 40 (a muls.w is ~70 cycles) */
static inline u8 tile_at(const Level *L, s16 c, s16 r) { return (u16)c < LW && (u16)r < LH ? L->g[ROW40[r] + (u16)c] : tile_at_far(L, c, r); }
s32 wrapX_far(s32 x);
/* inline: called several times per actor per frame, and a C call costs the 68000 more than the work */
static inline s32 wrapX(s32 x) { return (u32)x < (u32)WRAPW ? x : wrapX_far(x); }
static inline s32 wdx(s32 a, s32 b) { s32 d = a - b; while (d > WRAPW / 2) d -= WRAPW; while (d < -WRAPW / 2) d += WRAPW; return d; }
/* T_SOLID T_PLAT T_LTOP T_CONVL T_CONVR T_STICKY stand; T_BLINK while it is on */
#define TOP_MASK ((1 << T_SOLID) | (1 << T_PLAT) | (1 << T_LTOP) | (1 << T_CONVL) | (1 << T_CONVR) | (1 << T_STICKY))
static inline u8 is_top(u8 v, const Level *L) { return v < 16 && (((TOP_MASK >> v) & 1) || (v == T_BLINK && L->blinkOn)); }
#define is_solid(v) ((v) == T_SOLID)
#define is_ladder(v) ((v) == T_LAD || (v) == T_LTOP)
/* support: 0 none, else tile kind (cloud: T_PLAT and *cl = index) */
u8 support(const Level *L, s32 x, s32 y, s8 *cl);
u8 support_far(const Level *L, s32 x, s32 y, s8 *cl);
extern const u8 TOPV[16];
/* support() inline for the common case, an actor on a row inside the grid with a tile under its middle (each actor
   asks a few times a frame: ~13 lines of the 68000 on 5-1 while fanning went to calls); the rest is support_far */
static inline u8 support_in(const Level *L, s32 x, s32 y, s8 *cl) {
  if ((y & 2047) == 0 && (u32)y < (u32)FX(LH * 8) && (u32)(x - FX(K_FOOT)) < (u32)(FX(LW * 8) - 2 * FX(K_FOOT))) {
    const u8 *g = L->g + ROW40[(u16)(y >> 11)]; u8 v = g[(u16)(x >> 11)], t = TOPV[v];
    if (t && (t == 1 || L->blinkOn)) { if (cl) *cl = -1; return v; }
  }
  return support_far(L, x, y, cl);
}
s32 floor_reach(const Level *L, s32 x, s32 y, s8 dir);
s8 ladder_at(const Level *L, s32 x, s32 y);        /* column or -1 */
s8 ladder_below(const Level *L, s32 x, s32 y);
void ladder_span(const Level *L, u8 c, s32 y, s32 *top, s32 *bot);
s8 pole_at(const Level *L, s32 x, s32 y);
u8 can_take(const Level *L, const Player *P, s32 x, s32 y, s16 rx, s16 h);
void player_new(Player *P, const Level *L);
u8 player_step(Player *P, const Input *in, Level *L);
void clouds_step(Level *L, u32 t);
s32 fx_cos01(u32 t, u32 period);
extern const s16 SIN256[256];
#define ISIN(a) SIN256[(a) & 255]
#define ICOS(a) SIN256[((a) + 64) & 255]   /* (1 - cos(2 pi t / period)) / 2, ×65536 */
#endif
