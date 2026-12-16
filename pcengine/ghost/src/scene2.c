/* GHOST TRAIN (PC Engine): the story scenes (scene.c): their start — the VRAM and RAM they take, the world's cells
   as they were, the palettes. Overlay bank 32 (far()). */
#pragma clang section text=".rom_bank32" rodata=".rom_bank32.rodata"
#define TABSEC __attribute__((section(".rom_bank32.rodata")))
#include "scene.h"
#define CLRSEC TABSEC
#include "../build/clear.h"   /* (DK_R, DK_G, DK_B: the dark colour '1') */
extern u16 bm_vce[];

static const u8 BLUT[2][2][2][3][8] TABSEC = {
#include "../build/blut.inc"
};

/* ---- VRAM for the scene ---- */
/* the free runs of tiles, k = 0, 1, …: the cache's cells, the BAT rows under the world, the world's BAT rows above and
   below the screen, then each column slot's rows off the screen (all of them for the columns off it) */
static u8 run_get(u8 k, u16 *a, u16 *b) {
  if (k == 0) { *a = sc_c0 << 2; *b = (sc_c0 + sc_nt) << 2; return 1; }
  if (k == 1) { *a = (u16)sc_r0 << 2; *b = ((u16)sc_r0 + (u8)(nslot - sc_nt)) << 2; return 1; }
  /* (the BAT's own rows off the screen: the world's are all made again after) */
  if (k == 2) { *a = 0; *b = (u16)Z.r0 << 2; return 1; }
  if (k == 3) { u8 e = Z.r0 + 27; *a = (u16)e << 2; *b = e < bg_rows ? (u16)bg_rows << 2 : *a; return 1; }
  /* (the flashlight's sky dots and the wheels' sparks' cells, after the HUD's tiles: made again after) */
  if (k == 4) { *a = hud_t0 + 120; *b = (wsk_c0 + 5) << 2; return 1; }
  /* (the boss's cells in his fight: his sprites are off meanwhile, and all his cells sent again after: boss_relend) */
  if (k == 5) { if (BS.von) { *a = BS.vc0 << 2; *b = (BS.vn ? BS.vc0 + BS.vn : 512) << 2; } else *a = *b = 0; return 1; }
  k -= 6; u8 s = k >> 1; if (s >= NCOL) return 0;
  u8 d = s >= slL ? s - slL : s + NCOL - slL; s16 wc = colL + d;   /* (the world column in slot s) */
  u8 nr = bg_rows - bg_rtop; u16 cb = colbase[s];
  u8 vis = (u16)(wc - Z.c0) < 40;
  u8 v0 = Z.r0 > bg_rtop ? Z.r0 - bg_rtop : 0, v1 = Z.r0 + 27 > bg_rtop ? Z.r0 + 27 - bg_rtop : 0; if (v0 > nr) v0 = nr; if (v1 > nr) v1 = nr;
  if (!(k & 1)) { *a = cb; *b = vis ? cb + v0 : cb + nr; }
  else { if (!vis) { *a = *b = cb; } else { *a = cb + v1; *b = cb + nr; } }
  return 1;
}
#ifdef SCTEST
volatile u16 sc_left __attribute__((used)), sc_cap __attribute__((used));
#endif
static void pools(void) {
  u8 k, q = 0, w = 0, n = 0; u16 a, b, t, m = 0;
#ifdef SCTEST
  k = 0; sc_cap = 0; while (run_get(k, &a, &b)) { sc_cap += b - a; k++; }
#endif
  /* run by run: the sprite cells (a cell: 4 tiles) from its top down: CONTINUE?'s looks in fours (its tickets are
     32 × 32: from a multiple of 16 tiles), the double cells (32 × 16, from a multiple of 8: the movie's, then the
     HUD's letters'), the single ones (the movie's, then GAME OVER's looks); then the BG tiles from what is left */
  u8 qn = Z.id ? 0 : ZNX, wn = ZNW + ZHN, sn = Z.id ? ZNS + ZNX : ZNS;
  for (k = 0; q < qn || w < wn || n < sn || m < ZNB; k++) {
    if (!run_get(k, &a, &b)) { Z.short_ = q < qn || w < wn || n < sn ? 1 : 2; while (m < ZNB) tb_set(m++, 0xFF); return; }
    t = b;
    for (;;) {
      if (q < qn && (t & ~15u) >= a + 16) { t = (t & ~15u) - 16; for (u8 j = 0; j < 4; j++) SCELL[XS + q + j] = (t >> 2) + j; q += 4; }
      else if (w < wn && (t & ~7u) >= a + 8) { t = (t & ~7u) - 8; SCELL[w < ZNW ? ZNS + w : XG + (w - ZNW) * 2] = t >> 2; w++; }
      else if (n < sn && (t & ~3u) >= a + 4) { t = (t & ~3u) - 4; SCELL[n < ZNS ? n : XS + (n - ZNS)] = t >> 2; n++; }
      else break;
    }
    while (m < ZNB && a < t) tb_set(m++, a++);
  }
  b = t;
#ifdef SCTEST
  sc_left = b - a; while (run_get(k, &a, &b)) { sc_left += b - a; k++; }   /* (the tiles left over: a test reads it) */
#endif
}

static void snapshot(void) {
  /* the HUD's cells under the scene (rows 0, 1) into the unseen columns of its BAT rows */
  for (u8 sr = 0; sr < 2; sr++) for (u8 c = 0; c < 40; c++) { u16 v = vread(bat_at(sr, c)); vaddr(hud_save(sr, c)); vw(v); }
  /* the world's cells' palettes (a cell lit by the dark stages' holes: its own) */
  u8 P = Z.P;
  for (u8 rr = 0; rr < 27; rr++) {
    u8 *nb = nrow(rr);
    for (u8 c = 0; c < 40; c += 2) {
      u8 p0 = vread(bat_at(rr + 2, c)) >> 12, p1 = vread(bat_at(rr + 2, c + 1)) >> 12;
      while (p0 >= P && p0 < 3 * P) p0 -= P; while (p1 >= P && p1 < 3 * P) p1 -= P;
      nb[c >> 1] = (u8)(p0 << 4) | p1;
    }
  }
}
/* ---- the palettes ---- */
/* a channel (0..7) toward the dark colour '1' by a / 16, then toward black by d / 16 (and the dark stages' own 14 / 16
   toward black first) */
static const u8 SM4P[17][8] TABSEC = {{0,0,0,0,0,0,0,0},{0,0,0,0,0,0,0,0},{0,0,0,0,1,1,1,1},{0,0,0,1,1,1,1,1},{0,0,1,1,1,1,2,2},{0,0,1,1,1,2,2,2},{0,0,1,1,2,2,2,3},{0,0,1,1,2,2,3,3},{0,1,1,2,2,3,3,4},{0,1,1,2,2,3,3,4},{0,1,1,2,3,3,4,4},{0,1,1,2,3,3,4,5},{0,1,2,2,3,4,5,5},{0,1,2,2,3,4,5,6},{0,1,2,3,4,4,5,6},{0,1,2,3,4,5,6,7},{0,1,2,3,4,5,6,7}}, SM4N[17][8] TABSEC = {{0,0,0,0,0,0,0,0},{0,0,0,0,0,0,0,0},{0,0,0,0,0,255,255,255},{0,0,0,255,255,255,255,255},{0,0,0,255,255,255,255,254},{0,0,255,255,255,254,254,254},{0,0,255,255,255,254,254,253},{0,0,255,255,254,254,253,253},{0,0,255,255,254,254,253,253},{0,255,255,254,254,253,253,252},{0,255,255,254,254,253,252,252},{0,255,255,254,253,253,252,251},{0,255,255,254,253,252,252,251},{0,255,254,254,253,252,251,250},{0,255,254,253,253,252,251,250},{0,255,254,253,252,251,250,249},{0,255,254,253,252,251,250,249}};   /* (m * a + 8) >> 4, (8 − m * a) >> 4 */
static inline s8 sm4(s8 v, u8 a) { return v < 0 ? (s8)SM4N[a][(u8)-v] : (s8)SM4P[a][(u8)v]; }   /* (v * a + 8) >> 4, v −7 .. 7, a 0 .. 16 */
static void luts(void) {   /* each channel (0..7) toward the dark colour by lvA / 16 (B), then toward black by lvD / 16 (A);
                             the dark stages' own 14 / 16 toward black first */
  const u8 K[3] = { DK_B, DK_R, DK_G }; u8 dk = LV(LH_FLAGS) & 1, a = Z.lvA, d = Z.lvD;
  for (u8 c = 0; c < 3; c++) { s8 k = (s8)K[c];
    for (u8 v = 0; v < 8; v++) { s8 x = (s8)v; if (dk) x -= sm4(x, 14); x += sm4(k - x, a);
      Z.lutB[c][v] = (u8)x; Z.lutA[c][v] = (u8)(x - sm4(x, d)); } }
  dim_lv = dk_lv = 0x41;
}
static void vce_at(u16 a) { VCE_ALO = (u8)a; VCE_AHI = (u8)(a >> 8); }
static void vce_put(u16 c) { VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }
void dim16s(u16 at, const u16 *c), rb_make(void);   /* scenea2.s: 16 colours through the tables to the VCE from at */
/* main.c's channel tables (dim16s reads them): from the scene's table L, then through bl (the beam's) if any */
static void dk_from(u8 (*L)[8], const u8 (*bl)[8]) {
  for (u8 v = 0; v < 8; v++) { u8 b = L[0][v], r = L[1][v], g = L[2][v]; if (bl) { b = bl[0][b]; r = bl[1][r]; g = bl[2][g]; }
    dk_b[v] = b; dk_r[v] = r << 3; dk_g[v] = (u16)g << 6; }
  rb_make();
}
/* the world's palette sets and the moon's, in the blank (the stage's page); the tables left at A's (the bands' backdrop) */
static void pals_send(void) {
  u8 P = Z.P;
  const u16 *w = (const u16 *)(0x6000 + (cur_pal_o & 0x1FFF));
  const u8 (*bl)[8] = Z.lit ? BLUT[0][0][Z.lit - 1] : 0;
  map3(cur_pal_b);
  if (bl) { dk_from(Z.lutB, bl); for (u8 p = 0; p < P; p++) dim16s((u16)(p + P + P) << 4, w + (p << 4)); }
  dk_from(Z.lutB, 0); for (u8 p = 0; p < P; p++) dim16s((u16)(p + P) << 4, w + (p << 4));
  dk_from(Z.lutA, 0); for (u8 p = 0; p < P; p++) dim16s((u16)p << 4, w + (p << 4));
  map3(D_MOON_BANK);
  if (moon_pal_o) dim16s(256 + 14 * 16, (const u16 *)(0x6000 + moon_pal_o));
  if (moon_rpal_o) dim16s(256 + 13 * 16, (const u16 *)(0x6000 + moon_rpal_o));
  map3(bg_trk_bank + 1);
}

void scene_pals(void) { if (Z.pal_on == 1) luts(); pals_send(); }   /* (2: the tables made ahead, scene_luts) */
void scene_luts(void) { luts(); }
void hud_groups(void), hud_letters(void), boss_relend(void), cb_make(void);   /* (scene.c) */



void scene_enter(void) {
  bg_settle();
  Z.id = sc_arg & 15; Z.cr = sc_arg >> 4; Z.cs = 0;
  Z.c0 = colL + 1; Z.r0 = (u8)(camy >> 3);   /* (colL: the screen's first column less one) */
  Z.P = bm_pals; Z.short_ = 0;
  /* the boss's sprite palettes (8-12, his for the fight) kept for after */
  if (BS.von) { __asm__ volatile("sei"); vce_at(256 + 8 * 16); for (u8 i = 0; i < 80; i++) { u8 lo = VCE_DLO; bm_vce[i] = lo | ((u16)VCE_DHI << 8); } __asm__ volatile("cli"); }
  page3();
  { const u8 *hd = at2(0, (u16)Z.id * 32); Z.nfr = hd[0] | (hd[1] << 8); Z.pre = hd[4]; ZNS = hd[5]; ZNB = hd[6] | (hd[7] << 8); ZNW = hd[15]; ZNX = hd[14]; ZHN = hd[20]; for (u8 i = 0; i < 5; i++) DG[16 + i] = hd[21 + i];   /* (the columns the scene takes in the HUD's rows: hud_letters) */
    Z.fb = hd[8]; Z.fo = hd[9] | (hd[10] << 8); u8 pb = hd[11]; u16 po = hd[12] | (hd[13] << 8); Z.lb = hd[16]; Z.lo = hd[17] | (hd[18] << 8);
    /* the scene's palettes: BG 12, 13; sprites 0-12 */
    const u8 *p = at3(pb, po);
    __asm__ volatile("sei");
    vce_at(12 * 16); for (u16 i = 0; i < 32; i++) vce_put(p[i * 2] | (p[i * 2 + 1] << 8));
    vce_at(256); for (u16 i = 32; i < 32 + 12 * 16; i++) vce_put(p[i * 2] | (p[i * 2 + 1] << 8));
    /* sprite palette 12: the HUD's (BG 15), for its letters */
    u16 hp[16]; vce_at(15 * 16); for (u8 i = 0; i < 16; i++) { u8 lo = VCE_DLO; hp[i] = lo | ((u16)VCE_DHI << 8); }
    vce_at(256 + 12 * 16); for (u8 i = 0; i < 16; i++) vce_put(hp[i]);
    __asm__ volatile("cli"); }
  page_stage();
  snapshot();
  far(31, hud_groups);
  pools(); far(31, cb_make);
  far(31, hud_letters);
  page3();
  if (Z.id == 0) { for (u8 i = 0; i < 4; i++) look_up(i, XS + i * 8); look_up(4, XS + 32); look_up(Z.cr == 2 ? 6 : 5, XS + 33); }   /* (the tickets, on and off; the arrow; the number) */
  else for (u8 i = 0; i < 15; i++) look_up(i, XS + i);
  page_stage();
  /* the score's digits (least first, six at least: game.js D.num) */
  { u32 v = S.score; u8 nd = 0; while (v && nd < 8) { u32 q = v / 10; DG[nd++] = (u8)(v - q * 10); v = q; } while (nd < 6) DG[nd++] = 0; DG_N = nd; }
  Z.f = 0; ZVB = vbl_count; Z.lvA = Z.lvD = Z.lit = 0; Z.pal_on = 1; Z.rise = Z.lift = Z.fl = 0; luts();
  /* the world's sprites off (the moon's entries, past sat_max, stay); the boss's entries off in both tables */
  if (BS.von) { for (u16 tb_ = 52 * 64; tb_ <= 56 * 64; tb_ += 4 * 64) { vaddr(tb_ + (u16)BS.sat0 * 4); for (u8 i = 0; i < BS.nsat * 4; i++) vw(0); } }
}


/* after CONTINUE?'s YES: the world as it was (its palettes, the sprites' and the boss's, its columns, the HUD, the light) */
static void rom_vce(u8 b, u16 o, u16 n, u16 at) {
  map3(b); const u8 *p = (const u8 *)(0x6000 + (o & 0x1FFF));
  __asm__ volatile("sei"); vce_at(at); for (u16 i = 0; i < n; i += 2) vce_put(p[i] | (p[i + 1] << 8)); __asm__ volatile("cli");
}
void hud_init(void); void beam_init(void);
extern u16 bm_vce[];   /* (main.c: the light's palettes, made again by beam_init: the boss's sprite palettes 8-12 meanwhile) */
extern u16 vdc_cr;
void scene_leave(void) {
  vdc_cr = 0; vreg(5, 0);
  dim_lv = dk_lv = 0;
  rom_vce(cur_pal_b, cur_pal_o, 480, 0);
  rom_vce(D_SPAL_BANK, D_SPAL_OFS, 512, 256);
  if (moon_pal_o) rom_vce(D_MOON_BANK, moon_pal_o, 32, 256 + 14 * 16);
  if (moon_rpal_o) rom_vce(D_MOON_BANK, moon_rpal_o, 32, 256 + 13 * 16);
  if (BS.von) { __asm__ volatile("sei"); vce_at(256 + 8 * 16); for (u8 i = 0; i < 80; i++) vce_put(bm_vce[i]); __asm__ volatile("cli"); BS.kp[0] = BS.kp[1] = 0xFE; }
  spr_flush();
  s16 cx = PX(cam_x + FX_HALF), cy = PX(cam_y + FX_HALF);
  camx = (u16)(cx + XOFF + bg_toff); camy = (u16)cy;
  bg_init(camx, camy);
  far(5, hud_init); far(12, beam_init); far(13, wsk_init); if (BS.von) far(31, boss_relend);
  map3(bg_trk_bank + 1);
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
}
