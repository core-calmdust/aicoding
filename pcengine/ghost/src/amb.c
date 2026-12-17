/* GHOST TRAIN (PC Engine): what moves in the backdrops (game.js drawAmbient), as sprites (tools/dump-amb.js draws
   them; they come through the sprite cache like the game's own). Put after the game's and the boss's sprites, so they
   are the first to go on a crowded line, and left out of a frame already late. No RAM of their own: where each is
   comes from the frame count and the camera alone (the browser's periods made powers of two).
   The PC Engine's scenery scrolls at the track's rate (tools/world.py), so what the browser slides at its own rate
   over the strips goes at the track's rate here too; the strips' rows are placed for the camera at the world's
   bottom (AMB_K35: a thing the browser moves at 0.35 up and down is AMB_K35 lower in the world). Bank 33 (far(),
   from moon.c). claude/pce-ghost-spec.md §6.15. */
#include "hw.h"
#include "spr.h"
#include "play.h"
#include "game.h"
#pragma clang section text=".rom_bank33" rodata=".rom_bank33.rodata"
#include "boss.h"
#define AMBSEC __attribute__((section(".rom_bank33.rodata")))
#include "../build/amb.h"
#include "../build/data.h"
#include "../build/ambspr.h"

extern u8 cur_world;
void far(u8 bank, void (*f)(void));
extern volatile u16 camx, camy;
#define SIN(a, i) (AMB_SIN[AMB_A##a][(i) & 63])

/* the frame's time (spent(), 1024-cycle ticks of 116): the moving things start only before AMB_GO (moon.c) and stop where they are at
   AMB_STOP, so a frame already full (a strong light, a crowd of ghosts) sheds them, not its pace */
#ifndef AMB_STOP
#define AMB_STOP 96
#endif
#define LATE() (spent() > AMB_STOP)
extern const u8 *sp_p; extern s16 sp_x, sp_y, sp_xf; extern u16 sp_a; extern u8 sp_n; void spr_puta(void);   /* spra.s */
/* a picture of tools/dump-amb.js (build/ambspr.h), its top-left at x, y */
__attribute__((noinline)) static void aput(u8 i, s16 x, s16 y, u16 a) { sp_p = AS_P + AS_O[i]; sp_n = AS_N[i]; sp_x = x + 32; sp_xf = x + 16 + AS_W[i]; sp_y = y + 64; sp_a = a; spr_puta(); }

/* a strip's x m (its period 640, from the world's x 640: tools/world.py) on the screen, the camera's x mod 640 cm: -64 .. 575 */
__attribute__((noinline)) static s16 strip(u16 m, u16 cm) { s16 x = (s16)m - (s16)cm; if (x < -64) x += 640; return x; }

/* THE GRAVEYARD: seven will-o'-the-wisps bob over the graves (sway ±14 over 256 frames, bob ±5 over 128, flicker 4 of 8
   frames), every 512 px of the world; three crows cross the sky now and then (wings up / down every 8 frames) */
static void grave(u16 f) {
  s16 base = (s16)AMB_K35[cur_world] - (s16)camy + PY;
  static const u16 X0[7] AMBSEC = { 0, 113, 226, 339, 452, 565, 678 };
  static const u8 Y0[7] AMBSEC = { 0, 17, 4, 21, 8, 25, 12 };   /* ((i · 17) % 30) */
  for (u8 i = 0; i < 7; i++) {
    if (LATE()) return;
    u8 ph = i << 3;
    s16 x = (s16)((u16)(X0[i] + SIN(14, (f >> 2) + ph) - camx) & 511) - 30;
    if (x >= 320 + 8) continue;
    s16 y = 176 + Y0[i] + SIN(5, (f >> 1) + ph + ph) + base;
    if (y < -16 || y >= 240 + 16) continue;
    aput((u8)((f + ph) & 7) < 4 ? AS_AWISP1 : AS_AWISP0, x - 8, y - 7, SA_FRONT);   /* (the flicker: the browser's (f + 5i) % 9 < 5) */
  }
  for (u8 k = 0; k < 3; k++) {
    if (LATE()) return;
    static const u16 T0[3] AMBSEC = { 0, 190, 380 };
    u16 t = (f + T0[k]) & (k ? 1023 : 511);
    if (t > 400) continue;
    s16 x = 340 - (s16)(t - (t >> 3) + (t >> 5));   /* (t · 0.9) */
    s16 y = 40 + (k << 4) - (k << 1) + SIN(4, (t >> 1) + (k << 3)) + PY;
    aput(((f >> 3) + k) & 1 ? AS_ACROW1 : AS_ACROW0, x - 8, y - 8, 0);
  }
}

/* THE TUNNEL: eight pairs of eyes in the dark, every 128 px of 1024, each open 3 of 32 eighth-frames */
static void tunnel(u16 f) {
  s16 y = 70 + (s16)AMB_K0[cur_world] - (s16)camy + PY;
  if (y < -2 || y >= 240) return;
  for (u8 i = 0; i < 8; i++) {
    if (LATE()) return;
    if ((u8)(((f >> 3) + i * 5) & 31) >= 3) continue;
    s16 x = (s16)((u16)((i << 7) - camx) & 1023) - 60;
    if (x < 320) aput(AS_AEYES, x, y, SA_FRONT);
  }
}

/* THE MANOR: the three lamps by the drive (each 640 px of the middle strip) flicker, two crows fly by now and then */
static void manor(u16 f, u16 cm) {
  s16 ly = 134 + (s16)AMB_K35[cur_world] - (s16)camy + PY;
  static const u16 LX[3] AMBSEC = { 140, 470, 600 };
  if (ly > -16 && ly < 240 + 16) for (u8 i = 0; i < 3; i++) {
    s16 x = strip(LX[i], cm); if (x >= 320 + 16) continue;
    u8 l = (u8)LX[i];
    u8 id = (((f >> 2) + l) & 7) == 0 ? AS_ALAMP0 : (((f >> 3) + l) & 3) == 0 ? AS_ALAMP2 : AS_ALAMP1;
    aput(id, x - 16, ly - 16, SA_FRONT);
  }
  for (u8 k = 0; k < 2; k++) {
    if (LATE()) return;
    u16 t = (f + (k ? 300 : 0)) & 1023;
    if (t > 260) continue;
    s16 x = 330 - (s16)(t + (t >> 2) + (t >> 3) + (t >> 5));   /* (t · 1.4) */
    s16 y = 46 + (k ? 22 : 0) + SIN(6, t >> 1) + PY;
    aput((t >> 3) & 1 ? AS_AMCROW1 : AS_AMCROW0, x - 6, y - 8, 0);
  }
}

/* THE HALLS: the candles' flames on the three candlesticks of each 640 px flicker; the eyes in the portraits follow the
   cart */
static void halls(u16 f, u16 cm) {
  s16 my = (s16)AMB_K35[cur_world] - 12 - (s16)camy + PY;
  static const u16 TX[3] AMBSEC = { 270, 590, 30 };
  for (u8 i = 0; i < 3; i++) {
    if (LATE()) return;
    s16 x = strip(TX[i], cm); if (x < -24 || x >= 320 + 24) continue;
    aput((u8)(((f >> 2) + i) & 1) ? AS_ACAND1 : AS_ACAND0, x - 16, 156 - 9 + my, SA_FRONT);   /* (the middle flame's foot at 156: its picture's 16, 13 - 4) */
  }
  static const u16 PXE[4] AMBSEC = { 53, 223, 431, 570 };
  static const u8 PYE[4] AMBSEC = { 130, 129, 131, 131 };
  s16 ccx = PX(C.x - cam_x), ccy = PX(C.y) - (s16)camy + PY - 14;
  for (u8 i = 0; i < 4; i++) {
    if (LATE()) return;
    s16 x = strip(PXE[i], cm); if (x < -16 || x >= 320 + 16) continue;
    s16 y = PYE[i] + my;
    s16 ex = ccx - x, ey = ccy - y;
    u8 dx = ex < -25 ? 0 : ex > 25 ? 2 : 1, dy = ey > 30 ? 1 : 0;
    aput((i == 3 ? AS_AEYE000 : AS_AEYE100) + dx * 2 + dy, x - 1, y, SA_FRONT);
  }
}

/* THE CLOCKS: the cuckoos out of their doors (the far strip, every 128 px) on the hour (64 of 256 frames), the
   pendulums (the middle strip, every 213 px) swinging in step, a beat a second: two pieces of rod (16 px each, its
   slope by the swing) and the bob */
static void clock(u16 f, u16 cm) {
  u8 t = (u8)f;
  if (t < 64) {
    s16 y = 90 + (s16)AMB_K15[cur_world] - (s16)camy + PY;
    u8 out = t >> 1; if (out > 6) out = 6; { u8 o2 = (64 - t) >> 1; if (o2 < out) out = o2; }
    for (u16 m = 40; m < 640; m += 128) {
      if (LATE()) return;
      s16 x = strip(m, cm); if (x >= 320 + 8) continue;
      aput(AS_ADOOR, x - 8, y, SA_FRONT); aput(AS_ACUCK, x + out - 7, y, SA_FRONT);
    }
  }
  s16 py = 150 - 12 + (s16)AMB_K35[cur_world] - (s16)camy + PY;
  s8 s = SIN(4, f + (f >> 4));
  static const s8 DX[5] AMBSEC = { 0, 1, 3, 4, 5 };    /* (16 · tan of the swing: the rod's slant over 16 px) */
  static const s8 BX[5] AMBSEC = { 0, 3, 5, 8, 11 };   /* (34 · sin) */
  static const s8 BY[5] AMBSEC = { 34, 34, 34, 33, 32 };   /* (34 · cos) */
  u8 a = s < 0 ? (u8)-s : (u8)s; s8 d = s < 0 ? -1 : 1; u16 fl = s < 0 ? SA_FRONT | SA_FLIPX : SA_FRONT;
  for (u16 m = 70; m < 640; m += 213) {
    if (LATE()) return;
    s16 x = strip(m, cm); if (x < -24 || x >= 320 + 24) continue;
    s8 dx = DX[a] * d;
    aput(AS_AROD0 + a, x - 8 - (s < 0), py, fl); aput(AS_AROD0 + a, x + dx - 8 - (s < 0), py + 16, fl);
    aput(AS_ABOB, x + BX[a] * d - 8, py + BY[a] - 8, SA_FRONT);
  }
}

/* THE LAKE: fireflies over the water (each lit 2/3 of 128 frames: three strengths), the swan boats drifting by */
static void lake(u16 f) {
  s16 base = (s16)AMB_K35[cur_world] - (s16)camy + PY;
  static const u8 LV[16] AMBSEC = { 0, 1, 1, 2, 2, 2, 2, 2, 1, 0, 255, 255, 255, 255, 255, 255 };
  static const u16 FX0[12] AMBSEC = { 0, 163, 326, 489, 140, 303, 466, 117, 280, 443, 94, 257 };   /* (i · 163 mod 512) */
  static const u8 FY0[12] AMBSEC = { 0, 23, 46, 19, 42, 15, 38, 11, 34, 7, 30, 3 };              /* ((i · 23) % 50) */
  u8 f5 = (u8)((f >> 2) - (f >> 5));   /* (about f / 5, without a division) */
  for (u8 i = 0; i < 10; i++) {
    if (LATE()) return;
    u8 lv = LV[(u8)((f + i * 13) & 127) >> 3]; if (lv == 255) continue;
    s16 x = (s16)((u16)(FX0[i] + SIN(16, f5 + i * 10) - camx) & 511) - 20;
    if (x >= 320 + 8) continue;
    s16 y = 150 + FY0[i] + SIN(6, (f >> 1) + i * 20) + base;
    aput(AS_AFLY0 + lv, x - 8, y - 8, SA_FRONT);
  }
  s16 sb = (s16)AMB_K15[cur_world] - (s16)camy + PY;
  for (u8 k = 0; k < 3; k++) {
    if (LATE()) return;
    u16 d = (f >> 3) + (k == 1 ? f >> 5 : k == 2 ? f >> 4 : 0);
    s16 x = (s16)((u16)(k * 341 + d - camx) & 1023) - 120;
    if (x < -40 || x >= 320 + 40) continue;
    s16 y = 168 + k * 9 + sb + SIN(1, (f >> 1) - (f >> 4) + k * 20);
    u8 gh = k == 1 ? 0 : 1 + ((f >> 4) & 1), lit = (((f >> 4) + k) & 7) != 0;
    aput(AS_ASWAN00 + gh * 2 + lit, x - 16, y - 30, SA_FRONT);
  }
}

/* THE STARS: two shooting stars, now and then (26 frames of 256 and of 512) */
static void stars(u16 f) {
  for (u8 k = 0; k < 2; k++) {
    if (LATE()) return;
    u16 g = f + k * 77, t = g & (k ? 511 : 255), n = g >> (k ? 9 : 8);
    if (t >= 26) continue;
    s16 x0 = 40 + (s16)((n * 131 + k * 70) % 260), y0 = 14 + (s16)((n * 47) % 70);
    aput(AS_ASHOOT, x0 + (s16)(t * 4 + (t >> 2)) - 40, y0 + (s16)(t + (t >> 1)) - 13 + PY, 0);
  }
}

/* THE ATTIC: two spiders (each 640 px of the middle strip) let themselves down on their threads and climb back */
static void attic(u16 f, u16 cm) {
  s16 y0 = 110 - 12 + (s16)AMB_K35[cur_world] - (s16)camy + PY;
  static const u16 SX[2] AMBSEC = { 70, 450 };
  for (u8 i = 0; i < 2; i++) {
    if (LATE()) return;
    s16 x = strip(SX[i], cm); if (x < -8 || x >= 320 + 8) continue;
    u16 t = (f + (i ? 90 : 0)) & 511;   /* (down over 256 frames, up over 256: 0 .. 60 px) */
    u8 d = t < 256 ? (u8)(t >> 2) : (u8)((511 - t) >> 2); d = (u8)(d - (d >> 4));
    s16 y = y0 + d;
    for (s16 ty = y0; ty < y; ty += 16) aput(AS_ATHREAD, x, ty + 16 > y ? y - 16 : ty, SA_FRONT);
    aput(((f >> 3) & 1) ? AS_ASPID1 : AS_ASPID0, x - 8, y - 8, SA_FRONT);
  }
}

/* THE BIG TOP: the trapezes' bars swing on their ropes under the rigs (baked: tools/dump-amb.js), each 640 px of the
   middle strip, their pivots at 235 and 555 (the browser's swing ±0.6 rad over 289 frames: nine steps of it) */
static void circus(u16 f, u16 cm) {
  s16 top = 30 - 12 + (s16)AMB_K35[cur_world] - (s16)camy + PY;
  if (top < -64 || top >= 240) return;
  for (u8 k = 0; k < 2; k++) {
    if (LATE()) return;
    s16 ax = strip(k ? 235 : 555, cm); if (ax < -64 || ax >= 320 + 64) continue;
    s8 s = SIN(4, (f >> 2) - (f >> 5) + (k ? 20 : 0));
    if (s >= 0) aput(AS_ATRAP0 + s, ax - 10, top - 1, SA_FRONT);
    else aput(AS_ATRAP0 - s, ax - 53, top - 1, SA_FRONT | SA_FLIPX);
  }
}

/* THE STORM: the rain (amb2.c) and, every 256 frames, a bolt of lightning deep in the far clouds (flickering) */
void rain_storm(void), rain_manor(void), rain_init_storm(void), rain_init_manor(void), afw_init(void), afw_frame(void);   /* amb2.c */
static void storm(u16 f) {
  u8 t = (u8)f;
  if (t < 10 && (t & 3) < 2) { u8 n = (u8)(f >> 8); static const u8 BXS[8] AMBSEC = { 0, 113, 226, 99, 212, 85, 198, 71 };   /* ((n · 113) % 240) */
    s16 lx = 40 + BXS[n & 7]; aput(AS_ABOLT0 + (n & 1), lx - ((n & 1) ? AX0_ABOLT1 : AX0_ABOLT0), PY, SA_FRONT); }
#ifdef AMB_RAIN
  far(34, rain_storm);
#endif
}
/* THE MANOR: the rain (amb2.c), and every 512 frames a forked bolt (white, then fading) */
static void manor_sky(u16 f) {
  u16 t = f & 511;
  if (t < 10 && (t & 3) < 3) { u8 n = (u8)(f >> 9); static const u8 BXM[8] AMBSEC = { 0, 97, 194, 51, 148, 5, 102, 199 };   /* ((n · 97) % 240) */
    s16 bx = 40 + BXM[n & 7]; aput(t < 3 ? AS_AMBOLT0 : AS_AMBOLT1, bx - AX0_AMBOLT0, 20 + PY, SA_FRONT); }
#ifdef AMB_RAIN
  far(34, rain_manor);
#endif
}

/* each frame, after the game's sprites (moon.c moon_frame) */
void amb_frame(void) {
#ifdef NOAMB
  return;
#endif
  u8 th = AMB_TH[cur_world]; u16 f = frame, cm;
  /* (camx mod 640 without a division: 256 · h mod 640 is 128 · (2h mod 5), and h mod 5 is that of its hex digits' sum) */
  { static const u8 M5[31] AMBSEC = { 0,2,4,1,3,0,2,4,1,3,0,2,4,1,3,0,2,4,1,3,0,2,4,1,3,0,2,4,1,3,0 };
    u8 h = camx >> 8; cm = ((u16)M5[(u8)((h >> 4) + (h & 15))] << 7) + (u8)camx; if (cm >= 640) cm -= 640; }
  /* (an if chain on a volatile copy: a switch's jump table would land in the fixed bank) */
  volatile u8 t = th;
  if (t == AMB_GRAVE) { grave(f); }
  else if (t == AMB_TUNNEL) { tunnel(f); }
  else if (t == AMB_MANOR) { manor(f, cm); manor_sky(f); }
  else if (t == AMB_STORM) { storm(f); }
  else if (t == AMB_HALLS) { halls(f, cm); }
  else if (t == AMB_CLOCK) { clock(f, cm); }
  else if (t == AMB_LAKE) { lake(f); }
  else if (t == AMB_STARS) { stars(f); }
  else if (t == AMB_ATTIC) { attic(f, cm); }
  else if (t == AMB_CIRCUS) { circus(f, cm); }
  else if (t == AMB_PIER || t == AMB_MIDWAY) far(34, afw_frame);
}
