/* GHOST TRAIN (PC Engine): the bosses' fights — game.js bossStart, bossReset, stepBoss, the balls MR. MIDNIGHT throws
   and the battery cells that float down (stepShots 'ball', 'cell'), bossDie, and the boss loop (stepCam, shiftWorld).
   Overlay bank 18 (play.c calls it through far()); each boss's own moves in a bank of its own (ring.c …).
   The loop: the course repeats lap after lap, so everything slides back two laps at once; the background does not (the
   track is read bg_toff px left of it, bg.c: the scenery rolls on, as the browser's wrapX). */
#include "play.h"
#include "snd.h"
#include "bg.h"
#include "boss.h"
#include "../build/boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank18" rodata=".rom_bank18.rodata"
#define TABSEC __attribute__((section(".rom_bank18.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
Boss BS NOZP;
s16 bs_x;
extern volatile u16 camx;
void bg_rebase(void);   /* bg.c (this bank) */

#define easy boss_easy
/* game.js bossHp: EASY's, ARCADE's × 1.2, in tenths */
static s16 boss_hp(s16 n, s16 e) { return easy() ? e * 10 : S.gm == 2 ? n * 12 : n * 10; }
static Shot *shot_new(void) { for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) { b->cap = 0; b->t = 0; return b; } return 0; }

/* ---------------- the loop ---------------- */
static void shift_world(s16 dx) {
  s32 d = (s32)dx << FX;
  C.x += d; cam_x += d; bg_toff -= dx;
  /* the cart onto the same piece of rail one or more laps away (the laps are copies of each other) */
  if (C.rail >= 0) {
    const LRail *r = &RAILS[(u8)C.rail]; s16 x0 = r->x0 + dx, x1 = r->x1 + dx, y0 = r->y0; u8 n = (u8)LV(LH_NRAILS), f = 255;
    for (u8 i = 0; i < n; i++) { const LRail *q = &RAILS[i]; if (q->x0 == x0 && q->x1 == x1 && q->y0 == y0) { f = i; break; } }
    if (f == 255) {   /* (none the same: the rail under it, nearest its height) */
      s16 cx = PX(C.x), cy = PX(C.y);
      for (u8 i = 0; i < n; i++) { const LRail *q = &RAILS[i]; if (cx >= q->x0 && cx < q->x1) { s16 y = PX(rail_y(i, C.x)); if (y > cy - 4 && y < cy + 4) { f = i; break; } } }
    }
    C.rail = f == 255 ? -1 : (s8)f;
  }
  for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st) g->x += d;
  for (Spark *f = fx; f < fx + MAXFX; f++) if (f->t) f->x += dx;
  for (Pop *p = pops; p < pops + MAXPOP; p++) if (p->t) p->x += d;
  for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k) { b->x += d; if ((b->k == SK_BALL && b->a != 0x7FFF) || b->k == SK_FURN) b->a += dx; }
  BS.cf_x += dx;
  if (pkind >= 3) pkind = 0;   /* (a ride ahead made before: off by the shift) */
  /* (the background's x kept under 32768: 10240 px back when far out, still past the world's set pieces and its end,
      a whole number of its 640 px map and of the 512 px of VRAM) */
  if (bg_toff > 21000) { bg_rebase(); camx -= 10240; }
}

/* ---------------- the start, a new life ---------------- */
void boss_begin(void) {
  u8 k = (u8)LV(LH_BOSS);
  BS.k = k; BS.st = BS_ENTER; BS.t = 0; BS.wait = 0; BS.dead = 0; BS.hit = 0; BS.cyc = 0; BS.wind = 0; BS.pend = 0; BS.thr = 0; BS.tq = 0; BS.kill = 0;
  BS.sx = V(360); BS.sy = V(50);
  if (k == BK_CLOCK) { BS.hp = BS.max = boss_hp(360, 260); BS.sy = V(30); BS.ck_pa = 0; BS.ck_ph = 0; BS.bx = 0; BS.by = 50; }
  else if (k == BK_STORM) { BS.hp = BS.max = boss_hp(400, 280); BS.th_hw = 0; BS.th_hc = 255; BS.cur[15] = BP_STORM_L; }
  else if (k == BK_MANOR) {   /* (its windows first: 3; its eye's strength when they are gone, manor.c) */
    BS.hp = BS.max = 3; BS.sx = -V(140); BS.sy = 0; BS.mn_wo = 255; BS.mn_open = 0; BS.mn_fn = 0; BS.mn_pose = BP_MANOR_W2;
    BS.mn_my = (s16)((PX(C.y) - PX(cam_y) - 92) << 6); *mn_wc(0) = *mn_wc(1) = *mn_wc(2) = 0;
  }
  else BS.hp = BS.max = boss_hp(210, 150);   /* (2026-12-18 eased from 250 / 180) */
#ifdef BOSSHP   /* (a test build: his strength, tenths) */
  BS.hp = BOSSHP;
#endif
  BS.bar_w = 102;   /* (the bar full: bossv.c works it out again while he is hit) */
  music_stop(); music(MUS_BOSS); sfx(SFX_ROAR);
  pop_add(cam_x + V(160), cam_y + V(70), 120, HC_P, k == BK_RING ? LW_MIDNIGHT : k == BK_CLOCK ? LW_CUCKOO : k == BK_STORM ? LW_THUNDER : LW_MANOR);
}
/* spawn_at (play.c): the x the cart comes back at (bs_x), the boss back where he waits */
void boss_heal(void);
__attribute__((section(".rom_bank22"))) void boss_respawn(void) {   /* (bank 22: bank 18 full) */
  s16 lap = (s16)LV(LH_LAP);
  /* a miss after he fell: on the straight just before the station, past every lap (game.js spawnAt) */
  if (BS.dead && lap) { s16 g = LV(LH_GOAL) ? (s16)LV(LH_GOAL) - 90 : (s16)LV(LH_BOSSX) + 5 * lap + 16; if (bs_x < g) bs_x = g; return; }
  far(21, boss_heal);   /* (his strength: bossh.c) */
  if (BS.k == BK_MANOR) { if (BS.st != MN_DOOR) BS.st = MN_WIN; }   /* (game.js bossReset: back on the track) */
  else { BS.st = BS_ENTER; BS.thr = 0; }
  BS.t = 0; BS.sx = V(360); BS.wait = 1; BS.wind = 0; BS.pend = 0; BS.tq = 0; BS.hit = 0; BS.kill = 0;
  if (pkind >= 3) pkind = 0;
}

static const s8 SN64[64] TABSEC = {   /* (sin × 127, 64 steps a turn: the cells' sway) */
  0,12,25,37,49,60,71,81,90,98,106,112,117,122,125,126,127,126,125,122,117,112,106,98,90,81,71,60,49,37,25,12,
  0,-12,-25,-37,-49,-60,-71,-81,-90,-98,-106,-112,-117,-122,-125,-126,-127,-126,-125,-122,-117,-112,-106,-98,-90,-81,-71,-60,-49,-37,-25,-12 };
/* ---------------- the battery cells that float down (game.js stepShots 'cell') ---------------- */
static void step_cells(void) {
  if (!(sh_kinds & SHK(SK_CELL))) return;
  u8 seen = 0;
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    if (b->k == SK_CELL) {
      seen = 1;
      b->t++;
      b->vx -= V(0.55);                                   /* (vx: its place on the screen) */
      s16 s = (s16)SN64[(u8)(mulu16((u16)b->t, 869) >> 8) >> 2] << 1;    /* sin(t / 12) */
      b->x = cam_x + b->vx + ((s32)s << 9);
      { s32 y = b->y + V(0.8), lim = C.y - V(18); b->y = y < lim ? y : lim; }
      s16 dx = PX(b->x) - PX(C.x), y = PX(b->y), cy = PX(C.y);
      if (dx > -16 && dx < 16 && y > cy - 34 && y < cy + 4) {
        b->k = 0; S.bat += 35 << 8; if (S.bat > (100 << 8)) S.bat = 100 << 8; sfx(SFX_BATTERY);
        pop_add(b->x, b->y - V(8), 60, HC_H, "POWER!"); sparks(b->x, b->y, 10, HC_H); continue;
      }
      if (b->vx < -V(20)) b->k = 0;
    }
  }
  if (!seen) sh_kinds &= ~SHK(SK_CELL);
}

/* ---------------- the fall (his own bank asks: BS.kill, at cf_x, cf_y) ---------------- */
static void boss_die(void) {
  s32 x = (s32)BS.cf_x << FX, y = (s32)BS.cf_y << FX;
  BS.dead = 1; BS.kill = 0; BS.t2 = 0; BS.wind = 0; BS.pend = 0;
  for (Shot *b = sh; b < sh + MAXSH; b++) b->k = 0;
  sh_kinds = 0;
  for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st && g->st != GS_CAUGHT) { g->st = GS_CAUGHT; g->ct = 0; }
  u8 k = BS.k;
  add_score(k == BK_RING ? 10000 : k == BK_CLOCK ? 15000 : k == BK_STORM ? 18000 : 20000, x, y - V(20), HC_M);
  music_stop(); sfx(SFX_BOSSDIE); S.shake = 30;
  pop_add(x, y - V(40), 120, HC_M, k == BK_RING ? "BRAVO!" : k == BK_CLOCK ? "TIME'S UP!" : k == BK_STORM ? LW_SKIES : LW_FALLS);
  /* on to the last lap, so the station comes soon (everything moves together: nothing seen jumps) */
  { s16 lap = (s16)LV(LH_LAP), n = (PX(C.x) - (s16)LV(LH_BOSSX)) / lap; if (n < 5) shift_world((5 - n) * lap); }
}

/* ---------------- a frame of the fight (game.js stepBoss), before the ghosts and the shots ---------------- */
void boss_step(void) {
  if (BS.wait) { if (PX(C.x) < (s16)LV(LH_BOSSX)) return; BS.wait = 0; music(MUS_BOSS); }
  BS.t++; if (BS.hit) BS.hit--;
  if (!BS.dead && frame % 360 == 200 && S.bat < (70 << 8)) {   /* a battery cell floats down on its parachute */
    Shot *b = shot_new(); if (b) { b->k = SK_CELL; sh_kinds |= SHK(SK_CELL); b->vx = (s32)(230 + ((rnd8() * 60) >> 8)) << FX; b->x = cam_x + b->vx; b->y = cam_y - V(10); }
  }
  if (BS.dead) { BS.t2++; if (BS.t2 == 150 && S.mode == M_PLAY) music((u8)LV(LH_MUSIC)); return; }   /* (the stage's song again 2.5 s on) */
  if (BS.k == BK_CLOCK) far(B_CLOCK, clock_step);   /* (his cogs: the stage's, shots.c) */
  else if (BS.k == BK_STORM) far(B_STORM, storm_step);
  else if (BS.k == BK_MANOR) { far(B_MANOR, manor_step); if (!BS.kill && S.mode == M_PLAY) far(B_MANORB, manor_shots); }
  else {
    far(B_RING, ring_step);   /* (and his shots: called from here, one far() less deep on the soft stack) */
    if (!BS.kill && S.mode == M_PLAY) far(B_RINGB, ring_balls);
  }
  if (BS.kill) { boss_die(); return; }
  if (S.mode == M_PLAY) step_cells();
}
/* after the camera (game.js stepCam): the loop */
void boss_cam(void) {
  if (S.mode != M_PLAY || BS.wait) return;
  s16 cx = PX(C.x), bx = (s16)LV(LH_BOSSX), lap = (s16)LV(LH_LAP);
  if (!BS.dead) { if (cx > bx + 3 * lap) shift_world(-2 * lap); }
  else if (cx > bx && cx < bx + 5 * lap) shift_world((s16)((bx + 5 * lap - cx + lap - 1) / lap) * lap);   /* (a safety net: never more than a lap from the station) */
}
#pragma clang attribute pop
