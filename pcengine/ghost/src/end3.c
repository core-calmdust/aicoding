/* GHOST TRAIN (PC Engine): THE END's loading (end.c): its packed pieces into VRAM (the BAT of frame 0, the tiles, the
   sprites' cells, the ticket's), the palettes, the looks into RAM, the shadow of the BAT's top 18 rows, the score
   into the ticket (game.js 'SCORE ' + D.num: 6 digits, 7 past 999999, centred), the backdrop's bands, the wheel, the
   fireworks' phases at frame 0. Bank 9. claude/pce-ghost-spec.md §6.13. */
#pragma clang section text=".rom_bank9" rodata=".rom_bank9.rodata"
#define TABSEC __attribute__((section(".rom_bank9.rodata")))
#include "end.h"
#include "play.h"
#include "wheel.h"
#include "../build/end.h"
#include "../build/spill.h"
extern const u8 *blk_src; extern u16 blk_len; void lz_far(void);
extern volatile u8 spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))

static const u8 SPL[] TABSEC = SPILL_END;
static __attribute__((noinline)) const u8 *at(u8 b, u16 o) { u8 p = SPL[b * 2]; if (p != 0xFF) { *(volatile u8 *)(0xFFF0 + p) = 0; cur_page = p; } map3(SPL[b * 2 + 1]); return (const u8 *)(0x6000 + o); }
static __attribute__((noinline)) void pal(const u8 *p, u16 at) {
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < 256; i++) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}
void te_load(void) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  for (u8 i = 0; i < TE_NCH; i++) { const u8 *q = TE_CH + i * 5; blk_src = at(q[2], R16(q + 3)); blk_len = R16(q); far(31, lz_far); }
  pal(at(TE_BGPAL_B, TE_BGPAL_O), 0); pal(at(TE_SPPAL_B, TE_SPPAL_O), 256);
  { const u8 *p = at(TE_LK_B, TE_LK_O); for (u16 i = 0; i < 320; i++) TE_LOOKS[i] = p[i]; }
  /* the shadow: the BAT's rows 0-17 (40 words each) */
  for (u8 r = 0; r < 18; r++) {
    vreg(1, (u16)r << 6); vsel(2); for (u8 c = 0; c < 80; c++) om[c] = c & 1 ? VDC_HI : VDC_LO;
    vaddr(TE_SHADOW + r * 40); for (u8 c = 0; c < 80; c += 2) { VDC_LO = om[c]; VDC_HI = om[c + 1]; }
  }
#ifdef ENDSCORE
  S.score = ENDSCORE;   /* (a test) */
#endif
  far(26, te_score);
  /* the backdrop's bands (behind the wheel: a line's colour 0) */
  { const u8 *q = TE_BANDS; u8 nb = *q++;
    for (u8 i = 0; i < nb; i++, q += 3) { u8 y = q[0]; spl_line[i] = y; spl_bx[i] = 0; spl_by[i] = y ? y - 1 : 0; spl_col[i] = R16(q + 1); }
    spl_n = nb; spl_ready = 1; }
  vaddr(0x7E00); for (u16 i = 0; i < 512; i++) vw(0);
  /* the state */
  for (u8 i = 0; i < 6; i++) TE.spl[i] = SPL[i];
  TE.t = 0; TE.st = 0; TE.pc = 0; TE.po = TE_PC[1] | (TE_PC[2] << 8); TE.ns = 0; TE.gi = 0; TE.sat = 0x7E00; o0[82] = o0[83] = 0;   /* (endk.inc T_OLDS) */
  TE.bob = 0; TE.wacc = 0; TE.wcar = 0; TE.hot = 255; TE.chase = 0; TE.set = 0; TE.hc = 1; TE.hh = 0;

  for (u8 i = 0; i < 5; i++) {
    u8 per = TE_PER[i], v = 23 * i, cyc = 0; while (v >= per) { v -= per; cyc++; }
    TE.ph[i] = v; TE.xm[i] = (67 * i + 113 * cyc) % 272; TE.ym[i] = (29 * i + 41 * cyc) % 80; TE.col[i] = (i + cyc) % 5;
    TE.kacc[i] = v > 12 ? (u32)TE_KS6[i] * (v - 12) : 0;
  }
  far(7, fw_init);   /* the sparks' tiles, the map (endd.s) */
  /* the wheel (lit: its cars' windows by WH_LPH) */
  WH.mask = TE_WMASK; WH.b0 = TE_WS0; WH.b1 = TE_WS1; WH.pal = TE_WPAL; WH.hx = 160; WH.hy = 100;
  WH_LPH = 0; WH_LPAT = TE_WNPAT; WH_LPAL = TE_WNPAL;
  *(volatile u8 *)0xFFF0 = 0; cur_page = 0; far(WH_BANK, wh_setup); WH.until = 92; WH_BUSY = 1;
}
