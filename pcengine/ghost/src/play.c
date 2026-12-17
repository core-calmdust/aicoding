/* GHOST TRAIN (PC Engine): the ride — bitbox/games/ghost/game.js stepPlay, spawnWave, stepGhosts, catchGhost, the
   items, the checkpoints, the light, the miss, the station — in fixed point. Runs from overlay bank 3 (far()). */
#include "play.h"
#include "snd.h"
#include "spr.h"
#include "../build/defs.h"
#include "bg.h"
#include "boss.h"
void marks_init(void);   /* view2.c (bank 13) */
#pragma clang section text=".rom_bank3" rodata=".rom_bank3.rodata"
#define TABSEC __attribute__((section(".rom_bank3.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

/* game.js GH: catch frames, points, hit radius */
static const u8 ITEM_PTS_K[4] = { 0, 0, 5, 10 };   /* candy 500, apple 1000 (×100) */
/* ---------------- the light ---------------- */
void lamp(void) {
  u8 a = (u8)((S.aim + 128) >> 8);
  s16 c = cos8(a), s = sin8(a); c = (c << 3) + c + c; s = (s << 3) + s + s;   /* (× 10) */
  lamp_x = PX(C.x) + 3 + (c >> 8);
  lamp_y = PX(C.y) - 18 + (s >> 8);
  u8 b = (u8)(S.bat >> 8);                                     /* 0 .. 100 */
  beam_len = 40 + (s16)(mulu8(b, 230) >> 8);                   /* 40 + bat × 0.9 */
  beam_half = (u16)(10 * 182) + (mulu8(b, 233) >> 4);          /* (10 + bat × 0.08)° in 8.8 byte-turns (3728 / 256 = 233 / 16) */
}

#define AIM_U (s16)(-0.72 * 40.743665 * 256)
#define AIM_N (s16)(-0.2 * 40.743665 * 256)
#define AIM_D (s16)(0.32 * 40.743665 * 256)
#define AIM_STEP (s16)(0.12 * 40.743665 * 256)

static void add_score32(u32 n) {   /* the station's tally: no words */
  S.score += n;
  while (S.score >= S.next_life) { S.lives++; S.next_life = ext_next(S.next_life); sfx(SFX_ONEUP); }
}

static void step_fx(void) {
  for (Spark *f = fx; f < fx + MAXFX; f++) {
    if (!f->t) continue;
    u16 a = (u16)f->xf + (u8)f->vx; f->xf = (u8)a; f->x += (s8)(f->vx >> 8) + (u8)(a >> 8);
    a = (u16)f->yf + (u8)f->vy; f->yf = (u8)a; f->y += (s8)(f->vy >> 8) + (u8)(a >> 8);
    f->vy += 15; f->t--;
  }
  for (Pop *p = pops; p < pops + MAXPOP; p++) { if (!p->t) continue; if (--p->t > 25) p->y -= V(0.4); }
  if (S.shake) S.shake--;
  { extern u8 dim_lv; if (S.flash) S.flash--; if (LV(LH_FLAGS) & 1) { if (S.mode != M_CLEAR) far(26, dark_step); } else if (S.flash || (dim_lv & 0x80)) far(26, flash_step); }   /* (the flash: flash.c) */
}

/* ---------------- the stage ---------------- */
static void spawn_at(s16 x) {
  if (BS.k) { bs_x = x; far(B_BOSS, boss_respawn); x = bs_x; }   /* (after he fell: near the station; else he waits) */
  bg_toff = 0;
  cart_new(&C, x); C.inv = 90;
  cam_x = C.x - ((s32)CARTX << FX);
  { s16 ty = PX(C.y) - 140, H = (s16)LV(LH_H); if (ty > H - PH) ty = H - PH; if (ty < 0) ty = 0; cam_y = (s32)ty << FX; }
  for (u8 i = 0; i < MAXGH; i++) gh[i].st = 0;
  for (u8 i = 0; i < MAXSH; i++) sh[i].k = 0;
  sh_kinds = 0;
  for (u8 i = 0; i < MAXFX; i++) fx[i].t = 0;
  for (u8 i = 0; i < MAXPOP; i++) pops[i].t = 0;
  const LWave *w = WAVES; u8 n = (u8)LV(LH_NWAVES);
  S.wi = 0; while (S.wi < n && (s16)w[S.wi].x < x + 260) S.wi++;
  S.cog_q = S.shell_q = 0;
  S.aim = AIM_N; S.lit = 0; S.chain = 0; S.lit_t = 0; if (S.bat < (60 << 8)) S.bat = 60 << 8; S.tchain = 0; S.tchain_t = 0;
}
/* the stage's tuning (game.js spd, capMul) */
static void tune(void) {
  u8 r = S.round;
  if (S.gm == 1) { gspd = F(0.8); cap_mul = F(0.7); }
  else {
    s32 k = F(1) + (s32)(r - 1) * F(0.2); if (k > F(2)) k = F(2);
    gspd = S.gm == 2 ? (s16)((k * F(1.15)) >> 12) : (s16)k;
    cap_mul = F(1) + (u16)(r - 1) * F(0.15);
  }
}
/* a fresh stage (after stage_load put the world and the level in) */
void play_start(u8 fresh) {
  { u16 p = S.stage < NSTAGES ? ST_PAR[S.stage] : 60; u8 r = S.round;
    S.par = S.gm == 1 ? (u16)(((u32)p * 64 / 29 + 1) >> 1) : r == 2 ? (u16)(((u32)p * 20 / 11 + 1) >> 1) : r >= 3 ? (u16)(((u32)p * 10 / 6 + 1) >> 1) : p; }
  tune();
  if (fresh) {
    { u8 *b = (u8 *)&BS; for (u8 i = 0; i < sizeof(Boss); i++) b[i] = 0; }
    for (u8 i = 0; i < 8; i++) S.got[i] = 0; it_lo = 0;
    for (u8 i = 0; i < 16; i++) S.gotg[i] = 0;
    S.cp = -200; S.cpi = 0; S.tickets = 0; S.tk_on = 0; S.tier_on = 0; S.caught = 0; S.uniq = 0; S.miss = 0; S.bat = 100 << 8; S.tplay = 0;
  }
#ifdef STARTX   /* (a test build: start at this x of the course) */
  if (fresh) S.cp = STARTX;
#endif
  spawn_at(S.cp);
  far(13, marks_init);
  S.mode = M_INTRO; S.t = 0; S.stage_f = frame;
  if (!S.tut) music(LV(LH_MUSIC) == 255 ? MUS_ST1 : MUS_START);   /* (a lesson: its music runs on, tut.c) */
}

static void step_play(void) {
  if (!S.tut && !S.bonus) S.tplay++;
  u8 in = 0;
  if (pad & P_U) in |= IN_U; if (pad & P_D) in |= IN_D; if (pad & P_L) in |= IN_L; if (pad & P_R) in |= IN_R;
  if (pad_new & P_I) in |= IN_JP; if (pad & P_I) in |= IN_JH;
  u8 ev = cart_step(&C, in);
  if (ev & EV_JUMP) { sfx(SFX_JUMP); sparks(C.x - ((s32)10 << FX), C.y, 4, HC_8); }
  if (ev & EV_LAND) { sfx(SFX_LAND); sparks(C.x - ((s32)6 << FX), C.y, 5, HC_M); if (S.shake < 2) S.shake = 2; }
  if (ev & EV_FORK) sfx(SFX_FORK);
  if ((ev & EV_CLACK) && C.vx > V(0.9)) sfx((frame & 32) ? SFX_CLACK : SFX_CLACK2);
  if (C.inv) C.inv--;
  if (S.bonus) C.inv = 2;
  /* the light */
  s16 want = (pad & P_U) ? AIM_U : (pad & P_D) ? AIM_D : AIM_N, d = want - S.aim;
  if (d > AIM_STEP) d = AIM_STEP; else if (d < -AIM_STEP) d = -AIM_STEP;
  S.aim += d;
  u8 on = (pad & P_II) && S.bat;
  if (pad_new & P_II) { sfx(S.bat ? SFX_CLICK : SFX_DUD); S.chain = 0; }
  if (on && !S.lit) S.chain = 0;
  S.lit = on;
  if (on) {
    static u8 dr_r = 255; static u16 dr_n;   /* (the drain by loop: made once a loop) */
    if (dr_r != S.round) { dr_r = S.round; dr_n = (u16)((77UL * (F(1) + (u16)(S.round - 1) * F(0.1))) >> 12); }
    u16 dr = S.bonus ? 128 : S.gm == 1 ? 54 : dr_n;
    S.bat = S.bat > dr ? S.bat - dr : 0; S.lit_t++;
    if (!S.bat) sfx(SFX_DUD);
    if (S.lit_t % 20 == 0) sfx(SFX_HUM);
  } else { S.lit_t = 0; if (S.bat < (25 << 8) && !S.bonus) { S.bat += 13; if (S.bat > (25 << 8)) S.bat = 25 << 8; } }
  if (S.bat < (20 << 8) && on && frame % 40 == 0) sfx(SFX_LOW);
  lamp();
  /* checkpoints */
  { const s16 *cp = CPS; u8 n = (u8)LV(LH_NCPS);
    while (S.cpi < n && PX(C.x) >= cp[S.cpi]) { S.cp = cp[S.cpi]; S.cpi++; sfx(SFX_CP); pop_add((s32)S.cp << FX, C.y - ((s32)70 << FX), 60, HC_CC, "CHECK!"); } }
  /* items */
  { const LItem *it0 = ITEMS; u8 n = (u8)LV(LH_NITEMS); s16 cx = PX(C.x), cy = PX(C.y);
    /* the items are sorted by x: it_lo is the first within 200 px behind the cart (the view starts there too) */
    while (it_lo && (s16)it0[it_lo - 1].x >= cx - 200) it_lo--;
    while (it_lo < n && (s16)it0[it_lo].x < cx - 200) it_lo++;
    const LItem *it = it0 + it_lo;
    for (u8 i = it_lo; i < n; i++, it++) {
      s16 dx = (s16)it->x - cx; if (dx >= 14) break;
      if (dx <= -14) continue;
      if (S.got[i >> 3] & BIT[i & 7]) continue;
      if (!(it->y > cy - 34 && it->y < cy + 4)) continue;
      S.got[i >> 3] |= BIT[i & 7];
      s32 ix = (s32)(s16)it->x << FX, iy = (s32)it->y << FX;
      if (it->k == I_TK) {
        S.tickets++; S.tchain = S.tchain_t ? (S.tchain < 11 ? S.tchain + 1 : 11) : 0; S.tchain_t = 50; sfx(SFX_TK0 + S.tchain); sparks(ix, iy, 3, HC_S);
        if (!S.tut && !S.bonus && LV(LH_TKMAX) && S.tickets >= LV(LH_TKMAX) && !S.tk_on) {
          S.tk_on = 1; S.tk_f = S.tier_on && (u16)(S.tier_f + 120) > frame ? S.tier_f + 120 : frame;
          sfx(SFX_TIER); sparks(ix, iy, 24, HC_S);
        }
      } else if (it->k == I_BAT) {
        if (S.tut) S.tut_bat = 1;
        S.bat += 35 << 8; if (S.bat > 25600) S.bat = 25600; sfx(SFX_BATTERY);
        pop_add(ix, iy - ((s32)8 << FX), 60, HC_H, "POWER!"); sparks(ix, iy, 10, HC_H);
      } else { add_score(ITEM_PTS_K[it->k] * 100, ix, iy - ((s32)10 << FX), HC_M); sfx(SFX_ITEM); sparks(ix, iy, 10, HC_M); }
    } }
  if (S.tchain_t) S.tchain_t--;
  /* ghost waves */
  { const LWave *w = WAVES; u8 n = (u8)LV(LH_NWAVES); s16 lim = PX(cam_x) + 340;
    while (S.wi < n && (s16)w[S.wi].x < lim) { wave_arg = w[S.wi]; wave_gi = w[S.wi].gi; far(B_SPAWN, ghosts_spawn); S.wi++; } }
  if (S.gm == 2 && !S.bonus && (frame % 420) == 210 && (!LV(LH_GOAL) || PX(C.x) < (s16)LV(LH_GOAL) - 400)) {
    wave_arg.x = 0; wave_arg.kind = W_PEEK; wave_arg.y = (s16)(PX(cam_y) + 40 + (rnd8() * 80 >> 8)); wave_arg.p = 0; wave_gi = 255; far(B_SPAWN, ghosts_spawn);
  }
  beam_on = on;
  /* the boss (boss.c) */
  if (!BS.k && LV(LH_BOSS)) {
    s16 d = PX(C.x) - (s16)LV(LH_BOSSX);
    if (d >= 0) far(B_BOSS, boss_begin);
    else if (d >= -240) far(B_BOSSV, boss_prep);   /* (his pictures into VRAM ahead of him, a few blocks a frame) */
  }
  if (BS.k) { far(B_BOSS, boss_step); if (S.mode != M_PLAY) return; }
  far(B_GHOST, ghosts_step); if (S.mode != M_PLAY) return;
  far(B_SHOTS, shots_step); if (S.mode != M_PLAY) return;
  if (PX(C.y) > (s16)LV(LH_H) + 24) { die(0); return; }
  if (S.tut) return;   /* (a lesson's goal: tut.c) */
  if (S.bonus) {
    if (!S.bat && !S.lit && !S.bonus_out) { S.bonus_out = 1; pop_add(C.x + ((s32)70 << FX), C.y - ((s32)60 << FX), 100, HC_P, "NO POWER!"); sfx(SFX_DUD); }
    if ((S.bonus_out && ++S.bonus_out > 80) || (LV(LH_GOAL) && PX(C.x) >= (s16)LV(LH_GOAL))) { S.mode = M_CLEAR; S.t = 0; music(MUS_CLEAR); }
    return;
  }
  if (LV(LH_GOAL) && PX(C.x) >= (s16)LV(LH_GOAL) && (!BS.k || BS.dead)) { S.mode = M_CLEAR; S.t = 0; music(MUS_CLEAR); }
}

u8 it_lo;

/* the camera (game.js stepCam): ahead of the cart by its speed, eased; up and down with it inside the world */
static s16 cl16(s32 d) { d >>= 10; return d > 32767 ? 32767 : d < -32767 ? -32767 : (s16)d; }   /* 16.16 → 1/64 px */
static void step_cam(void) {
  s32 d = C.vx - V(1.6);
  s32 tx = C.x - ((s32)CARTX << FX) + (d << 4) + (d << 1);  /* + (vx − 1.6) × 18 */
  cam_x += muls16(cl16(tx - cam_x), 246) >> 1;             /* × 0.12 */
  s16 H = (s16)LV(LH_H), ty = PX(C.y) - 132; if (ty > H - PH) ty = H - PH; if (ty < 0) ty = 0;
  cam_y += muls16(cl16(((s32)ty << FX) - cam_y), 164) >> 1;  /* × 0.08 */
}

static s32 cam_px, cam_py, cam_dx, cam_dy;   /* the camera's last move (it glides to a stop at the station) */
void clear_step(void);
/* the station's tally rows (tkitems.c tally) */
u16 tk_tc, tk_tcs; u8 tk_done, tk_ishow;   /* (tk_tcs, tk_ishow: the clock and lines added as the rectangle being drawn stood) */
u8 tally_n, tally_i; u16 tally_v[8]; u16 tally_c[8]; u8 tally_k[8];
void tally(void);
void tut_step(void);   /* tut.c (bank 18) */
enum { TR_TICKETS, TR_GHOSTS, TR_BATTERY, TR_TIME, TR_TIER, TR_ALLTK, TR_NOMISS, TR_BGHOSTS, TR_PERFECT, TR_TOVER };

/* a new life after CONTINUE? (main.c): back at the checkpoint */
void play_continue(void) { spawn_at(S.cp); S.mode = M_INTRO; S.t = 60; music(MUS_START); }
/* one frame of the ride; returns 1 when the stage is over (the next one, the continue, game over: main.c) */
u8 play_result;
void play_step(void) {
  S.t++; frame++;
  step_fx();
  play_result = 0;
  switch (S.mode) {
  case M_INTRO:
    lamp(); step_cam();
    if (S.t > 130) { S.mode = M_PLAY; S.t = 0; if (!S.tut) music(LV(LH_MUSIC)); }
    break;
  case M_PLAY: cam_px = cam_x; cam_py = cam_y; step_play(); step_cam(); if (BS.k) far(B_BOSS, boss_cam);
#ifdef SCTEST   /* (a test build: the last life lost SCTEST frames into the ride: CONTINUE? and GAME OVER) */
    if (S.t == SCTEST && S.mode == M_PLAY) { S.lives = 1; S.mode = M_DYING; S.t = 0; S.why = 1; S.dvx = V(1.2); S.dvy = -V(3.5); S.rot = 0; music_stop(); }
#endif
    break;
  case M_DYING:
    if (S.t == 30 && !S.tut) music(MUS_MISS);
    if (S.why) { C.x += S.dvx; C.y += S.dvy; S.dvy += V(0.18); S.rot += 6; }
    for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st) g->t++;
    /* (the last life: the camera onto whole tiles, a pixel a frame, for CONTINUE? and GAME OVER over the still world:
        scene.c) */
    if (S.lives <= 1 && S.t > 142) {
      if ((PX(cam_x + FX_HALF) + XOFF + bg_toff) & 7) cam_x -= (s32)1 << FX;
      if (PX(cam_y + FX_HALF) & 7) cam_y -= (s32)1 << FX;
    }
    if (S.t > 150) {
      if (S.lives) S.lives--;
      if (!S.lives) { play_result = 2; break; }
      spawn_at(S.cp); S.mode = M_INTRO; S.t = 60; music(MUS_START);
    }
    break;
  case M_CLEAR:
    if (S.t == 1) tk_tc = 1; else if (tk_tc < 90 || tk_done) tk_tc++;
    if (S.t == 1) { far(17, tally); cam_dx = cam_x - cam_px; cam_dy = cam_y - cam_py; }
    cart_step(&C, 0);
    /* (the camera eases to a stop: the ticket is drawn into the world's tiles under it, clear.c) */
    if (S.t < 24) { cam_x += cam_dx; cam_y += cam_dy; cam_dx -= cam_dx >> 3; cam_dy -= cam_dy >> 3; }
    if (tk_tc > 90 && tally_i < tally_n && tk_tc % 24 == 0) { u8 k = tally_k[tally_i]; if (k == TR_TOVER) S.score = S.score > tally_v[tally_i] ? S.score - tally_v[tally_i] : 0; else add_score32(k == TR_TIER ? tally_v[tally_i] : (u32)tally_c[tally_i] * tally_v[tally_i]); tally_i++; sfx(SFX_TALLY); }
    far(14, clear_step);
    if (tk_tc > 90 + 24 * tally_n + 120 || (tk_tc > 120 && tally_i >= tally_n && (pad_new & P_I))) play_result = 1;
    break;
  case M_TCLEAR: cart_step(&C, 0); step_cam(); break;   /* (TUTORIAL CLEAR!: the cart rolls on; tut.c) */
  }
  if (S.tut) far(18, tut_step);   /* a lesson: its goal, the next (loaded there), the end (play_result 4: tut.c) */
}

#pragma clang attribute pop
