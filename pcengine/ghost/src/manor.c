/* GHOST TRAIN (PC Engine): THE MANOR, the boss of stage 16 — game.js stepManor, furnLaunch, manorY, manorWin and its
   shots (stepShots 'furn', 'orb'). The house comes up from behind and leaps over the cart to run on the track ahead,
   opening its windows one at a time (light the ghost in the open one until the glass shatters; at times a sheet ghost
   flies out of it), and throwing its furniture back onto the rail in front of the cart: chairs, and once a window is
   broken wardrobes too. Each piece is marked where it lands, lands well before the cart gets there, and only on whole
   rail (a ride ahead of the cart, pred.c). With the three windows gone it turns at bay: the eye in its door opens and
   spits orbs at the lamp (light the eye).
   Its state in the other bosses' fields (boss.h mn_*); the furniture a shot (SK_FURN: a, b where it lands; c bit 0 a
   wardrobe, bit 1 down, bits 2-4 its bump, bit 7 still in the house's mouth), the orbs too (SK_ORB).
   Overlay bank 27 (boss.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank27" rodata=".rom_bank27.rodata"
#define TABSEC __attribute__((section(".rom_bank27.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
/* small products by shifts (one of the two through a volatile: llvm-mos folds a sum of shifts back into __mulhi3) */
/* t % d for d under 256 (shift and subtract: __umodhi3's half) */
static u8 modu8(u16 t, u8 d) { u16 q = (u16)d << 8; while (t >= q) t -= q; q >>= 1; for (u8 i = 0; i < 8; i++, q >>= 1) if (t >= q) t -= q; if (t >= d) t -= d; return (u8)t; }
static s16 x3(s16 s) { volatile s16 a = s << 1; return a + s; }
static s16 x10(s16 s) { volatile s16 a = s << 3; return a + (s << 1); }
/* v eased toward to by 13/256 a frame (16.16) */
static void ease13(s32 *v, s32 to) { s32 d = to - *v; *v += (d >> 5) + (d >> 6) + (d >> 8); }
/* the angles going round with the time, byte-turns (t / k rad: 40.74 / k a frame, by sums of shifts) */
static u8 a50(u16 t) { return (u8)(t >> 1) + (u8)(t >> 2) + (u8)(t >> 4); }                                               /* t / 50: 0.8125 */
static u8 a23(u16 t) { return (u8)t + (u8)(t >> 1) + (u8)(t >> 2) + (u8)(t >> 6); }                                        /* t / 23: 1.766 */
static u8 a7(u16 t) { u8 a = (u8)t; return (u8)(a << 2) + a + (u8)(t >> 1) + (u8)(t >> 2) + (u8)(t >> 4); }               /* t / 7: 5.8125 */
static Shot *shot_new(void) { for (Shot *b = sh; b < sh + MAXSH; b++) if (!b->k) { b->cap = 0; b->t = 0; b->c = 0; return b; } return 0; }
static const s8 WX[3] TABSEC = { 20, 76, 48 }, WY[3] TABSEC = { 34, 34, 14 };   /* (manorWin) */
#define FW 20                 /* the wind-up before a throw */
#define FL 44                 /* a piece's flight */

/* ---------------- the ride ahead (pred.c: made on asking, read here while it is fresh) ---------------- */
/* its x at frame f from its start (between its samples) */
static s16 rx(u16 f) { u8 k = (u8)(f >> 2), r = (u8)(f & 3); s16 a = PXK(k); return a + (s16)(((s16)(PXK(k + 1) - a) * r) >> 2); }
/* the samples covering frames [a, b] from its start all free of bit 0 (on whole rail: game.js clearAhead's test) */
static u8 rclear(u16 a, u16 b) {
  u8 k1 = (u8)((b + 3) >> 2); if (k1 >= PN) return 0;
  for (u8 k = (u8)(a >> 2); k <= k1; k++) if (PBAD(k) & 1) return 0;
  return 1;
}
/* furnLaunch: a spot to throw a piece at (it lands FL frames after the throw, FW frames from now) where the cart will
   be about T frames on, 34 px past it; 0: none now */
static const u8 FT[6] TABSEC = { 100, 90, 112, 82, 124, 136 };
static u8 furn_launch(u8 robe, u16 rd) {   /* (rd: the ride's frames gone) */
  s16 land = rx(rd + FW + FL);
  for (u8 i = 0; i < 6; i++) {
    u16 T = FT[i], f = rd + T; if (((f + 8 + 3) >> 2) + 1 >= PN) continue;
    s16 x = rx(f) + 34; if (x - land < 70) continue;
    { const LGap *g = GAPS; u8 n = (u8)LV(LH_NGAPS), bad = 0;
      for (u8 j = 0; j < n; j++, g++) if ((s16)(g->x + g->w) > x - 80 && (s16)g->x < x + 50) { bad = 1; break; }
      if (bad) continue; }
    if (!rclear(rd + T - 40, f + 8)) continue;
    { u8 bad = 0; for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k == SK_FURN) { s16 d = b->a - x; if (d > -90 && d < 90) bad = 1; }
      if (bad) continue; }
    s16 ry = rb(x, PX(cam_y) - 60); if (ry == 0x7FFF) continue;
    Shot *b = shot_new(); if (!b) return 0;
    b->k = SK_FURN; sh_kinds |= SHK(SK_FURN); b->a = x; b->b = ry; b->c = 0x80 | robe;   /* (in the mouth till the throw) */
    return 1;
  }
  return 0;
}

/* ---------------- a frame of the fight ---------------- */
void manor_step(void) {
  s16 t = BS.t, cyo = PX(cam_y);
  u8 hard = !easy();
  /* (it keeps level with the cart, 92 px over it, eased) */
  { s16 to = (s16)((PX(C.y) - cyo - 92) << 6); s16 d = to - BS.mn_my; BS.mn_my += (d >> 5) + (d >> 6) + (d >> 8); }
  s32 sy;
  if (BS.st == BS_ENTER) {
    /* it comes up from behind and leaps clean over the cart, to land on the track ahead */
    u8 k8 = t >= 110 ? 255 : (u8)(mulu16((u16)t, 596) >> 8);                                   /* t / 110 */
    u16 k2 = mulu8(k8, k8) >> 8; u32 e = (u32)mulu16(k2, (u16)(768 - (k8 << 1)));             /* k²(3 − 2k), 16.16 */
    if (e > 65535) e = 65535;
    BS.sx = -V(140) + (s32)mulu16((u16)e, 286);
    sy = -(muls16(sin8(k8 >> 1), 76) << 8);                                                   /* −sin(kπ) × 76 */
    if (t == 50) sfx(SFX_ROAR);
    if (t >= 110) { BS.st = MN_WIN; BS.t = 0; S.shake = 14; sfx(SFX_THUD); }
  } else {
    u8 door = BS.st == MN_DOOR;
    s16 s = sin8(a50((u16)t));                                              /* sin(t / 50) */
    ease13(&BS.sx, (door ? V(124) : V(146)) + (door ? (s32)s << 10 : (s32)x10(s) << 8));   /* × 4 or 10 */
    if (door) sy = (s32)x3(sin8(a23((u16)t))) << 8;                      /* sin(t / 23) × 3 */
    else { s16 a = sin8(a7((u16)t)); if (a > 0) a = -a; sy = (s32)x3(a) << 8; }   /* −|sin(t / 7)| × 3 */
  }
  BS.sy = ((s32)BS.mn_my << 10) + sy;   /* (manorY: where bossv.c draws it) */
  if (BS.st == BS_ENTER) return;
  s16 hx = PX(cam_x + BS.sx + FX_HALF), hy = cyo + PX(BS.sy + FX_HALF);
  /* the ride ahead: asked for while something waits on it, dropped once stale */
  u16 rd = 0;
  if (pkind == 4) { rd = frame - pf0; if (rd > 40) pkind = 0; }   /* (a ride takes 5-26 frames to make) */
  u8 fresh = pkind == 4;
  if (BS.st == MN_WIN) {
    /* the windows open one at a time: light the ghost face in an open one until it shatters */
    u8 need = easy() ? 54 : 75;   /* (game.js's 75 at 1.4 a frame on EASY) */
    if (BS.mn_wo == 255) {
      if (BS.mn_open) BS.mn_open--;   /* (after a window breaks: 90 frames before the next opens) */
      else if (modu8((u16)t, 70) == 30) {
        u8 left[3], n = 0; for (u8 i = 0; i < 3; i++) if (*mn_wc(i) < need) left[n++] = i;
        if (n) { BS.mn_wo = left[(u8)((u16)t / 70) % n]; BS.mn_open = 0; sfx(SFX_CREAK); }
      }
    } else {
      u8 i = BS.mn_wo, *wc = mn_wc(i); BS.mn_open++;
      s16 wx = hx + WX[i], wy = hy + WY[i];
      if (BS.mn_open > 12 && in_beam(wx, wy, 10)) { (*wc)++; BS.hit = 3; if (frame % 6 == 0) sfx(SFX_BOSSHIT); }
      if (*wc >= need) {
        BS.mn_open = 90; BS.mn_wo = 255; BS.hp--; S.shake = 8;
        sparks((s32)wx << FX, (s32)wy << FX, 16, HC_7); sfx(SFX_GLASS); add_score(2000, (s32)wx << FX, (s32)(wy - 10) << FX, HC_M);
        if (BS.hp <= 0) {   /* the door: its eye; the bar its strength now */
          BS.st = MN_DOOR; BS.t = 0; sfx(SFX_ROAR);
          BS.hp = BS.max = easy() ? 1200 : S.gm == 2 ? 1440 : 1200; BS.bar_w = 102; BS.mn_pend = 0; BS.wind = 0; BS.mn_dq = 0;
#ifdef MNCORE   /* (a test build: the eye's strength) */
          BS.hp = MNCORE;
#endif
          for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k == SK_FURN && (b->c & 0x80)) b->k = 0;   /* (a piece in its mouth) */
          return;
        }
      } else if (BS.mn_open == 60) {
        /* a sheet ghost flies out of it (if the cart has whole rail for 90 frames: the ride ahead) */
        if (fresh && rclear(rd + 10, rd + 90))
          for (Ghost *g = gh; g < gh + MAXGH; g++) if (!g->st) {
            g->k = G_SHEET; g->t = 0; g->cap = 0; g->lit = 0; g->gi = 255; g->ct = 0; g->ph = 0; g->e = 1;   /* (e: × 1.4, ghost.c: 0.45 and 0.12 px a frame × the ghosts' speed) */
            g->vx = muls16((s16)(V(0.63) >> 4), gspd) >> 8; g->vy = muls16((s16)(V(0.168) >> 4), gspd) >> 8;
            g->x = (s32)wx << FX; g->y = g->by = (s32)wy << FX; g->st = GS_FREE; sfx(SFX_SPIT); break;
          }
      } else if (BS.mn_open > 160) { BS.mn_wo = 255; BS.mn_open = 0; }
    }
    /* the furniture: a throw every THROW frames (sooner as the windows go); the house winds up (FW frames: its door
       gapes with the piece in it), then throws it where furn_launch found a fair place */
    u8 broke = 3 - (u8)BS.hp, thr = broke == 0 ? 170 : broke == 1 ? 140 : 120;
    if (modu8((u16)t, thr) == thr - 40) BS.mn_pend = 1;
    u8 shw = BS.mn_wo != 255 && BS.mn_open >= 40 && BS.mn_open < 60;   /* (the sheet ghost waits on the ride too) */
    /* (tried every 4th frame, the ride kept while it is fresh: it is the cart's path till the player changes pace, as
        game.js's own tries every 3rd) */
    if (BS.mn_pend && !BS.mn_fw && fresh && !(t & 3) && furn_launch(broke && hard && BS.mn_fn % 3 == 2, rd)) { BS.mn_pend = 0; BS.mn_fw = FW; sfx(SFX_CREAK); }
    if (BS.mn_fw && !--BS.mn_fw) {
      s32 x0 = cam_x + BS.sx + V(48), y0 = cam_y + BS.sy + V(40);
      for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k == SK_FURN && (b->c & 0x80)) {
        b->c &= 0x7F; b->t = 0; b->x = x0; b->y = y0;
        s16 dx = b->a - PX(x0), dy = b->b - PX(y0);
        b->vx = muls16(dx, 1489);                                    /* ÷ 44 */
        b->vy = muls16(dy, 1489) - V(2.64);                          /* − ½ g T² / T */
        BS.mn_fn++; sfx(SFX_TOSS); break;
      }
    }
    if ((shw || (BS.mn_pend && !BS.mn_fw)) && !pkind) pred_req = 1;
  } else {
    /* the door: a great eye at the heart of the house; it blinks red for 24 frames, then spits three orbs one after
       another, slowly, straight at the lamp (a light kept on the eye burns them on the way) */
    u8 open = t > 40;
    if (open && modu8((u16)t, 100) == 60) BS.mn_pend = 1;
    if (BS.mn_pend && !BS.wind && !BS.mn_dq) {
      if (fresh) { if (rclear(rd + 10, rd + 24 + 130)) { BS.mn_pend = 0; BS.wind = 24; sfx(SFX_HAT); } pkind = 0; }
      else if (!pkind) pred_req = 1;
    }
    if (BS.wind && !--BS.wind) BS.mn_dq = 3 << 5;
    if (BS.mn_dq) {
      u8 q = BS.mn_dq & 31;
      if (!q) {   /* (one at a time, from the eye as it is now) */
        s16 ex = hx + 48, ey = hy + 70; u8 a = atan2_8(lamp_y - ey, lamp_x - ex);
        Shot *b = shot_new();
        if (b) { b->k = SK_ORB; sh_kinds |= SHK(SK_ORB); b->x = (s32)ex << FX; b->y = (s32)ey << FX; b->vx = muls16(cos8(a), 282); b->vy = muls16(sin8(a), 282); sfx(SFX_SPIT); }   /* (1.1 px a frame) */
        BS.mn_dq -= 32;
      }
      if (BS.mn_dq) BS.mn_dq = (BS.mn_dq & 0xE0) | (q == 17 ? 0 : q + 1);
    }
    s16 ex = hx + 48, ey = hy + 70;
    if (open && in_beam(ex, ey, 15)) {
      BS.hp -= easy() ? 14 : 10; BS.hit = 4;
      if (frame % 6 == 0) sfx(SFX_BOSSHIT);
      if ((frame & 3) == 0) sparks((s32)(ex + (s16)((rnd8() * 16) >> 8) - 8) << FX, (s32)ey << FX, 2, HC_L);
    }
    if (BS.hp <= 0) { BS.kill = 1; BS.cf_x = ex; BS.cf_y = hy + 60; return; }   /* (boss.c: bossDie) */
  }
}

#pragma clang attribute pop
