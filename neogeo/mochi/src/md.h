/* PETTANTAN! (NEOGEO) — what the shared game code (megadrive/mochi/src/game.c, phys.c) expects of "md.h": types,
   the buttons as the game names them, the 68000 helpers and the small runtime. The hardware itself is in ng.h. */
#ifndef MD_H
#define MD_H
#include "ng.h"
#ifndef NULL
#define NULL ((void *)0)
#endif

/* the buttons as the game reads them (the Mega Drive's bit names, kept so game.c is shared unchanged):
   B_B / B_C jump, B_A blows the fan, B_ST start. The NEOGEO's A jumps, B blows, C jumps, D blows (pad_read). */
#define B_UP 0x0001
#define B_DN 0x0002
#define B_LF 0x0004
#define B_RT 0x0008
#define B_B  0x0010
#define B_C  0x0020
#define B_A  0x0040
#define B_ST 0x0080
#define B_SEL 0x0100

/* the soft DIP, coins and the test mode (svc.c; こあ2 2026-12-15「本物のACっぽくランク調整などをいじれるDIPメニュー」):
   the shared game.c reads them through these */
#define NG_DIP 1
extern s16 dip_rk8;          /* the rank's pace, 256 = NORMAL (LEVEL-4): 1 + 0.08 a level, as the arcade's BB.rk */
extern u8 dip_lv0, dip_contall;
u8 svc_coinop(void);         /* coins needed (not FREE PLAY) */
u8 svc_diff(void);           /* the DIFFICULTY DIP: 0 … 7, 3 = LEVEL-4 NORMAL */
u8 svc_pay(void);            /* a continue's credit: 0 = none (INSERT COIN flashes) */
u8 svc_cont(u8 mode_default);
u32 svc_ext(u32 next);       /* the extend's score for this next life */
u8 ht_lesson(void), ht_tut_end(void);   /* howto.c */
#define DIP_PACE(v) ((s32)(v) * dip_rk8 >> 8)
#define DIP_LIVES dip_lv0
#define DIP_CONT(c) svc_cont(c)
#define DIP_EXT(n) svc_ext(n)
#define DIP_PAY() svc_pay()
#define DIP_CONT_USE() { if (!dip_contall) S.cont--; }
u8 svc_start_pause(void);    /* 0 in coin play: START doesn't pause there */
#define DIP_START_PAUSE() svc_start_pause()

/* runtime (ngsys.c) */
extern volatile u16 vframe;
extern u16 lag;
void wait_vblank(void);
extern u16 pad_h, pad_p, pad_r;
void pad_read(void);
void *memcpy(void *d, const void *s, u32 n);
void *memset(void *d, int c, u32 n);
void fill32(u32 *p, u32 v, u32 n);
void crash(void);
u32 rnd32(u32 *seed);
s16 isin(u16 a);
#define ABS(x) ((x) < 0 ? -(x) : (x))
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#define SGN(x) ((x) > 0 ? 1 : (x) < 0 ? -1 : 0)
static inline u16 umod32_16(u32 n, u16 d) {
  u32 a = n >> 16, b;
  __asm__("divu.w %1,%0" : "+d"(a) : "dmi"(d));
  b = (a & 0xFFFF0000UL) | (n & 0xFFFF);
  __asm__("divu.w %1,%0" : "+d"(b) : "dmi"(d));
  return (u16)(b >> 16);
}
static inline u16 udiv16(u32 n, u16 d) { __asm__("divu.w %1,%0" : "+d"(n) : "dmi"(d)); return (u16)n; }
static inline s32 muls16(s16 a, s16 b) { s32 r = a; __asm__("muls.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }
static inline u32 mulu16(u16 a, u16 b) { u32 r = a; __asm__("mulu.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }
static inline s32 mul_s16u16(s16 a, u16 b) { return a < 0 ? -(s32)mulu16((u16)-a, b) : (s32)mulu16((u16)a, b); }
static inline s16 sdiv16(s32 n, s16 d) { __asm__("divs.w %1,%0" : "+d"(n) : "dmi"(d)); return (s16)n; }
#ifdef PERF   /* (tests) lines spent in each part of the frame, less the V-blank's own (tools: /tmp perf scripts read tm_acc) */
extern u32 tm_acc[24]; extern volatile u16 vb_spent;
#define TM(i, ...) { u16 t0_ = REG_LINE, v0_ = vb_spent, t1_; __VA_ARGS__; t1_ = REG_LINE; tm_acc[i] += (u16)((t1_ >= t0_ ? t1_ - t0_ : t1_ + 264 - t0_) - (u16)(vb_spent - v0_)); }
#else
#define TM(i, ...) { __VA_ARGS__; }
#endif
#define TMX(i, ...) TM(16 + (i), __VA_ARGS__)
#endif
