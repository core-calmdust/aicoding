/* GHOST TRAIN (PC Engine): the ferris wheel (game.js drawFerris, unlit) drawn by the ROM into sprite cells, for the
   screens that show it (the opening's park; tools/wheel.js → build/wheel.bin in the shared banks). 16 sprites of
   32 × 32 round the hub (WGX, WGY from it), behind the background; those a screen keeps (WH_MASK) have 4 cells each in
   two sets (WH_B0, WH_B1: cell numbers, multiples of 4), one shown while the other is made: the still parts unpacked
   (wheela.s wh_lzv), the ten spokes' dots and their cars over them, then the legs' dots over the bottom cars.
   Page code bank 64 (far(WH_BANK, …)); its state in o1 + 220 .. 254 (wheel.h). claude/pce-ghost-spec.md §6.9. */
#pragma clang section text=".rom_bank64" rodata=".rom_bank64.rodata"
#define TABSEC __attribute__((section(".rom_bank64.rodata")))
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/wheel.h"
#include "wheel.h"
void wh_lzv(const u8 *src, u8 *dst);   /* wheela.s */

static u8 get3(void) { u8 v; __asm__ volatile("tma #8" : "=a"(v)); return v; }
#define WD(o) ((const u8 *)(0x6000 + D_WHEEL_OFS + (o)))
static u16 r16(const u8 *p) { return p[0] | (p[1] << 8); }

/* (no shifts by a variable: llvm-mos makes them calls) */
static const u16 BIT[16] TABSEC = { 0x8000, 0x4000, 0x2000, 0x1000, 0x800, 0x400, 0x200, 0x100, 0x80, 0x40, 0x20, 0x10, 8, 4, 2, 1 };
/* an 8-dot row at shift s (0-15) in its word and the next: the car's rows (all 8, the middle 6, the 2 ends) */
static const u16 M8A[16] TABSEC = { 0xFF00, 0x7F80, 0x3FC0, 0x1FE0, 0x0FF0, 0x07F8, 0x03FC, 0x01FE, 0x00FF, 0x007F, 0x003F, 0x001F, 0x000F, 0x0007, 0x0003, 0x0001 };
static const u16 M8B[16] TABSEC = { 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x8000, 0xC000, 0xE000, 0xF000, 0xF800, 0xFC00, 0xFE00 };
static const u16 M6A[16] TABSEC = { 0x7E00, 0x3F00, 0x1F80, 0x0FC0, 0x07E0, 0x03F0, 0x01F8, 0x00FC, 0x007E, 0x003F, 0x001F, 0x000F, 0x0007, 0x0003, 0x0001, 0x0000 };
static const u16 M6B[16] TABSEC = { 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x8000, 0xC000, 0xE000, 0xF000, 0xF800, 0xFC00 };
static const u16 M2A[16] TABSEC = { 0x8100, 0x4080, 0x2040, 0x1020, 0x0810, 0x0408, 0x0204, 0x0102, 0x0081, 0x0040, 0x0020, 0x0010, 0x0008, 0x0004, 0x0002, 0x0001 };
static const u16 M2B[16] TABSEC = { 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x8000, 0x4000, 0x2000, 0x1000, 0x0800, 0x0400, 0x0200 };

/* the VRAM word of plane 0 for the dot (X, Y) of the grid (0-127) in the set being made: 0xFFFF where no sprite */
static u16 wcell;   /* (the set's first cell × 64) */
static u16 at(u8 X, u8 Y) {
  u8 s = WH.slot[((Y >> 3) & 0x0C) | (X >> 5)]; if (s == 0xFF) return 0xFFFF;
  return wcell + ((u16)s << 8) + ((Y & 16) << 3) + ((X & 16) << 2) + (Y & 15);
}
/* the asm's parameters (wheela.s): o1 + 160 .. 191 */
#define WS (o1 + 160)
void wh_spk(void), wh_rmw(void);   /* wheela.s */
_Static_assert(__builtin_offsetof(Wheel, slot) == 18, "wheela.s WSLOT");
static void rmw(u16 a, u16 orm, u16 andm) {
  WS[24] = (u8)a; WS[25] = (u8)(a >> 8); WS[28] = (u8)orm; WS[29] = (u8)(orm >> 8); WS[30] = (u8)andm; WS[31] = (u8)(andm >> 8);
  wh_rmw();
}
/* a row of the car: plane 0 or with o and and with n (masks of the 8 dots at x), plane 1 or with p */
static void car_row(u8 X, u8 Y, const u16 *oA, const u16 *oB, const u16 *nA, const u16 *nB, const u16 *pA, const u16 *pB) {
  if (Y >= 128) return; u8 s = X & 15;
  for (u8 k = 0; k < 2; k++, X += 16) {
    if (X >= 128) return;
    u16 a = at(X & 0xF0, Y); if (a == 0xFFFF) continue;
    u16 o = k ? oB[s] : oA[s], n = nA ? (k ? nB[s] : nA[s]) : 0, p = pA ? (k ? pB[s] : pA[s]) : 0;
    if (o | n) rmw(a, o, ~n);
    if (p) rmw(a + 16, p, 0xFFFF);
  }
}
/* spoke q (0-319) and its car: the stored spoke w (0-40) of q = 80 r + w (80 − w past 45°: u and v swapped), turned
   r quarters: (a, b) → (−b, a). Its dots: wheela.s wh_spk (each step's code turned here first) */
static u8 rq, sw;
static void tf(s8 u, s8 v, s8 *x, s8 *y) {
  s8 a = sw ? v : u, b = sw ? u : v;
  if (rq == 0) { *x += a; *y += b; } else if (rq == 1) { *x -= b; *y += a; } else if (rq == 2) { *x -= a; *y -= b; } else { *x += b; *y -= a; }
}
static void spoke(u16 q) {
  rq = 0; while (q >= 80) { q -= 80; rq++; }
  u8 w = (u8)q; sw = w > 40; if (sw) w = 80 - w;
  const u8 *p = WD(r16(WD(w * 2)));
  s8 x = 0, y = 0; tf((s8)p[0], (s8)p[1], &x, &y);
  for (u8 c = 4; c <= 10; c++) { s8 dx = 0, dy = 0; tf((s8)(c >> 2), (s8)(c & 3), &dx, &dy); WS[1 + c] = (u8)dx; WS[8 + c] = (u8)dy; }
  WS[0] = (u8)(x - WGX); WS[1] = (u8)(y - WGY); WS[2] = p[2]; WS[3] = (u8)(u16)(p + 3); WS[4] = (u8)((u16)(p + 3) >> 8);
  WS[19] = (u8)wcell; WS[20] = (u8)(wcell >> 8);
#ifdef WHPROF
  *(volatile u8 *)0x1800 = 20;
#endif
  wh_spk();
#ifdef WHPROF
  *(volatile u8 *)0x1800 = 21;
#endif
  /* the car: top left (x − 4, y + 1), 8 × 6: rows 0, 3-5 colour 1; rows 1-2 colour 1 at the ends, 2 between */
  u8 X = WS[0] - 4, Y = WS[1] + 1;
  for (u8 k = 0; k < 6; k++, Y++) {
    if (k == 1 || k == 2) car_row(X, Y, M2A, M2B, M6A, M6B, M6A, M6B);
    else car_row(X, Y, M8A, M8B, 0, 0, 0, 0);
  }
}

#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
void wh_setup(void) {
  u8 n = 0; u16 m = WH.mask;
  for (u8 b = 0; b < 16; b++) { WH.slot[b] = (m & 1) ? n++ : 0xFF; m >>= 1; }
  WH.n = n; WH.lim = n; WH.step[0] = WH.step[1] = 0xFF; WH.job = 0xFF; WH.shown = 0; WH.until = 100;
}
/* a phase of making step WH.job in the set not shown: 0-15 a sprite's still parts (unpacked), 16-25 a spoke and its
   car, 26 the legs' dots over the bottom cars; then the set has it. Each about 10 000 cycles at most */
static void phase(void) {
  u8 set = WH.shown ^ 1, ph = WH.phase; u8 s3 = get3(); map3(D_WHEEL_BANK);
  wcell = (set ? WH.b1 : WH.b0) << 6;
  if (ph < 16) {
    u8 s = WH.slot[ph];
    if (s != 0xFF) { u16 c = wcell + ((u16)s << 8); u16 o = r16(WD(82 + ph * 2));
      if (o) wh_lzv(WD(o), (u8 *)c); else { vaddr(c); for (u16 k = 0; k < 256; k++) vw(0); } }
  } else if (ph < 26) spoke((u16)(ph - 16) * 32 + WH.job);
  else {
    const u8 *p = WD(WH_FIX); u8 n = *p++;
    for (u8 i = 0; i < n; i++, p += 2) { u16 a = at(p[0], p[1]); if (a != 0xFFFF) { u16 bt = BIT[p[0] & 15]; rmw(a, bt, 0xFFFF); rmw(a + 16, 0, ~bt); } }
  }
  map3(s3);
  if (++WH.phase == 27) { WH.step[set] = WH.job; WH.job = 0xFF; }
}
/* the step to make next: the one wanted (if it is not shown), else the one after it */
static u8 next(void) { u8 k = WH.want; return WH.step[WH.shown] == k ? (k + 1) & 31 : k; }
/* the step to show this frame (WH.want): made already (in either set: the shown set turns to it); else the shown one
   stays (the next frames make it: wh_work), or at the start (none shown) it is made now */
void wh_pick(void) {
  u8 k = WH.want;
  if (WH.step[WH.shown] == k) return;
  if (WH.step[WH.shown ^ 1] == k) { WH.shown ^= 1; return; }
  if (WH.step[WH.shown] != 0xFF) return;
  WH.job = k; WH.phase = 0; while (WH.job != 0xFF) phase();
  WH.shown ^= 1;
}
/* in the frame's spare time (after the blank: the set not shown is not on the screen): the step to make next, phases
   while spent() leaves room before WH.until (in 1024-cycle ticks: hw.h) */
void wh_work(void) {
  u8 nx = next();
  if (WH.step[WH.shown ^ 1] == nx) return;
  if (WH.job != nx) { WH.job = nx; WH.phase = 0; }
  while (WH.job != 0xFF && spent() + 12 < WH.until) {
#ifdef WHPROF
    *(volatile u8 *)0x1800 = 10 + (WH.phase < 16 ? 0 : WH.phase < 26 ? 1 : 2);
#endif
    phase();
#ifdef WHPROF
    *(volatile u8 *)0x1800 = 9;
#endif
  }
}
/* the shown set's sprite table entries at the VDC's write address (hub at WH.hx, WH.hy): WH.n of them (at most WH.lim) */
void wh_sat(void) {
  u16 c = (WH.shown ? WH.b1 : WH.b0) << 1; u8 m = WH.lim;
  for (u8 b = 0; b < 16; b++) { u8 s = WH.slot[b]; if (s == 0xFF) continue; if (!m--) break;
    vw((u16)(WH.hy + WGY + 64 + ((b >> 2) << 5))); vw((u16)(WH.hx + WGX + 32 + ((b & 3) << 5))); vw(c + ((u16)s << 3)); vw(0x1100 | WH.pal); }
}
#pragma clang attribute pop
