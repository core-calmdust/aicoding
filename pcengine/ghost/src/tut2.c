/* GHOST TRAIN (PC Engine): the tutorial's lesson start (tut.c): the box's tiles and BAT rows from tools/defs.js's
   tables (build/tut.h, bank TD) and the font, the palettes. Overlay bank 31 (far()). */
#include "tutor.h"
#pragma clang section text=".rom_bank31" rodata=".rom_bank31.rodata"
#include "../build/defs.h"
#define TD 24                     /* the tables' bank */
#define TUTSEC __attribute__((section(".rom_bank24.rodata")))
#define TUTSEC18 __attribute__((section(".rom_bank18.rodata")))
#include "../build/tut.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

/* ---------------- a lesson ---------------- */
static const char S_TRY[] = "TRY AGAIN!";
/* the lesson after its stage_load (main.c): the box's tiles and BAT rows, the palettes */
void tut_begin(void) {
  u8 li = S.tut_i;
  { static const u8 KK[5] __attribute__((section(".rom_bank31.rodata"))) = { 255, G_SHEET, G_POP, G_IMP, G_PEEK };
    TU_G = TUT_DEF[li][0]; TU_N = TUT_DEF[li][1]; TU_K = KK[TUT_DEF[li][2]]; }
  if (TUT_DEF[li][3] != 255) S.bat = (u16)TUT_DEF[li][3] << 8;
  S.mode = M_INTRO; S.t = 70;   /* (a lesson starts at once: game.js loadStage) */
  if (S.tut_ok == 2) pop_add(C.x + ((s32)60 << FX), C.y - ((s32)50 << FX), 90, HC_P, S_TRY);
  S.tut_ok = S.tut_okt = S.tut_c = S.tut_bat = 0;
  if (S.tut == 3) { S.tut = 1; music(MUS_ST1); }   /* (the first: its music on, and on through every lesson) */
  /* the box's BAT rows: the cache's BAT-row slots stop short of them */
  { u8 top = bg_rows + (u8)(nslot - sc_nt);
    if (top > TR0) { u8 n = nslot - (top - TR0); for (u8 s = n; s < nslot; s++) if (slot_key[s] != 0xFFFF) spr_forget(slot_key[s]); nslot = n; } }
  u8 m3 = get3(); map3(TD);
  const u8 *geo = TDP(TUT_GEO) + (li << 2), *len = TDP(TUT_LEN) + li * 3, *txt = TDP(TUT_TXT);
  const u16 *ofs = (const u16 *)TDP(TUT_OFS) + li * 3;
  u8 L = geo[0]; TU_L = L; TU_S(0) = geo[1]; TU_S(1) = geo[2]; TU_S(2) = geo[3];
  /* the letters' tiles: a number for each letter used (o0[font index], from 1) */
  for (u8 i = 0; i < 128; i++) o0[i] = 0;
  u8 ng = 0;
  for (u8 k = 0; k < L; k++) { const u8 *p = txt + ofs[k]; for (u8 c = len[k]; c; c--, p++) if (*p && !o0[*p]) o0[*p] = ++ng; }
  u8 nb = ((NTT + ng + 3) >> 2) + 8;
  u16 base = spr_reserve(nb), tb = (base << 2) - 1;   /* (the table's tile id: tb + 1 + id; a letter's: tb + NTT + o0[it]) */
  TU_BASE = base; TU_NB = nb;
  vaddr(base << 6);
  { const u16 *w = (const u16 *)TDP(TUT_TILE); for (u8 i = 0; i < NTT; i++) { for (u8 r = 0; r < 8; r++) vw(*w++); for (u8 r = 0; r < 8; r++) vw(0); } }
  /* the rows (tools/defs.js: 0-127 a tile, 128 + n then a tile n times, 192 the line's letters, 255 the rest empty) */
  { const u8 *p = TDP(TUT_ROWS) + ((const u16 *)TDP(TUT_RO))[li];
    for (u8 r = 0; r <= 2 * L; r++) {
      vaddr((u16)(TR0 + r) << 6);
      u8 c = 0;
      for (;;) {
        u8 b = *p++;
        if (b == 255) break;
        if (b == 192) {   /* (a space: the fill) */
          u8 k = (r - 1) >> 1; const u8 *q = txt + ofs[k];
          for (u8 i = len[k]; i; i--, q++, c++) vw(PAL_N << 12 | (tb + (*q ? NTT + o0[*q] : 1 + TT_FILL)));
          continue;
        }
        u8 n = 1; if (b & 128) { n = b & 63; b = *p++; }
        for (; n; n--, c++) vw(PAL_N << 12 | (tb + 1 + b));
      }
      for (; c < 41; c++) vw(PAL_N << 12 | (tb + 1));
    } }
  /* the letters' tiles from the font (bank 4): the fill, the letter in colour 3 (the card's: tut.c, its first frame) */
  map3(4);
  for (u8 ch = 0; ch < 128; ch++) if (o0[ch]) {
    u8 k = o0[ch]; o0[ch] = 0;   /* (o0 left empty: the track's overlay, bg.c) */
    vaddr((tb + NTT + k) << 4);
    const u8 *g = TDP(FONT4) + ((u16)ch << 3);
    for (u8 r = 0; r < 7; r++) vw(0x00FF | (u16)g[r] << 8);
    vw(0x00FF); for (u8 r = 0; r < 8; r++) vw(0);
  }
  map3(m3);
  /* the palettes: the fill '0' (the browser's 0.82 of it over the midway's sky, black there), border '4', words '7' (once
     met: 'm', tut.c); the card's gold */
  __asm__ volatile("sei");
  VCE_ALO = PAL_N * 16 + 1; VCE_AHI = 0;
  VCE_DLO = (u8)VC_0; VCE_DHI = VC_0 >> 8; VCE_DLO = (u8)VC_4; VCE_DHI = VC_4 >> 8; VCE_DLO = (u8)VC_7; VCE_DHI = VC_7 >> 8;
  VCE_ALO = (u8)(SPAL_GOLD * 16 + 4); VCE_AHI = 1; VCE_DLO = (u8)VC_M; VCE_DHI = VC_M >> 8;
  VCE_ALO = (u8)(SPAL_GOLD * 16 + 15); VCE_DLO = (u8)VC_0; VCE_DHI = VC_0 >> 8;
  __asm__ volatile("cli");
  TU_SHOW = 1; TU_UNDER = 0;
}

#pragma clang attribute pop
