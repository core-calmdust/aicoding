/* GHOST TRAIN (PC Engine): the ghosts — game.js spawnWave, stepGhosts, catchGhost — in fixed point. Overlay bank 6. */
#include "play.h"
#include "snd.h"
#include "spr.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank6" rodata=".rom_bank6.rodata"
#define TABSEC __attribute__((section(".rom_bank6.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

/* game.js GH: catch frames, points, hit radius */
static const u8 GH_CAP[G_COUNT] = { 14, 6, 20, 12, 10, 10, 6, 12, 8, 4 };
static const u16 GH_PTS[G_COUNT] = { 200, 100, 300, 500, 300, 300, 800, 400, 300, 50 };
const u8 GH_R[G_COUNT] = { 7, 4, 6, 7, 6, 6, 5, 7, 5, 4 };
#define NTIER 5
static s32 sp(s32 v) { return muls16((s16)(v >> 4), gspd) >> 8; }   /* v (< 8 px) × the ghosts' speed */
/* the speeds the ghosts here use, × gspd: made again when gspd changes (a new game or loop) */
enum { SP045, SP012, SP09, SP055, SP11, SP035, SP099, SPN };
static s32 spk[SPN] NOZP; static s16 spk_g = -1;
static void spk_make(void) {
  static const s32 V0[SPN] = { V(0.45), V(0.12), V(0.9), V(0.55), V(1.1), V(0.35), V(0.99) };
  for (u8 i = 0; i < SPN; i++) spk[i] = sp(V0[i]);
  spk_g = gspd;
}
/* bits 8-15 of t · (kh · 256 + kl) + add, by 8-bit multiplies (llvm-mos folds shifts and adds back into __mulhi3) */
static u8 ph8(u16 t, u8 kh, u8 kl, u16 add) {
  u8 tl = (u8)t, th = (u8)(t >> 8);
  u8 h = (u8)((mulu8(tl, kl) + add) >> 8) + (u8)mulu8(tl, kh);
  if (th) h += (u8)mulu8(th, kl);
  return h;
}
/* sin8(a) · k · 256 (k small: no multiply) */
static inline s32 bob(s16 s, u8 k) { s16 r = k == 9 ? (s16)((s << 3) + s) : k == 18 ? (s16)((s << 4) + (s << 1)) : (s16)((s << 2) + s); return (s32)r << 8; }
static u8 tier_n(u8 i) { u16 n = ((u16)LV(LH_TOTAL) * (i + 1) + 4) / 5; return n ? (u8)n : 1; }
/* ---------------- the ghosts ---------------- */
Ghost gh[MAXGH] NOZP;
Ghost *cg;
static void catch_ghost(Ghost *g) {
  g->st = GS_CAUGHT; g->ct = 0;
  u8 mult = S.chain >= 4 ? 16 : (u8)(1 << S.chain); S.chain++;
  add_score(GH_PTS[g->k] * mult, g->x, g->y - ((s32)12 << FX), mult >= 4 ? HC_M : HC_7);
  pop_add(g->x, g->y - ((s32)22 << FX), 40, HC_X, "GOTCHA!");
  S.bat += (S.bonus ? 7 : 4) << 8; if (S.bat > 25600) S.bat = 25600;
  S.caught++;
  if (!S.tut && !S.bonus && g->gi != 255 && g->gi < 128 && !(S.gotg[g->gi >> 3] & BIT[g->gi & 7])) {
    S.gotg[g->gi >> 3] |= BIT[g->gi & 7]; S.uniq++;
    for (u8 i = 0; i < NTIER; i++) if (tier_n(i) == S.uniq && (i == 0 || tier_n(i - 1) < S.uniq)) {
      S.tier_k = i; S.tier_p = (i + 1) * 1000; S.tier_on = 1;
      S.tier_f = S.tk_on && (u16)(S.tk_f + 120) > frame ? S.tk_f + 120 : frame;
      sfx(SFX_TIER); sparks(g->x, g->y, 24, HC_M); break;
    }
  }
  if (S.tut) { u8 kd = TUT_DEF[S.tut_i][2]; static const u8 KK[5] = { 255, G_SHEET, G_POP, G_IMP, G_PEEK }; if (!kd || KK[kd] == g->k) S.tut_c++; }
  sfx(SFX_CATCH0 + (S.chain - 1 > 4 ? 4 : S.chain - 1));
  sparks(g->x, g->y, 10, HC_L);
  if (g->k == G_POP) {
    if (++S.pack_caught[g->pack] == g->n) { add_score(1000, g->x, g->y - ((s32)34 << FX), HC_M); pop_add(g->x, g->y - ((s32)44 << FX), 70, HC_M, "ALL CAUGHT!"); sfx(SFX_ITEM); }
  }
}

static void step_ghosts(u8 on) {
  s16 cx = PX(C.x), cy = PX(C.y);
  if (spk_g != gspd) spk_make();
  for (Ghost *g = gh; g < gh + MAXGH; g++) {
    if (!g->st) continue;
    g->t++;
    if (g->st == GS_CAUGHT) {
      g->x += (((s32)lamp_x << FX) - g->x) >> 2; g->y += (((s32)lamp_y << FX) - g->y) >> 2;
      if (++g->ct > 14) g->st = GS_NONE;
      continue;
    }
    if (g->k == G_SPLASH && g->st == GS_WAIT) { cg = g; far(B_GHOST2, ghost_wait2); continue; }
    s16 gx = PX(g->x), gy = PX(g->y) - (g->k == G_IMP ? 6 : 0);
    u8 lit = on && in_beam(gx, gy, GH_R[g->k]);
    g->lit = lit;
    if (lit) {
      g->cap += 2; if (g->cap == 2) sfx(SFX_FREEZE);
      if (g->cap >= (u16)((mulu16(GH_CAP[g->k], cap_mul) * 2 + 4095) >> 12)) { catch_ghost(g); continue; }
      if (g->k == G_IMP && g->st == GS_HOP) { cg = g; far(B_GHOST2, ghost_lit2); }
      if (g->k == G_BAL && g->st == GS_DOWN) g->st = GS_FLOAT, g->by = g->y;
      continue;
    }
    if (g->cap) g->cap--;
    if (g->t < 0) continue;
    switch (g->k) {
    case G_SPLASH: case G_FRAME: case G_SPIDER: case G_IMP: cg = g; far(B_GHOST2, ghost_move2); break;
    case G_SHEET:
      g->x -= g->e ? g->vx : spk[SP045];   /* (e: THE MANOR's, × 1.4: its speeds in vx, vy, manor.c) */
      if (g->st != GS_FIX && gx > cx) { s32 d = g->e ? g->vy : spk[SP012]; s32 ty = C.y - ((s32)20 << FX); if (ty > g->by) g->by += d; else if (ty < g->by) g->by -= d; }
      g->y = g->by + bob(sin8(ph8((u16)g->t, 2, 67, g->ph)), 9);   /* ((t · 579 + ph) >> 8) */
      break;
    case G_POP:
      g->x -= spk[g->e ? SP099 : SP09];   /* (e: MR. MIDNIGHT's, × 1.1) */
      g->y = g->by + bob(sin8(ph8((u16)g->t, 3, 34, 0)), 18);   /* ((t · 802) >> 8) */
      break;
    case G_PEEK:
      if (gx > cx - 10) {
        s16 dx = cx + 4 - gx, dy = cy - 18 - PX(g->y); u16 d = hypot16(dx, dy); if (!d) d = 1;
        s32 v = spk[SP055];
        s16 k = (s16)((u16)((u16)(v >> 4) << 4) / d);   /* (the speed over the distance, × 16) */
        g->x += muls16(dx, k) - V(0.1); g->y += muls16(dy, k);
      } else g->x -= V(0.4);
      break;
    case G_BAL:
      if (g->st == GS_DOWN) {
        g->x = cam_x + ((s32)g->e << FX); g->y += spk[SP11];
        s16 r = rb(PX(g->x), PX(g->y)); s16 fl = r != 0x7FFF ? r - 26 : PX(cam_y) + 150;
        if (PX(g->y) >= fl) { g->st = GS_FLOAT; g->by = g->y; }
      } else { g->x -= spk[SP035]; g->y = g->by + bob(sin8(ph8((u16)g->t, 1, 218, 0)), 5);   /* ((t · 474) >> 8) */ }
      break;
    case G_COMET:
      g->x += g->vx; g->y += g->vy;
      if (g->x < cam_x - ((s32)30 << FX) || PX(g->y) > PX(cam_y) + PH + 20) g->st = GS_NONE;
      break;
    }
    if (!g->st) continue;
    if (!C.inv && S.mode == M_PLAY && hits_cart(PX(g->x), PX(g->y) - (g->k == G_IMP ? 6 : 0), GH_R[g->k] - 1)) { die(1); return; }
  }
  s16 xl = PX(cam_x) - 60, yb = PX(cam_y) + PH + 120;
  for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st && (PX(g->x) < xl || PX(g->y) > yb)) g->st = GS_NONE;
}


/* far() entries */
void ghosts_step(void) { step_ghosts(beam_on); }

#pragma clang attribute pop
