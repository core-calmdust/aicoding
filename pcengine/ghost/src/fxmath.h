/* GHOST TRAIN (PC Engine): fixed-point maths and the light's reach (game.js inBeam, hitsCart), as static functions:
   each overlay bank that includes this keeps its own copy (the fixed bank has no room for them). Angles in byte-turns
   (256 = a whole turn, 0 = right, 64 = down). */
#pragma once
#include "play.h"
#include "../build/tab.h"
static __attribute__((unused)) s16 sin8(u8 a) { u8 q = a & 63; if (a & 64) q = 64 - q; s16 v = QSIN[q]; return a & 128 ? -v : v; }
static __attribute__((unused)) s16 cos8(u8 a) { return sin8((u8)(a + 64)); }

/* the angle of (dx, dy), 8.8 byte-turns */
static __attribute__((unused)) u16 atan2_88(s16 dy, s16 dx) {
  u16 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
  if (!ax && !ay) return 0;
  u16 a;
  while (ax > 1023 || ay > 1023) { ax >>= 1; ay >>= 1; }   /* (the ratio in 16 bits) */
  if (ax >= ay) { u16 r = (u16)(ay << 6) / ax; a = (u16)ATN[r] << 5; }
  else { u16 r = (u16)(ax << 6) / ay; a = (64u << 8) - ((u16)ATN[r] << 5); }
  /* a: 0 .. 64·256 in the first quadrant */
  if (dx < 0) a = (128u << 8) - a;
  if (dy < 0) a = (u16)(0 - a);
  return a;
}
static __attribute__((unused)) u8 atan2_8(s16 dy, s16 dx) { return (u8)((atan2_88(dy, dx) + 128) >> 8); }

static __attribute__((unused)) u16 isqrt32(u32 v) {
  u32 r = 0, b = 1UL << 30;
  while (b > v) b >>= 2;
  while (b) { if (v >= r + b) { v -= r + b; r = (r >> 1) + b; } else r >>= 1; b >>= 2; }
  return (u16)r;
}
static __attribute__((unused)) u16 hypot16(s16 dx, s16 dy) { u16 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy; return isqrt32(mulu16(ax, ax) + mulu16(ay, ay)); }

static __attribute__((unused)) u8 in_beam(s16 x, s16 y, u8 r) {
  if (!S.lit) return 0;
  s16 dx = x - lamp_x, dy = y - lamp_y;
  if (dx > 200 || dx < -200 || dy > 200 || dy < -200) return 0;
  { s16 m = (s16)(beam_len + r); if (dx > m || dx < -m || dy > m || dy < -m) return 0; }   /* (far off: no root) */
  u16 d = hypot16(dx, dy);
  if (d > (u16)(beam_len + r)) return 0;
  if (d < (u16)(r + 2)) return 1;
  s16 da = (s16)(atan2_88(dy, dx) - (u16)S.aim); if (da < 0) da = -da;
  u16 q = ((u16)r << 6) / d; if (q > 64) q = 64;
  return (u16)da <= beam_half + ASN[q];
}
static __attribute__((unused)) u8 hits_cart(s16 x, s16 y, s8 r) {
  s16 cx = PX(C.x), cy = PX(C.y);
  return x + r > cx - 14 && x - r < cx + 16 && y + r > cy - 26 && y - r < cy - 2;
}

