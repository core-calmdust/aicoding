/* GHOST TRAIN (PC Engine): THUNDERHEAD, the boss of stage 12 — game.js stepStorm, stormHeart, stormCall. A storm cloud
   with a face rides the sky over the track. It drifts high, then comes down beside the cart to charge: its heart shows
   in a rent of the cloud (light it), and it calls its bolts down, one at a time, each where the cart would be some
   100 frames on at the pace it is held at, so the way out is a change of pace (faster or slower); when angry every other
   call may be a pair, one where speeding up would take the cart and one where braking would.
   The strikes are shots (SK_BOLT: x, y the spot, t the frames to the bolt, a its count from the call, c the bolt's frames
   left, b the frame it fell); where to call them: stormr.c.
   Overlay bank 23 (boss.c calls it through far()). */
#include "play.h"
#include "snd.h"
#include "boss.h"
#include "../build/boss.h"
#include "../build/defs.h"
#pragma clang section text=".rom_bank23" rodata=".rom_bank23.rodata"
#define TABSEC __attribute__((section(".rom_bank23.rodata")))
#include "fxmath.h"
STRIKE_TAB(TABSEC);
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define easy boss_easy
/* v eased toward to by k/256 a frame (16.16; |to − v| under 512 px; k 10, 15 or 18: by shifts, no multiply) */
static void ease(s32 *v, s32 to, u8 k) {
  volatile s32 d = (to - *v) >> 8; s32 e = d << 1;   /* (d · k / 256 · 65536 / 65536: d in 1/256 px; volatile, or the shifts become a multiply) */
  e = k == 10 ? (d << 3) + e : k == 15 ? (d << 4) - d : (d << 4) + e;
  *v += e;
}

/* ---------------- a frame of the fight ---------------- */
void storm_step(void) {
  u8 fast = BS.hp < (BS.max >> 1), hard = !easy(), ch = BS.st == ST_CHARGE;
  s16 csy = PX(C.y - cam_y), csx = PX(C.x - cam_x), t = BS.t;
  if (BS.th_ride && pkind != 5) BS.th_ride = 0;   /* (the rides lost: the world shifted under them, boss.c) */
  /* while it drifts it rides high; to charge it comes down over the cart (kept at its side, whatever the pace) */
  s16 tx = ch ? csx + 60 : 188, ty = ch ? csy - 90 : csy - 112; if (!ch && ty < 16) ty = 16;
  s32 sn = (s32)sin8((u8)(t + (t >> 4) + (t >> 5) + (t >> 7))) << 8, tys = ((s32)ty << FX) + sn + (ch ? sn << 1 : sn << 2);   /* + sin(t / 37) × (3 or 5) */
  /* the strikes count down; at 0 the bolt falls (the screen flashes, it shakes), and while it lasts it takes the cart */
  FOR_STRIKES(b) {
    if (b->t > 0 && !--b->t) { b->c = 10; b->b = (s16)frame; S.flash = 6; S.shake = 6; sfx(SFX_THUD); }
    if (b->c) {
      b->c--;
      s16 d = PX(C.x) - PX(b->x);
      if (!C.inv && S.mode == M_PLAY && d > -13 && d < 13) { die(1); return; }
      if (!b->c) { b->k = 0; th_mask &= ~(1u << i_); }
    }
  }
  if (!th_mask) sh_kinds &= ~SHK(SK_BOLT);
  if (BS.st == BS_ENTER) { ease(&BS.sx, (s32)tx << FX, 10); BS.sy = tys; if (t > 90) { BS.st = ST_DRIFT; BS.t = 0; } return; }
  { s16 s = sin8((u8)((t >> 1) - (t >> 5) - (t >> 6)));   /* sin(t / 90) */
    s32 a = (s32)s << 9;   /* (× 2 px) */
    ease(&BS.sx, ((s32)tx << FX) + (ch ? a << 2 : (a << 3) + (a << 1) + a), ch ? 18 : 10); ease(&BS.sy, tys, 15); }   /* (× 8 or 22) */
  if (BS.st == ST_DRIFT) {
    if (t > (fast ? 45 : 70)) { BS.st = ST_CHARGE; BS.t = 0; BS.th_n = fast && hard ? 4 : 3; BS.th_callt = -99; sfx(SFX_HAT); }
    return;
  }
  /* the heart glows through the cloud: light it (where it was last frame) */
  s16 hx = PX(cam_x + BS.sx), hy = PX(cam_y + BS.sy) + 30;
  if (in_beam(hx, hy, 10)) {
    BS.hp -= easy() ? 14 : 10; BS.hit = 4;
    if (frame % 6 == 0) sfx(SFX_BOSSHIT);
    if ((frame & 3) == 0) sparks((s32)(hx + (s16)((rnd8() * 14) >> 8) - 7) << FX, (s32)hy << FX, 2, HC_L);
  }
  if (BS.hp <= 0) {
    FOR_STRIKES(b) b->k = 0;
    th_mask = 0;
    if (BS.th_ride) { BS.th_ride = 0; pkind = 0; }
    BS.kill = 1; BS.cf_x = hx; BS.cf_y = hy; return;   /* (boss.c: bossDie) */
  }
  /* call the strikes (stormr.c), and back to drifting once they are done */
  far(B_STORMR, storm_ride);
  u8 any = (sh_kinds & SHK(SK_BOLT)) && th_mask;
  if (t > 150 && !any && (!BS.th_n || t > 340)) { BS.st = ST_DRIFT; BS.t = 0; BS.cyc++; }
}
#pragma clang attribute pop
