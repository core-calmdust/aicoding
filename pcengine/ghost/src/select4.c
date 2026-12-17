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
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
void sl_brow(const u8 *q); void sl_wcells(const u8 *list, const u8 *ws); void sl_bclr(void); void sl_bcomp(const u8 *ws, u8 *list);
#define BW_N (o0[496])
#define BW_DST (*(u16 *)(o0 + 498))
#define BW_RC (o0[500])
#define BW_OX (*(s16 *)(o0 + 502))
#define BW_L (o0[504])
#define BW_LN (o0[332])
#define BW_Q (*(const u8 **)(o0 + 333))
/* the beam: made a tile row at a time into the set not shown (its masks, selecta.s sl_brow; its lit cells'
   tiles, sl_bcomp) on the open window's tiles, over a frame or two (while spent() allows); then shown with the ride at the
   aim and place it was made for. Where the curtains are (SL_WCOV) the cells stay the curtains' (win_bat) */
void win_prepare(void) {
  u8 urgent = Z.bm_mode == 255;   /* (the first: made at once) */
  if (!Z.bj_on) {
    if (Z.show == Z.bm_mode && Z.aim_t == Z.bm_aim && Z.cx_t == Z.bm_x) return;
    Z.bj_on = 1; Z.bj_R = 0; Z.bj_i = 0; Z.bj_mode = Z.show; Z.bj_aim = Z.aim_t; Z.bj_x = Z.cx_t; Z.bj_ws = 18;
    Z.wn[Z.wset ^ 1] = 0;
    u8 si = (Z.show == 0 ? SL_BEAM0 : Z.show == 1 ? SL_BEAM1 : Z.show == 2 ? SL_BEAM2 : SL_BEAM3) + Z.bj_aim;
    const u8 *e = at3(SL_BEAM_B, SL_BEAM_O) + si * 3; Z.bj_q = R16(e + 1); Z.bj_b = e[0]; Z.bj_o = 2;
  }
  u8 h = Z.wset ^ 1, *list = ZW + h * 64; u16 base = h ? SL_WS1 : SL_WS0;
  const u8 *sh = at3(Z.bj_b, Z.bj_q);   /* dy, rows, then per row its levels */
  s16 y0 = (s16)(VW_Y + VW_H - 10 - 21) + (s8)sh[0]; u8 nr = sh[1];
  BW_OX = Z.bj_x + 9 - WR_C0 * 8;
  while (Z.bj_R < WR_LIT) {
    if (!urgent && spent() > 64) return;
    u8 R = Z.bj_R++;
    s16 ly = (WR_R0 + R) * 8, i0 = ly - y0;
    if (i0 + 8 <= 0 || i0 >= nr) continue;
    sl_bclr();
    /* the shape's rows up to this tile row's first (kept: the rows come in order) */
    { s16 la = i0 < 0 ? -i0 : 0, lb = (s16)nr - i0; if (lb > 8) lb = 8;
      const u8 *q = sh + Z.bj_o;
      while (Z.bj_i < i0 + la) { q += 1 + q[0] * 2; Z.bj_i++; }
      BW_L = (u8)la * 2; BW_LN = (u8)(lb - la); sl_brow(q);
      Z.bj_o = (u16)(BW_Q - sh); Z.bj_i = (u8)(i0 + lb); }
    BW_N = Z.wn[h]; BW_DST = (base + Z.wn[h]) << 4; BW_RC = R * WR_W;
    const u8 *ws = win_state(Z.bj_ws) + R * WR_W * 2;
    sl_bcomp(ws, list);
    Z.wn[h] = BW_N;
    sh = at3(Z.bj_b, Z.bj_q);
  }
  Z.bj_on = 0; Z.wset = h; Z.w_dirty = 1;
  Z.bm_mode = Z.bj_mode; Z.bm_aim = Z.bj_aim; Z.bm_x = Z.bj_x; ZA[9] = Z.bj_ws;
  Z.cart_x = Z.bj_x; Z.aim = Z.bj_aim;
}
__attribute__((section(".rom_bank67.rodata"))) static const u8 RC12[132] = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171 };   /* (a window cell → row << 4 | column) */
__attribute__((section(".rom_bank67.rodata"))) static const u8 BIT8[8] = { 0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01 };
/* the lit cells not under the curtains of this state (into ZBM: free in the blank) */
static u8 uncovered(const u8 *list, u8 n) {
  u8 w = Z.wstate; const u8 *cov = at2(SL_WCOV_B, SL_WCOV_O + ((u16)w << 4) + w); u8 k = 0;
  for (u8 j = 0; j < n; j++) { u8 i = list[j * 2]; if (cov[i >> 3] & BIT8[i & 7]) continue; ZBM[k * 2] = i; ZBM[k * 2 + 1] = list[j * 2 + 1]; k++; }
  return k;
}
void win_bat(void) {   /* (only what win_prepare changed: all when the curtains moved, else the lit cells) */
  if (!Z.w_dirty && Z.wstate == Z.ws_shown) return;
  Z.w_dirty = 0;
  const u8 *ws = win_state(Z.wstate); u8 *list = ZW + Z.wset * 64, n = Z.wn[Z.wset]; u16 base = win_base();
  if (Z.wstate != Z.ws_shown) {
    Z.ws_shown = Z.wstate;
    for (u8 R = 0; R < WR_H; R++) { vaddr((u16)(WR_R0 + R) * 64 + WR_C0); blk_src = ws + R * (WR_W * 2); blk_len = WR_W * 2; vdc_copy(); }
    BW_N = uncovered(list, n); o0[505] = 1; BW_DST = TB_PW | base; sl_wcells(ZBM, ws);
    return;
  }
  /* the cells lit before: back to the state's; this one's lit (selecta.s sl_wcells) */
  BW_N = Z.wn[Z.wset ^ 1]; o0[505] = 0; sl_wcells(ZW + (Z.wset ^ 1) * 64, ws);
  BW_N = uncovered(list, n); o0[505] = 1; BW_DST = TB_PW | base; sl_wcells(ZBM, ws);
}

/* ---- the plate's numbers: BEST's six digits, the continues' one, into their tiles over the plate's: two sets, in the
   BAT's unseen parts (the columns 48-63: tile 4k + 3; the rows 30, 31: tiles 120-127); made a few a frame into the set
   not shown, then shown with the plate (select.c plate) ---- */
#define NUM_N (NUM_NB + NUM_NC)
static u16 num_tile(u8 set, u8 k) { if (set) { k += 18; if (k >= 30) return 120 + k - 30; } return (u16)k * 4 + 3; }
static u8 num_dig(u8 m, u8 i) { if (i >= 6) return Z.rec_cont[m]; u8 b = Z.rec_best[m][i >> 1]; return (i & 1) ? b & 15 : b >> 4; }
__attribute__((section(".rom_bank67.rodata"))) static const u8 NUM_MO[3] = { 0, NUM_N * 6 / 2, NUM_N * 6 };   /* (/2: under 256) */
static const u8 *num_ent(u8 m, u8 k) { return at3(SL_NUMS_B, SL_NUMS_O + (u16)NUM_MO[m] * 2 + (u16)k * 6); }
u8 sl_dsh(u8 a, u8 b);   /* (selecta.s) */
void nums_job(void) {
  if (Z.nm_want == 255) return;
  u8 m = Z.nm_want;
  if (spent() > 80 && ++Z.nm_wait < 6) return;   /* (a heavy frame: later, unless it has waited long) */
  Z.nm_wait = 0;
  while (Z.nm_k < NUM_N) {
    u8 k = Z.nm_k;
    const u8 *E = num_ent(m, k);
    u16 a = R16(E), w = R16(E + 2); u8 fi = E[4], si = E[5];
    u8 cr = (u8)(a >> 6), cc = a & 63, best = k < NUM_NB;
    s16 x0 = (s16)(cc * 8) - (best ? NUM_BX : NUM_CX); u8 ny = best ? NUM_BY : NUM_CY, nd = best ? 6 : 1, d0 = best ? 0 : 6;
    s8 ia = (s8)(x0 >> 3); u8 s = (u8)x0 & 7;      /* the cell's dots: digit ia's from s on, then ia + 1's */
    const u8 *G = at3(SL_DIG_B, SL_DIG_O), *ga = 0, *gb = 0;
    if (ia >= 0 && ia < nd) ga = G + num_dig(m, d0 + ia) * 18;
    if (ia + 1 >= 0 && ia + 1 < nd && s) gb = G + num_dig(m, d0 + ia + 1) * 18;
    tile_read(w & 0x7FF); o0[510] = s;
    for (u8 l = 0; l < 8; l++) {
      u8 gy = cr * 8 + l - ny; if (gy >= 9) continue;
      u8 af = 0, as = 0, bf = 0, bs = 0;
      if (ga) { af = ga[gy * 2]; as = ga[gy * 2 + 1]; }
      if (gb) { bf = gb[gy * 2]; bs = gb[gy * 2 + 1]; }
      u8 fg = sl_dsh(af, bf), sh = sl_dsh(as, bs) & ~fg, mk = fg | sh, *q = ZT + l * 2;
      q[0] = (q[0] & ~mk) | ((fi & 1) ? fg : 0) | ((si & 1) ? sh : 0);
      q[1] = (q[1] & ~mk) | ((fi & 2) ? fg : 0) | ((si & 2) ? sh : 0);
      q[16] = (q[16] & ~mk) | ((fi & 4) ? fg : 0) | ((si & 4) ? sh : 0);
      q[17] = (q[17] & ~mk) | ((fi & 8) ? fg : 0) | ((si & 8) ? sh : 0);
    }
    tile_write(num_tile(Z.nm_set ^ 1, k));
    Z.nm_k = k + 1;
    if (spent() > 88) break;
  }
}
void nums_show(void) {   /* (in the blank, after the plate's patch) */
  u8 m = Z.nm_want, o = Z.nm_set ^ 1;
  for (u8 k = 0; k < NUM_N; k++) { const u8 *E = num_ent(m, k); vaddr(R16(E)); vw((R16(E + 2) & 0xF000) | num_tile(o, k)); }
  Z.nm_set = o; Z.nm_want = 255;
}
