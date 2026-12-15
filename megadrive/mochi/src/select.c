/* PETTANTAN! (Mega Drive) — the mode select, as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js
   with bitbox/js/modesel.js): a moon-viewing night on the veranda; the modes are lacquer plaques, the chosen one washi
   with the King's seal and a sheen running across it; Tsukimi hops from plaque to plaque; the round moon window shows
   a little scene of each mode behind shoji that close and open when the choice changes, Kurobane perched on top;
   choosing slams the GO seal down, the other plaques fly off, Kurobane leaves and the night fades into the stage card.
   The pictures are the browser's own, cut by tools/modesel.js (its header says which layer holds what):
     plane B   the night, the veranda, the window's inside and ring; the stars twinkle by map words, the clouds are
               drawn into the cells they cover, the grass sways by line scroll, the shoji's left edge are cell words;
     window    (x >= MS_WX, plane A's place, not scrolled) the ring and the shoji, high priority over the scenes;
     plane A   the plaques (each on its own lines of line scroll: coming in, popping out, flying off) and the hint;
               the washi's sheen is drawn into its cells;
     sprites   the title, Tsukimi, Kurobane, the ribbon and BEST, the seal, the scenes (low priority: under the window
               plane's ring, over the window's inside).
   Browser y - 8 = the Mega Drive's line (its screen is 224 lines). The state is in big_ram after the RAM-kept tiles
   (the bss is full). */
#include "game.h"
#include "gfx.h"
#include "modesel.h"
#include "spr.h"

extern u32 big_ram[];
extern u8 st_disp_on;
void game_num(u32 v, char *o, u8 pad);

#define NCELL (40 * 28)
typedef struct {
  u16 bsh[NCELL];                  /* plane B's words as the night has them (stars, shoji), clouds aside */
  u8 own[NCELL];                   /* 1 / 2: the cell shows cloud 0 / 1's tile */
  s16 hs[224 * 2];                 /* line scroll: plane A, plane B for each line */
  u32 clb[2][MS_CLCELLS * 8];      /* the clouds' cells drawn over stars or next to the ring */
  u16 clc[2][MS_CLCELLS], clw[2][MS_CLCELLS];   /* each cloud's slots: the cell + 1 (0: none), the word written there */
  s16 clx[2], phs[4];
  u16 band, lzt;                   /* lzt: RAM-kept sprite tiles decoded so far */
  u8 lzi, cld[2], go, moved, old, key, shs, plsel, hint, gk, dim, hsd, seal;
  u16 selT;
  u8 shw, shqn;                    /* for the V-blank (ms_vblank): the shoji's window rows (state + 1), plane B's cells */
  u16 shq[48][2];
} MsVars;
#define MV (*(MsVars *)(big_ram + MS_RAMT * 8))
#define RAMTILE(i) (big_ram + ((u16)(i) - 1) * 8)   /* a RAM-kept plane tile by its VRAM index */
#define PRE ((u32 *)(&MV + 1))      /* the clouds drawn ahead over their rows' plain night: [cloud][x & 7][row][j] */
#define PREN (2 * 8 * 3 * MS_CLW)
#define PRET(k, s, r, j) (PRE + ((((u16)(k) * 8 + (s)) * 3 + (r)) * MS_CLW + (j)) * 8)
typedef char msvars_fits[(MS_RAMT * 32 + sizeof(MsVars) + PREN * 32 <= (1120 * 8 + 600) * 4 && PREN >= 256 && MS_CLR0 <= 3 && MS_CLR1 <= 3) ? 1 : -1];

/* sel68k.s */
void lz_dec(const u16 *s, u16 *d, u16 n);                                  /* word LZ (tools/modesel.js lz) */
void ms_comp(const u32 *src, u32 *dst, const u8 *m, u32 col, u16 stride);   /* a tile with dots drawn over it */

/* ---- sprites of MS_SF (tools/modesel.js addFrame): parts of up to 4×4 cells ---- */
extern u16 sat[]; extern u8 nspr;
static void ms_put(u16 f, s16 x, s16 y, u16 pri) {   /* (straight into the table: spr_tile's call cost ~2 lines a part) */
  const u16 *F = MS_SF + f * 4; const s16 *p = (const s16 *)MS_SP + F[0] * 4; u8 n = F[1]; u16 *e = sat + ((u16)nspr << 2);
  x += 128; y += 128;
  for (; n; n--, p += 4) {
    s16 hx = x + p[0], hy = y + p[1];
    if (nspr >= 80) break;
    if (hx <= 96 || hx >= 448 || hy <= 96 || hy >= 352) continue;
    e[0] = hy; e[1] = p[2] | (nspr + 1); e[2] = p[3] | pri; e[3] = hx; e += 4; nspr++;
  }
}
#define PRI 0x8000
/* plane B's map address of cell c (row * 40 + column) */
static u16 BADDR(u16 c) { u16 r = udiv16(c, 40); return VR_PLANEB + (r * 64 + (c - r * 40)) * 2; }

/* ---- plane B: a cell's night word changes (a star, the shoji): under a cloud the cloud draws it again ---- */
static void b_set(u16 c, u16 w) {
  MV.bsh[c] = w;
  if (MV.own[c]) MV.cld[MV.own[c] - 1] = 1;
  else map_queue1(BADDR(c), w);
}

/* the shoji: state s (1..MS_NSW, 0 open): plane B's few cells (undo the old state's, put the new one's), the window
   plane's rows a run each */
static void sh_cell(u16 c, u16 w) {   /* (b_set without its calls: ~1.5 lines each through map_queue1) */
  u8 o = MV.own[c], n = MV.shqn; u16 r = mulu16(c, 1639) >> 16;   /* (c / 40 for c < 1120) */
  MV.bsh[c] = w;
  if (o) { MV.cld[o - 1] = 1; return; }
  if (n < 48) { MV.shq[n][0] = VR_PLANEB + (r * 64 + (c - r * 40)) * 2; MV.shq[n][1] = w; MV.shqn = n + 1; }
}
static void shoji(u8 s) {
  u16 k;
  if (s == MV.shs) return;
  if (MV.shs) for (k = MS_SHDO[MV.shs - 1]; k < MS_SHDO[MV.shs]; k++) { u16 c = MS_SHD[k * 2]; sh_cell(c, MS_BMAP[c]); }
  if (s) for (k = MS_SHDO[s - 1]; k < MS_SHDO[s]; k++) sh_cell(MS_SHD[k * 2], MS_SHD[k * 2 + 1]);
  MV.shw = s + 1; MV.shs = s;   /* (the window plane's rows: written in the V-blank, a run each, ~13 queue calls saved) */
}
/* game_vblank: the shoji's words (the map queue's calls cost the 68000 ~3 lines each in C) */
void __attribute__((noinline)) ms_vblank(void) {
  u8 n = MV.shqn, r; const u16 *q;
  for (q = MV.shq[0]; n; n--, q += 2) { vdp_vram_addr(q[0]); VDP_DATA = q[1]; }
  MV.shqn = 0;
  if (MV.shw) {
    const u16 *p = MS_SHW + (u16)(MV.shw - 1) * (MS_SHRN * MS_WCOLS); u16 a = VR_WINDOW + (MS_SHR0 * 64 + MS_WC0) * 2;
    for (r = 0; r < MS_SHRN; r++, a += 128) { u8 c = MS_WCOLS; vdp_vram_addr(a); while (c--) VDP_DATA = *p++; }
    MV.shw = 0;
  }
}

/* ---- the clouds: drawn ahead over their rows' plain night (PRE, at the start) and sent up from there; a cell with a
   star or next to the ring drawn now (only the sky's dots, MS_SKYM). A cell keeps its slot of the cloud's tiles
   (row × 8 + (column & 7)) while covered, so the map changes only at the cloud's ends ---- */
static const u8 *cl_bm(u8 k, u8 s) { return MS_CLB + (k ? 8 * MS_CLR0 * 8 * MS_CLW : 0) + (u16)s * (k ? MS_CLR1 : MS_CLR0) * 8 * MS_CLW; }
static void cloud(u8 k, s16 x) {
  const u8 nr = k ? MS_CLR1 : MS_CLR0, rt = (k ? MS_CLT1 : MS_CLT0) >> 3, s = x & 7;
  const u8 *bm = cl_bm(k, s); const u8 *jr = MS_CLJ + (k ? 8 * MS_CLR0 : 0) + s * nr;
  const u16 vb = MSV_CLOUD + k * MS_CLCELLS;
  s16 c0 = (x - 8) >> 3; u8 r, sl;
  u16 *cc = MV.clc[k], *cw = MV.clw[k]; u8 got[MS_CLCELLS];
  memset(got, 0, sizeof got);
  for (r = 0; r < nr; r++) {
    s16 a, b, col; const u8 *kr; u16 plain;
    if (jr[r] == 0xFF) continue;
    a = c0 + (jr[r] & 15); b = c0 + (jr[r] >> 4);
    if (a < 0) a = 0;
    if (b > 39) b = 39;
    if (a > b) continue;
    for (col = a; col <= b;) { s16 e = col | 7; if (e > b) e = b; vdp_dma_vram((vb + r * 8 + (col & 7)) * 32, PRET(k, s, r, col - c0), (e - col + 1) * 16); col = e + 1; }
    kr = MS_SKYK + MS_SKYR[rt + r] * 40; plain = MS_CLPL[(k ? MS_CLR0 : 0) + r];
    for (col = a; col <= b; col++) {
      u8 kind = kr[col]; u16 c = (rt + r) * 40 + col, w = MV.bsh[c], nw;
      if (!kind) continue;
      sl = r * 8 + (col & 7);
      if (kind > 1 || w != plain) {   /* drawn now: a star, the ring */
        u8 tmp[8], yy; const u8 *m = bm + r * 8 * MS_CLW + (col - c0), *sk = kind > 1 ? MS_SKYM + (kind - 2) * 8 : 0; u32 *d = MV.clb[k] + sl * 8;
        for (yy = 0; yy < 8; yy++) tmp[yy] = sk ? m[yy * MS_CLW] & sk[yy] : m[yy * MS_CLW];
        ms_comp(RAMTILE(w & 0x7FF), d, tmp, 0x33333333UL, 1); vdp_dma_vram((vb + sl) * 32, d, 16);
      }
      nw = (w & 0xE000) | (vb + sl); got[sl] = 1;
      if (cc[sl] != c + 1) { if (cc[sl]) { MV.own[cc[sl] - 1] = 0; map_queue1(BADDR(cc[sl] - 1), MV.bsh[cc[sl] - 1]); }
        map_queue1(BADDR(c), nw); cw[sl] = nw; cc[sl] = c + 1; MV.own[c] = k + 1; }
      else if (cw[sl] != nw) { map_queue1(BADDR(c), nw); cw[sl] = nw; }
    }
  }
  for (sl = 0; sl < MS_CLCELLS; sl++) if (!got[sl] && cc[sl]) { MV.own[cc[sl] - 1] = 0; map_queue1(BADDR(cc[sl] - 1), MV.bsh[cc[sl] - 1]); cc[sl] = 0; }
  MV.clx[k] = x; MV.cld[k] = 0;
}

/* ---- plane A: the plaques' blocks of words ---- */
static const u16 *pblock(u8 i, u8 on) {
  u8 v = i == 3 && on ? (sav_tut() ? 1 : 0) : 0;
  return MS_PBW + MS_PBI[(i * 2 + on) * 2 + v];
}
static void a_rows(u8 r0, u8 nr, const u16 *w, u8 now) {
  u8 r;
  for (r = 0; r < nr; r++, w += MS_PCW) {
    if (now) vdp_dma_now(VR_PLANEA + ((r0 + r) * 64 + MS_PC0) * 2, w, MS_PCW);
    else map_queue(VR_PLANEA + ((r0 + r) * 64 + MS_PC0) * 2, w, MS_PCW);
  }
}
static void plaque(u8 i, u8 on, u8 now) { u8 r0 = MS_PBR[i * 2], r1 = MS_PBR[i * 2 + 1]; a_rows(r0, r1 - r0 + 1, pblock(i, on), now); }
static void plaques(u8 sel, u8 now) {
  u8 old = MV.plsel, i;
  if (now) { for (i = 0; i < 4; i++) plaque(i, i == sel, 1); }
  else { plaque(old, 0, 0); plaque(sel, 1, 0); }
  a_rows(MS_SHARED, 1, MS_JOINT + ((sel == 1) * 2 + (sel == 2)) * MS_PCW, now);
  MV.plsel = sel;
}

/* ---- the hint (nud 0 / 1), or none (2) ---- */
static void hint(u8 v) {
  u8 r;
  if (v == MV.hint) return;
  for (r = 0; r < MS_HRN; r++) {
    u16 *a = map_queue_n(VR_PLANEA + (MS_HR0 + r) * 64 * 2, MS_WC0), *w = map_queue_n(VR_WINDOW + ((MS_HR0 + r) * 64 + MS_WC0) * 2, MS_WCOLS);
    const u16 *s = MS_HINT + ((v & 1) * MS_HRN + r) * 40; u8 c;
    for (c = 0; c < MS_WC0; c++) a[c] = v == 2 ? 0 : s[c];
    for (c = 0; c < MS_WCOLS; c++) w[c] = v == 2 ? MS_WMAP[(MS_HR0 + r) * MS_WCOLS + c] : s[MS_WC0 + c];
  }
  MV.hint = v;
}

/* ---- line scroll: each plaque's lines, the grass's ---- */
static void lines(void) {
  if (MV.hsd) { vdp_dma_vram(VR_HSCROLL, MV.hs, 448); MV.hsd = 0; }
}
static void plaque_x(u8 i, s16 x) {
  s16 h = x - MS_X0; u8 y, y1;
  if (h < -207) h = -210;   /* gone: past the plane's 512 the plaque would come round again */
  if (h == MV.phs[i]) return;
  MV.phs[i] = h; MV.hsd = 1;
  for (y = MS_PL0[i], y1 = y + MS_PLN; y < y1; y++) MV.hs[y * 2] = h;
}
static void grass(s8 sw) {
  u8 r; const s8 *g = MS_GSH + (sw + 2) * MS_GRN;
  if (sw == (s8)MV.gk) return;
  MV.gk = (u8)sw; MV.hsd = 1;
  for (r = 0; r < MS_GRN; r++) MV.hs[(MS_GRY + r) * 2 + 1] = g[r];
}

/* ---- the fade into the stage card (the browser's dither of black: here the palettes) ---- */
static void dim(u8 lv) {
  u8 i;
  if (lv == MV.dim) return;
  MV.dim = lv;
  for (i = 0; i < 64; i++) {
    u16 c = i < 32 ? MS_PAL[i] : PAL_SPR[i - 32], r = (c >> 1) & 7, g = (c >> 5) & 7, b = (c >> 9) & 7, k = 16 - lv;
    r = (r * k + 8) >> 4; g = (g * k + 8) >> 4; b = (b * k + 8) >> 4;
    pal_buf[i] = (b << 9) | (g << 5) | (r << 1);
  }
  pal_buf[0] = pal_buf[16] = pal_buf[32] = pal_buf[48] = 0; pal_dirty = 1;
}

/* the next chunk of the RAM-kept sprite frames (the seal's first, then the sheen's cut bands) */
static void lz_more(void) {
  const u16 *m = MS_LZC + MV.lzi * 5;
  if (MV.lzi >= MS_NLZ) return;
  lz_dec(MS_LZ + (((u32)m[3] << 16) | m[4]), (u16 *)(big_ram + m[1] * 8), m[2] * 16);
  MV.lzt = m[1] + m[2] - MS_RAMP; MV.lzi++;
}

void scr_select_enter(void) {
  u8 g = sav_lastgm(), fresh = !sav_plays() && !sav_tut(), i, r; u16 k;
  wait_vblank(); vdp_display(0);
  screen_kind = SK_SEL;
  S.mode = M_SELECT; S.t = 0; S.sel = fresh ? 3 : g == GM_EASY ? 0 : g == GM_ARCADE ? 2 : 1;
  vdp_reg(17, 0x80 | (MS_WX >> 4)); vdp_reg(18, 0);   /* the window plane from MS_WX to the right edge */
  vdp_vram_addr(VR_PLANEA); for (k = 0; k < 1024; k++) VDP_DATAL = 0;   /* (plane B and the window are written whole where they show) */
  /* the tiles: the chunks sent up through RAM, then the RAM-kept plane tiles (they stay at big_ram's start); the
     RAM-kept sprite frames a chunk a frame from the first frame on (lz_more) */
  for (i = 1; i < MS_NLZ0; i++) { const u16 *m = MS_LZC + i * 5; lz_dec(MS_LZ + (((u32)m[3] << 16) | m[4]), (u16 *)PRE, m[2] * 16); vdp_dma_now(m[1] * 32, PRE, m[2] * 16); }
  lz_dec(MS_LZ + ((u32)MS_LZC[3] << 16 | MS_LZC[4]), (u16 *)big_ram, MS_RAMP * 16);
  vdp_dma_now(32, big_ram, MS_RAMP * 16);
  memset(&MV, 0, sizeof MV);
  { u8 k, s, r, j; for (k = 0; k < 2; k++) for (s = 0; s < 8; s++) { const u8 *bm = cl_bm(k, s); u8 nr = k ? MS_CLR1 : MS_CLR0;
      for (r = 0; r < nr; r++) { const u32 *src = RAMTILE(MS_CLPL[(k ? MS_CLR0 : 0) + r] & 0x7FF); for (j = 0; j < MS_CLW; j++) ms_comp(src, PRET(k, s, r, j), bm + r * 8 * MS_CLW + j, 0x33333333UL, MS_CLW); } } }
  MV.dim = 0xFF; dim(0);
  /* the maps */
  memcpy(MV.bsh, MS_BMAP, sizeof MV.bsh);
  for (r = 0; r < 28; r++) {
    vdp_dma_now(VR_PLANEB + r * 128, MV.bsh + r * 40, 40);
    vdp_dma_now(VR_WINDOW + (r * 64 + MS_WC0) * 2, MS_WMAP + r * MS_WCOLS, MS_WCOLS);
    /* plane B's columns that line scroll brings in at the edges: the screen's edge cells again */
    set_map(VR_PLANEB, 63, r, MV.bsh[r * 40]); set_map(VR_PLANEB, 40, r, MV.bsh[r * 40 + 39]);
  }
  plaques(S.sel, 1);
  MV.hint = 0xFF; MV.gk = 0x7F; MV.key = 0; MV.shs = 0;
  for (i = 0; i < 4; i++) { MV.phs[i] = 0x7FFF; plaque_x(i, MS_X0 - MS_ENTX[0]); }
  vdp_dma_now(VR_HSCROLL, MV.hs, 448); MV.hsd = 0;
  MV.clx[0] = MV.clx[1] = 0x7FFF;
  MV.old = S.sel; MV.seal = 0xFF; MV.band = 0xFFFF; MV.lzi = MS_NLZ0;
  spr_init(MSV_CACHE, MS_CACHEN + SPR_STREAM_N);   /* (the stream's cells, past the cache, are never used here) */
}

void scr_select_step(void) {
  u8 old = S.sel;
  if (MV.go) {   /* the confirm plays for MS_GOLEN frames (B / C / START again skips it), then the game starts */
    MV.go++;
    if (MV.go > MS_GOLEN || ((pad_p & (B_B | B_C | B_ST)) && MV.go > 10)) {
      if (S.sel == 3) { start_tutorial(); return; }
      new_game(S.sel == 0 ? GM_EASY : S.sel == 2 ? GM_ARCADE : GM_NORMAL);
    }
    return;
  }
  if (pad_p & (B_UP | B_LF)) S.sel = (S.sel + 3) & 3;
  if (pad_p & (B_DN | B_RT)) S.sel = (S.sel + 1) & 3;
  if (old != S.sel) { MV.old = old; MV.selT = S.t; MV.moved = 1; snd_sfx(SFX_MOVE); }
  if ((pad_p & (B_B | B_C | B_ST)) && S.t > 6) { MV.go = 1; snd_sfx(SFX_SELECT); while (MV.lzi < MS_NLZ) lz_more(); }   /* (the seal's frames: all here) */
}

/* select.js scene(i, t): one mode's little scene in the moon window (low priority: the window plane's ring and the
   cells around the circle hide what is outside it). Front first: the browser's order reversed. */
static s16 sn(u16 a, s16 amp) { return (s16)(((s16)MS_SIN[a & 255] * amp + 64) >> 7); }
static void scene(u8 i, u16 t) {
  const s16 gy = MS_GY;
  static const u16 RUN[4] = { F_PY_RUN0, F_PY_RUN1, F_PY_RUN2, F_PY_RUN3 };
  if (i == 0) {   /* EASY: Tsukimi strolls, a sleepy wisp drifts after her, dango hang in the air */
    s16 x = (s16)MS_RUN0[umod32_16(t, 420)], wx = x - 34, wy = gy - 22 + sn((u16)(mulu16(t, 435) >> 8), 3); u8 k; u16 m = umod32_16(t, 90);
    if (m < 60) ms_put(MSF_Z, wx + 14, wy - 6 - (m >> 4), 0);
    spr_frame((t >> 5) & 1 ? F_WISP0 : F_WISP1, wx, wy, 0);
    spr_frame((t >> 4) & 1 ? F_PY_RUN1 : F_PY_RUN3, x, gy - 16, 0);
    for (k = 0; k < 3; k++) { s16 dx = MS_CX - 30 + k * 30, dy = gy - 30 + sn((u16)((mulu16(t, 348) >> 8) + k * 41), 2); if (x < dx) spr_frame(F_DANGO_P, dx - 4, dy, 0); }
  } else if (i == 1) {   /* NORMAL: a dash across the hill with a tanuki on her heels, grabbing dango as she goes */
    s16 x = (s16)MS_RUN1[umod32_16(t, 200)]; u16 m = umod32_16(t, 50); u8 jump = m < 18, k; s16 jy = jump ? MS_JUMP1[m] : 0;
    spr_frame((t >> 3) & 1 ? F_TANUKI0 : F_TANUKI1, x - 28, gy - 16, 0);
    spr_frame(jump ? F_PY_JUMP : RUN[(t >> 2) & 3], x, gy - 16 - jy, 0);
    for (k = 0; k < 4; k++) { s16 dx = MS_CX - 36 + k * 22, dy = gy - 14 - (k & 1) * 10;
      if (x + 8 < dx) spr_frame(F_DANGO_P, dx - 4, dy, 0); else if (x + 8 - dx < 10) ms_put(MSF_SPARK, dx, dy + 4, 0); }
  } else if (i == 2) {   /* ARCADE: the hopping umbrella ghost and the oni close in */
    s16 x = (s16)MS_RUN2[umod32_16(t, 240)], s = MS_SIN[(mulu16(t, 1159) >> 8) & 255], hop;
    if (s < 0) s = -s; hop = (s * 14 + 64) >> 7;
    if ((t >> 3) & 1) ms_put(MSF_EX, x + 5, gy - 30, 0);
    spr_frame((t >> 4) & 1 ? F_ONI0 : F_ONI1, x - 58, gy - 32, 0);
    spr_frame((t >> 3) & 1 ? F_KASA0 : F_KASA1, x - 26, gy - 16 - hop, 0);
    spr_frame(RUN[(t >> 2) & 3], x, gy - 16, 0);
  } else {   /* TUTORIAL: Kurobane points at a lesson; Tsukimi practises a jump over a dango, the A button lights up */
    u16 ph = umod32_16(t, 60); s16 jy = ph < 24 ? MS_JUMP3[ph] : 0;
    ms_put(MSF_STICK, 0, ph < 30 ? 0 : 1, 0);
    ms_put(ph < 8 ? MSF_ABTN1 : MSF_ABTN0, 0, 0, 0);
    spr_frame(jy ? F_PY_JUMP : F_PY_STAND, MS_CX - 64 + MS_TUTX[ph], gy - 16 - jy, 0);
    spr_frame(F_DANGO_P, MS_CX - 12, gy - 9, 0);
    spr_frame((t >> 4) & 1 ? F_TG_IDLE0 : F_TG_IDLE1, MS_CX + 14, gy - 24, SF_H);
  }
}

void scr_select_draw(void) {
  const u16 t = S.t, since = MV.moved ? S.t - MV.selT : 999;
  const u8 go = MV.go, sel = S.sel;
  s16 px[4]; u8 i;
  lz_more();
  /* the night: the stars' twinkle (every 8 frames), the shoji, the clouds, the grass */
  if (t && !(t & 7)) { const u16 *p = MS_TW + MS_TWO[MV.key]; u16 n = *p++; while (n--) { b_set(p[0], p[1]); p += 2; } if (++MV.key >= MS_NK) MV.key = 0; }
  shoji(since < 18 && since > 0 ? MS_SHS[since] : t < MS_SHOPEN ? MS_NSW : t < MS_SHOPEN + 9 ? MS_SHS[9 + t - MS_SHOPEN] : 0);
  { u8 done = 0;
    for (i = 0; i < 2; i++) { s16 x = (s16)umod32_16((mulu16(t, i ? 205 : 123) >> 10) + i * 170, 420) - 60;
      if ((x != MV.clx[i] || MV.cld[i]) && !done) { cloud(i, x); done = 1; } } }   /* (one a frame: the other a frame later) */
  grass(MS_GSW[umod32_16(t, 251)]);
  /* the plaques: the chosen one washi, where each is (coming in one by one, the chosen popped out, the rest flying off) */
  if (sel != MV.plsel) plaques(sel, 0);
  for (i = 0; i < 4; i++) {
    s16 s = (s16)t - 5 * i, x = MS_X0 - MS_ENTX[s < 0 ? 0 : s > 20 ? 20 : s];
    if (i == sel) x += MS_POP[since > 14 ? 14 : since];
    else if (go) x -= MS_GOX[go > 24 ? 24 : go];
    px[i] = x; plaque_x(i, x);
  }
  hint(go ? 2 : (t >> 4) & 1);
  lines();
  if (go) dim(MS_DIM[go < MS_GOLEN ? go : MS_GOLEN - 1]);
  /* sprites, front first */
  spr_begin();
  ms_put(MSF_TITLE, 0, t < 16 ? MS_TTY[t] : 0, PRI);
  if (MS_ENTX[t > 20 ? 20 : t] < 110) {   /* Tsukimi, the cursor (once the first plaque is half in) */
    s16 fy = MS_Y0 + sel * (MS_CH + MS_GAP) + 14, hop = since < 8 ? MS_HOP[since] : 0; u16 f;
    if (go) { f = (go >> 3) & 1 ? F_PY_CHEER : F_PY_JUMP; fy -= MS_GJ[go < MS_GOLEN ? go : MS_GOLEN - 1]; }
    else f = since < 8 ? F_PY_JUMP : ((t >> 5) & 1) ? F_PY_STAND : ((t & 63) < 4 ? F_PY_BLINK : F_PY_STAND);
    spr_frame(f, 3, fy - hop, SF_PRI);
  }
  if (go) {   /* the GO seal on the chosen plaque (its slamming frames sent up from RAM), its sparks */
    s16 x = px[sel], y = MS_Y0 + sel * (MS_CH + MS_GAP);
    if (go < 7) { const u16 *F = MS_SF + (MSF_SEAL0 + go) * 4; if (MV.seal != go) { vdp_dma_vram(MSV_SEAL * 32, big_ram + (MS_RAMP + F[2]) * 8, F[3] * 16); MV.seal = go; } ms_put(MSF_SEAL0 + go, x, y, PRI); }
    else ms_put(MSF_SEAL7, x, y, PRI);
    if (go >= 7 && go < 16) { const s16 *r = MS_RAY + (go - 7) * 12; u8 k; for (k = 0; k < 6; k++, r += 2) ms_put(MSF_DOT, x + r[0], y + r[1], PRI); }
  }
  {   /* the sheen across the washi (select.js SL.shine): the band whole, or cut by the washi's edges (sent up from RAM) */
    u8 P = umod32_16(t, 100); u16 f = MS_BANDF[P];
    if (f != 0xFFFF && (MS_SF[f * 4 + 2] == 0xFFFF || MS_SF[f * 4 + 2] + MS_SF[f * 4 + 3] <= MV.lzt)) { const u16 *F = MS_SF + f * 4;
      if (F[2] != 0xFFFF && MV.band != f) { vdp_dma_vram(MSV_BAND * 32, big_ram + (MS_RAMP + F[2]) * 8, F[3] * 16); MV.band = f; }
      ms_put(f, px[sel] + MS_BANDX[P], MS_Y0 + sel * (MS_CH + MS_GAP), PRI); }
  }
  /* Kurobane: flying in to his perch on the window, perched, flying off on GO */
  if (go) { u8 g = go < MS_GOLEN ? go : MS_GOLEN - 1; spr_frame((go >> 2) & 1 ? F_TG_FLY0 : F_TG_FLY1, MS_CX + MS_KB[g * 2], MS_CY + MS_KB[g * 2 + 1], SF_H | SF_PRI); }
  else if (t < MS_KBIN) spr_frame((t >> 2) & 1 ? F_TG_FLY0 : F_TG_FLY1, MS_CX + MS_KBI[t * 2], MS_CY + MS_KBI[t * 2 + 1], SF_H | SF_PRI);
  else spr_frame((t >> 4) & 1 ? F_TG_IDLE0 : F_TG_IDLE1, MS_CX - 8, MS_CY - MS_R - 22, SF_H | SF_PRI);
  ms_put(MSF_RINGL, 0, 0, PRI);
  if (t >= 26) {   /* under the window: the mode's name on a ribbon, the best score (or the tutorial's NEW! / CLEARED!) */
    ms_put(MSF_RIB0 + sel, 0, 0, PRI);
    if (sel < 3) { char b[12]; u8 k; s16 x = MS_BEST_X;
      game_num(sav_scores(sel == 0 ? GM_EASY : sel == 2 ? GM_ARCADE : GM_NORMAL)[0].s, b, 6);
      ms_put(MSF_BEST, 0, 0, PRI);
      for (k = 0; b[k]; k++, x += MS_DIGW) ms_put(MSF_DIG0 + (b[k] - '0'), x, MS_BEST_Y, PRI);
      ms_put(MSF_CONT, 0, 0, PRI); ms_put(MSF_DIG0 + (sel == 0 || sav_plays() >= 3 ? 2 : 1), MS_CONT_X, MS_CONT_Y, PRI); }   /* the mode's continues (EASY 2; NORMAL, ARCADE grow to 2) */
    else ms_put(sav_tut() ? MSF_CLR : (t >> 4) & 1 ? MSF_NEW_L : MSF_NEW_M, 0, 0, PRI);
  }
  /* the scene: the old one behind the shoji until they meet */
  scene(since < 9 ? MV.old : sel, t);
  spr_end();
  if (!t) st_disp_on = 1;   /* the display comes on with the first frame's tables */
}
