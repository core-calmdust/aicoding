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
/* the free runs of tiles, k = 0, 1, …: the cache's cells, the BAT rows under the world, then each column slot's rows off
   the screen (all of them for the columns off it) */
static u8 run_get(u8 k, u16 *a, u16 *b) {
  if (k == 0) { *a = sc_c0 << 2; *b = (sc_c0 + sc_nt) << 2; return 1; }
  if (k == 1) { *a = (u16)sc_r0 << 2; *b = ((u16)sc_r0 + (u8)(nslot - sc_nt)) << 2; return 1; }
  k -= 2; u8 s = k >> 1; if (s >= NCOL) return 0;
  u8 d = s >= slL ? s - slL : s + NCOL - slL; s16 wc = colL + d;   /* (the world column in slot s) */
  u8 nr = bg_rows - bg_rtop; u16 cb = colbase[s];
  u8 vis = (u16)(wc - Z.c0) < 40;
  u8 v0 = Z.r0 > bg_rtop ? Z.r0 - bg_rtop : 0, v1 = Z.r0 + 27 > bg_rtop ? Z.r0 + 27 - bg_rtop : 0; if (v0 > nr) v0 = nr; if (v1 > nr) v1 = nr;
  if (!(k & 1)) { *a = cb; *b = vis ? cb + v0 : cb + nr; }
  else { if (!vis) { *a = *b = cb; } else { *a = cb + v1; *b = cb + nr; } }
  return 1;
}
static void pools(void) {
  u8 k = 0; u16 a, b, need = SC_NS + SC_NX, n = 0;
  /* the sprite cells: 4 tiles from a multiple of 4 */
  while (n < need && run_get(k, &a, &b)) {
    a = (a + 3) & ~3u;
    while (n < need && a + 4 <= b) { SCELL[n++] = a >> 2; a += 4; }
    if (n < need) k++;
  }
  if (n < need) { Z.short_ = 1; return; }
  /* the BG tiles: on from there */
  n = 0;
  for (;;) {
    while (n < SC_NB && a < b) tb_set(n++, a++);
    if (n >= SC_NB) break;
    if (!run_get(++k, &a, &b)) { Z.short_ = 2; while (n < SC_NB) tb_set(n++, 0xFF); break; }
  }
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
static u8 ch(u8 v, u8 k, u8 a, u8 d) {
  s8 x = (s8)v;
  if (LV(LH_FLAGS) & 1) x -= (s8)((x * 14 + 8) >> 4);
  x += (s8)((((s8)k - x) * a + 8) >> 4);
  x -= (s8)((x * d + 8) >> 4);
  return (u8)x;
}
static void luts(void) {
  const u8 K[3] = { DK_B, DK_R, DK_G };
  for (u8 c = 0; c < 3; c++) for (u8 v = 0; v < 8; v++) { Z.lutA[c][v] = ch(v, K[c], Z.lvA, Z.lvD); Z.lutB[c][v] = ch(v, K[c], Z.lvA, 0); }
  /* the bands' backdrop colours (main.c dim_col: its tables, as if made for this dim_lv) */
  for (u8 v = 0; v < 8; v++) { dk_b[v] = Z.lutA[0][v]; dk_r[v] = Z.lutA[1][v] << 3; dk_g[v] = (u16)Z.lutA[2][v] << 6; }
  dim_lv = dk_lv = 0x41;
}
static u16 lut(u8 (*L)[8], u16 c) { return L[0][c & 7] | ((u16)L[1][(c >> 3) & 7] << 3) | ((u16)L[2][(c >> 6) & 7] << 6); }
static void vce_at(u16 a) { VCE_ALO = (u8)a; VCE_AHI = (u8)(a >> 8); }
static void vce_put(u16 c) { VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }
/* the world's palette sets and the moon's, in the blank (the stage's page) */
static void pals_send(void) {
  u8 P = Z.P;
  const u16 *w = (const u16 *)(0x6000 + (cur_pal_o & 0x1FFF)); map3(cur_pal_b);
  const u8 (*bl)[8] = Z.lit ? BLUT[0][0][Z.lit - 1] : 0;
  for (u8 p = 0; p < P; p++) {
    __asm__ volatile("sei");
    vce_at((u16)p << 4); for (u8 i = 0; i < 16; i++) vce_put(lut(Z.lutA, w[(p << 4) + i]));
    vce_at((u16)(p + P) << 4); for (u8 i = 0; i < 16; i++) vce_put(lut(Z.lutB, w[(p << 4) + i]));
    if (bl) { vce_at((u16)(p + P + P) << 4); for (u8 i = 0; i < 16; i++) { u16 c = lut(Z.lutB, w[(p << 4) + i]); vce_put((u16)bl[0][c & 7] | ((u16)bl[1][(c >> 3) & 7] << 3) | ((u16)bl[2][(c >> 6) & 7] << 6)); } }
    __asm__ volatile("cli");
  }
  map3(D_MOON_BANK);
  if (moon_pal_o) { const u16 *m = (const u16 *)(0x6000 + moon_pal_o); __asm__ volatile("sei"); vce_at(256 + 14 * 16); for (u8 i = 0; i < 16; i++) vce_put(lut(Z.lutA, m[i])); __asm__ volatile("cli"); }
  if (moon_rpal_o) { const u16 *m = (const u16 *)(0x6000 + moon_rpal_o); __asm__ volatile("sei"); vce_at(256 + 13 * 16); for (u8 i = 0; i < 16; i++) vce_put(lut(Z.lutA, m[i])); __asm__ volatile("cli"); }
  map3(bg_trk_bank + 1);
}

void scene_pals(void) { luts(); pals_send(); }

static void tickets_up(void) { look_up(Z.cs ? 1 : 0, XS); look_up(Z.cs ? 2 : 3, XS + 8); Z.cs_on = Z.cs; }


void scene_enter(void) {
  bg_settle();
  Z.id = sc_arg & 15; Z.cr = sc_arg >> 4; Z.cs = 0;
  Z.c0 = colL + 1; Z.r0 = (u8)(camy >> 3);   /* (colL: the screen's first column less one) */
  Z.P = bm_pals; Z.short_ = 0;
  page3();
  { const u8 *hd = at2(0, (u16)Z.id * 32); Z.nfr = hd[0] | (hd[1] << 8); Z.pre = hd[4];
    Z.fb = hd[8]; Z.fo = hd[9] | (hd[10] << 8); u8 pb = hd[11]; u16 po = hd[12] | (hd[13] << 8); Z.lb = hd[16]; Z.lo = hd[17] | (hd[18] << 8);
    /* the scene's palettes: BG 12, 13; sprites 0-12 */
    const u8 *p = at3(pb, po);
    __asm__ volatile("sei");
    vce_at(12 * 16); for (u16 i = 0; i < 32; i++) vce_put(p[i * 2] | (p[i * 2 + 1] << 8));
    vce_at(256); for (u16 i = 32; i < 32 + 13 * 16; i++) vce_put(p[i * 2] | (p[i * 2 + 1] << 8));
    __asm__ volatile("cli"); }
  page_stage();
  pools();
  snapshot();
  page3();
  if (Z.id == 0) tickets_up(), look_up(4, XS + 16), look_up(Z.cr == 2 ? 6 : 5, XS + 17);
  else for (u8 i = 0; i < 15; i++) look_up(i, XS + i);
  page_stage();
  /* the score's digits (least first, six at least: game.js D.num) */
  { u32 v = S.score; u8 nd = 0; while (v && nd < 8) { u32 q = v / 10; DG[nd++] = (u8)(v - q * 10); v = q; } while (nd < 6) DG[nd++] = 0; DG_N = nd; }
  Z.f = 0; Z.lvA = Z.lvD = Z.lit = 0; Z.pal_on = 1; Z.rise = Z.lift = Z.fl = 0; luts();
  /* the boss's sprite palettes (8-12, his for the fight) kept for after */
  if (BS.von) { __asm__ volatile("sei"); vce_at(256 + 8 * 16); for (u8 i = 0; i < 80; i++) { u8 lo = VCE_DLO; bm_vce[i] = lo | ((u16)VCE_DHI << 8); } __asm__ volatile("cli"); }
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
  far(5, hud_init); far(12, beam_init);
  map3(bg_trk_bank + 1);
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
}
