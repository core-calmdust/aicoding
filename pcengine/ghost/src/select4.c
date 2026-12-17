/* GHOST TRAIN (PC Engine): the mode select's peep-show window (its beam's tiles and the window's words), the plate's
   numbers and the fade (page code bank 67). select2.c has the tickets. claude/pce-ghost-spec.md §6.8. */
#pragma clang section text=".rom_bank67" rodata=".rom_bank67.rodata"
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "sel.h"
#define sl_col ((u16 *)(o0 + 368))
#define TB_PW (15 << 12)
static void tile_read(u16 tile) {   /* a tile's 32 bytes into ZT */
  vreg(1, tile << 4); vsel(2);
  for (u8 i = 0; i < 32; i += 2) { ZT[i] = VDC_LO; ZT[i + 1] = VDC_HI; }
}
static void tile_write(u16 tile) { vaddr(tile << 4); for (u8 i = 0; i < 32; i += 2) { VDC_LO = ZT[i]; VDC_HI = ZT[i + 1]; } }
__attribute__((section(".rom_bank67.rodata"))) static const u8 LM[8] = { 0xFF, 0x7F, 0x3F, 0x1F, 0x0F, 0x07, 0x03, 0x01 };

/* ---- the fade: every colour's G, R, B × (16 − lv) / 16 (and the raster's backdrops) ---- */
__attribute__((section(".rom_bank67.rodata"))) static const u8 FADE[17][8] = {
#define F(l) { 0, (1*(16-l)+8)/16, (2*(16-l)+8)/16, (3*(16-l)+8)/16, (4*(16-l)+8)/16, (5*(16-l)+8)/16, (6*(16-l)+8)/16, (7*(16-l)+8)/16 }
  F(0), F(1), F(2), F(3), F(4), F(5), F(6), F(7), F(8), F(9), F(10), F(11), F(12), F(13), F(14), F(15), F(16)
#undef F
};
static u16 fade1(u16 c, const u8 *f) { return ((u16)f[(c >> 6) & 7] << 6) | ((u16)f[(c >> 3) & 7] << 3) | f[c & 7]; }
void fade_pals(void) {
  const u8 *f = FADE[Z.lv];
  for (u8 half = 0; half < 2; half++) {
    const u8 *p = half ? at3(SL_SPPAL_B, SL_SPPAL_O) : at3(SL_BGPAL_B, SL_BGPAL_O);
    for (u16 i = 0; i < 256; i += 16) {
      u16 c16[16]; for (u8 j = 0; j < 16; j++) { c16[j] = fade1(p[0] | (p[1] << 8), f); p += 2; }
      __asm__ volatile("sei");   /* (the raster's interrupt sets VCE colour 0) */
      VCE_ALO = (u8)i; VCE_AHI = half;
      for (u8 j = 0; j < 16; j++) { VCE_DLO = (u8)c16[j]; VCE_DHI = (u8)(c16[j] >> 8); }
      __asm__ volatile("cli");
    }
  }
  sl_col[0] = fade1(SL_SKY, f); sl_col[1] = fade1(SL_I, f); sl_col[2] = sl_col[0]; sl_col[3] = fade1(SL_GROUND, f);
  Z.lv_shown = Z.lv;
}

/* ---- the peep-show's window: the beam's tiles (its light's levels laid into the backdrop's dots: planes 1, 2 where
   plane 3 is clear) in the hidden set; its words ---- */
static u16 win_base(void) { return Z.wset ? SL_WS1 : SL_WS0; }
static const u8 *win_state(u8 st) { const u8 *p = at3(SL_WIN_B, SL_WIN_O) + st * 3; return at3(p[0], R16(p + 1)); }
#define BMX (TK_X)   /* (unused) */
void win_prepare(void) {
  if (Z.bm_mode == Z.show && Z.bm_aim == Z.aim && Z.bm_x == Z.cart_x && ZA[9] == Z.wstate) return;
  u8 h = Z.wset ^ 1, n = 0, *list = ZW + h * 64; u16 base = h ? SL_WS1 : SL_WS0;
  /* the shape: per mode its aims' (SL_BEAM: dy, rows, per row its levels' lo / hi from the origin) */
  u8 si = (Z.show == 0 ? SL_BEAM0 : Z.show == 1 ? SL_BEAM1 : Z.show == 2 ? SL_BEAM2 : SL_BEAM3) + Z.aim;
  const u8 *e = at3(SL_BEAM_B, SL_BEAM_O) + si * 3; u8 bb = e[0]; u16 bo = R16(e + 1);
  s16 ox = Z.cart_x + 9, oy = VW_Y + VW_H - 10 - 21;
  for (u8 R = 0; R < WR_LIT; R++) {
    for (u8 i = 0; i < 192; i++) ZBM[i] = 0;
    u8 any = 0;
    const u8 *sh = at3(bb, bo); s16 y0 = oy + (s8)sh[0]; u8 nr = sh[1]; const u8 *q = sh + 2;
    s16 ly = (WR_R0 + R) * 8;
    /* the shape's rows before this tile row */
    s16 i0 = ly - y0;
    for (s16 i = 0; i < i0 && i < nr; i++) q += 1 + q[0] * 2;
    for (u8 l = 0; l < 8; l++) {
      s16 i = i0 + l; if (i < 0) continue; if (i >= nr) break;
      u8 nl = q[0]; const s8 *sp = (const s8 *)(q + 1); q += 1 + nl * 2;
      for (u8 L = 0; L < nl; L++) {
        s16 x0 = ox + sp[L * 2], x1 = ox + sp[L * 2 + 1];
        if (x0 < WR_C0 * 8) x0 = WR_C0 * 8; if (x1 > (WR_C0 + WR_W) * 8) x1 = (WR_C0 + WR_W) * 8; if (x0 >= x1) continue;
        for (s16 x = x0; x < x1; ) {
          u8 c = (u8)((x >> 3) - WR_C0), lo = x & 7; s16 xe = (x & ~7) + 8; if (xe > x1) xe = x1;
          u8 m = LM[lo]; if (xe & 7) m &= ~LM[xe & 7];
          ZBM[(c * 8 + l) * 2] ^= m; if (L == 1) ZBM[(c * 8 + l) * 2 + 1] |= m;
          any = 1; x = xe;
        }
      }
    }
    if (!any) continue;
    const u8 *ws = win_state(Z.wstate) + R * WR_W * 2;
    for (u8 c = 0; c < WR_W; c++) {
      u8 *m = ZBM + c * 16, z = 0; for (u8 l = 0; l < 16; l++) z |= m[l];
      if (!z || n >= SL_WSN) continue;
      u16 w = R16(ws + c * 2); tile_read(w & 0x7FF);
      for (u8 l = 0; l < 8; l++) { u8 p3 = ZT[17 + l * 2]; ZT[1 + l * 2] |= m[l * 2] & ~p3; ZT[16 + l * 2] |= m[l * 2 + 1] & ~p3; }
      tile_write(base + n); list[n * 2] = R * WR_W + c; list[n * 2 + 1] = n; n++;
      ws = win_state(Z.wstate) + R * WR_W * 2;
    }
  }
  Z.wn[h] = n; Z.wset = h; Z.w_dirty = 1;
  Z.bm_mode = Z.show; Z.bm_aim = Z.aim; Z.bm_x = Z.cart_x; ZA[9] = Z.wstate;
}
void win_bat(void) {   /* (only what win_prepare changed: all when the curtains moved, else the lit cells) */
  if (!Z.w_dirty) return;
  Z.w_dirty = 0;
  const u8 *ws = win_state(Z.wstate); u8 *list = ZW + Z.wset * 64, n = Z.wn[Z.wset], j = 0; u16 base = win_base();
  if (Z.wstate != Z.ws_shown) {
    Z.ws_shown = Z.wstate;
    u8 i = 0;
    for (u8 R = 0; R < WR_H; R++) {
      vaddr((u16)(WR_R0 + R) * 64 + WR_C0);
      for (u8 c = 0; c < WR_W; c++, i++) {
        u16 v = R16(ws); ws += 2;
        if (j < n && list[j * 2] == i) { v = TB_PW | (base + list[j * 2 + 1]); j++; }
        VDC_LO = (u8)v; VDC_HI = (u8)(v >> 8);
      }
    }
    return;
  }
  { u8 *ol = ZW + (Z.wset ^ 1) * 64, on = Z.wn[Z.wset ^ 1];   /* the cells lit before: back to the state's */
    for (u8 k = 0; k < on; k++) { u8 i = ol[k * 2], R = 0, c = i; while (c >= WR_W) { c -= WR_W; R++; }
      vaddr((u16)(WR_R0 + R) * 64 + WR_C0 + c); vw(R16(ws + (u16)i * 2)); } }
  for (u8 k = 0; k < n; k++) { u8 i = list[k * 2], R = 0, c = i; while (c >= WR_W) { c -= WR_W; R++; }
    vaddr((u16)(WR_R0 + R) * 64 + WR_C0 + c); vw(TB_PW | (base + list[k * 2 + 1])); }
}

/* ---- the plate's numbers: BEST's six digits, the continues' one, into their tiles (the BAT's unseen columns: tile
   4k + 3) over the plate's ---- */
void nums_make(void) {
  u8 m = Z.sel, dg[7];
  for (u8 i = 0; i < 3; i++) { dg[i * 2] = Z.rec_best[m][i] >> 4; dg[i * 2 + 1] = Z.rec_best[m][i] & 15; }
  dg[6] = Z.rec_cont[m];
  const u8 *E = at3(SL_NUMS_B, SL_NUMS_O) + (u16)m * (NUM_NB + NUM_NC) * 6;
  for (u8 k = 0; k < NUM_NB + NUM_NC; k++, E += 6) {
    u16 a = R16(E), w = R16(E + 2); u8 fi = E[4], si = E[5];
    u8 cr = (u8)(a >> 6), cc = a & 63, best = k < NUM_NB;
    s16 nx = best ? NUM_BX : NUM_CX, ny = best ? NUM_BY : NUM_CY; u8 nd = best ? 6 : 1, d0 = best ? 0 : 6;
    tile_read(w & 0x7FF);
    for (u8 l = 0; l < 8; l++) {
      s16 gy = cr * 8 + l - ny; u8 fg = 0, sh = 0;
      if (gy >= 0 && gy < 9) for (u8 i = 0; i < nd; i++) {
        s16 dx = nx + i * 8 - cc * 8; if (dx <= -8 || dx >= 8) continue;
        const u8 *g = at3(SL_DIG_B, SL_DIG_O) + dg[d0 + i] * 18 + gy * 2; u8 f = g[0], s = g[1];
        if (dx >= 0) { fg |= f >> dx; sh |= s >> dx; } else { fg |= f << -dx; sh |= s << -dx; }
      }
      sh &= ~fg; u8 mk = fg | sh, *q = ZT + l * 2;
      q[0] = (q[0] & ~mk) | ((fi & 1) ? fg : 0) | ((si & 1) ? sh : 0);
      q[1] = (q[1] & ~mk) | ((fi & 2) ? fg : 0) | ((si & 2) ? sh : 0);
      q[16] = (q[16] & ~mk) | ((fi & 4) ? fg : 0) | ((si & 4) ? sh : 0);
      q[17] = (q[17] & ~mk) | ((fi & 8) ? fg : 0) | ((si & 8) ? sh : 0);
    }
    u16 t = (u16)k * 4 + 3; tile_write(t);
    vaddr(a); vw((w & 0xF000) | t);
    E = at3(SL_NUMS_B, SL_NUMS_O) + (u16)m * (NUM_NB + NUM_NC) * 6 + k * 6;
  }
}

