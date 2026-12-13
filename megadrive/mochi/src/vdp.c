/* PETTANTAN! (Mega Drive) — VDP access: registers, a DMA queue run in V-blank, palettes, plane maps, pad, small helpers. */
#include "md.h"

volatile u16 vframe;
u16 pal_buf[64];
u8 pal_dirty;
static volatile u8 vflag;
static u8 disp_on;

void vdp_reg(u8 r, u8 v) { VDP_CTRL = 0x8000 | ((u16)r << 8) | v; }
void vdp_vram_addr(u16 a) { VDP_CTRLL = 0x40000000UL | ((u32)(a & 0x3FFF) << 16) | (a >> 14); }
void vdp_cram_addr(u16 a) { VDP_CTRLL = 0xC0000000UL | ((u32)(a & 0x3FFF) << 16); }
void vdp_vsram_addr(u16 a) { VDP_CTRLL = 0x40000010UL | ((u32)(a & 0x3FFF) << 16); }

/* ---- DMA ---- */
static u16 dma_cmd_lo;   /* the second half of a DMA command is written from RAM (68000 prefetch caveat) */
static void dma_go(u32 cmd, const void *src, u16 words) {
  u32 s = (u32)src >> 1;   /* (two registers a long write: five calls of vdp_reg made a DMA cost the V-blank ~3 lines) */
  VDP_CTRLL = 0x93009400UL | ((u32)(words & 0xFF) << 16) | (words >> 8);
  VDP_CTRLL = 0x95009600UL | ((s & 0xFF) << 16) | ((s >> 8) & 0xFF);
  VDP_CTRL = 0x9700 | ((s >> 16) & 0x7F);
  VDP_CTRL = cmd >> 16;
  dma_cmd_lo = cmd & 0xFFFF;
  VDP_CTRL = *(volatile u16 *)&dma_cmd_lo;
}
/* a DMA source must not cross a 128 KB boundary: split there */
static void dma_any(u8 kind, u16 dst, const void *src, u16 words) {
  if (kind >= 4) { const u16 *w = src; vdp_reg(15, kind == 5 ? PLANE_W * 2 : 2); vdp_vram_addr(dst); while (words--) VDP_DATA = *w++; vdp_reg(15, 2); return; }   /* (4, 5: map words by the 68000, along a row / down a column) */
  while (words) {
    u32 a = (u32)src, room = (0x20000 - (a & 0x1FFFF)) >> 1;
    u16 n = words > room ? (u16)room : words;
    u32 cmd = kind == 0 || kind == 3 ? 0x40000080UL | ((u32)(dst & 0x3FFF) << 16) | (dst >> 14)
            : kind == 1 ? 0xC0000080UL | ((u32)(dst & 0x3FFF) << 16)
            : 0x40000090UL | ((u32)(dst & 0x3FFF) << 16);
    vdp_reg(15, kind == 3 ? PLANE_W * 2 : 2);   /* (3: down a column of a plane) */
    dma_go(cmd, src, n);
    words -= n; dst += n * (kind == 3 ? PLANE_W * 2 : 2); src = (const u8 *)src + n * 2;
  }
}
void vdp_dma_now(u16 dst, const void *src, u16 words) { dma_any(0, dst, src, words); }

#define DQ_N 48
typedef struct { const void *src; u16 dst, words; u8 kind, pad; } DqE;   /* (lib68k.s dq_one reads it in this order) */
static DqE dq[DQ_N];
typedef char dqe_size_check[sizeof(DqE) == 10 ? 1 : -1];
extern void dq_one(const DqE *e);
static void dq_run1(const DqE *e) {   /* CRAM, VSRAM and a DMA across a 128 KB boundary in C, the rest in lib68k.s */
  u8 k = e->kind;
  if (k == 1 || k == 2 || (k != 4 && k != 5 && ((u32)e->src & 0x1FFFF) + ((u32)e->words << 1) > 0x20000)) dma_any(k, e->dst, e->src, e->words); else dq_one(e);
}
static u8 dq_n;
static void dq_add(u8 kind, u16 dst, const void *src, u16 words) {
  if (!words) return;
#ifdef BTPROF
  {  bp_dw += words; bp_dn++; }
#endif
#ifdef BTPROF
  if (dq_n >= DQ_N) BPV[11]++;
#endif
  if (dq_n >= DQ_N) { vdp_flush(); }
  dq[dq_n].kind = kind; dq[dq_n].dst = dst; dq[dq_n].src = src; dq[dq_n].words = words; dq_n++;
}
void vdp_dma_vram(u16 dst, const void *src, u16 words) { dq_add(0, dst, src, words); }
void vdp_dma_cram(u16 dst, const void *src, u16 words) { dq_add(1, dst, src, words); }
void vdp_dma_vsram(u16 dst, const void *src, u16 words) { dq_add(2, dst, src, words); }
void vdp_dma_map(u16 dst, const void *src, u16 words, u8 col) { dq_add(col ? 5 : 4, dst, src, words); }   /* map words from ROM: along a row, or down a column (written by the 68000 in the V-blank, not by DMA: a DMA costs it ~3 lines however short, the 68000 a few words a line... a run of a scroll's edge is 4 to 20) */
void vdp_flush(void) {
  u8 i;
#ifdef BTPROF
  {  bp_e1 = bp_e2 = 0;
  for (i = 0; i < dq_n; i++) { u16 a = VDP_HV >> 8, b, d; dq_run1(dq + i); b = VDP_HV >> 8; d = b >= a ? b - a : b + 262 - a; if (i < 40) { BPV[40 + i * 2] = dq[i].words | ((u16)dq[i].kind << 14); BPV[41 + i * 2] = d | ((u16)a << 8); } if (d > (bp_e1 & 0xFF)) { bp_e1 = d | ((u16)i << 8); bp_e2 = dq[i].words | ((u16)dq[i].kind << 14); } }
  }
#else
  for (i = 0; i < dq_n; i++) dq_run1(dq + i);
#endif
  dq_n = 0;
  vdp_reg(15, 2);
}

void vdp_fill(u16 dst, u16 bytes, u8 val) {   /* plain writes (no DMA fill: simpler and safe everywhere) */
  u16 w = ((u16)val << 8) | val, n;
  vdp_reg(15, 2); vdp_vram_addr(dst);
  for (n = 0; n < (bytes >> 1); n++) VDP_DATA = w;
}

void vdp_display(u8 on) { disp_on = on; vdp_reg(1, on ? 0x74 : 0x34); }

void vdp_init(void) {
  static const u8 regs[] = {
    0x14,       /* 0: H-int off, normal colour */
    0x34,       /* 1: display off, V-int on, DMA on, V28, mode 5 */
    VR_PLANEA >> 10, VR_WINDOW >> 10, VR_PLANEB >> 13, VR_SAT >> 9, 0x00,
    0x00,       /* 7: backdrop colour 0 */
    0x00, 0x00, 0xFF,
    0x00,       /* 11: full-screen scroll */
    0x81,       /* 12: H40, no shadow/highlight */
    VR_HSCROLL >> 10, 0x00,
    0x02,       /* 15: auto-increment */
    0x01,       /* 16: 64×32 planes */
    0x00,       /* 17: window H */
    0x02,       /* 18: window = the top two rows (the HUD) */
  };
  u8 i; u16 n;
  (void)VDP_CTRL;
  for (i = 0; i < sizeof regs; i++) vdp_reg(i, regs[i]);
  /* clear VRAM, CRAM, VSRAM */
  vdp_vram_addr(0); for (n = 0; n < 0x8000; n++) VDP_DATA = 0;
  vdp_cram_addr(0); for (n = 0; n < 64; n++) VDP_DATA = 0;
  vdp_vsram_addr(0); for (n = 0; n < 40; n++) VDP_DATA = 0;
  for (n = 0; n < 64; n++) pal_buf[n] = 0;
}

void pal_set(u8 i, u16 c) { pal_buf[i] = c; pal_dirty = 1; }
void pal_load(u8 p, const u16 *src) { u8 i; for (i = 0; i < 16; i++) pal_buf[p * 16 + i] = src[i]; pal_dirty = 1; }

void set_map(u16 base, u8 x, u8 y, u16 attr) { vdp_vram_addr(base + ((u16)y * PLANE_W + x) * 2); VDP_DATA = attr; }
void put_map_row(u16 base, u8 x, u8 y, const u16 *src, u8 n) {
  vdp_vram_addr(base + ((u16)y * PLANE_W + x) * 2);
  while (n--) VDP_DATA = *src++;
}

/* ---- plane map writes, queued for the V-blank (the data is copied) ---- */
#define MQ_WORDS 1200   /* > a whole plane (1120); was 1800, and the stack (top of RAM, ~1 KB left) overflowed into the bss */
#define MQ_N 96
static u16 mq_data[MQ_WORDS]; static u16 mq_used;
#ifdef BTPROF
u16 mq_count(void) { return mq_used; }
#endif
static struct { u16 addr, off; u8 n; } mq[MQ_N];
static u8 mq_n;
static void mq_run(void) {
  u8 i;
  vdp_reg(15, 2);
  for (i = 0; i < mq_n; i++) { const u16 *s = mq_data + mq[i].off; u8 n = mq[i].n;
    if (n & 0x80) { n &= 0x7F; vdp_reg(15, PLANE_W * 2); vdp_vram_addr(mq[i].addr); while (n--) VDP_DATA = *s++; vdp_reg(15, 2); continue; }   /* (down a column: map_queue_v) */
    vdp_vram_addr(mq[i].addr); while (n--) VDP_DATA = *s++; }
  mq_n = 0; mq_used = 0;
}
u16 *map_queue_v(u16 addr, u8 n) {   /* n words down a column of the plane, to fill in place (n < 128) */
  u16 *q = map_queue_n(addr, n); mq[mq_n - 1].n = n | 0x80; return q;
}
void map_queue(u16 addr, const u16 *src, u8 n) {
  if (mq_n >= MQ_N || mq_used + n > MQ_WORDS) { /* full: write now (we are between frames) */
#ifdef VBTEST
    { extern u16 vb_over; vb_over += 0x100; }
#endif
#ifdef BTPROF
    BPV[13]++; BPV[15] = mq_used | ((u16)mq_n << 11);
#endif
    wait_vblank(); }
  mq[mq_n].addr = addr; mq[mq_n].off = mq_used; mq[mq_n].n = n; mq_n++;
  memcpy(mq_data + mq_used, src, n * 2); mq_used += n;
}
u16 *map_queue_n(u16 addr, u8 n) {   /* n words to fill in place (no copy) */
  if (mq_n >= MQ_N || mq_used + n > MQ_WORDS) {
#ifdef BTPROF
    BPV[13]++; BPV[15] = mq_used | ((u16)mq_n << 11);
#endif
    wait_vblank(); }
  mq[mq_n].addr = addr; mq[mq_n].off = mq_used; mq[mq_n].n = n; mq_n++; mq_used += n;
  return mq_data + mq_used - n;
}
void map_queue1(u16 addr, u16 v) {   /* one cell, without map_queue's memcpy call */
  if (mq_n >= MQ_N || mq_used + 1 > MQ_WORDS) { map_queue(addr, &v, 1); return; }
  mq[mq_n].addr = addr; mq[mq_n].off = mq_used; mq[mq_n].n = 1; mq_n++; mq_data[mq_used++] = v;
}

/* ---- V-blank ---- */
extern void game_vblank(void);   /* scroll and the like: everything that must land in the blank */
u16 lag;
#ifdef VBTEST
u16 vb_max, vb_over; u32 vb_sum; u32 tm_acc[16]; u16 tm_n; u8 tm_on;
#endif
#ifdef TESTPLAN
u16 minsp = 0xFFFF;   /* the deepest stack seen at a V-int (the stack has ~1.2 KB above the bss) */
#endif
#ifdef VBTEST
u16 tm_vi;
#endif
void vint(void) {
#ifdef VBTEST
  u16 vi0_ = tm_line();
#endif
#ifdef TESTPLAN
  { u32 sp; __asm__ volatile("move.l %%sp,%0" : "=r"(sp)); if ((u16)sp < minsp) minsp = (u16)sp; }
#endif
  vframe++;
  if (vflag) {   /* the main loop finished its frame: push its DMA queue and palettes */
    if (pal_dirty) { dma_any(1, 0, pal_buf, 64); pal_dirty = 0; }
#ifdef BTPROF
    {  u16 a = VDP_HV >> 8, b; BPV[10] = VDP_HV;
#endif
    TM(2, vdp_flush());
#ifdef BTPROF
    {  bp_mid = VDP_HV >> 8; bp_mq = mq_used | ((u16)mq_n << 11); }
#endif
    TM(3, mq_run());
#ifdef BTPROF
    b = VDP_HV >> 8; bp_vi = (b >= a ? b - a : b + 262 - a); {  bp_dw2 = bp_dw; BPV[18] = bp_dn; bp_dw = bp_dn = 0; } }
#endif
    game_vblank();
    vflag = 0;
#ifdef VBTEST
    { extern u16 vb_max, vb_over; u16 v = VDP_HV >> 8; if (v < 0xC0) { v += 0x100; vb_over++; } if (v > vb_max) vb_max = v; }
#endif
  } else lag++;
  extern void snd_vblank(void);
#if !defined PROF && !defined SNDHASH   /* PROF builds run the driver from the main loop, where the H-int profiler can see it;
   SNDHASH builds too (main.c), one call to each step of the script even when a call runs past the frame */
#ifdef DRVTIME   /* the driver's lines in the V-int, from the 1100th frame on (SRAM 360: average x10) */
  { static u32 dt_sum; static u16 dt_n, dt_c; u16 t0 = VDP_HV >> 8, t1, d; snd_vblank(); t1 = VDP_HV >> 8;
    t0 = t0 >= 0xE0 ? t0 - 0xE0 : t0 + 38; t1 = t1 >= 0xE0 ? t1 - 0xE0 : t1 + 38; d = t1 - t0; if (d > 32768) d += d > 65528 ? 6 : 262;
    if (dt_c < 1100) dt_c++; else if (dt_n < 2048) { dt_sum += d; if (++dt_n == 2048) { u16 a = (u16)((dt_sum * 10) >> 11); SRAM_CTRL = 1; SRAM[360 * 2] = a >> 8; SRAM[361 * 2] = a; SRAM_CTRL = 0; } } }
#else
  TM(4, snd_vblank());
#endif
#endif
#ifdef VBTEST
  { u16 t = tm_line(); tm_vi += t >= vi0_ ? t - vi0_ : t + 262 - vi0_; }
#endif
}
void wait_vblank(void) {
  vflag = 1;
  while (vflag) { }
}

/* ---- pad (3- and 6-button) ---- */
u16 pad_h, pad_p, pad_r;
u8 pad6;
/* The 3-button read only: TH high, then low, then back high (one TH cycle a frame). A 6-button pad counts TH changes
   and shows X Y Z MODE in place of the pad from the third low within 1.5 ms, so reading more steps (as this did) left
   6-button pads on that page in some players and the d-pad dead. The game needs no X Y Z MODE. */
void pad_read(void) {
  u8 a, b; u16 v, old = pad_h;
  PAD1_DATA = 0x40; __asm__ volatile("nop\n nop\n nop\n nop");
  a = PAD1_DATA;                 /* ? 1 C B R L D U */
  PAD1_DATA = 0x00; __asm__ volatile("nop\n nop\n nop\n nop");
  b = PAD1_DATA;                 /* ? 0 S A 0 0 D U */
  PAD1_DATA = 0x40;
  v = (~a & 0x3F) | ((~b & 0x30) << 2);
  pad_h = v; pad_p = v & ~old; pad_r = old & ~v;
}

/* ---- small helpers ---- */
u32 rnd32(u32 *seed) { u32 x = *seed; x ^= x << 13; x ^= x >> 17; x ^= x << 5; *seed = x ? x : 0x9E3779B9UL; return *seed; }
void crash(void) {
  /* a red screen: something went badly wrong */
  vdp_cram_addr(0); VDP_DATA = 0x000E;
  vdp_reg(7, 0);
  for (;;) { }
}
