/* GHOST TRAIN (PC Engine): KING CUCKOO, the boss of stage 8 — game.js stepClock, clockPivot, clockBob. A haunted cuckoo
   clock floats over the track; its weak point is the bob of its pendulum, swinging in a wide arc under it (light it as it
   swings). On the hour it strikes: the bob goes dark, the cuckoo bursts out and kicks cogs onto the rail ahead, which
   roll back at the cart (pred.c try_cog: each only when it can meet the cart on whole rail with room to jump it).
   Overlay bank 22 (boss.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "spr.h"
#include "../build/spr.h"
#include "../build/boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank22" rodata=".rom_bank22.rodata"
#define TABSEC __attribute__((section(".rom_bank22.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
/* v eased toward to by k/256 a frame (16.16; |to − v| under 512 px) */
static void ease(s32 *v, s32 to, u8 k) { *v += muls16((s16)((to - *v) >> 10), k) << 2; }
#include "../build/clocktab.h"
static void ck_pose(void);
/* the bob from the pivot (clockBob: 50 px along the pendulum at a, 1/128 rad) */
static void bob_at(s8 a) {
  u8 u = a < 0 ? (u8)-a : (u8)a; if (u > 128) u = 128;
  BS.bx = (s8)(a < 0 ? -CK_BX[u] : CK_BX[u]); BS.by = CK_BY[u];
}

void clock_step(void) {
  u8 fast = BS.hp < (BS.max >> 1), hard = !easy();
  s16 csy = PX(C.y - cam_y), t = BS.t;
  s16 ty = csy - 124; if (ty < 24) ty = 24;
  s32 tys = ((s32)ty << FX) + ((s32)sin8((u8)(t - (t >> 3))) << 10);   /* + sin(t / 46) × 4 (t / 46 rad: 0.886 byte-turns, 7/8) */
  /* the pendulum: a free swing kept going (wider and quicker when angry); on the hour it is let die down */
  if (BS.st != BS_CHIME) {
    BS.ck_ph = (s16)((u16)BS.ck_ph + (fast ? 683 : 546));                                        /* (a turn in 96 or 120 frames) */
    u8 i = (u8)((u16)BS.ck_ph >> 8); BS.ck_pa = (u8)(fast ? CK_PAF[i] : CK_PAC[i]);   /* (0.95 or 0.8 rad) */
  } else { s8 p = (s8)BS.ck_pa; u8 u = p < 0 ? (u8)-p : (u8)p; u = (u8)((mulu8(u, 29) + 16) >> 5); BS.ck_pa = (u8)(p < 0 ? -u : u); }   /* × 0.9 */
  if (BS.st == BS_ENTER) { ease(&BS.sx, V(196), 10); BS.sy = tys; if (BS.t > 90) { BS.st = BS_SWING; BS.t = 0; } goto bob; }
  ease(&BS.sx, V(196) + ((s32)CK_S14[(u8)(t >> 1)] << FX), 13); ease(&BS.sy, tys, 20);   /* + sin(t / 80) × 14 (0.51 byte-turns: ½) */
  {
    s16 bxw = PX(cam_x + BS.sx) + BS.bx, byw = PX(cam_y + BS.sy) + 52 + BS.by;   /* (the bob, course px: last frame's swing) */
    if (BS.st == BS_SWING) {
      if (in_beam(bxw, byw, 9)) {
        BS.hp -= easy() ? 14 : 10; BS.hit = 4;
        if (frame % 6 == 0) sfx(SFX_BOSSHIT);
        if ((frame & 3) == 0) sparks((s32)(bxw + (s16)((rnd8() * 12) >> 8) - 6) << FX, (s32)byw << FX, 2, HC_L);
      }
      if (BS.hp <= 0) { BS.kill = 1; BS.cf_x = bxw; BS.cf_y = byw; return; }   /* (boss.c: bossDie) */
      if (t % 60 == 0) sfx(SFX_TICK);
      if (t > (fast ? 200 : 250)) { BS.st = BS_CHIME; BS.t = 0; BS.ck_cog = fast && hard ? 3 : 2; BS.ck_cogt = 0; BS.ck_pend = 0; sfx(SFX_HAT); }
    } else {
      /* the cuckoo bursts out (frames 10 ..), then kicks the cogs out one by one, each when it can be met fairly */
      if (t == 12) { sfx(SFX_CAPE); pop_add(cam_x + BS.sx - V(4), cam_y + BS.sy - V(20), 50, HC_L, "CUCKOO!"); }
      if (BS.ck_pend) { if (!S.cog_q) { if (!S.cog_qt) { BS.ck_cog--; BS.ck_cogt = (u8)t; } BS.ck_pend = 0; } }   /* (pred.c: rolled, or not in time) */
      else if (t > 24 && BS.ck_cog && t - BS.ck_cogt > 26) { S.cog_q = 1; S.cog_qt = 0; BS.ck_pend = 1; }
      if (t > 24 + 26 * 3 + 40 || (!BS.ck_cog && t - BS.ck_cogt > 30)) { BS.st = BS_SWING; BS.t = 0; BS.cyc++; BS.ck_cog = 0; if (BS.ck_pend) S.cog_q = 0; BS.ck_pend = 0; }
    }
  }
bob:
  /* the bob from the pivot (clockBob: 50 px along the pendulum), for the beam next frame and the pictures (bossv.c) */
  bob_at((s8)BS.ck_pa); ck_pose();
}

/* ---------------- his pictures (bossv.c puts the house, the bob and its glow) ---------------- */
static u8 ck_out(void) {   /* (the cuckoo out of its door on the hour, 0-14 px) */
  if (BS.st != BS_CHIME) return 0;
  s16 a = (BS.t - 8) * 2, b = (24 + 26 * 3 + 40 - BS.t) * 2; if (b < a) a = b; if (a > 14) a = 14;
  return a < 0 ? 0 : (u8)a & ~1;
}
/* his pose and the house's shake on the hour (round(sin(f / 2))), for bossv.c */
static void ck_pose(void) {
  u8 o = ck_out(), p = o ? BP_CLOCK_OUT20 + (o - 2) + ((frame >> 2) & 1) : BS.st == BS_CHIME || BS.hp < (BS.max >> 1) ? BP_CLOCK_ANGRY : BP_CLOCK_CALM;
  u8 w = 1; if (BS.st == BS_CHIME) { s16 v = sin8((u8)(mulu8((u8)frame, 20) + (u8)(frame >> 2) + (u8)(frame >> 3))); w = v > 128 ? 2 : v < -128 ? 0 : 1; }   /* (f / 2 rad: 20.37 byte-turns) */
  BS.ck_pw = p | (w << 4);
}
/* (the anchor on the screen, without the shake) */
#define ck_where() s16 ck_x = PX(BS.sx + FX_HALF), ck_y = PX(BS.sy + FX_HALF) + PY
/* behind the house (bossv.c has pointed the sprites into his own entries): the rod, three pieces along it, and the
   weights */
void clock_back(void) {
  ck_where();
  s16 px = ck_x, py = ck_y + 52;   /* (the pivot) */
  { u8 j = CK_RODJ[(u8)((s8)BS.ck_pa + 128)], ax = (u8)(BS.bx < 0 ? -BS.bx : BS.bx);
    for (u8 k = 0; k < 3; k++) {
      s16 ox = CK_ROD[k][ax]; if (BS.bx < 0) ox = -ox;
      spr_put(SP_CKROD0 + j, px + ox - 8, py + CK_ROD[k][BS.by] - 8, SA_FRONT);
    } }
  /* (the weights with the ends of their chains: one block of his own, bossv.c ck_behind; the chains' tops are the house's) */
  { u8 a0 = (u8)frame + (u8)(frame >> 2) + (u8)(frame >> 3);   /* f / 30 rad: 1.36 byte-turns */
    for (u8 k = 0; k < 2; k++) {
      s16 wy = ck_y + 70 + CK_S3[(u8)(a0 + (k ? 81 : 0))];
      spr_raw(CK_WC, ck_x + (k ? 15 : -15) - 16, wy - 8, CK_WP, 0x1100 | SA_FRONT);
    } }
}
/* in front of the house: the crown's twinkle, the dancers, the dial's hands, and the arrow at the bob */
void clock_front(void) {
  ck_where();
  s16 X = ck_x + (s8)(BS.ck_pw >> 4) - 1, y = ck_y, bx = ck_x + BS.bx, by = ck_y + 52 + BS.by;
  u8 chime = BS.st == BS_CHIME;
  if (((u8)(frame >> 3) % 5) == 0) spr_put(SP_CKTWINKLE, X - 1, y - 32, SA_FRONT);
  { u8 tw = chime ? (u8)mulu8((u8)frame, 7) : (u8)frame;   /* (f / 6, f / 40 rad: 6.8, 1.02 byte-turns a frame) */
    for (u8 k = 0; k < 2; k++) { s16 dx = CK_S6[(u8)(tw + k * 128)]; spr_put(SP_CKDANCER, X + (k ? 17 : -17) + dx - 2, y + 43, SA_FRONT); } }
  /* (the hands' turns kept in 8.8 of their 32 pictures, in slots his house does not use: f / 12 rad (f / 3 on the hour,
     a new picture every other frame to spare the cache) and f / 70 rad) */
  { u16 *mh = (u16 *)&BS.cur[12], *hh = (u16 *)&BS.cur[14];
    if (!BS.dead) { if (!chime) *mh += 109; else if (frame & 1) *mh += 870; *hh += 19; }   /* (TIME'S UP: the hands stop, and spare the cache
                                                                                           the words and the confetti need) */
    u8 mi = (u8)(*mh >> 8), hi = (u8)(*hh >> 8);
    spr_put(SP_CKMH0 + (mi & 31), X - 16, y + 15, SA_FRONT); spr_put(SP_CKHH0 + (hi & 31), X - 16, y + 15, SA_FRONT); }
  if (!BS.dead && !BS.hit && BS.st == BS_SWING && ((frame >> 3) & 1) && S.mode == M_PLAY) {
    spr_put(SP_CKARROW, bx - 29, by - 7, SA_FRONT);
    if (BS.cyc < 2) spr_put(SP_CKLIGHT, bx - 61, by + 12, SA_FRONT);
  }
}
#pragma clang attribute pop
