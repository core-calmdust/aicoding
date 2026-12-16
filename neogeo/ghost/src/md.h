/* GHOST TRAIN (NEOGEO) — types, the buttons as the game reads them, the 68000 helpers and the small runtime.
   The hardware itself is in ng.h. */
#ifndef MD_H
#define MD_H
#include "ng.h"
#ifndef NULL
#define NULL ((void *)0)
#endif
/* the buttons (pad_read): the NEOGEO's A jumps, B lights the flashlight; C jumps, D lights (as A, B) */
#define B_UP 0x0001
#define B_DN 0x0002
#define B_LF 0x0004
#define B_RT 0x0008
#define B_JUMP 0x0010
#define B_LIGHT 0x0020
#define B_ST 0x0080
#define B_SEL 0x0100
extern volatile u16 vframe;
extern u16 lag;
void wait_vblank(void);
extern u16 pad_h, pad_p, pad_r;
void pad_read(void);
#ifdef HOST
#include <string.h>
#else
void *memcpy(void *d, const void *s, u32 n);
void *memset(void *d, int c, u32 n);
#endif
void crash(void);
#define ABS(x) ((x) < 0 ? -(x) : (x))
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#define SGN(x) ((x) > 0 ? 1 : (x) < 0 ? -1 : 0)
#ifdef HOST
static inline u16 udiv16(u32 n, u16 d) { return (u16)(n / d); }
static inline s16 sdiv16(s32 n, s16 d) { return (s16)(n / d); }
static inline s32 muls16(s16 a, s16 b) { return (s32)a * b; }
static inline u32 mulu16(u16 a, u16 b) { return (u32)a * b; }
static inline u16 umod32_16(u32 n, u16 d) { return (u16)(n % d); }
static inline u32 udiv32_16(u32 n, u16 d) { return n / d; }
#else
static inline u16 udiv16(u32 n, u16 d) { __asm__("divu.w %1,%0" : "+d"(n) : "dmi"(d)); return (u16)n; }
static inline s16 sdiv16(s32 n, s16 d) { __asm__("divs.w %1,%0" : "+d"(n) : "dmi"(d)); return (s16)n; }
static inline s32 muls16(s16 a, s16 b) { s32 r = a; __asm__("muls.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }
static inline u32 mulu16(u16 a, u16 b) { u32 r = a; __asm__("mulu.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }
static inline u16 umod32_16(u32 n, u16 d) {
  u32 a = n >> 16, b;
  __asm__("divu.w %1,%0" : "+d"(a) : "dmi"(d));
  b = (a & 0xFFFF0000UL) | (n & 0xFFFF);
  __asm__("divu.w %1,%0" : "+d"(b) : "dmi"(d));
  return (u16)(b >> 16);
}
static inline u32 udiv32_16(u32 n, u16 d) {   /* a 32-bit quotient by two divu */
  u32 a = n >> 16, b;
  __asm__("divu.w %1,%0" : "+d"(a) : "dmi"(d));
  b = (a & 0xFFFF0000UL) | (n & 0xFFFF);
  __asm__("divu.w %1,%0" : "+d"(b) : "dmi"(d));
  return ((a & 0xFFFF) << 16) | (b & 0xFFFF);
}
#endif
#ifdef PERF
extern u32 tm_acc[24]; extern volatile u16 vb_spent;
#define TMPOS() ({ u16 l_ = REG_LINE, f_ = vframe; if (l_ >= 0x1F0 && l_ < 0x1F3) while (vframe == f_) { } if (vframe != f_ || REG_LINE < l_) { l_ = REG_LINE; f_ = vframe; } (u32)f_ * 264 + (l_ >= 0x1F0 ? l_ - 0x1F0 : l_ - 0xF8 + 16); })   /* (lines since a fixed V-blank: the count from the V-blank's own start) */
#define TM(i, ...) { u32 p0_ = TMPOS(); u16 v0_ = vb_spent; __VA_ARGS__; tm_acc[i] += (u16)(TMPOS() - p0_) - (u16)(vb_spent - v0_); }
/* inside the V-blank handler (one span never crosses a V-blank there; TMPOS would wait for a V-blank that cannot come) */
#define TMV(i, ...) { u16 a_ = REG_LINE; __VA_ARGS__; { u16 b_ = REG_LINE; tm_acc[i] += b_ >= a_ ? b_ - a_ : b_ + 264 - a_; } }
#else
#define TM(i, ...) { __VA_ARGS__; }
#define TMV(i, ...) { __VA_ARGS__; }
#endif
#endif
