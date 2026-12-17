/* GHOST TRAIN (PC Engine): the ferris wheel (game.js drawFerris, unlit) drawn by the ROM into sprite cells, for the
   screens that show it (the opening's park; tools/wheel.js → build/wheel.bin in the shared banks). 16 sprites of
   32 × 32 round the hub (WGX, WGY from it), behind the background; those a screen keeps (WH_MASK) have 4 cells each in
   two sets (WH_B0, WH_B1: cell numbers, multiples of 4), one shown while the other is made: the still parts unpacked
   (raw: build/wheels.bin, a bank of page 0), the ten spokes' dots and their cars over them (wheela.s), then the legs'
   dots over the bottom cars.
   Page code bank 64 (far(WH_BANK, …)); its state in o1 + 220 .. 254 (wheel.h). claude/pce-ghost-spec.md §6.9. */
#pragma clang section text=".rom_bank64" rodata=".rom_bank64.rodata"
#define TABSEC __attribute__((section(".rom_bank64.rodata")))
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/wheel.h"
#include "wheel.h"

#define WD(o) ((const u8 *)(0x6000 + D_WHEEL_OFS + (o)))
static u16 r16(const u8 *p) { return p[0] | (p[1] << 8); }

static u16 wcell;   /* (the set's first cell × 64) */
/* the asm's parameters (wheela.s): o1 + 160 .. 191 */
#define WS (o1 + 160)
void wh_spkn(void), wh_car(void), wh_fix(const u8 *list), wh_still(const u8 *src), wh_sat2(void);   /* wheela.s */
_Static_assert(__builtin_offsetof(Wheel, slot) == 18, "wheela.s WSLOT");
/* spoke q (0-319) and its car: the stored spoke w (0-40) of q = 80 r + w (80 − w past 45°: u and v swapped), turned
   r quarters: (a, b) → (−b, a). Its dots: wheela.s wh_spk (each step's code turned here first) */
static u8 rq, sw;
static void tf(s8 u, s8 v, s8 *x, s8 *y) {
  s8 a = sw ? v : u, b = sw ? u : v;
  if (rq == 0) { *x += a; *y += b; } else if (rq == 1) { *x -= b; *y += a; } else if (rq == 2) { *x -= a; *y -= b; } else { *x += b; *y -= a; }
}
/* each step's code c (4-10) as turned (rq × 2 + sw): its x steps, then its y steps */
static const u8 STEPT[8][14] TABSEC = {
  {1,1,1,1,2,2,2,0,1,2,3,0,1,2}, {0,1,2,3,0,1,2,1,1,1,1,2,2,2}, {0,255,254,253,0,255,254,1,1,1,1,2,2,2},
  {255,255,255,255,254,254,254,0,1,2,3,0,1,2}, {255,255,255,255,254,254,254,0,255,254,253,0,255,254},
  {0,255,254,253,0,255,254,255,255,255,255,254,254,254}, {0,1,2,3,0,1,2,255,255,255,255,254,254,254},
  {1,1,1,1,2,2,2,0,255,254,253,0,255,254}};
/* spoke q's stored data (rq, sw set) */
static const u8 *sp_at(u16 q) {
  rq = 0; while (q >= 80) { q -= 80; rq++; }
  u8 w = (u8)q; sw = w > 40; if (sw) w = 80 - w;
  return WD(r16(WD(w * 2)));
}
/* spoke q's next dots (at most n): begun first (WS[39]: down the screen, from its last dot if that is higher); 1 when
   it is done */
static u8 spoke(u16 q, u8 n) {
  if (!WS[39]) {
    const u8 *p = sp_at(q); u8 k = p[2] - 2;   /* (its last step) */
    s8 x0 = 0, y0 = 0, x1 = 0, y1 = 0; tf((s8)p[0], (s8)p[1], &x0, &y0); tf((s8)p[3], (s8)p[4], &x1, &y1);
    const u8 *t = STEPT[(rq << 1) | sw]; p += 5;
    if (y1 >= y0) { for (u8 i = 0; i < 14; i++) WS[5 + i] = t[i];
      WS[0] = (u8)(x0 - WGX); WS[1] = (u8)(y0 - WGY); WS[21] = 0; WS[41] = 0; }
    else { for (u8 i = 0; i < 14; i++) WS[5 + i] = (u8)-t[i];
      WS[0] = (u8)(x1 - WGX); WS[1] = (u8)(y1 - WGY); p += k >> 1; WS[21] = !(k & 1); WS[41] = 1; }
    WS[3] = (u8)(u16)p; WS[4] = (u8)((u16)p >> 8); WS[22] = k + 2; WS[42] = 1; WS[39] = 1;
  }
#ifdef WHPROF
  *(volatile u8 *)0x1800 = 20;
#endif
  WS[40] = n; wh_spkn();
#ifdef WHPROF
  *(volatile u8 *)0x1800 = 21;
#endif
  if (WS[22]) return 0;
  WS[39] = 0; return 1;
}
/* spoke q's car: top left (x − 4, y + 1) from its last dot, 8 × 6 (wheela.s wh_car) */
static void car(u16 q) {
  const u8 *p = sp_at(q);
  s8 x = 0, y = 0; tf((s8)p[3], (s8)p[4], &x, &y);
  WS[34] = (u8)(x - WGX - 4); WS[35] = (u8)(y - WGY + 1); wh_car();
}

#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
/* the lit cars' windows (the ending: game.js drawFerris, lit): car k of the shown step where (k + WH_LPH) % 3 == 0, a
   sprite each (6 × 2 'm', behind the background as the wheel) at its window: (x − 3, y + 2) from its last dot; into the
   sprite table at the VDC's write address, at most WH_LN of them (WH_LN: those written) */
void wh_lit(void) {
  u8 st = WH.step[WH.shown], max = WH_LN; WH_LN = 0;
  if (st == 0xFF) return;
  u8 s3 = get3(); map3(D_WHEEL_BANK);
  for (u8 k = WH_LPH ? 3 - WH_LPH : 0; k < 10 && WH_LN < max; k += 3, WH_LN++) {
    const u8 *p = sp_at((u16)k * 32 + st); s8 x = 0, y = 0; tf((s8)p[3], (s8)p[4], &x, &y);
    vw((u16)(WH.hy + y + 2 + 64)); vw((u16)(WH.hx + x - 3 + 32)); vw(WH_LPAT); vw(WH_LPAL);
  }
  map3(s3);
}
void wh_setup(void) {
  u8 n = 0; u16 m = WH.mask;
  for (u8 b = 0; b < 16; b++) { WH.slot[b] = (m & 1) ? n++ : 0xFF; m >>= 1; }
  WH.n = n; WH.lim = n; WH.step[0] = WH.step[1] = 0xFF; WH.job = 0xFF; WH.shown = 0; WH.until = 100; WH_FLIP = 0; WH_BUSY = 0;
  /* (planes 2-3 of the sets' cells clear: the steps write planes 0-1 only) */
  for (u8 k = 0; k < 2; k++) { u16 c = (k ? WH.b1 : WH.b0) << 6; for (u8 i = 0; i < (u8)(n << 2); i++, c += 64) { vaddr(c + 32); for (u8 j = 0; j < 32; j++) vw(0); } }
}
#pragma clang attribute pop
/* a phase of making step WH.job in the set not shown: 0-15 a sprite's still parts (raw), 16-25 a spoke's dots (n of
   them a call, a spoke in parts), 26-35 their cars, 36 the legs' dots over the bottom cars; then the set has it.
   WH_EST: the next phase's time (ticks; a spoke's: its start's) */
#if WST_PAGE != 0
#error the wheel's still parts are not in page 0 (the page wheel.c runs in)
#endif
#define WH_EST (WS[38])
static u8 est(u8 ph) { return ph < 16 ? (WH.slot[ph] == 0xFF ? 0 : 4) : ph < 26 ? 3 : ph < 36 ? 5 : 10; }
static void phase(u8 n) {
  u8 set = WH.shown ^ 1, ph = WH.phase; u8 s3 = get3(); map3(D_WHEEL_BANK);
  WS[19] = 0; WS[20] = (u8)((set ? WH.b1 : WH.b0) >> 2); wcell = (u16)WS[20] << 8;   /* (its first cell × 64: a multiple of 256) */
  if (ph < 16) {
    u8 s = WH.slot[ph];
    if (s != 0xFF) { map3(WST_BANK); u16 c = wcell + ((u16)s << 8); const u8 *src = (const u8 *)0x6000 + ((u16)ph << 8);
      WS[24] = (u8)c; WS[25] = (u8)(c >> 8); wh_still(src); }   /* (a cell's planes 0-1: 64 bytes a transfer, the interrupts wait for it) */
  } else if (ph < 26) { if (!spoke((u16)(ph - 16) * 32 + WH.job, n)) { map3(s3); return; } }
  else if (ph < 36) car((u16)(ph - 26) * 32 + WH.job);
  else wh_fix(WD(WH_FIX));
  map3(s3);
  if (++WH.phase == 37) { WH.step[set] = WH.job; WH.job = 0xFF; } else WH_EST = est(WH.phase);
}
static void job(u8 k) { WH.job = k; WH.phase = 0; WS[39] = 0; WH_EST = est(0); }
/* the steps from a to b (on: 0-31) */
static u8 dist(u8 a, u8 b) { return (b - a) & 31; }
/* the step to show this frame (WH.want): the shown set turns to the other one where that is nearer it (not past it: a
   step late if the making fell behind); else the shown one stays (the next frames make it: wh_work), or at the start
   (none shown) it is made now */
void wh_pick(void) {
  u8 k = WH.want, sh = WH.step[WH.shown], ot = WH.step[WH.shown ^ 1]; WH_FLIP = 0;
  if (sh == k) return;
  if (ot != 0xFF && dist(ot, k) < 16 && (sh == 0xFF || dist(ot, k) < dist(sh, k))) { WH.shown ^= 1; WH_FLIP = 1; WH_SATN = 2; return; }
  if (sh != 0xFF) return;
  job(k); while (WH.job != 0xFF) phase(255);
  WH.shown ^= 1; WH_SATN = 2;
}
/* in the frame's spare time (the set not shown is not on the screen: before this frame's pick, or after it if it did
   not turn (WH_FLIP)): the step to make next (the one wanted if it is not shown, else the one after it; one begun
   between the shown one and it is finished first), phases while spent() and the phase's own time (WH_EST) end before
   WH.until (in 1024-cycle ticks: hw.h) */
void wh_work(void) {
  if (WH_FLIP) return;
  u8 sh = WH.step[WH.shown], nx = WH.want;
  if (sh == nx) nx = (nx + 1) & 31;
  if (WH.step[WH.shown ^ 1] == nx) return;
  if (WH.job != nx && (WH.job == 0xFF || sh == 0xFF || !dist(sh, WH.job) || dist(sh, WH.job) >= dist(sh, nx))) job(nx);
  while (WH.job != 0xFF) {
    u8 t = spent(); if (t >= WH.until) break;
    t = WH.until - t;   /* (the ticks left) */
    u8 ph = WH.phase, n = 255;
    if (ph >= 16 && ph < 26) {   /* (a spoke: about 3 dots a tick, its start 2; on a busy screen (WH_BUSY: THE END) one is
                                    begun with 10 ticks left, 2 dots a tick (its start and dots there took up to 8 + 0.41 each)) */
      if (WS[39] || !WH_BUSY) { if (t < 3) break; n = (t - 2) * 3; } else { if (t < 10) break; n = (t - 8) * 2; }
    }
    else if (t <= WH_EST) break;
#ifdef WHPROF
    *(volatile u8 *)0x1800 = 10 + (ph < 16 ? 0 : ph < 26 ? 1 : ph < 36 ? 3 : 2);
#endif
    phase(n);
#ifdef WHPROF
    *(volatile u8 *)0x1800 = 9;
#endif
  }
}
/* the shown set's sprite table entries at the VDC's write address (hub at WH.hx, WH.hy): WH.n of them (at most WH.lim;
   wheela.s wh_sat2) */
void wh_sat(void) {
  u16 c = (WH.shown ? WH.b1 : WH.b0) << 1, x = (u16)(WH.hx + WGX + 32), y = (u16)(WH.hy + WGY + 64);
  WS[24] = (u8)y; WS[25] = (u8)(y >> 8); WS[26] = (u8)x; WS[27] = (u8)(x >> 8); WS[28] = (u8)c; WS[29] = (u8)(c >> 8);
  WS[30] = WH.pal; WS[31] = WH.lim; wh_sat2();
}
