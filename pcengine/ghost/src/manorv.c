/* GHOST TRAIN (PC Engine): THE MANOR's pictures besides its house — game.js drawBoss (the manor's part) and drawShot
   'furn', 'orb'. The house itself is its blocks (bossv.c, its pose from here: its roof's bob and its wheels' turn
   while it runs, its walls sinking as it falls); in front of it, sprites of the world's (tools/dump-shots.js mn*, on two
   palettes of their own lent for the fight): its windows' insides (an open one's lit shutters and its bar), its door
   (a mouth that gapes as it winds up a throw, the piece showing in it; in the end an eye), the rooster vane, the
   chimney's smoke, the dust its wheels throw up, the arrow to where to shine; and its furniture and orbs.
   Overlay bank 28 (bossv.c calls it through far()). */
#include "play.h"
#include "boss.h"
#include "spr.h"
#include "../build/spr.h"
#include "../build/boss.h"
#pragma clang section text=".rom_bank28" rodata=".rom_bank28.rodata"
#define TABSEC __attribute__((section(".rom_bank28.rodata")))
#include "fxmath.h"
#include "../build/mnspr.h"
extern const u8 *sp_p; extern s16 sp_x, sp_y, sp_xf; extern u16 sp_a; extern u8 sp_n; void spr_puta(void);   /* spra.s */
// (not minsize: drawn every frame)
static const s8 WX[3] TABSEC = { 20, 76, 48 }, WY[3] TABSEC = { 34, 34, 14 };   /* (manorWin) */
static const u8 MOUTH[17] TABSEC = { 0, 0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9 };   /* (its gape m: the picture, mnm2 … mnm16;
                                                                                               to 6 one row of cells from the door's 6th line) */
static const s8 BUMP[7] TABSEC = { 0, -2, -3, -3, -3, -2, 0 };   /* (−round(sin(bump / 6 · π) × 3)) */
/* the angles going round with the frames, byte-turns (f / k rad: 40.74 / k a frame, by sums of shifts) */
static u8 a4(u16 f) { u8 a = (u8)f; a = (u8)(a << 3) + (u8)(a << 1); return a + (u8)(f >> 4) + (u8)(f >> 3); }            /* f / 4: 10.1875 */
static u8 a3(u16 f) { u8 a = (u8)f; a = (u8)(a << 3) + (u8)(a << 2) + a; return a + (u8)(f >> 1) + (u8)(f >> 4) + (u8)(f >> 6); }   /* f / 3: 13.578 */
static u8 a5(u16 f) { u8 a = (u8)f; return (u8)(a << 3) + (u8)(f >> 3) + (u8)(f >> 6); }                                    /* f / 5: 8.141 */
static u8 a11(u16 f) { u8 a = (u8)f; return (u8)(a << 1) + a + (u8)(f >> 1) + (u8)(f >> 3) + (u8)(f >> 4) + (u8)(f >> 6); }   /* f / 11: 3.703 */
static u8 a23(u16 f) { return (u8)f + (u8)(f >> 1) + (u8)(f >> 2) + (u8)(f >> 6); }                                          /* f / 23: 1.766 */
/* round(s · 2 / 256) for s a sin8 (±256): −2 … 2 */
static s8 rnd2(s16 s) { return (s8)((u16)(s + 576) >> 7) - 4; }

/* a composite of tools/sprites.py (build/mnspr.h), top-left at (x, y): its parts straight to spra.s (this bank's
   tables at 0x8000) */
static void mput(u8 i, s16 x, s16 y) { sp_p = MNC_P + MNC_O[i]; sp_n = MNC_N[i]; sp_x = x + 32; sp_xf = x + 48; sp_y = y + 64; sp_a = SA_FRONT; spr_puta(); }

void manor_front(void) {
  u8 hide = scratch[0], dead = BS.dead, st = BS.st, run = st == MN_WIN || st == BS_ENTER;
  /* its pose (bossv.c puts it): its roof's bob (game.js wob, sin(f / 4) × 1.5 by 0.75) while it runs; its eye open in
     the end, the walls sinking as it falls */
  s16 sw4 = run ? sin8(a4(frame)) : 0;
  u8 eye = st == MN_DOOR && BS.t > 40;
  s8 wk = (s8)((u16)(sw4 + 384) >> 8) - 1;   /* (the roof in 3 steps, W0 W2 W4: wob −1.5, 0, 1.5; the vane by round(wob).
                                                  5 would send the roof's cells twice as often: bossv.c boss_upload) */
  BS.mn_pose = dead && BS.t2 >= 10 ? BP_MANOR_D1 + (BS.t2 >= 70 ? 6 : (u8)(BS.t2 / 10) - 1) : eye ? BP_MANOR_E : BP_MANOR_W2 + (u8)(wk << 1);
  if (hide) return;
  s16 cx = PX(cam_x + FX_HALF), cy = PX(cam_y + FX_HALF);
  s16 x = PX(BS.sx + FX_HALF), y = PX(BS.sy + FX_HALF) + PY;   /* (the house's anchor on the screen) */
  u8 need = boss_easy() ? 54 : 75;
  /* its furniture: in the air turning, marked where it lands (a blinking cross and a "!"), and down on the rail; lit,
     it glows and a bar over it fills; and the orbs */
  if (sh_kinds & (SHK(SK_FURN) | SHK(SK_ORB)))
    for (Shot *b = sh; b < sh + MAXSH; b++) {
      if (b->k == SK_ORB) { spr_put(SP_MNORB0 + ((frame >> 2) & 1), PX(b->x) - cx - 8, PX(b->y) - cy + PY - 8, SA_FRONT); continue; }
      if (b->k != SK_FURN || (b->c & 0x80)) continue;
      u8 robe = b->c & 1, hi = robe ? 26 : 22, a = 0; s16 sx = PX(b->x) - cx, sy = PX(b->y) - cy + PY - (hi >> 1);
      if (b->cap) { u8 nd = robe ? (boss_easy() ? 10 : 18) : (boss_easy() ? 5 : 10), n = (u8)((mulu8(b->cap, 28) + nd) / (u8)(nd << 1)); if (n > 14) n = 14;
        spr_put(SP_MNFB0 + n, sx - 7, sy + (hi >> 1) - hi - 6, SA_FRONT); }
      if (!(b->c & 2)) {
        a = (u8)((mulu8((u8)b->t, robe ? 78 : 163) + 128) >> 8) & 15;
        spr_put(SP_MNWARN80 + (robe ? 2 : 0) + ((frame >> 2) & 1), b->a - cx - 16, b->b - cy + PY - 28, SA_FRONT);
      } else sy += BUMP[(b->c >> 2) & 7];
      spr_put(SP_MNCHAIR0 + (robe ? 32 : 0) + (b->cap && (frame & 2) ? 16 : 0) + a, sx - 16, sy - 16, SA_FRONT);
    }
  /* where to shine: a blinking arrow and LIGHT IT! at the open window or the eye in the door, while it is not lit */
  s16 dx = x + 38, dy = y + 54;
  if (!dead && !BS.hit && ((frame >> 3) & 1) && S.mode == M_PLAY) {
    s16 tx = 0x7FFF, ty = 0;
    if (st == MN_WIN && BS.mn_wo != 255 && BS.mn_open > 12) { tx = x + WX[BS.mn_wo] - 12; ty = y + WY[BS.mn_wo]; }
    if (st == MN_DOOR && BS.t > 40) { tx = dx - 4; ty = dy + 16; }
    if (tx != 0x7FFF) { spr_put(SP_CKARROW, tx - 16, ty - 7, SA_FRONT); spr_put(SP_CKLIGHT, tx - 48, ty - 18, SA_FRONT); }
  }
  /* the door: a mouth with teeth in the chase (it gapes as the house winds up a throw, with the piece showing in it),
     an eye in the end */
  if (eye) {   /* (its black and white the house's: the pupil looking at the cart, lit while it is hit; the red ring of the wind-up) */
    s16 d = PX(C.x) - cx - dx; s8 side = d < 0 ? -2 : d > 0 ? 2 : 0;
    if (BS.wind && ((frame >> 2) & 1)) spr_put(SP_MNRING, x + 32, y + 54, SA_FRONT);
    spr_put(SP_MNEYE0 + (BS.hit && (frame & 2) ? 1 : 0), x + 40 + side, y + 63, SA_FRONT);
  } else {
    u8 fw = st == MN_WIN ? BS.mn_fw : 0, m;
    if (fw) m = (20 - fw) * 2 + 4 > 16 ? 16 : (20 - fw) * 2 + 4;
    else if (st == BS_ENTER) m = 10;
    else { s16 s = sin8(a11(frame)); if (s < 0) s = -s; m = 2 + (u8)((((u16)s << 1) + (u16)s + 128) >> 8); }   /* 2 + |sin(f / 11)| × 3 */
    if (fw) {   /* (the teeth over the piece) */
      spr_put(SP_MNTEETH, dx, dy + 14 - (m >> 1), SA_FRONT); spr_put(SP_MNTEETH, dx, dy + 15 + (m >> 1), SA_FRONT);
      for (Shot *b = sh; b < sh + MAXSH; b++) if (b->k == SK_FURN && (b->c & 0x80)) { spr_put(SP_MNCHAIR0 + ((b->c & 1) ? 32 : 0), dx + 10 - 16, dy + (u8)((fw + 1) / 3), SA_FRONT); break; }
    }
    spr_put(SP_MNM2 + MOUTH[m], x + 32, y + (m > 6 ? 54 : 60), SA_FRONT);
  }
  /* the windows: shut (a pane catching the light by turns), open (the ghost; its shutters lit, the bar of the light on
     it under it), broken */
  u16 f16 = frame >> 4, s3 = (f16 >> 8) + (f16 & 255); s3 = (s3 >> 8) + (s3 & 255);
  u8 m3 = (u8)s3 % 3;   /* ((frame >> 4) % 3: 256 ≡ 1) */
  for (u8 i = 0; i < 3; i++) {
    s16 wx = x + WX[i], wy = y + WY[i]; u8 wc = *mn_wc(i);
    if (wc >= need) { spr_put(SP_MNWINB, wx - 8, wy - 8, SA_FRONT); continue; }
    if (BS.mn_wo == i && st == MN_WIN) {
      if (i < 2) mput(MNC_WINO + (BS.hit ? 1 : 0), wx - 15, wy - 9);   /* (with its shutters) */
      else spr_put(BS.hit ? SP_MNWINOH : SP_MNWINO, wx - 8, wy - 8, SA_FRONT);
      spr_put(SP_MNBAR0 + (u8)(mulu8(wc, 16) / need), wx - 8, wy + 10, SA_FRONT);
    } else if (m3 == i) spr_put(SP_MNWINL, wx - 8, wy - 8, SA_FRONT);   /* (shut and unlit: the house's own) */
  }
  /* the wheels' spokes (turning f / 3 rad, f / 5 when it stands at bay: a quarter-turn in 4 steps), while it runs with
     the dust they throw up (three specks each, game.js (f + x) % 15 % 5: the same for both, 60 px apart) */
  { u8 q = (run ? a3(frame) : a5(frame)) >> 4 & 3, p = 5;
    if (run && !dead) {
      u16 v = (u16)(frame + (u16)(x + 18));
      p = (u8)(v & 15) + (u8)((v >> 4) & 15) + (u8)((v >> 8) & 15) + (u8)(v >> 12);   /* (v % 15: 16 ≡ 1) */
      while (p >= 15) p -= 15;
      while (p >= 5) p -= 5;
    }
    mput(MNC_WHEEL + (u8)(q << 2) + (u8)(q << 1) + p, x - 7, y + 82); }
  /* the rooster vane on the ridge (swinging, round(sin(f / 23) × 2)), with the roof's bob */
  spr_put(SP_MNVANE0 + (u8)(rnd2(sin8(a23(frame))) + 2), x + 40, y - 30 + (wk > 0 ? 2 : wk), SA_FRONT);
  if (dead) return;
  /* smoke from the chimney, thicker while it runs (four puffs, 48 frames each: t × 0.9 or 0.3 px left, t / 2 up) */
  { u8 f12 = (u8)((u8)(m3 << 4) | (u8)(frame & 15)) % 12;   /* (frame % 48 % 12: the puffs t, t + 12 … one sprite, tools/sprites.py) */
    mput((run ? 12 : 0) + f12, x + MNSMK_X, y + MNSMK_Y); }
}

