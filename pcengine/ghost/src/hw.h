/* GHOST TRAIN (PC Engine): the hardware registers and small helpers. */
#pragma once
#include <stdint.h>
typedef uint8_t u8; typedef int8_t s8; typedef uint16_t u16; typedef int16_t s16; typedef uint32_t u32; typedef int32_t s32;
#define VDC_AR   (*(volatile u8 *)0x0000)
#define VDC_ST   (*(volatile u8 *)0x0000)
#define VDC_LO   (*(volatile u8 *)0x0002)
#define VDC_HI   (*(volatile u8 *)0x0003)
#define VCE_CTRL (*(volatile u8 *)0x0400)
#define VCE_ALO  (*(volatile u8 *)0x0402)
#define VCE_AHI  (*(volatile u8 *)0x0403)
#define VCE_DLO  (*(volatile u8 *)0x0404)
#define VCE_DHI  (*(volatile u8 *)0x0405)
#define PAD      (*(volatile u8 *)0x1000)
#define IRQ_DIS  (*(volatile u8 *)0x1402)
/* the timer runs the sound (sndrv.s: an interrupt every 58 counts of 1024 cycles); tmr_start() marks the top of a
   frame, spent() = the frame's time since, in 1024-cycle ticks (a frame: 116). The work that can wait (the HUD's
   tiles, a word's cell, the flashlight's half-steps, a column's extra step) asks it first */
#define TMR_CNT  (*(volatile u8 *)0x0C00)
#define TMR_CTL  (*(volatile u8 *)0x0C01)
extern u8 tmr_last;
void tmr_start(void);   /* sndrv.s */
void tmr_vbl(void);     /* sndrv.s: tmr_start() at the last vertical blank */
u8 spent(void);   /* sndrv.s (at most 127) */
extern volatile u8 vdc_ar;               /* the register the main code selected (the IRQ puts it back) */
static inline void vsel(u8 r) { vdc_ar = r; VDC_AR = r; }
static inline void vw(u16 v) { VDC_LO = (u8)v; VDC_HI = (u8)(v >> 8); }
static inline void vreg(u8 r, u16 v) { vsel(r); vw(v); }
static inline void vaddr(u16 a) { vreg(0, a); vsel(2); }
/* arrays stay out of the zero page: the linker's zero-page allocation makes a pointer into a zero-page array with a high
   byte of 0 (not 0x20), so code that takes their address writes into the I/O page */
#define NOZP __attribute__((section(".bss.nozp")))
extern u16 vdc_cr;
static inline void vinc(u16 inc) {   /* (vdc_cr is live: the raster interrupt turns sprites on and off by band) */
  __asm__ volatile("sei"); vdc_cr = (vdc_cr & 0x07FF) | inc; vreg(5, vdc_cr); __asm__ volatile("cli");
}
/* mapping the ROM's data banks into 0x4000-0x7FFF (MPR2, MPR3) */
static inline void map2(u8 bank) { __asm__ volatile("tam #4" : : "a"(bank)); }
static inline void map3(u8 bank) { __asm__ volatile("tam #8" : : "a"(bank)); }
/* MPR4 (0x8000-0x9FFF): the code bank of the part of the game running (overlays), or a data bank a routine reads
   for a moment: whoever maps data there puts the code bank back */
static inline u8 get3(void) { u8 v; __asm__ volatile("tma #8" : "=a"(v)); return v; }
static inline u8 get4(void) { u8 v; __asm__ volatile("tma #16" : "=a"(v)); return v; }
static inline void set4(u8 bank) { __asm__ volatile("tam #16" : : "a"(bank)); }
/* 16 × 16 → 32 multiplies (mul.s) */
u32 mulu16(u16 a, u16 b);
s32 muls16(s16 a, s16 b);
u16 mulu8(u8 a, u8 b);
