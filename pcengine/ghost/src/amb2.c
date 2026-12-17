/* GHOST TRAIN (PC Engine): the rain of THE STORM and THE MANOR (game.js drawAmbient): sheets of drops, 32 × 64 raw
   sprites of one picture (tools/dump-amb.js, build/ambraw.h) put many times over the screen, each falling 7 px a frame
   (and sliding: the storm's on the wind and against the camera, the manor's 3 px a frame) through a field of 512 × 256,
   wrapping. The picture's 8 cells are VRAM the sprite cache gives up at the stage's start (amb_init: the first to
   reserve after spr_init, so where they are follows from sc_c0 alone, no RAM). Where a sheet would cross the HUD's rows
   it is cut to its rows in the play area (32 × 32 or 32 × 16 of it). Bank 34 (far(), from amb.c). claude/pce-ghost-spec.md §6.15. */
#include "hw.h"
#include "spr.h"
#include "play.h"
#pragma clang section text=".rom_bank34" rodata=".rom_bank34.rodata"
#ifndef AMB_STOP
#define AMB_STOP 96   /* (as amb.c) */
#endif
#define AMB2SEC __attribute__((section(".rom_bank34.rodata")))
#include "../build/ambraw.h"
#include "../build/spr.h"
#include "../build/data.h"
#define AMBSEC AMB2SEC
#include "../build/amb.h"
extern u8 cur_world;
void far(u8 bank, void (*f)(void));

extern u16 sc_c0; u16 spr_reserve(u8 n);
extern volatile u16 camx;
#define YT PY             /* the play area's rows on the screen */
#define YB 224

/* the sheet's first cell: the last 8-aligned run of the cache's tiles as spr_init left them */
static u16 rain_c(void) { u16 n = 512 - sc_c0; if (n > 128) n = 128; return (sc_c0 + n - 8) & ~7u; }

static void rain_load(const u16 *w) {
  u16 c = rain_c(); spr_reserve((u8)(sc_c0 + (512 - sc_c0 > 128 ? 128 : 512 - sc_c0) - c));
  vaddr(c << 6);
  for (u16 i = 0; i < 512; i++) vw(w[i]);
}
void rain_init_storm(void) { rain_load(AR_ARAIN); }
void rain_init_manor(void) { rain_load(AR_AMRAIN); }

static const u16 RX0[16] AMB2SEC = { 0, 137, 274, 411, 36, 173, 310, 447, 72, 209, 346, 483, 108, 245, 382, 7 };
static const u8 RY0[16] AMB2SEC = { 0, 176, 96, 16, 208, 128, 48, 240, 160, 80, 0, 192, 112, 32, 224, 144 };
static void sheets(u8 n, u16 dx, u16 f) {
  u16 c = rain_c(); u8 fy = (u8)(f * 7);
  for (u8 j = 0; j < n; j++) {
    if (spent() > AMB_STOP) return;   /* (amb.c AMB_STOP) */
    s16 x = (s16)((u16)(RX0[j] + dx) & 511) - 64;
    if (x <= -32 || x >= 320) continue;
    s16 y = (s16)(u8)(RY0[j] + fy) - 32 + YT;
    if (y >= YT) {
      if (y + 64 <= YB) spr_raw(c, x, y, AMB_SPAL, SA_FRONT | 0x3100);
      else if (y + 32 <= YB) spr_raw(c, x, y, AMB_SPAL, SA_FRONT | 0x1100);
      else if (y + 16 <= YB) spr_raw(c, x, y, AMB_SPAL, SA_FRONT | 0x0100);
    } else if (y + 32 >= YT) spr_raw(c + 4, x, y + 32, AMB_SPAL, SA_FRONT | 0x1100);
    else if (y + 48 >= YT) spr_raw(c + 6, x, y + 48, AMB_SPAL, SA_FRONT | 0x0100);
  }
}
/* THE STORM: sixteen sheets, the wind carrying them 1 px a frame against the camera's 0.6 */
void rain_storm(void) { u16 f = frame; sheets(16, f - (camx >> 1) - (camx >> 3), f); }
/* THE MANOR: ten sheets sliding 3 px a frame */
void rain_manor(void) { u16 f = frame; sheets(10, f + f + f, f); }

/* THE PIER and the bonus run: fireworks (game.js drawAmbient; the bonus run's are its S.bonusRun ones). Three at
   once, each in turn a rocket climbing (its trail: one cell) and a burst: a 16 × 16 quadrant drawn four times,
   flipped, six steps (tools/dump-amb.js FW), in two palette entries of its own that take its colours each frame. Their
   cells: the cache's last 19, given up at the stage's start (fw_c, as rain_c) */
#include "../build/ambfw.h"
#define FW_N3 (FW_N - 1 + 12)   /* (the cells in VRAM: three sets of six, the rocket) */
static u16 fw_c(void) { u16 n = 512 - sc_c0; if (n > 128) n = 128; return sc_c0 + n - FW_N3; }
static void vce_at(u16 at, u16 v) { __asm__ volatile("sei"); VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8); VCE_DLO = (u8)v; VCE_DHI = (u8)(v >> 8); __asm__ volatile("cli"); }
#define FW_AT (256 + AMB_SPAL * 16)
/* the cells: set A's six (entries 1 2, white 7), then B's (3 4) and C's (5 6) made from them, then the rocket's */
static void cell_set(const u16 *w, u8 set) {
  for (u8 pl = 0; pl < 4; pl++) for (u8 y = 0; y < 16; y++) {
    u16 p0 = w[y], p1 = w[16 + y], p2 = w[32 + y], m7 = p0 & p1 & p2, m1 = p0 & ~p1 & ~p2, m2 = p1 & ~p0 & ~p2, v;
    if (pl == 3) v = 0;
    else if (set == 0) v = w[pl * 16 + y];
    else if (pl == 0) v = m1 | m7;
    else if (pl == 1) v = (set == 1 ? m1 : m2) | m7;
    else v = (set == 1 ? m2 : m1 | m2) | m7;
    vw(v);
  }
}
void afw_init(void) {
  u16 c = fw_c(); spr_reserve(FW_N3);
  vaddr(c << 6);
  for (u8 set = 0; set < 3; set++) for (u8 i = 0; i < 6; i++) cell_set(FW_CELLS + i * 64, set);
  for (u8 k = 0; k < 64; k++) vw(FW_CELLS[FW_ROCKET * 64 + k]);
  for (u8 i = 0; i < 3; i++) vce_at(FW_AT + 7 + i, FW_FIX[i]);
}
/* firework k, t frames into its round of 128, in its n-th round: from (x, y), the rocket for 32 frames, then the burst
   for 64; colour ci (no division: the browser's periods made 128) */
static void fw_one(u8 k, u8 t, s16 x, s16 y, u8 ci) {
  u16 c = fw_c();
  if (t < 32) {
    s16 ty = 150 - (s16)(mulu8((u8)(150 - y), t) >> 5);
    spr_raw(c + 18, x, ty + PY, AMB_SPAL, SA_FRONT);
    return;
  }
  u8 u = t - 32; if (u >= 64) return;
  u8 st = u < 4 ? 0 : u < 8 ? 1 : u < 14 ? 2 : u < 24 ? 3 : u < 40 ? 4 : 5;
  if (u < 8) { vce_at(FW_AT + 1 + k * 2, FW_COL[ci]); vce_at(FW_AT + 2 + k * 2, FW_COL2[ci]); }   /* (its colours: at the burst's first step, 8 frames to get them in) */
  u16 cc = c + k * 6 + st; y += PY;
  spr_raw(cc, x, y, AMB_SPAL, SA_FRONT);
  spr_raw(cc, x - 16, y, AMB_SPAL, SA_FRONT | SA_FLIPX);
  spr_raw(cc, x, y - 16, AMB_SPAL, SA_FRONT | SA_FLIPY);
  spr_raw(cc, x - 16, y - 16, AMB_SPAL, SA_FRONT | SA_FLIPX | SA_FLIPY);
}
/* where a round goes up: 16 places, the firework k from its own (no multiplying: the browser's random x and y) */
static const u8 FXR[16] AMB2SEC = { 31, 128, 225, 66, 163, 4, 101, 198, 39, 136, 233, 74, 171, 12, 109, 206 };
static const u8 FYR[16] AMB2SEC = { 13, 54, 31, 8, 49, 26, 3, 44, 21, 62, 39, 16, 57, 34, 11, 52 };
/* over the bay: three, 43 frames apart (the browser's x 30-290, y 28-88) */
void afw_pier(void) {
  static const u8 G0[3] AMB2SEC = { 0, 43, 86 };
  u16 f = frame;
  for (u8 k = 0; k < 3; k++) {
    if (spent() > AMB_STOP) return;
    u16 g = f + G0[k]; u8 n = (u8)(g >> 7), i = (n + G0[k]) & 15;
    fw_one(k, (u8)g & 127, 30 + FXR[i], 28 + FYR[i], (u8)(n + k) & 7);
  }
}
/* over the park in the bonus run (the browser's x 40-280, y 30-80, its six colours) */
void afw_bonus(void) {
  static const u8 CI[8] AMB2SEC = { 0, 1, 2, 3, 4, 6, 0, 2 };   /* (pmxlCt) */
  static const u8 G0[3] AMB2SEC = { 0, 61, 122 };
  u16 f = frame;
  for (u8 k = 0; k < 3; k++) {
    if (spent() > AMB_STOP) return;
    u16 g = f + G0[k]; u8 n = (u8)(g >> 7), i = (n + G0[k] + 5) & 15, x = FXR[i], y = FYR[i];
    fw_one(k, (u8)g & 127, 40 + x - (x >> 4), 30 + y - (y >> 3), CI[(n + k) & 7]);
  }
}

/* (bank 34, far() from moon.c: kept out of the full bank 33) */
void amb_init(void) {
#ifdef NOAMBINIT
  return;
#endif
  u8 th = AMB_TH[cur_world], m3 = get3();
  u16 o = D_SPAL_OFS + (u16)(AMB_PAL0 + th) * 32, at = 256 + (th == AMB_LAKE ? AMB_SPAL_LAKE : AMB_SPAL) * 16;
  map3(D_SPAL_BANK + (u8)(o >> 13));
  const u8 *p = (const u8 *)(0x6000 + (o & 0x1FFF));
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u8 k = 0; k < 32; k += 2) { VCE_DLO = p[k]; VCE_DHI = p[k + 1]; }
  __asm__ volatile("cli");
  map3(m3);
  /* (the rain, AMB_RAIN: left out for now: its 8 cells taken from the sprite cache cost the boss fights of the storm and
     the manor some 50-120 late frames in 6000 of the test, the cache short for the boss's parts) */
#ifdef AMB_RAIN
  if (th == AMB_STORM) rain_init_storm();
  else if (th == AMB_MANOR) rain_init_manor();
  else
#endif
  if (th == AMB_PIER || S.bonus) afw_init();
}

/* the pier's, or THE BONUS's (the midway's theme: only in the bonus), fireworks each frame (from amb_frame) */
void afw_frame(void) {
  if (AMB_TH[cur_world] == AMB_PIER) afw_pier();
  else if (S.bonus) afw_bonus();
}
