/* GHOST TRAIN (PC Engine): the manor map's loading (map.c is its loop): the palettes, the tiles of the map after stage
   d, the BAT of L d − 1, the sprites' cells, the caption's and ROUND n's letters. Bank 15. claude/pce-ghost-spec.md
   §6.10. */
#pragma clang section text=".rom_bank15" rodata=".rom_bank15.rodata"
#define TABSEC __attribute__((section(".rom_bank15.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#include "hw.h"
#include "play.h"
#include "map.h"
extern u8 cur_page;
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);

static const u8 SPILL[] TABSEC = SPILL_MAP;
/* a place in the data (bank, address at 0x6000): its bank mapped at MPR3 (its page picked first) */
static const u8 *mp_at(u8 b, u16 a) {
  u8 p = SPILL[b * 2];
  if (p != 0xFF) { *(volatile u8 *)(0xFFF0 + p) = 0; cur_page = p; }
  map3(SPILL[b * 2 + 1]);
  return (const u8 *)a;
}
#define REF(k) mp_at(MP_REF[(k) * 3], MP_REF[(k) * 3 + 1] | (MP_REF[(k) * 3 + 2] << 8))
static void pal(const u8 *p, u16 at0) {
  __asm__ volatile("sei");
  VCE_ALO = (u8)at0; VCE_AHI = (u8)(at0 >> 8);
  for (u16 i = 0; i < 256; i++) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}
/* letters into sprite cells from cell c: two a cell, the text in colour 1 (or 3: ROUND) over its shadow (+1, +1) in 2;
   n letters → the cells made */
static u8 letters(const char *s, u8 n, u16 c, u8 round) {
  const u8 *font = REF(8);
  u8 m = (n + 1) >> 1;
  for (u8 k = 0; k < m; k++, c++) {
    const u8 *g0 = font + ((u16)(u8)(s[2 * k] - 32) << 3), *g1 = 2 * k + 1 < n ? font + ((u16)(u8)(s[2 * k + 1] - 32) << 3) : font;
    u16 tx[9]; tx[0] = 0;
    for (u8 r = 0; r < 8; r++) tx[r + 1] = ((u16)g0[r] << 8) | g1[r];
    vaddr(c << 6);
    for (u8 r = 0; r < 16; r++) vw(r < 8 ? tx[r + 1] : 0);                                          /* plane 0: the text */
    for (u8 r = 0; r < 16; r++) { u16 sh = r < 9 ? tx[r] >> 1 : 0, x = r < 8 ? tx[r + 1] : 0; vw(round ? sh | x : sh & ~x); }   /* 1: the shadow */
    for (u8 r = 0; r < 32; r++) vw(0);
  }
  return m;
}
static void mp_ldiff(u8 n) {
  const u8 *p = mp_at(MP_LD[(n - 1) * 3], MP_LD[(n - 1) * 3 + 1] | (MP_LD[(n - 1) * 3 + 2] << 8)); u8 k = *p++;
  for (; k; k--, p += 4) { vaddr(p[0] | (p[1] << 8)); vw(p[2] | (p[3] << 8)); }
}

void map_load(void) {
  u8 d = MZ.d = S.stage;
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  pal(REF(0), 0); pal(REF(1), 256);
  vaddr(MP_T0 << 4); for (u8 i = 0; i < 16; i++) vw(0);
  { u16 bit = 1u << (d - 1);
    for (u8 i = 0; i < MP_NLOAD; i++) {
      const u8 *l = REF(9) + i * 9;
      if (!((l[0] | (l[1] << 8)) & bit)) continue;
      u16 v = l[2] | (l[3] << 8), n = (l[4] | (l[5] << 8)) << 5; u8 b = l[6]; u16 a = l[7] | (l[8] << 8);
      vaddr(v << 4);
      const u8 *p = mp_at(b, a);
      while (n) { u16 k = n > 1024 ? 1024 : n; blk_src = p; blk_len = k; vdc_copy(); p += k; n -= k; }
    } }
  { const u8 *b = REF(2);
    vaddr(0);
    for (u8 r = 0; r < 32; r++) for (u8 c = 0; c < 64; c++) { if (r < 30 && c < 40) { vw(b[0] | (b[1] << 8)); b += 2; } else vw(MP_T0); } }
  for (u8 n = 1; n < d; n++) mp_ldiff(n);
  vaddr(MP_C0 << 6); blk_src = REF(4); blk_len = 8 * 128; vdc_copy();
  { char s[32]; u8 n = 0; const u8 *p = mp_at(MP_CAP[(d - 1) * 3], MP_CAP[(d - 1) * 3 + 1] | (MP_CAP[(d - 1) * 3 + 2] << 8));
    while (p[n] && n < 31) { s[n] = (char)p[n]; n++; }
    MZ.ncap = letters(s, n, MP_CTX, 0); MZ.xcap = 161 - 4 * (s16)n; }   /* (centred at 160: tools/map.js checks it) */
  MZ.nrd = 0;
  if (S.round > 1) { char s[10] = { 'R', 'O', 'U', 'N', 'D', ' ' }; u8 n = 6, r = S.round;
    if (r >= 100) { s[n++] = '0' + r / 100; r %= 100; s[n++] = '0' + r / 10; r %= 10; } else if (r >= 10) { s[n++] = '0' + r / 10; r %= 10; }
    s[n++] = '0' + r; MZ.nrd = letters(s, n, MP_CTX + MZ.ncap, 1); MZ.xrd = 301 - 8 * (s16)n; }
  vaddr(MP_SATB); for (u16 i = 0; i < 512; i++) vw(0);
}
#pragma clang attribute pop
