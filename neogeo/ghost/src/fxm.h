/* GHOST TRAIN (NEOGEO) — fixed-point maths for the game's logic (the browser version's floats, on a 68000 with no FPU).
   fx: 16.16 signed (s32). Angles: binary, 65536 a turn (u16 / s16: 32768 = π). */
#ifndef FXM_H
#define FXM_H
#include "md.h"
typedef s32 fx;
#define FX(v) ((fx)((v) * 65536.0 + ((v) < 0 ? -0.5 : 0.5)))   /* a constant (folded by the compiler: never with a variable) */
#define FXI(i) ((fx)(i) << 16)
#define FINT(a) ((s16)((a) >> 16))                              /* floor */
#define FRND(a) ((s16)(((a) + 0x8000) >> 16))                    /* round half up (Math.round) */
#define ANG(r) ((s16)((r) * 10430.378 + ((r) < 0 ? -0.5 : 0.5))) /* radians -> binary angle (constants only) */
fx fmul(fx a, fx b);          /* a * b (lib68k.s) */
fx fdiv(fx a, fx b);          /* a / b (b != 0) */
s16 fsin(u16 a);              /* sin, cos: Q14 (16384 = 1) */
s16 fcos(u16 a);
/* a × k / 65536 for a constant 0 <= k < 65536: fmul's result, with two mulu (fmul is a call and four) */
static inline fx fmulk(fx a, u16 k) { u8 neg = a < 0; u32 u = neg ? -(u32)a : (u32)a; u32 r = (mulu16((u16)u, k) >> 16) + mulu16((u16)(u >> 16), k); return neg ? -(fx)r : (fx)r; }
fx fsinx(u16 a);              /* as fx */
fx fcosx(u16 a);
u16 atan2b(s32 dy, s32 dx);   /* the angle of (dx, dy), any scale */
u16 asinb(fx v);              /* asin of v in 0..1 -> 0..16384 */
u16 isqrt32(u32 n);
fx fhypot(fx dx, fx dy);      /* (up to ~2000 px) */
fx fsqrt(fx v);
#define FMULI(a, i) ((a) * (s32)(i))   /* by an integer */
u32 rnd32(u32 *seed);
fx rndf(u32 *seed);           /* 0 .. 1 */
#endif
