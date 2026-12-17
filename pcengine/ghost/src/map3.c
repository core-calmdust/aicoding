/* GHOST TRAIN (PC Engine): the manor map's sprites each frame (map.c: its loop): the caption and ROUND n, the cart and
   its light, the flash, the flying ghosts, the ghosts at home, the eyes, the bats, into the table not shown; the flash's
   cells. Bank 21. claude/pce-ghost-spec.md §6.10. */
#pragma clang section text=".rom_bank21" rodata=".rom_bank21.rodata"
#define TABSEC __attribute__((section(".rom_bank21.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#include "hw.h"
#include "play.h"
#include "map.h"
extern u8 cur_page;

static const u8 SPILL[] TABSEC = SPILL_MAP;
static const u8 *mp_at(u8 b, u16 a) {
  u8 p = SPILL[b * 2];
  if (p != 0xFF) { *(volatile u8 *)(0xFFF0 + p) = 0; cur_page = p; }
  map3(SPILL[b * 2 + 1]);
  return (const u8 *)a;
}
#define REF(k) mp_at(MP_REF[(k) * 3], MP_REF[(k) * 3 + 1] | (MP_REF[(k) * 3 + 2] << 8))
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))

#define ns MZ.ns
/* a 16 × 16 sprite into the table being written (front first) */
__attribute__((noinline)) static void spr(s16 x, s16 y, u16 cell, u8 p) {
  if (ns >= 64 || x <= -16 || x >= 320 || y <= -16 || y >= 240) return;
  vaddr(MZ.sat + ns * 4); ns++;
  vw((u16)(y + 64)); vw((u16)(x + 32)); vw(cell << 1); vw(0x80 | p);
}
void map_sprites(void) {
  u16 t = MZ.t; u8 d = MZ.d; s16 wx = MZ.wx, wy = MZ.wy;
    ns = 0;
    if (t >= 150) for (u8 k = 0; k < MZ.ncap; k++) spr(MZ.xcap + 16 * k, 230, MP_CTX + k, 4);
    for (u8 k = 0; k < MZ.nrd; k++) spr(MZ.xrd + 16 * k, 2, MP_CTX + MZ.ncap + k, 4);
    { u8 ti = t < 69 ? 0 : t > 150 ? 81 : (u8)(t - 69);
      const u8 *c = REF(6) + (u16)(d - 1) * 164 + ti * 2;
      s16 cx = c[0] + 32, cy = c[1];
      if (t >= 150 && (t >> 4) & 1) spr(cx + 3, cy - 13, MP_C0 + 5, MP_PAL[5]);
      spr(cx - 8, cy - 12, MP_C0 + 4, MP_PAL[4]); }
    if (t >= 40 && t < 50) { u16 c = MP_CFL + (t & 1) * 9; for (u8 k = 0; k < 9; k++) spr(wx - 24 + (k % 3) * 16, wy - 26 + (k / 3) * 16, c + k, 3); }
    if (t < 50) for (u8 k = 0; k < 6; k++) {
      s8 u = (s8)(t - 4 * k); if (u <= 0 || u >= 30) continue;
      s16 sx = 100 + 24 * k;
      s16 X = sx - 4 + (s16)(((s32)(wx - sx) * MP_FU[u] + 32768) >> 16);
      s16 Y = 246 + (s16)(((s32)(wy - 250) * MP_FU[u] - ((s32)MP_SN[u] << 8) + 32768) >> 16);
      spr(X, Y, MP_C0 + 6 + ((t >> 3) & 1), MP_PAL[6]);
    }
    { u8 lit = t >= 40 ? d : d - 1, b = (t >> 4) & 1;
      for (u8 i = 0; i < lit; i++) spr((s16)MP_WX[i] + MP_GX, (s16)MP_WY[i] + MP_GY + b, MP_C0, MP_PAL[0]); }
    if (t >= 150) for (u8 e = 0; e < 3; e++) { s8 ex = MP_EYE[e * 2], ey = MP_EYE[e * 2 + 1];
      if ((u16)(t + ex * 7) % 50 > 6) spr((s16)MP_WX[d] + ex, (s16)MP_WY[d] + ey, MP_C0 + 1, MP_PAL[1]); }
    { const u8 *b = REF(7) + t * 8;
      for (u8 k = 0; k < 4; k++, b += 2) spr(b[0], b[1], MP_C0 + 2 + ((((t >> 2) + k) & 1) ? 0 : 1), MP_PAL[2]); }
    { u8 n = ns; vaddr(MZ.sat + n * 4); for (; n < 64; n++) { vw(0); vw(0); vw(0); vw(0); } }
}
#pragma clang attribute pop
