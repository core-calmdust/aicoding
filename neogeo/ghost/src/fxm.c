/* GHOST TRAIN (NEOGEO) — fixed-point maths (fxm.h). Tables: SIN1K (a quarter turn in 256 steps, Q14), ATAN (0..1 in
   256 steps), ASIN (0..1 in 256 steps), made by tools/gtstages.js. */
#include "fxm.h"
#include "stages.h"
s16 fsin(u16 a) {   /* 1024 steps a turn, linear between */
  u16 q = a >> 14, i = (a >> 6) & 255, f = a & 63; s16 v0, v1;
  if (q & 1) { v0 = SIN_Q[256 - i]; v1 = SIN_Q[255 - i]; } else { v0 = SIN_Q[i]; v1 = SIN_Q[i + 1]; }
  v0 = v0 + (s16)(muls16(v1 - v0, f) >> 6);
  return q & 2 ? -v0 : v0;
}
s16 fcos(u16 a) { return fsin(a + 16384); }
fx fsinx(u16 a) { return (fx)fsin(a) << 2; }
fx fcosx(u16 a) { return (fx)fcos(a) << 2; }
u16 atan2b(s32 dy, s32 dx) {
  u32 ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy; u16 a; u8 sw = 0;
  if (!ax && !ay) return 0;
  if (ay > ax) { u32 t = ax; ax = ay; ay = t; sw = 1; }
  while (ax > 0x7FFF) { ax >>= 1; ay >>= 1; }
  { u16 t = udiv16(ay << 8, (u16)ax); a = ATAN_Q[t > 256 ? 256 : t]; }   /* 0 .. 8192 (an eighth) */
  if (sw) a = 16384 - a;
  if (dx < 0) a = 32768 - a;
  if (dy < 0) a = (u16)(-(s16)a);
  return a;
}
u16 asinb(fx v) { if (v <= 0) return 0; if (v >= 65536) return 16384; return ASIN_Q[(u16)(v >> 8)]; }
u16 isqrt32(u32 n) {
  u32 r = 0, b = 1UL << 30;
  while (b > n) b >>= 2;
  while (b) { if (n >= r + b) { n -= r + b; r = (r >> 1) + b; } else r >>= 1; b >>= 2; }
  return (u16)r;
}
fx fhypot(fx dx, fx dy) {   /* in 1/16 px */
  s32 a = dx >> 12, b = dy >> 12; u32 s;
  if (a < -30000 || a > 30000 || b < -30000 || b > 30000) { a >>= 4; b >>= 4; s = (u32)(a * a) + (u32)(b * b); return (fx)isqrt32(s) << 16; }
  s = (u32)(a * a) + (u32)(b * b); return (fx)isqrt32(s) << 12;
}
fx fsqrt(fx v) { if (v <= 0) return 0; if (v < (1L << 15)) return (fx)isqrt32((u32)v << 16); return (fx)isqrt32((u32)v) << 8; }
fx fdiv(fx a, fx b) {
  u32 ua = a < 0 ? -a : a, ub = b < 0 ? -b : b, q, r; u8 i, neg = (a < 0) != (b < 0);
  q = ua / ub; r = ua - q * ub;
  for (i = 0; i < 16; i++) { q <<= 1; r <<= 1; if (r >= ub) { r -= ub; q |= 1; } }
  return neg ? -(fx)q : (fx)q;
}
u32 rnd32(u32 *seed) { u32 x = *seed; x ^= x << 13; x ^= x >> 17; x ^= x << 5; *seed = x ? x : 0x9E3779B9UL; return *seed; }
fx rndf(u32 *seed) { return (fx)(rnd32(seed) >> 16); }
