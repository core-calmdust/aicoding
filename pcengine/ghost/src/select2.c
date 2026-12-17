/* GHOST TRAIN (PC Engine): the mode select's tiles and their words (page code bank 65, its routines selecta.s): the
   screen's load, the chosen ticket's sets (its own tiles, its pop's, its sheen) and the ticket area's words, the
   peep-show's beam (its window sets) and the window's words, the plate's numbers, the fade, the wheel's unpacking, the
   sprites' looks into their slots. select.c is the frame. claude/pce-ghost-spec.md §6.8. */
#pragma clang section text=".rom_bank65" rodata=".rom_bank65.rodata"
#include "hw.h"
#include "../build/dataaddr.h"
#include "../build/select.h"
#include "sel.h"
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);   /* fast.s */
/* a block transfer to the port in pieces of 64 bytes (each under a line: the raster's interrupt is not held off) */
static void vcopy(const u8 *src, u16 len) { while (len > 64) { blk_src = src; blk_len = 64; vdc_copy(); src += 64; len -= 64; } blk_src = src; blk_len = len; vdc_copy(); }
void sl_lzv(const u8 *src, u8 *dst);   /* selecta.s */
void sl_lzr(u8 items);
#define sl_col ((u16 *)(o0 + 368))
#define TB_PT (14 << 12)
#define TB_PW (15 << 12)

static void tile_read(u16 tile) {   /* a tile's 32 bytes into ZT */
  vreg(1, tile << 4); vsel(2);
  for (u8 i = 0; i < 32; i += 2) { ZT[i] = VDC_LO; ZT[i + 1] = VDC_HI; }
}
static void tile_write(u16 tile) { vaddr(tile << 4); for (u8 i = 0; i < 32; i += 2) { VDC_LO = ZT[i]; VDC_HI = ZT[i + 1]; } }
static void cells_lz(u8 b, u16 o, u16 cell) { sl_lzv(at3(b, o), (u8 *)(cell << 6)); }

/* ---- the load: the BAT and the pool's tiles, the sprites' still cells, the wheel's first steps ---- */
static void wheel_start(u8 k) {
  const u8 *p = at3(SL_WTAB_B, SL_WTAB_O) + k * 3; u8 b = p[0]; u16 o = R16(p + 1);
  const u8 *q = at3(b, o);
  u16 src = 0x6000 + o + 2, dst = (u16)((k & 1) ? SC_W1 : SC_W0) * 64, n = R16(q);
  u8 *lz = FZ_LZ;
  lz[0] = (u8)src; lz[1] = (u8)(src >> 8); lz[2] = (u8)dst; lz[3] = (u8)(dst >> 8); lz[4] = (u8)n; lz[5] = (u8)(n >> 8);
  Z.wh_next = k; Z.wh_dec = b + 1;
}
static void wheel_work(u8 items) {
  if (!Z.wh_dec) return;
  map3(SB(Z.wh_dec - 1)); sl_lzr(items);
  if (!(FZ_LZ[4] | FZ_LZ[5])) Z.wh_dec = 0;
}
/* the wheel's step at the browser's frame t: round(t / FP) mod 32 (FP = SL_FP100 / 100 frames) */
static u8 wheel_step(void) {   /* (after the first: one frame on from the last, without dividing) */
  if (Z.wh_t != Z.t - 1) { u32 v = mulu16(Z.t, 100) + SL_FP100 / 2; Z.wh_k = (u8)(v / SL_FP100); Z.wh_acc = (u16)(v - (u32)Z.wh_k * SL_FP100); }
  else { Z.wh_acc += 100; if (Z.wh_acc >= SL_FP100) { Z.wh_acc -= SL_FP100; Z.wh_k++; } }
  Z.wh_t = Z.t; return Z.wh_k & 31; }
void wheel_go(void) {
  u8 k = wheel_step();
  if (k != Z.wh_shown && !Z.wh_dec && Z.wh_next == k) Z.wh_shown = k;
  if (!Z.wh_dec && Z.wh_next == Z.wh_shown) wheel_start((Z.wh_shown + 1) & 31);
  /* (some each frame; more while the frame has time: a step takes about 12 frames) */
  wheel_work(8);
  while (Z.wh_dec && spent() < 100) wheel_work(8);
}

void sl_load_vram(void) {
  for (u8 i = 0; i < SL_NCH; i++) sl_lzv(at3(SL_CH_B[i], SL_CH_O[i]), (u8 *)SL_CH_V[i]);
  vaddr(SATB0); for (u16 i = 0; i < 512; i++) vw(0);
  /* the masks: 8 cells all set (32 × 64), the valance's twice (32 × 16) */
  { const u8 *m = at3(SL_MASK_B, SL_MASK_O);
    for (u8 i = 0; i < 8; i++) { vaddr((SC_MASK + i) * 64); vcopy(m, 128); }
    for (u8 i = 0; i < 2; i++) { vaddr((SC_VAL + i) * 64); vcopy(m + 128, 128); } }
  /* the wheel: step 0 alone, then each from the one before up to the first frame's */
  { const u8 *p = at3(SL_WTAB_B, SL_WTAB_O) + 32 * 3; sl_lzv(at3(p[0], R16(p + 1)), (u8 *)(SC_W0 * 64)); }
  Z.wh_shown = 0; Z.wh_next = 0;
  u8 k = wheel_step();
  for (u8 i = 1; i <= k; i++) { wheel_start(i); while (Z.wh_dec) wheel_work(0); }
  Z.wh_shown = k; Z.wh_next = k;
  for (u8 i = 0; i < NSLOT; i++) Z.slot[i] = 255;
  Z.own_in[0] = Z.own_in[1] = 255; Z.k_s = 255; Z.oset = 0; Z.tk_clear = 255; Z.bm_mode = 255; Z.ws_shown = 255;
  Z.ck_sec = 255; Z.ck_red = 255; Z.ck_bar = 255; Z.ck_do = 7; Z.sat = SATB0;
}

/* ---- the chosen ticket: its header (SL_TK, 41 bytes) in RAM ---- */
#define ZH (o0 + 400)
#define TH_R0 (ZH[0])
#define TH_N (ZH[1])
#define TH_OWN (ZH[2])
#define TH_OWNB (ZH[3])
#define TH_OWNO (R16(ZH + 4))
#define TH_WB (ZH[6])
#define TH_WO (R16(ZH + 7))
#define TH_OFF(i) (R16(ZH + 9 + (i) * 2))     /* 0 on, 1 hole, 2 torn, 3-6 pop 4-1, 7 text */
#define TH_POP(i) (ZH + 25 + (i) * 4)          /* pop 4-1: its tiles' ref3, n */
#define ZHS (o0[441])                          /* the ticket whose header it is (+1) */
static void tk_head(u8 s) {
  if (ZHS == s + 1) return;
  const u8 *p = at3(SL_TK_B, SL_TK_O) + s * SL_TK_SIZE;
  for (u8 i = 0; i < SL_TK_SIZE; i++) ZH[i] = p[i];
  ZHS = s + 1;
}
static u16 set_base(u8 set) { return set ? SL_TS1 : SL_TS0; }

/* the look's words into the cache (SL_TKC): all off (one copy: the rows follow each other in both), the changes of on,
   then those of the look or the pop (selecta.s sl_tkapply; a set's tile for 0x0800 | k: the pool's ids are below 2048) */
void sl_tkapply(const u8 *list, u8 n);
#define SH_IO (o0 + 496)              /* (selecta.s sl_shtile: read from, write to, the colour's planes; its masks) */
static void tk_cache(u16 tb, u16 owb) {
  vaddr(SL_TKC); vcopy(at2(SL_TAOFF_B, SL_TAOFF_O + (u16)(TH_R0 - TA_R0) * (TA_W * 2)), (u16)TH_N * (TA_W * 2));
  SH_IO[0] = (u8)SL_TKC; SH_IO[1] = (u8)(SL_TKC >> 8); { u16 t = TB_PT | tb; SH_IO[2] = (u8)t; SH_IO[3] = (u8)(t >> 8); t = TB_PT | owb; o0[510] = (u8)t; o0[511] = (u8)(t >> 8); }
  u8 la = Z.tk_d ? 3 + 4 - Z.tk_d : Z.tk_look ? Z.tk_look : 255;
  const u8 *w = at3(TH_WB, TH_WO);
  if (!Z.tk_d) { u16 a = TH_OFF(0); sl_tkapply(w + a + 1, w[a]); }   /* (the pop's against all off) */
  if (la != 255) { u16 b = TH_OFF(la); sl_tkapply(w + b + 1, w[b]); }
}

/* ---- the hidden set: the chosen ticket's own tiles, its pop's, the sheen ---- */
#define SHM (ZBM)                     /* the sheen's cells' masks: 8 lines each */
__attribute__((section(".rom_bank65.rodata"))) static const u8 LM[8] = { 0xFF, 0x7F, 0x3F, 0x1F, 0x0F, 0x07, 0x03, 0x01 };
/* the band's dots in a cell (1111 0010 from x = k − line, k −7 … 14) per line */
__attribute__((section(".rom_bank65.rodata"))) static const u8 SHK[22][8] = {
  {0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
  {0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
  {0x40, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00},
  {0x20, 0x40, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00},
  {0x90, 0x20, 0x40, 0x80, 0x00, 0x00, 0x00, 0x00},
  {0xC8, 0x90, 0x20, 0x40, 0x80, 0x00, 0x00, 0x00},
  {0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80, 0x00, 0x00},
  {0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80, 0x00},
  {0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80},
  {0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40},
  {0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20},
  {0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90},
  {0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8},
  {0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4},
  {0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2},
  {0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79},
  {0x00, 0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C},
  {0x00, 0x00, 0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E},
  {0x00, 0x00, 0x00, 0x00, 0x01, 0x03, 0x07, 0x0F},
  {0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x03, 0x07},
  {0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x03},
  {0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01}
 };
__attribute__((section(".rom_bank65.rodata"))) static const s16 SHEEN_NONE = (s16)0x8000;
/* the cache (SL_TKC, VRAM): the chosen ticket's words as its look has them, without the sheen; a row of it into ZR, a word */
void sl_tmb(const u8 *pa, const u8 *pb); void sl_shrow(const u8 *tx, const u8 *tq);
#define SR_N (o0[454])
#define SR_DST (o0 + 455)
#define SR_D (o0[457])
#define SR_CL (o0[458])
void sl_zr_in(void); void sl_zr_out(void);   /* (selecta.s: ZR from the port, to it) */
static void cache_row(u8 lr) { vreg(1, SL_TKC + (u16)lr * TA_W); vsel(2); sl_zr_in(); }
static u16 cache_word(u8 id) { vreg(1, SL_TKC + id); vsel(2); u8 lo = VDC_LO; return lo | (VDC_HI << 8); }
__attribute__((section(".rom_bank65.rodata"))) static const u8 ZERO8[8] = { 0 };
#define TMB (ZBM + 152)               /* (the letters' dots shifted: after the sheen's masks) */
u8 sl_shtile(const u8 *shm, const u8 *tm);
__attribute__((section(".rom_bank65.rodata"))) static const u8 TKSTEP[4] = { 0, TK_H + TK_G, 2 * (TK_H + TK_G), 3 * (TK_H + TK_G) };
void tk_prepare(void) {
  u8 h = Z.tset ^ 1, s = Z.tk_s; u16 tb = set_base(h);
  tk_head(s);
  /* a new look: its own tiles, its pop's, into the set not shown; its words into the cache; the BAT all rewritten */
  if (s != Z.k_s || Z.tk_look != Z.k_look || Z.tk_d != Z.k_d) {
    u8 o = Z.oset ^ 1; u16 ob = set_base(o);
    /* (its own tiles: in either set's own part, kept while it is chosen; a new one's into the part the BAT does not show) */
    if (s != Z.k_s) Z.pop_in[0] = Z.pop_in[1] = 0;
    u8 w = Z.own_in[0] == s ? 0 : Z.own_in[1] == s ? 1 : 255;
    if (w == 255) {
      w = Z.k_own ^ 1;
      map3(SB(TH_OWNB)); vaddr(set_base(w) << 4); vcopy(SAT3(TH_OWNO), (u16)TH_OWN * 32);
      Z.own_in[w] = s;
    }
    Z.k_own = w;
    if (Z.tk_d && Z.pop_in[o] != Z.tk_d) {
      const u8 *p = TH_POP(4 - Z.tk_d);
      if (p[3]) { map3(SB(p[0])); vaddr((ob + SL_TS_POP) << 4); vcopy(SAT3(R16(p + 1)), (u16)p[3] * 32); }
      Z.pop_in[o] = Z.tk_d;
    }
    tk_cache(ob, set_base(w));
    Z.oset = o; Z.k_s = s; Z.k_look = Z.tk_look; Z.k_d = Z.tk_d; Z.tk_full = 1;
  } else if (Z.go && spent() > 56) return;   /* (the go's fade, a slow frame: the sheen as it was, a frame more) */
  /* the sheen (modesel.js shine): its band's dots per line of the box, cells by cells */
  /* the sheen (modesel.js shine): a band 1111 0010 one dot left a line, SH_H lines, in the box; per row of cells its
     cells' dots from SHK, the box's ends, the lines of the band in the row; laid (selecta.s sl_shtile) where the
     letters are not, on the look's tile (the cache) into the set's */
  u8 torn = Z.tk_look == 2, *cells = ZS + h * 16, n = 0;
  u16 tt = Z.t; while (tt >= SH_PER) tt -= SH_PER;
  s16 P = (s16)R16(at3(SL_SHEEN_B, SL_SHEEN_O + (torn ? SH_PER * 2 : 0) + tt * 2));
  if (P != SHEEN_NONE) {
    u8 bx0 = TK_X - Z.tk_d + (torn ? TK_STUB : 0) + 4, bx1 = bx0 + (torn ? SH_W1 : SH_W0);
    u8 c0 = bx0 >> 3, c1 = (u8)(bx1 - 1) >> 3, l0 = LM[bx0 & 7], l1 = (bx1 & 7) ? (u8)~LM[bx1 & 7] : 0xFF;
    u8 yb0 = TK_Y + 3 + TKSTEP[s];                                     /* the band's first line */
    s16 sx0 = (s16)bx0 + P + SH_H, ya = sx0 - (s16)bx1 + 1, yb = sx0 - (s16)bx0 + 7;   /* its lines meeting the box */
    if (ya < 0) ya = 0; if (yb > SH_H) yb = SH_H;
    if (ya < yb) {
      const u8 *tx = at3(TH_WB, TH_WO + TH_OFF(7)); u16 TXM = 0; { u8 k = TH_N; while (k--) TXM += TA_W; }
      const u8 *tq = tx + TXM; u8 d = Z.tk_d;
      u8 Y0 = yb0 + (u8)ya, Y1 = yb0 + (u8)yb;
      u8 rowb = (u8)(((Y0 >> 3) - TH_R0) * TA_W) - TA_C0;
      SR_N = 0; { u16 a = (tb + SL_TS_SH) << 4; SR_DST[0] = (u8)a; SR_DST[1] = (u8)(a >> 8); } SR_D = d; SR_CL = h * 16;
      ZA[2] = c0; ZA[3] = c1; ZA[4] = l0; ZA[5] = l1;
      for (u8 rl = Y0 & ~7; rl < Y1; rl += 8, rowb += TA_W) {
        u8 la = Y0 > rl ? Y0 - rl : 0, lb = Y1 - rl < 8 ? Y1 - rl : 8;
        s16 xr = sx0 - (s16)(rl - yb0);
        s16 xa = xr - lb + 1, xe = xr - la + 6;
        u8 ca = xa < 0 ? 0 : (u8)(xa >> 3), ce = (u8)(xe >> 3);
        if (ca < c0) ca = c0; if (ce > c1) ce = c1;
        SH_IO[4] = la; SH_IO[5] = lb;
        ZA[0] = ca; ZA[1] = ce; ZA[6] = rowb; ZA[7] = (u8)xr + 7;
        sl_shrow(tx, tq);
      }
      n = SR_N;
    }
  }
  Z.sh_n[h] = n;
  Z.tset = h;
}

/* ---- the ticket area's words this frame (in the blank: row by row, ahead of the raster) ---- */
static void row_out(u8 R) { vaddr((u16)R * 64 + TA_C0); sl_zr_out(); }   /* R's 22 words from ZR */
__attribute__((section(".rom_bank65.rodata"))) static const u8 RC22[176] = { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245 };   /* (a ticket cell id → row << 5 | column) */
#define SHJ (o0[449])   /* (sheen_in: the next of the set's sheen cells; they come row by row, tk_prepare) */
static void sheen_in(u8 lr, u16 tb) {   /* the sheen's tiles over row lr's words (lr from 0 on: SHJ = 0 first) */
  u8 n = Z.sh_n[Z.tset], *cells = ZS + Z.tset * 16, j = SHJ;
  for (; j < n; j++) { u8 rc = RC22[cells[j]], r = rc >> 5; if (r > lr) break; if (r == lr) ZR[rc & 31] = TB_PT | (tb + SL_TS_SH + j); }
  SHJ = j;
}
static void go_row(u8 R, const u8 *bg, u8 sh, const u8 *w) {   /* R's 22 words: bg's first sh, then w's (two TIAs) */
  if (sh > TA_W) sh = TA_W;
  vaddr((u16)R * 64 + TA_C0);
  if (sh) { blk_src = bg; blk_len = sh * 2; vdc_copy(); }
  if (sh < TA_W) { blk_src = w; blk_len = (TA_W - sh) * 2; vdc_copy(); }
}
void tk_bat(void) {
  u16 tb = set_base(Z.tset); tk_head(Z.tk_s);
  if (!Z.slide && !Z.fcol && !Z.frow && !Z.go_full) {
    if (Z.tk_clear != 255) {   /* the ticket left: all off again */
      const u8 *p = at3(SL_TK_B, SL_TK_O) + Z.tk_clear * SL_TK_SIZE; u8 r0 = p[0], n = p[1];
      for (u8 r = 0; r < n; r++) { const u8 *off = at2(SL_TAOFF_B, SL_TAOFF_O + (u16)(r0 - TA_R0 + r) * (TA_W * 2));
        vaddr((u16)(r0 + r) * 64 + TA_C0); blk_src = off; blk_len = TA_W * 2; vdc_copy(); }
      Z.tk_clear = 255;
    }
    if (Z.tk_full) {   /* a new look: its rows from the cache, the sheen over them */
      SHJ = 0; for (u8 lr = 0; lr < TH_N; lr++) { cache_row(lr); sheen_in(lr, tb); row_out(TH_R0 + lr); }
      Z.tk_full = 0;
      return;
    }
    /* the look as it was: last frame's sheen cells back from the cache, this frame's on */
    { u8 o = Z.tset ^ 1, n = Z.sh_n[o], *cells = ZS + o * 16;
      for (u8 j = 0; j < n; j++) { u8 id = cells[j], rc = RC22[id], r = rc >> 5, c = rc & 31;
        u16 w = cache_word(id); vaddr((u16)(TH_R0 + r) * 64 + TA_C0 + c); vw(w); } }
    { u8 n = Z.sh_n[Z.tset], *cells = ZS + Z.tset * 16;
      for (u8 j = 0; j < n; j++) { u8 id = cells[j], rc = RC22[id], r = rc >> 5, c = rc & 31;
        vaddr((u16)(TH_R0 + r) * 64 + TA_C0 + c); vw(TB_PT | (tb + SL_TS_SH + j)); } }
    return;
  }
  /* the go's moves: the whole area, the others slid right, the chosen moved right and up */
  Z.go_full = 1; Z.tk_full = 0;
  SHJ = 0;
  u8 r0 = TH_R0, n = TH_N, top = r0 - Z.frow;
  u16 o = 0;   /* (the row's offset in the tables: no multiplying) */
  for (u8 R = TA_R0; R < TA_R0 + TA_H; R++, o += TA_W * 2) {
    const u8 *bg = at2(SL_TABG_B, SL_TABG_O + o);
    if (R >= top && R < top + n) { u8 lr = R - top; cache_row(lr); sheen_in(lr, tb); go_row(R, bg, Z.fcol, (const u8 *)ZR); }
    else if (R >= r0 && R < r0 + n) go_row(R, bg, TA_W, bg);
    else go_row(R, bg, Z.slide, at3(SL_TAOFF_B, SL_TAOFF_O + o));
  }
}

/* ---- the sprites' looks into their slots (ZP: n, then slot, look): the look's cells, packed (SL_LOOK) ---- */
__attribute__((section(".rom_bank65.rodata"))) static const u16 SLOT_CELL[NSLOT] = {
  SC_STELLA, SC_RIDE, SC_RIDE + 4, SC_RIDE + 6, SC_RIDE + 7, SC_RIDE + 8, SC_RIDE + 9, SC_RIDE + 10, SC_RIDE + 11, SC_RIDE + 12,
  SC_RIDE + 7, SC_RIDE + 11, SC_RIDE + 13, SC_PUNCH, SC_STUB, SC_COND, SC_COND + 4 };
void slots_upload(void) {
  u8 n = ZP[0];
  for (u8 i = 0; i < n; i++) {
    u8 s = ZP[1 + i * 2], l = ZP[2 + i * 2];
    const u8 *e = at3(SL_LOOK_B, SL_LOOK_O) + l * 3; u8 b = e[0]; u16 o = R16(e + 1);
    const u8 *p = at3(b, o); u8 k = p[0];
    if (k) cells_lz(b, o + 1 + k * 3, SLOT_CELL[s]);
  }
  ZP[0] = 0;
}
