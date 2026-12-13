/* PETTANTAN! (Mega Drive) — hardware definitions and the small runtime shared by every module. */
#ifndef MD_H
#define MD_H
typedef unsigned char u8; typedef signed char s8;
typedef unsigned short u16; typedef signed short s16;
typedef unsigned long u32; typedef signed long s32;
#define NULL ((void *)0)

#define VDP_DATA   (*(volatile u16 *)0xC00000)
#define VDP_DATAL  (*(volatile u32 *)0xC00000)
#define VDP_CTRL   (*(volatile u16 *)0xC00004)
#define VDP_CTRLL  (*(volatile u32 *)0xC00004)
#define VDP_HV     (*(volatile u16 *)0xC00008)
#define PSG_PORT   (*(volatile u8 *)0xC00011)
#define Z80_BUSREQ (*(volatile u16 *)0xA11100)
#define Z80_RESET  (*(volatile u16 *)0xA11200)
#define Z80_RAM    ((volatile u8 *)0xA00000)
#define YM_A0      (*(volatile u8 *)0xA04000)
#define YM_D0      (*(volatile u8 *)0xA04001)
#define YM_A1      (*(volatile u8 *)0xA04002)
#define YM_D1      (*(volatile u8 *)0xA04003)
#define IO_VER     (*(volatile u8 *)0xA10001)
#define PAD1_DATA  (*(volatile u8 *)0xA10003)
#define PAD1_CTRL  (*(volatile u8 *)0xA10009)
#define SRAM_CTRL  (*(volatile u8 *)0xA130F1)
#define SRAM       ((volatile u8 *)0x200001)    /* odd bytes: SRAM[i*2] */

/* VRAM map (H40, 64×32 planes) */
#define VR_PLANEA  0xC000
#define VR_WINDOW  0xD000
#define VR_PLANEB  0xE000
#define VR_SAT     0xF000
#define VR_HSCROLL 0xF400
#define PLANE_W    64

#define TILE_ATTR(pal, pri, vf, hf, idx) ((u16)(((pri) << 15) | ((pal) << 13) | ((vf) << 12) | ((hf) << 11) | (idx)))

/* pad bits (active high after read) */
#define B_UP 0x0001
#define B_DN 0x0002
#define B_LF 0x0004
#define B_RT 0x0008
#define B_B  0x0010
#define B_C  0x0020
#define B_A  0x0040
#define B_ST 0x0080
#define B_X  0x0100
#define B_Y  0x0200
#define B_Z  0x0400
#define B_MD 0x0800

/* runtime (vdp.c) */
void vdp_init(void);
void vdp_reg(u8 r, u8 v);
void vdp_vram_addr(u16 a);
void vdp_cram_addr(u16 a);
void vdp_vsram_addr(u16 a);
void vdp_dma_vram(u16 dst, const void *src, u16 words);     /* queued: runs in the next V-blank */
void vdp_dma_map(u16 dst, const void *src, u16 words, u8 col);   /* queued map words along a row or (col) down a column of a plane */
void vdp_dma_cram(u16 dst, const void *src, u16 words);
void vdp_dma_vsram(u16 dst, const void *src, u16 words);
void vdp_dma_now(u16 dst, const void *src, u16 words);      /* now (display off or in V-blank) */
void vdp_fill(u16 dst, u16 bytes, u8 val);
void vdp_display(u8 on);
void vdp_flush(void);                                        /* run the DMA queue (V-blank) */
void wait_vblank(void);
void set_map(u16 base, u8 x, u8 y, u16 attr);
void put_map_row(u16 base, u8 x, u8 y, const u16 *src, u8 n);
void map_queue(u16 addr, const u16 *src, u8 n);
void map_queue1(u16 addr, u16 v);
u16 *map_queue_n(u16 addr, u8 n);
u16 *map_queue_v(u16 addr, u8 n);   /* down a column */
extern u16 lag;
extern volatile u16 vframe;
extern u16 pal_buf[64];
extern u8 pal_dirty;
void pal_set(u8 i, u16 c);
void pal_load(u8 p, const u16 *src);

/* pad (pad.c) */
extern u16 pad_h, pad_p, pad_r;   /* held, pressed this frame, released */
void pad_read(void);
extern u8 pad6;

/* misc */
void *memcpy(void *d, const void *s, u32 n);
void *memset(void *d, int c, u32 n);
void fill32(u32 *p, u32 v, u32 n);
void crash(void);
u32 rnd32(u32 *seed);
s16 isin(u16 a);     /* a: 0..1023 = 0..2pi, returns -256..256 */
#define ABS(x) ((x) < 0 ? -(x) : (x))
#define MIN(a, b) ((a) < (b) ? (a) : (b))
/* n % d with the 68000's divu.w (two steps, so any 32-bit n): gcc would call a ~600-cycle library routine */
static inline u16 umod32_16(u32 n, u16 d) {
  u32 a = n >> 16, b;
  __asm__("divu.w %1,%0" : "+d"(a) : "dmi"(d));
  b = (a & 0xFFFF0000UL) | (n & 0xFFFF);
  __asm__("divu.w %1,%0" : "+d"(b) : "dmi"(d));
  return (u16)(b >> 16);
}
/* n / d with divu.w / divs.w: only when the quotient fits 16 bits */
static inline u16 udiv16(u32 n, u16 d) { __asm__("divu.w %1,%0" : "+d"(n) : "dmi"(d)); return (u16)n; }
static inline s32 muls16(s16 a, s16 b) { s32 r = a; __asm__("muls.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }   /* gcc (combine off) calls a library routine for a 16x16 product of two variables */
static inline u32 mulu16(u16 a, u16 b) { u32 r = a; __asm__("mulu.w %1,%0" : "+d"(r) : "dmi"(b)); return r; }
static inline s32 mul_s16u16(s16 a, u16 b) { return a < 0 ? -(s32)mulu16((u16)-a, b) : (s32)mulu16((u16)a, b); }   /* a × b, b up to 65535 */
static inline s16 sdiv16(s32 n, s16 d) { __asm__("divs.w %1,%0" : "+d"(n) : "dmi"(d)); return (s16)n; }
#define MAX(a, b) ((a) > (b) ? (a) : (b))
#ifdef BTPROF
extern u32 big_ram[];
#define BPV ((u16 *)(big_ram + 9000))   /* (the RAM is tight: the probe's variables in big_ram) */
#define bp_vi BPV[0]
#define bp_dw BPV[1]
#define bp_dn BPV[2]
#define bp_dw2 BPV[3]
#define bp_mid BPV[4]
#define bp_mq BPV[5]
#define bp_e1 BPV[6]
#define bp_e2 BPV[7]
#define bp_t BPV[8]
#define bp_mode BPV[9]
#define bp_m ((u32 *)(big_ram + 9010))
#endif
#define SGN(x) ((x) > 0 ? 1 : (x) < 0 ? -1 : 0)
/* VBTEST builds: lines spent in a piece of a frame (tools/perf.py prints the averages) */
#ifdef VBTEST
extern u32 tm_acc[16]; extern u16 tm_n; extern u8 tm_on;
static inline u16 tm_line(void) { u16 v = VDP_HV >> 8; return v >= 0xE0 ? v - 0xE0 : v + 38; }
extern u16 tm_vi;   /* lines spent in the V-int so far: a piece that the V-int cut into does not count them */
#define TM(i, ...) { u16 t0_ = tm_line(), t1_, v0_ = tm_vi; __VA_ARGS__; t1_ = tm_line(); if (tm_on) { u16 d_ = t1_ >= t0_ ? t1_ - t0_ : t0_ - t1_ <= 6 ? t1_ + 6 - t0_ : t1_ + 262 - t0_; if (i >= 2 && i <= 4) tm_acc[i] += d_; else tm_acc[i] += d_ - (tm_vi - v0_); } }   /* the V counter runs E5-EA twice in the blank */
#else
#define TM(i, ...) { __VA_ARGS__; }
#endif
#endif
