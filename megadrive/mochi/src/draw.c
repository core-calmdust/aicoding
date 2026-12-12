/* PETTANTAN! (Mega Drive) — the play screen: backdrop on plane B, dango and moving tiles on plane A, actors as sprites,
   the HUD on the window plane, banners on plane A canvases. A port of game.js draw(). */
#include "game.h"
#include "leaves.h"
#include "gfx.h"
#include "texts.h"
#include "card.h"

u8 screen_kind;
static u8 cur_lv = 0xFF;
static Canvas hud, ov, ov2;
static u32 hud_ram[80 * 8 + 40];
u32 big_ram[1120 * 8 + 600];
#define ov_ram big_ram
static u32 ov2_ram[96 * 8 + 60];
static u8 ov_id, ov2_id; static u16 ov_key; static u8 ov_vis;
static u8 dyn_slot[N_DK];            /* level dyn key -> VRAM offset from VT_DYN (0xFF none) */
static u8 dyn_pal[N_DK];
u16 fx_at[16];   /* draw_fx_s (spr68k.s): the pieces' sprite attributes, set with the level's colours */
static u16 fx_attr(u8 l, u8 shape);
static u8 spc[64];                   /* letter -> sprite palette<<4 | index (P2/P3) */
static u8 meter_tiles_pc[3];
static s16 shx, shy;
void game_num(u32 v, char *o, u8 pad);

/* ---- plane A cells: the shadow copy, written through unless a canvas covers the cell ---- */
static u8 covered(Canvas *c, u8 x, u8 y) {
  if (!c->shown || x < c->cx || y < c->cy || x >= c->cx + c->cw || y >= c->cy + c->ch) return 0;
  return c->tpal[(u16)mulu16((u8)(y - c->cy), c->cw) + (x - c->cx)] != 0xFF;   /* mulu.w, not a library multiply */
}
static void pa_set(u8 x, u8 y, u16 v) {
  if (x >= 40 || y >= 28 || planeA_shadow[y * 40 + x] == v) return;
  planeA_shadow[y * 40 + x] = v;
  if (covered(&ov, x, y) || covered(&ov2, x, y)) return;
  map_queue1(VR_PLANEA + ((u16)y * PLANE_W + x) * 2, v);
}

/* ---- level setup ---- */
static u8 conv_phase; static u16 blink_key;
static u8 dango_bob[MAX_DANGO];
static u8 dk_full; static u32 dk_last;   /* dango_bobs: look at every dango on the next frame (a new level) */
static void dango_cells(u8 i, u8 show, u8 bob);
void dango_hide(u8 i) { if (dango_bob[i] != 2) { dango_bob[i] = 2; dango_cells(i, 0, 0); } }
/* a dango's three cells (its two and the one under it for the bob), as pa_set would write them but with the row's
   offset found once: a bob change was ~4000 cycles of the 68000 through three pa_set calls */
static const u16 *dcell_lv; static const u16 *flk_lv; static u8 nflk_lv;   /* the level's flickering light slots (draw_ambient) */   /* LEVEL_GFX[cur_lv].dcell: 9 cell values a dango (tools/gfx.js) */
static void dango_cells(u8 i, u8 show, u8 bob) {
  /* the floors and ladders share plane A with the dango (plane B is the scenery, which scrolls): a cell with both holds
     a tile of both, and a cell given back shows the floor again. 0xFFFF: a moving tile is there (update_dyn's) */
  u8 c = (u8)((L.dango[i].x - 4) >> 3), r = (u8)((L.dango[i].y - 16) >> 3), j;
  const u16 *v = dcell_lv + ((u16)i << 3) + i + (show ? (bob ? 6 : 3) : 0);
  u16 k, a;
  if (c >= 40 || r >= 26) {   /* (no stage puts one there) the general way */
    for (j = 0; j < 3; j++) if (v[j] != 0xFFFF) pa_set(c, r + j, v[j]);
    return;
  }
  k = ROW40[r] + c; a = VR_PLANEA + (((u16)r << 6) + c) * 2;
  for (j = 0; j < 3; j++, k += 40, a += PLANE_W * 2) {
    if (planeA_shadow[k] == v[j] || v[j] == 0xFFFF) continue;
    planeA_shadow[k] = v[j];
    if ((ov.shown && covered(&ov, c, r + j)) || (ov2.shown && covered(&ov2, c, r + j))) continue;
    map_queue1(a, v[j]);
  }
}
static u16 dyn_attr(u8 key) { return dyn_slot[key] == 0xFF ? 0 : TILE_ATTR(dyn_pal[key], 0, 0, 0, VT_DYN + dyn_slot[key]); }
static void put_dyn_static(void) {
  u8 x, y;
  for (y = 0; y < 28; y++) for (x = 0; x < 40; x++) {
    u8 v = L.g[y * 40 + x];
    if (v == T_SPIKE) pa_set(x, y, dyn_attr(DK_SPIKE));
    else if (v == T_CONVL) pa_set(x, y, TILE_ATTR(dyn_pal[DK_CONVL0], 0, 0, 0, VT_DYN + 38));
    else if (v == T_CONVR) pa_set(x, y, TILE_ATTR(dyn_pal[DK_CONVR0], 0, 0, 0, VT_DYN + 39));
  }
}
static void update_dyn(void) {
  u8 x, y, ph = (u8)((S.frame >> 2) & 7);
  const LevelGfx *G = &LEVEL_GFX[cur_lv];
  if (ph != conv_phase) {
    conv_phase = ph;
    if (dyn_slot[DK_CONVL0] != 0xFF) vdp_dma_vram((VT_DYN + 38) * 32, G->dyn + (dyn_slot[DK_CONVL0 + ((8 - ph) & 7)]) * 8, 16);
    if (dyn_slot[DK_CONVR0] != 0xFF) vdp_dma_vram((VT_DYN + 39) * 32, G->dyn + (dyn_slot[DK_CONVR0 + ph]) * 8, 16);
  }
  if (dyn_slot[DK_BLINK0] != 0xFF) {
    u8 bp = umod32_16(S.frame, 240), on = bp < 190, warn = bp >= 150 && bp < 190, hide = warn && ((S.frame >> 2) & 1);
    u16 key = (u16)((on ? 1 : 0) | (hide ? 2 : 0)) | ((u16)umod32_16(S.frame >> 4, 5) << 2);
    if (key != blink_key) {
      /* the blinking tiles, listed once per level (scanning the 1120 cells cost ~45 lines in the frames it ran) */
      /* as runs along a row: each run goes to the V-blank queue as one write (a cell at a time cost ~20 lines) */
      static u8 bser = 0xFF, nb, bx[24], by[24], bn[24]; extern u8 lv_serial; u8 k, s5 = (u8)(key >> 2);
      if (bser != lv_serial) { bser = lv_serial; nb = 0;
        for (y = 0; y < 28; y++) for (x = 0; x < 40; x++) if (L.g[y * 40 + x] == T_BLINK) {
          if (nb && by[nb - 1] == y && bx[nb - 1] + bn[nb - 1] == x) bn[nb - 1]++; else if (nb < 24) { bx[nb] = x; by[nb] = y; bn[nb++] = 1; } } }
      blink_key = key;
      for (k = 0; k < nb; k++) {
        u16 buf[40], *sh; u8 j, n = bn[k], ch = 0; x = bx[k]; y = by[k]; sh = planeA_shadow + y * 40 + x;
        for (j = 0; j < n; j++, x++) {
          u16 a;
          if (!on) a = dyn_attr(DK_BLINKOFF);
          else if (hide) a = 0;
          else { u8 m = x + s5; while (m >= 5) m -= 5; a = dyn_attr((m == 0 ? DK_BLINKS0 : DK_BLINK0) + (x & 1)); }   /* (x + frame/16) % 5 */
          buf[j] = a; if (sh[j] != a) { sh[j] = a; ch = 1; }
        }
        if (!ch) continue;
        x = bx[k];
        if (ov.shown || ov2.shown) { for (j = 0; j < n; j++) if (!covered(&ov, x + j, y) && !covered(&ov2, x + j, y)) map_queue1(VR_PLANEA + ((u16)y * PLANE_W + x + j) * 2, buf[j]); }
        else map_queue(VR_PLANEA + ((u16)y * PLANE_W + x) * 2, buf, n);
      }
    }
  }
}
/* ---- the scenery (plane B) drifts against the rabbit (こあ 2026-12-12「左右移動で微妙に奥の方を多重スクロール」) ----
   The floors stay put on plane A; the scenery moves an eighth of the rabbit's steps the other way, and a little up and
   down with its height. The playfield wraps, so the scenery runs as an endless strip: plane B (64 columns) holds the
   world columns par_wlo..par_whi, each scenery column (W mod 40) at plane column W mod 64, and a column is written as it
   comes into view (one now and then: the V-blank writes it). Rows 28 (the bottom row again) and 29-31 (the top row) are
   there for the up-and-down. */
static const u16 *par_map; static s32 par_acc, par_px, par_wlo, par_whi; static s16 par_bx, par_oy8;
static s16 par_bw, par_mw, par_olast;   /* the scenery's offset mod 320, a nearer layer's (twice it) mod 320 (draw_ambient) */
static u8 par_q[8][2], par_nq;
static void par_col(s32 w) {
  if (par_nq < 8) { par_q[par_nq][0] = (u8)(w & 63); par_q[par_nq][1] = (u8)(((w % 40) + 40) % 40); par_nq++; }
}
static void par_write(u8 p, u8 sc) {   /* plane B column p <- scenery column sc (V-blank or display off) */
  const u16 *m = par_map + sc; u8 r;
  vdp_reg(15, PLANE_W * 2); vdp_vram_addr(VR_PLANEB + p * 2);
  for (r = 0; r < 28; r++, m += 40) VDP_DATA = *m;
  VDP_DATA = m[-40]; m = par_map + sc; VDP_DATA = *m; VDP_DATA = *m; VDP_DATA = *m;
  vdp_reg(15, 2);
}
static void par_setup(const u16 *map) {
  s32 w;
  par_map = map; par_acc = 0; par_px = S.P.x; par_bx = 0; par_oy8 = 0; par_nq = 0; par_bw = par_mw = par_olast = 0;
  par_wlo = -12; par_whi = 51;
  for (w = par_wlo; w <= par_whi; w++) par_write((u8)(w & 63), (u8)(((w % 40) + 40) % 40));
}
static void par_step(void) {
  s32 d = S.P.x - par_px, o; s16 oc, ty;
  if (d > WRAPW / 2) d -= WRAPW; else if (d < -WRAPW / 2) d += WRAPW;
  par_px = S.P.x;
  if (d > FX(4) || d < -FX(4)) d = 0;   /* a jump to the start (a life lost): the scenery stays */
#ifdef PARTEST
  par_acc += d * 4;   /* test builds: a fast strip to see the columns come in */
#else
  par_acc += d >> 3;
#endif
  o = par_acc >> 8; oc = (s16)(o >> 3);
  while (par_wlo > oc) { par_wlo--; par_col(par_wlo); if (par_whi - par_wlo > 63) par_whi--; }
  while (par_whi < oc + 40) { par_whi++; par_col(par_whi); if (par_whi - par_wlo > 63) par_wlo++; }
  par_bx = (s16)-o;
  { s16 dd = (s16)o - par_olast; par_olast = (s16)o;
    par_bw += dd; while (par_bw >= 320) par_bw -= 320; while (par_bw < 0) par_bw += 320;
    par_mw += dd * 2; while (par_mw >= 320) par_mw -= 320; while (par_mw < 0) par_mw += 320; }
  /* up and down: ±6 px over the screen's height, eased a pixel every other frame (in 1/8 px) */
  ty = (s16)(((s16)(S.P.y >> 8) - 112) * 7 >> 4);   /* -49..49 eighths */
  if (par_oy8 < ty - 3) par_oy8 += 4; else if (par_oy8 > ty + 3) par_oy8 -= 4;
}
static void hud_reset(void);
static u16 mkey = 0xFFFF;   /* what the meter tiles in VRAM show (draw_player) */
void play_screen(u8 lv) {
  mkey = 0xFFFF;
  const LevelGfx *G = &LEVEL_GFX[lv]; u8 i, y; static u16 row[40];
  wait_vblank(); vdp_display(0);
  screen_kind = SK_PLAY; cur_lv = lv;
  pal_buf[0] = 0; for (i = 1; i < 16; i++) pal_buf[i] = G->pal[i];
  for (i = 0; i < 16; i++) pal_buf[16 + i] = G->pal[16 + i];
  for (i = 0; i < 32; i++) pal_buf[32 + i] = PAL_SPR[i];
  pal_buf[0] = 0; pal_dirty = 1;
  vdp_reg(12, 0x81); vdp_reg(18, 0x02); vdp_reg(17, 0);
  vdp_dma_now(VT_BG * 32, G->tiles, G->ntiles * 16);
  memset(dyn_slot, 0xFF, sizeof dyn_slot);
  for (i = 0; i < G->ndyn; i++) { dyn_slot[G->dynkey[i]] = i; dyn_pal[G->dynkey[i]] = G->dynpal[i]; }
  if (G->ndyn) vdp_dma_now(VT_DYN * 32, G->dyn, G->ndyn * 16);
  vdp_dma_now(VT_DANGO * 32, DANGO_TILES, 5 * 16);
  vdp_dma_now(VT_MISC * 32, MISC_TILES, 45 * 16);
  vdp_dma_now(VT_FONT * 32, FONT_TILES, 128 * 16);
  par_setup(G->map);
  vdp_fill(VR_PLANEA, 0x1000, 0); memcpy(planeA_shadow, G->tmap, sizeof planeA_shadow);
  for (y = 0; y < 28; y++) put_map_row(VR_PLANEA, 0, y, G->tmap + y * 40, 40);
  dcell_lv = G->dcell; flk_lv = G->flk; nflk_lv = G->nflk;
  vdp_fill(VR_WINDOW, 0x100, 0);
  ov.shown = ov2.shown = 0; ov_id = ov2_id = 0; ov_vis = 0;
  conv_phase = 0xFF; blink_key = 0xFFFF;
  if (lv != STAGE_BONUS) {
    put_dyn_static();
    for (i = 0; i < L.ndango; i++) { dango_bob[i] = 0; if (!S.got[i]) dango_cells(i, 1, 0); }
    dk_full = 1;
  }
  /* write the queued plane A cells now (display is off) */
  wait_vblank();
  spr_init(VT_SPR, 336);
  if (lv == STAGE_BONUS) spr_slots(3, 48);   /* the three bridges (draw_bonus_sprites) */
  cv_setup(0x0C);
  { u8 l; for (l = 0; l < N_LETTERS; l++) { u16 want = LETTER_MD[l], bd = 0xFFFF; u8 p, k, b = 0x21;
      for (p = 2; p < 4; p++) for (k = 1; k < 16; k++) { u16 c = pal_buf[p * 16 + k]; s16 r = ((c >> 1) & 7) - ((want >> 1) & 7), g = ((c >> 5) & 7) - ((want >> 5) & 7), bl = ((c >> 9) & 7) - ((want >> 9) & 7); u16 d = 3 * r * r + 4 * g * g + 2 * bl * bl; if (d < bd) { bd = d; b = (p << 4) | k; } }
      spc[l] = b; } }
  { static const char lc[8] = "ghsDEgD"; u8 j;
    fx_at[0] = fx_attr(LIDX['8'], 0); fx_at[1] = fx_attr(LIDX['E'], 0); fx_at[2] = fx_attr(LIDX['7'], 0); fx_at[3] = fx_attr(LIDX['l'], 0);
    fx_at[6] = fx_attr(LIDX['r'], 0); fx_at[7] = fx_attr(LIDX['q'], 0);
    for (j = 0; j < LEAF_N; j++) fx_at[8 + j] = fx_attr(LIDX[(u8)lc[j]], 2); }
  { /* draw_ambient's crows (two wing beats) and the star's cross: 8×8 tiles after the dot tiles, in the colour index the
       letters got just above (so a plain spr_put8 draws them: spr_frame costs the 68000 several lines for two crows) */
    static const u8 CROW[2][3] = { { 0x0C, 0x33, 0x00 }, { 0x3F, 0x0C, 0x00 } };   /* bit 5 = the leftmost of six pixels */
    u32 t[8]; u8 w, y, x; u8 c1 = spc[LIDX['1']] & 15, c6 = spc[LIDX['6']], c7 = spc[LIDX['7']];
    c7 = (c7 >> 4) == (c6 >> 4) ? c7 & 15 : c6 & 15; c6 &= 15;
    for (w = 0; w < 2; w++) { for (y = 0; y < 8; y++) { u32 v = 0; if (y < 3) for (x = 0; x < 6; x++) if (CROW[w][y] & (0x20 >> x)) v |= (u32)c1 << (28 - x * 4); t[y] = v; }
      vdp_dma_now((VT_AMB_CROW + w) * 32, t, 16); }
    for (y = 0; y < 8; y++) t[y] = 0;
    t[0] = t[2] = (u32)c6 << 24; t[1] = ((u32)c6 << 28) | ((u32)c7 << 24) | ((u32)c6 << 20);
    vdp_dma_now(VT_AMB_STAR * 32, t, 16); }
  cv_init(&hud, VR_WINDOW, 0, 0, 40, 2, VT_HUD, hud_ram, 1);
  hud_reset();
  (void)row; (void)meter_tiles_pc;
  wait_vblank(); vdp_display(1);
}

/* ---- the HUD (window plane, rows 0-1) ---- */
static u32 h_score = 0xFFFFFFFF, h_hi; static u8 h_mid = 0xFF, h_bonusc = 0xFF, h_fan = 0xFF, h_tut = 0xFF, h_bl = 0xFF; static s16 h_bonus = -1, h_bt = -1, h_bn = -1;
static char hs_s[8], hs_b[8], hs_h[8];   /* the strings on the HUD now: only the characters that change are redrawn */
static void hs_clear(char *d) { memset(d, 0, 8); }   /* the cells no longer hold this string: the next hud_num redraws every cell */
static void hs_set(char *d, const char *s) { u8 i = 0; while (i < 7 && s[i]) { d[i] = s[i]; i++; } d[i] = 0; }
/* a number on a cell-aligned HUD row; old: what is there now (0 = the cells hold something else) */
static void hud_num(const char *b, char *old, s16 x, s16 y, u8 pc, u8 align, s16 rx, s16 rw) {
  if (!cv_celltext(&hud, b, old, x, y, pc, align, PC_BLACK)) { cv_rect(&hud, rx, y, rw, 8, PC_BLACK); cv_text(&hud, b, x, y, pc, align, 1, 0); }
  if (old) hs_set(old, b);
}
#define MID_CX 13
#define MID_W 14
static char hs_hc[8]; static u8 h_midc, h_mid2, mid_tp[2][2 * MID_W];
static u32 *mid_cache(u8 v) { return big_ram + 7600 + (u16)v * (2 * MID_W * 8); }   /* 2 × 896 bytes, clear of ov_ram's canvases in play */
static void mid_render(u8 mid, u32 hi) {
  char b[12];
  cv_fillcells(&hud, MID_CX, 0, MID_W, PC_BLACK); cv_fillcells(&hud, MID_CX, 1, MID_W, PC_BLACK);
  if (mid == 0) {
    char t[16]; u8 n = 0; const char *s = "STAGE "; while (*s) t[n++] = *s++;
    if (S.round > 1) { game_num(S.round, t + n, 1); while (t[n]) n++; t[n++] = '-'; }
    t[n++] = '1' + S.stage; t[n] = 0;
    if (!cv_celltext(&hud, t, 0, 160, 0, PC('m'), 1, PC_BLACK)) cv_text(&hud, t, 160, 0, PC('m'), 1, 1, 0);
    if (!cv_celltext(&hud, DEF->name, 0, 160, 8, PC('7'), 1, PC_BLACK)) cv_text(&hud, DEF->name, 160, 8, PC('7'), 1, 1, 0);
  } else {
    if (!cv_celltext(&hud, "HI-SCORE", 0, 160, 0, PC('x'), 1, PC_BLACK)) cv_text(&hud, "HI-SCORE", 160, 0, PC('x'), 1, 1, 0);
    hs_clear(hs_h); game_num(hi, b, 6); hud_num(b, hs_h, 160, 8, PC('7'), 1, 104, 112);
  }
}
static void mid_save(u8 v) {
  u8 r, k; u32 *d = mid_cache(v);
  for (r = 0; r < 2; r++) { u16 t = r * 40 + MID_CX; memcpy(d + r * MID_W * 8, hud.tiles + ((u32)t << 3), MID_W * 32); for (k = 0; k < MID_W; k++) mid_tp[v][r * MID_W + k] = hud.tpal[t + k]; }
}
static void mid_load(u8 v, u8 r) {   /* one row of a kept side (a row a frame: the two together cost ~60 lines) */
  u8 k; const u32 *d = mid_cache(v); u16 t = r * 40 + MID_CX;
  memcpy(hud.tiles + ((u32)t << 3), d + r * MID_W * 8, MID_W * 32);
  for (k = 0; k < MID_W; k++) { u8 p = mid_tp[v][r * MID_W + k]; if (hud.tpal[t + k] != p) { hud.tpal[t + k] = p; hud.maprows |= 1UL << r; } hud.dirty[t + k] = 1; }
  hud.anyd = 1;
}
static void hud_reset(void) { cv_rect(&hud, 0, 0, 320, 16, PC_BLACK); hs_clear(hs_s); hs_clear(hs_b); hs_clear(hs_h); h_midc = 0; h_mid2 = 0; h_score = 0xFFFFFFFF; h_mid = 0xFF; h_bonus = -1; h_bonusc = 0xFF; h_fan = 0xFF; h_tut = 0xFF; h_bl = 0xFF; h_bt = -1; h_bn = -1; }
static void draw_hud(void) {
  char b[12];
  if (S.tut) {
    if (h_tut != S.tut_i * 2 + S.tut_ok) {
      u8 i; h_tut = S.tut_i * 2 + S.tut_ok;
      cv_rect(&hud, 0, 0, 320, 16, PC_BLACK);
      cv_text(&hud, "TUTORIAL", 8, 4, PC('m'), 0, 1, 0);
      { char t[12]; u8 n; game_num(S.tut_i + 1, t, 1); n = 0; while (t[n]) n++; t[n++] = ' '; t[n++] = '/'; t[n++] = ' '; game_num(N_TUT, t + n, 1); cv_text(&hud, t, 312, 4, PC('7'), 2, 1, 0); }
      for (i = 0; i < N_TUT; i++) cv_rect(&hud, 112 + i * 10, 6, 7, 4, i < S.tut_i || (i == S.tut_i && S.tut_ok) ? PC('m') : i == S.tut_i ? PC('7') : PC('2'));
      h_fan = 0xFF;
    }
    { u16 k = S.pow > 0 ? udiv16((u32)S.pow << 8, powT()) : 0; u8 key = k ? (u8)(k >> 3) + 1 : 0; if (key != h_fan) { h_fan = key; cv_rect(&hud, 238, 6, 24, 4, PC_BLACK); if (k) { cv_rect(&hud, 238, 6, 24, 4, PC_BLACK); cv_rect(&hud, 238, 6, (s16)((24 * k + 255) >> 8), 4, k > 128 ? PC('x') : k > 51 ? PC('m') : PC('p')); } } }
    cv_flush(&hud); return;
  }
  if (S.bon) {
    if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); hud_num(b, hs_s, 8, 8, PC('7'), 0, 8, 48); }
    if (h_mid != 0xFE) { h_mid = 0xFE; cv_rect(&hud, 0, 0, 320, 8, PC_BLACK); cv_text(&hud, "1UP", 8, 0, PC('p'), 0, 1, 0); cv_text(&hud, "BONUS STAGE", 160, 0, PC('m'), 1, 1, 0); cv_text(&hud, "TIME", 312, 0, PC('p'), 2, 1, 0); }
    if (h_bl != S.b_lv) { u8 i; h_bl = S.b_lv; cv_rect(&hud, 60, 0, 36, 16, PC_BLACK);
      for (i = 0; i < 4; i++) { if (i <= S.b_lv) cv_rect(&hud, 65 + i * 7, 13 - i * 2, 3, 1 + i * 2, i == 3 ? PC('m') : PC('x')); } }
    if (h_bn != S.b_n) { char t[12]; u8 n; h_bn = S.b_n; game_num(S.b_n, t, 1); n = 0; while (t[n]) n++; t[n++] = '/'; game_num(N_BONUS_DANGO, t + n, 1); cv_rect(&hud, 120, 8, 80, 8, PC_BLACK); cv_text(&hud, t, 160, 8, PC('7'), 1, 1, 0); }
    { s16 sec = (S.b_t + 59) / 60; s16 key = sec * 2 + (sec <= 5 && ((S.frame >> 3) & 1)); if (key != h_bt) { h_bt = key; game_num(sec < 0 ? 0 : sec, b, 2); cv_rect(&hud, 280, 8, 40, 8, PC_BLACK); cv_text(&hud, b, 312, 8, (key & 1) ? PC('p') : PC('7'), 2, 1, 0); } }
    cv_flush(&hud); return;
  }
  if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); hud_num(b, hs_s, 8, 8, PC('7'), 0, 8, 48); }
  {
    u8 mid; mid = umod32_16(S.frame - S.stageF, 360) >= 180;
    u32 hi = sav_scores(S.gm)[0].s; if (S.score > hi) hi = S.score;
    /* the middle swaps every 3 s. Drawing a side costs the 68000 over half a frame, so both sides are drawn once
       per stage and kept (tiles and palettes of the 2×14 cells) in big_ram past the overlays; a swap copies them back. */
    if (!h_midc) {
      h_bl = 1; cv_text(&hud, "1UP", 8, 0, PC('p'), 0, 1, 0); cv_text(&hud, "BONUS", 312, 0, PC('p'), 2, 1, 0);
      mid_render(1, hi); mid_save(1); hs_set(hs_hc, hs_h);
      mid_render(0, hi); mid_save(0); h_midc = 1; h_mid = 0; h_hi = hi;
    }
    if (mid != h_mid) { h_mid = mid; mid_load(mid, 0); h_mid2 = 1; }
    else if (h_mid2) {   /* the kept HI-SCORE side holds the hi of when it was kept: put in the digits that changed since, in the same frame */
      h_mid2 = 0; mid_load(mid, 1);
      if (mid == 1) { hs_set(hs_h, hs_hc); h_hi = hi; game_num(hi, b, 6); hud_num(b, hs_h, 160, 8, PC('7'), 1, 104, 112); }
    }
    else if (mid == 1 && hi != h_hi) { h_hi = hi; game_num(hi, b, 6); hud_num(b, hs_h, 160, 8, PC('7'), 1, 104, 112); }
  }
  { u8 col = S.bonus <= 1000 && ((S.frame >> 4) & 1); if (S.bonus != h_bonus || col != h_bonusc) { if (col != h_bonusc) hs_clear(hs_b); h_bonus = S.bonus; h_bonusc = col; game_num(S.bonus < 0 ? 0 : S.bonus, b, 4); hud_num(b, hs_b, 312, 8, col ? PC('p') : PC('7'), 2, 272, 48); } }
  { u16 k = S.pow > 0 ? udiv16((u32)S.pow << 8, powT()) : 0; u8 on = S.pow > 120 || ((S.frame >> 2) & 1); u8 key = k ? ((u8)(k >> 3) + 1) | (on ? 0x80 : 0) : 0;
    if (key != h_fan) { h_fan = key; cv_hbar(&hud, 74, 10, 28, 4, k ? (s16)((28 * k + 255) >> 8) : 0, k > 128 ? PC('x') : k > 51 ? PC('m') : PC('p'), PC_BLACK); } }
  cv_flush(&hud);
}
static void hud_sprites(void) {
  u8 i;
  if (S.tut) { if (S.pow > 0) spr_frame(F_FAN_ICO, 228, 4, SF_PRI); return; }
  /* the life icons: one frame drawn, the others copies of its table entries further right (each spr_frame costs ~5 lines) */
  if (S.lives > 1) { u8 n0 = nspr, k, j; spr_frame(F_LIFE, 36, 0, SF_PRI); k = nspr - n0;
    for (i = 1; i + 1 < S.lives && i < 6; i++) for (j = 0; j < k && nspr < 80; j++) { u16 *a = sat + ((u16)(n0 + j) << 2), *b = sat + ((u16)nspr << 2); b[0] = a[0]; b[1] = (a[1] & 0x0F00) | (nspr + 1); b[2] = a[2]; b[3] = a[3] + i * 9; nspr++; } }
  if (!S.bon && S.pow > 0 && (S.pow > 120 || ((S.frame >> 2) & 1) || (S.frame & 1))) spr_frame(F_FAN_ICO, 64, 8, SF_PRI);
}

/* ---- overlays (banners) on plane A ---- */
enum { OV_NONE, OV_INTRO, OV_READY, OV_CLEAR, OV_TCLEAR, OV_GAMEOVER, OV_CONT, OV_TUT, OV_BINTRO, OV_BEND, OV_PAUSE };
static void ov_open(Canvas *c, s16 x, s16 y, s16 w, s16 h, u16 vbase, u32 *ram, u8 pri) {
  s16 cx0 = x >> 3, cy0 = y >> 3, cx1 = (x + w + 7) >> 3, cy1 = (y + h + 7) >> 3;
  if (cx0 < 0) cx0 = 0; if (cy0 < 0) cy0 = 0; if (cx1 > 40) cx1 = 40; if (cy1 > 28) cy1 = 28;
  cv_hide(c);
  cv_init(c, VR_PLANEA, (u8)cx0, (u8)cy0, (u8)(cx1 - cx0), (u8)(cy1 - cy0), vbase, ram, pri);
}
static void ov_close(Canvas *c, u8 *id) { cv_hide(c); *id = OV_NONE; }
static void banner(Canvas *c, const char *txt, u8 pc, s16 dy) {
  s16 w = cv_tw(txt, 2) + 24, x = 160 - w / 2, y = 104 + dy - 16;
  cv_rect(c, x, y, w, 26, PC_BLACK); cv_frame(c, x, y, w, 26, pc); cv_text(c, txt, 160, y + 6, pc, 1, 2, 1);
}
static void banner_open(Canvas *c, u8 *id, u8 nid, const char *txt, u8 pc, s16 dy, s16 extra) {
  s16 w = cv_tw(txt, 2) + 24, x = 160 - w / 2, y = 104 + dy - 16;
  if (extra) { x = MIN(x, 160 - extra / 2); w = MAX(w, extra); }
  ov_open(c, x, y, w, 26 + (extra ? 50 : 0), VT_TEXT, ov_ram, 1); *id = nid;
  banner(c, txt, pc, dy);
}
static const u16 *ja_quote(u8 i) { return TX_QUOTE_JA[i]; }
static const u16 *en_quote(u8 i) { return TX_QUOTE_EN[i]; }
static s16 intro_h;
/* the stage card (the browser's moonlit hand scroll, made ahead of time as tiles by tools/card.js, data/card.c): the bare
   scroll unrolls from the middle with its lacquered rollers riding out to the edges (a few columns of cells a frame),
   then the stage's parts are copied in one after another: the king, the red letters (a brush wipe, a column a frame),
   his seal, the ribbon with the stage's name; his word is written at run time. It rolls back up before READY! */
#define CARD_Y 56
static u8 card_part;   /* parts copied in so far (bits) */
static void card_cells(u8 x0, u8 x1, u8 y0, u8 y1, u8 m) {   /* copy cells (x0..x1, y0..y1) of map m */
  u8 x, y; for (x = x0; x <= x1; x++) for (y = y0; y <= y1; y++) { u16 t = CARD_MAPS[m][y * CARD_CW + x]; cv_tile(&ov, x, y, t ? CARD_TILES + ((u32)t << 3) : 0, CARD_PAL); }
}
static void card_edge(u8 x, u8 m) { u8 y; for (y = 0; y < CARD_CH; y++) { u16 t = CARD_MAPS[m][y * CARD_CW + (x < 20 ? 0 : CARD_CW - 1)]; cv_tile(&ov, x, y, t ? CARD_TILES + ((u32)t << 3) : 0, CARD_PAL); } }
static void draw_intro(void) {
  u8 m = (u8)(S.stage + 1); s16 h;
  if (ov_id != OV_INTRO) { ov_open(&ov, 0, CARD_Y, 320, CARD_CH * 8, VT_TEXT, ov_ram, 1); ov_id = OV_INTRO; intro_h = 0; card_part = 0; ov_key = 0; }
  /* how far the scroll is open: half-widths in cells, 1..20, unrolling over 16 frames and rolling up from frame 134 */
  h = S.t >= 134 ? 20 - (S.t - 134) * 20 / 16 : (S.t + 1) * 20 / 16; if (h > 20) h = 20; if (h < 0) h = 0;
  if (h > intro_h) {          /* opening: the old edges become scroll, the rollers move out */
    s16 k; for (k = intro_h; k < h; k++) { if (k) { card_cells(20 - k, 20 - k, 0, CARD_CH - 1, 0); card_cells(19 + k, 19 + k, 0, CARD_CH - 1, 0); } card_edge(19 - k, 0); card_edge(20 + k, 0); }
    intro_h = h;
  } else if (h < intro_h) {   /* rolling up: the cells outside go, the rollers move in */
    s16 k; u8 y; for (k = h; k < intro_h; k++) for (y = 0; y < CARD_CH; y++) { cv_tile(&ov, (u8)(19 - k), y, 0, 0); cv_tile(&ov, (u8)(20 + k), y, 0, 0); }
    if (h) { card_edge(20 - h, 0); card_edge(19 + h, 0); }
    intro_h = h;
  }
  if (S.t < 134 && h == 20) {
    if (S.t >= 26 && !(card_part & 1)) { card_part |= 1; card_cells(1, 6, 1, 5, m); }                         /* the king */
    if (S.t >= 20 && S.t < 44) { s16 c = 9 + (S.t - 20); if (c <= 31) card_cells((u8)c, (u8)c, 2, 5, m); }      /* the letters, a column a frame */
    if (S.t >= 44 && !(card_part & 2)) { card_part |= 2; card_cells(32, 37, 2, 5, m); }                       /* the seal */
    if (S.t >= 36 && S.t < 44) { s16 k = (S.t - 36) * 3; card_cells((u8)MAX(1, 17 - k), (u8)MIN(38, 22 + k), 6, 7, m); }   /* the ribbon from the middle */
    if (S.t >= 52 && !(card_part & 4)) {
      card_part |= 4;
      if (S.round > 1) { char t[12]; u8 n = 0; const char *s = "ROUND "; while (*s) t[n++] = *s++; game_num(S.round, t + n, 1); cv_text(&ov, t, 279, CARD_Y + 45, CARD_PC_DARK, 1, 1, 0); }
      if (S.ja) {
        if (S.round > 1 && S.stage == 0) { u16 q[24]; u8 n = 0, k2 = 0; char d[4]; game_num(S.round, d, 1); while (d[k2]) q[n++] = TX_digits_ja[d[k2++] - '0']; k2 = 0; while (TX_round_ja[k2]) q[n++] = TX_round_ja[k2++]; q[n] = 0; cv_wtext(&ov, q, 160, CARD_Y + 62, PC_BLACK, 1, -1); }
        else cv_wtext(&ov, ja_quote(S.stage), 160, CARD_Y + 62, PC_BLACK, 1, -1);   /* ink 63-78, shadow to 79: clear of the red line at 81 (tools/card.js) */
      } else {
        if (S.round > 1 && S.stage == 0) { char t[40]; u8 n = 0; const char *s = "ROUND "; while (*s) t[n++] = *s++; game_num(S.round, t + n, 1); while (t[n]) n++; s = ": THE INTEREST HAS GROWN."; while (*s) t[n++] = *s++; t[n] = 0; cv_text(&ov, t, 160, CARD_Y + 67, PC_BLACK, 1, 1, 0); }
        else cv_wtext(&ov, en_quote(S.stage), 160, CARD_Y + 67 - 4, PC_BLACK, 1, -1);   /* ink 67-73, in the middle of 61-79 */
      }
    }
  }
  cv_flush(&ov);
}
/* the tutorial's line, under the HUD */
static const u16 *tut_line(u8 i, u8 k) {
  return (S.ja ? TX_TUT_JA : TX_TUT_EN)[i * 3 + k];
}
static void draw_tutcap(void) {
  u8 n = 0, k; s16 lh = S.ja ? 18 : 10, h, w = 0, x, y = 20; u16 key; Player *P = &S.P; u8 under;
  for (k = 0; k < 3; k++) { const u16 *l = tut_line(S.tut_i, k); if (l[0]) { s16 lw = cv_wtw(l); if (!S.ja) lw -= 1; n++; if (lw > w) w = lw; } }
  h = n * lh + (S.ja ? 6 : 8); w = MIN(312, w + 20); x = 160 - (w >> 1);
  under = P->y > FX(y - 4) && P->y - FX(18) < FX(y + h) && P->x > FX(x - 8) && P->x < FX(x + w + 8);
  key = 0x100 | (S.tut_i << 1) | S.tut_ok;
  if (ov_id != OV_TUT || ov_key != key) {
    u8 bc = S.tut_ok ? PC('m') : PC('4'), c = S.tut_ok ? PC('m') : PC('7');
    ov_open(&ov, x, y, w, h, VT_TEXT, ov_ram, 1); ov_id = OV_TUT; ov_key = key;
    cv_rect(&ov, x + 1, y, w - 2, h, PC_BLACK); cv_rect(&ov, x, y + 1, w, h - 2, PC_BLACK);
    cv_rect(&ov, x + 2, y, w - 4, 1, bc); cv_rect(&ov, x + 2, y + h - 1, w - 4, 1, bc); cv_rect(&ov, x, y + 2, 1, h - 4, bc); cv_rect(&ov, x + w - 1, y + 2, 1, h - 4, bc);
    cv_px(&ov, x + 1, y + 1, bc); cv_px(&ov, x + w - 2, y + 1, bc); cv_px(&ov, x + 1, y + h - 2, bc); cv_px(&ov, x + w - 2, y + h - 2, bc);
    for (k = 0; k < n; k++) { const u16 *l = tut_line(S.tut_i, k); if (S.ja) cv_wtext(&ov, l, 160, y + 3 + k * lh, c, 1, -1); else cv_wtext(&ov, l, 160, y + 5 + k * lh - 4, c, 1, -1); }
  }
  cv_setpri(&ov, under ? 0 : 1);
  cv_flush(&ov);
}
static void draw_continue(void) {
  s16 n = 9 - S.t / 60; char b[8]; u16 key;
  if (n < 0) n = 0;
  if (ov_id != OV_CONT) {
    ov_open(&ov, 80, 60, 160, 84, VT_TEXT, ov_ram, 1); ov_id = OV_CONT; ov_key = 0xFFFF;
    cv_rect(&ov, 80, 60, 160, 84, PC_BLACK); cv_frame(&ov, 80, 60, 160, 84, PC('m'));
    cv_text(&ov, "CONTINUE?", 160, 68, PC('m'), 1, 2, 1);
    { char t[12] = "CREDIT "; game_num(S.cont, t + 7, 1); cv_text(&ov, t, 160, 116, PC('x'), 1, 1, 1); }
  }
  key = (u16)(n << 4) | ((S.t % 60) < 40 ? 1 : 0) | ((S.cs & 1) << 1) | (((S.t >> 3) & 1) << 2);
  if (key != ov_key) {
    static const char *const W[2] = { "YES", "NO" }; static const s16 X[2] = { 124, 196 }; u8 i;
    ov_key = key;
    cv_rect(&ov, 140, 88, 40, 24, PC_BLACK);
    b[0] = '0' + n; b[1] = 0; cv_text(&ov, b, 160, 90, (S.t % 60) < 40 ? PC('7') : PC('p'), 1, 3, 1);
    cv_rect(&ov, 82, 128, 156, 10, PC_BLACK);
    for (i = 0; i < 2; i++) { u8 on = (S.cs & 1) == i; cv_text(&ov, W[i], X[i], 130, on ? PC('m') : PC('8'), 1, 1, 1); if (on && ((S.t >> 3) & 1)) cv_text(&ov, ">", X[i] - cv_tw(W[i], 1) / 2 - 10, 130, PC('m'), 0, 1, 1); }
  }
  cv_flush(&ov);
}
static void draw_overlays(void) {
  u8 want = OV_NONE;
  if (S.mode == M_INTRO) want = OV_INTRO;
  else if (S.mode == M_READY && !S.tut) want = OV_READY;
  else if (S.mode == M_CLEAR && S.tut && S.t > 30) want = OV_TCLEAR;
  else if (S.mode == M_CLEAR && !S.tut && S.t > 30) want = OV_CLEAR;
  else if (S.mode == M_GAMEOVER) want = OV_GAMEOVER;
  else if (S.mode == M_CONTINUE) want = OV_CONT;
  else if (S.mode == M_BINTRO) want = OV_BINTRO;
  else if (S.mode == M_BEND && S.t > 20) want = OV_BEND;
  else if (S.tut && S.mode != M_CLEAR) want = OV_TUT;
  if (want != ov_id && ov_id) ov_close(&ov, &ov_id);
  switch (want) {
    case OV_INTRO: draw_intro(); break;
    case OV_READY:
      if (ov_id != OV_READY) { banner_open(&ov, &ov_id, OV_READY, "READY!", PC('m'), 0, 0); ov_vis = 1; }
      { u8 vis = ((S.t >> 3) % 4) != 3; if (vis != ov_vis) { ov_vis = vis; if (vis) { ov.mapdirty = 1; cv_flush(&ov); } else cv_hide(&ov); } else if (vis) cv_flush(&ov); }
      break;
    case OV_TCLEAR:
      if (ov_id != OV_TCLEAR) { banner_open(&ov, &ov_id, OV_TCLEAR, "TUTORIAL CLEAR!", PC('m'), -16, 0); ov_key = 0; }
      if (S.t > 90 && !ov_key) { ov_key = 1; ov_open(&ov, 0, 72, 320, 60, VT_TEXT, ov_ram, 1); banner(&ov, "TUTORIAL CLEAR!", PC('m'), -16); cv_text(&ov, "NOW PICK A MODE AND PLAY!", 160, 136 - 16, PC('7'), 1, 1, 1); }
      cv_flush(&ov); break;
    case OV_CLEAR:
      if (ov_id != OV_CLEAR) { ov_open(&ov, 40, 72, 240, 60, VT_TEXT, ov_ram, 1); ov_id = OV_CLEAR; banner(&ov, "STAGE CLEAR!", PC('m'), -16); ov_key = 0xFFFF; }
      if (S.t > 150 && (u16)S.bonus != ov_key) { char t[16] = "BONUS "; ov_key = (u16)S.bonus; game_num(S.bonus < 0 ? 0 : S.bonus, t + 6, 4); cv_rect(&ov, 100, 119, 120, 10, 0); cv_text(&ov, t, 160, 136 - 16, PC('7'), 1, 1, 1); }
      cv_flush(&ov); break;
    case OV_GAMEOVER: if (ov_id != OV_GAMEOVER) banner_open(&ov, &ov_id, OV_GAMEOVER, "GAME OVER", PC('p'), 0, 0); cv_flush(&ov); break;
    case OV_CONT: draw_continue(); break;
    case OV_TUT: draw_tutcap(); break;
    case OV_BINTRO: {
      s16 k = S.t >= 20 ? 88 : 88 * S.t / 20, y0 = 76 - 16;
      if (ov_id != OV_BINTRO) { ov_open(&ov, 0, y0, 320, 88, VT_TEXT, ov_ram, 1); ov_id = OV_BINTRO; intro_h = 0; ov_key = 0; }
      if (k != intro_h) { if (intro_h) cv_rect(&ov, 0, y0 + intro_h - 1, 320, 1, PC_BLACK); cv_rect(&ov, 0, y0 + intro_h, 320, k - intro_h, PC_BLACK); cv_rect(&ov, 0, y0, 320, 1, PC('m')); if (k) cv_rect(&ov, 0, y0 + k - 1, 320, 1, PC('m')); intro_h = k; }
      if (S.t > 20 && !(ov_key & 1)) { ov_key |= 1; cv_text(&ov, "BONUS STAGE", 160, 84 - 16, PC('m'), 1, 2, 1); cv_text(&ov, DEF->name, 160, 106 - 16, PC('7'), 1, 1, 1); }
      if (S.t > 60 && !(ov_key & 2)) { ov_key |= 2; cv_text(&ov, "TAKE EVERY DANGO!", 160, 120 - 16, PC('x'), 1, 1, 1); cv_text(&ov, "PRESS B AS YOU SINK IN = HIGHER", 160, 132 - 16, PC('7'), 1, 1, 1); cv_text(&ov, "FALL IN THE ZENZAI OR TIME UP = END", 160, 146 - 16, PC('8'), 1, 1, 1); }
      cv_flush(&ov); break; }
    case OV_BEND: {
      const char *tx = S.b_res == 1 ? "PERFECT!" : S.b_res == 2 ? "SPLASH!" : "TIME UP";
      if (ov_id != OV_BEND) { ov_open(&ov, 16, 72, 288, 90, VT_TEXT, ov_ram, 1); ov_id = OV_BEND; banner(&ov, tx, S.b_res == 1 ? PC('m') : PC('p'), -16); ov_key = 0; }
      if (S.t > 60 && !(ov_key & 1)) { char t[40]; u8 n = 0; const char *s; ov_key |= 1; game_num(S.b_n, t, 1); while (t[n]) n++; s = " DANGO X 100 = "; while (*s) t[n++] = *s++; game_num((u32)S.b_n * 100, t + n, 1); cv_text(&ov, t, 160, 136 - 16, PC('7'), 1, 1, 1); }
      if (S.t > 90 && S.b_res == 1 && !(ov_key & 2)) { ov_key |= 2; cv_text(&ov, "PERFECT BONUS 10000", 160, 150 - 16, PC('m'), 1, 1, 1); }
      cv_flush(&ov); break; }
  }
  /* pause */
  if (S.paused && ov2_id != OV_PAUSE) { s16 w = cv_tw("PAUSE", 2) + 24; ov_open(&ov2, 160 - w / 2, 99, w, 26, VT_TEXT + 400, ov2_ram, 1); ov2_id = OV_PAUSE; cv_rect(&ov2, 160 - w / 2, 99, w, 26, PC_BLACK); cv_frame(&ov2, 160 - w / 2, 99, w, 26, PC('m')); cv_text(&ov2, "PAUSE", 160, 105, PC('m'), 1, 2, 1); cv_flush(&ov2); }
  if (!S.paused && ov2_id) ov_close(&ov2, &ov2_id);
}

/* ---- sprites ---- */
static inline void dot(s32 x, s32 y, u8 l, u8 shape) {
  u8 pc = spc[l]; spr_put8(((u16)(pc >> 4) << 13) | (VT_MISC + shape * 15 + (pc & 15) - 1), PX(x), PX(y));
}
/* the particles' sprites: fx_at (play_screen) and draw_fx_s in spr68k.s */
static u16 fx_attr(u8 l, u8 shape) { u8 pc = spc[l]; return ((u16)(pc >> 4) << 13) | (VT_MISC + shape * 15 + (pc & 15) - 1); }
static void draw_fx(void) { extern u8 fx_hi; extern void draw_fx_s(Fx *f, Fx *end); draw_fx_s(S.fx, S.fx + fx_hi); }
static void draw_pops(void) {
  u8 i;
  for (i = 0; i < MAX_POPS; i++) { Pop *p = &S.pops[i]; if (p->t > 0) spr_text(p->s, PX(p->x), PX(p->y) - 8, p->col, 1); }
  if (S.chainT > 0 && S.chain >= 2) { char t[4] = "x"; game_num(S.chain, t + 1, 1); spr_text(t, PX(S.P.x), PX(S.P.y) - 30, S.chain >= 5 ? 1 : 0, 1); }
}
static void draw_player(s16 wx) {
  Player *P = &S.P; s16 x = PX(P->x) + wx, y = PX(P->y); u16 f = F_PY_STAND; u8 fl = P->face < 0 ? SF_H : 0;
  if (S.inv && (S.frame & 2)) return;
  if (S.mode == M_DYING) { spr_rot(F_PY_OUCH, x - 8, y - 16, S.t > 40 ? (s32)S.t * 64 : 0, 0); return; }
  /* the meter and the fan on her back first: they sit in front of her (earlier in the table) */
  if (S.pow > 0) {
    u16 k = udiv16((u32)S.pow << 8, powT());
    if (k > 51 || ((S.frame >> 2) & 1)) {
      static u32 mt[16]; u8 c = k > 128 ? 'x' : k > 51 ? 'm' : 'p', pc = spc[LIDX[c]], pal = pc >> 4, ci = pc & 15, bi, r; s16 wfill = (s16)((12 * k + 255) >> 8);
      bi = 1; { u8 p2 = spc[LIDX['2']]; if ((p2 >> 4) == pal) bi = p2 & 15; }
      { u16 key = ((u16)wfill << 8) | (ci << 4) | bi;   /* rebuilt only when it changes (~25 lines of the 68000) */
        if (key != mkey) { mkey = key;
          for (r = 0; r < 8; r++) { u8 xx; u32 a = 0, b = 0; for (xx = 0; xx < 16; xx++) { u8 v = 0; if (r < 4 && xx < 14) { v = 1; if (r >= 1 && r <= 2 && xx >= 1 && xx <= 12) v = xx - 1 < wfill ? ci : bi; } if (xx < 8) a |= (u32)v << ((7 - xx) * 4); else b |= (u32)v << ((15 - xx) * 4); } mt[r] = a; mt[8 + r] = b; }
          vdp_dma_vram(VT_METER * 32, mt, 32); } }
      { s16 hx = x - 7 + spr_dx + 128, hy = y - 21 + spr_dy + 128;   /* spr_tile's 2×1 cells, inline (a six-argument call is ~1000 cycles) */
        if (nspr < 80 && hx > 128 - 16 && hx < 448 && hy > 128 - 8 && hy < 352) { u16 *e = sat + ((u16)nspr << 2); e[0] = hy; e[1] = 0x0400 | (nspr + 1); e[2] = ((u16)pal << 13) | VT_METER; e[3] = hx; nspr++; } }
    }
    if (S.fanT == 0 && P->st != ST_LAD && P->st != ST_POLE && (S.pow > 120 || ((S.frame >> 2) & 1))) spr_frame(F_FAN_ICO, x - (P->face > 0 ? 11 : -3), y - 15, 0);
  }
  if (S.mode == M_CLEAR) f = ((S.t >> 4) & 1) ? F_PY_CHEER : F_PY_STAND;
  else if (P->st == ST_LAD || P->st == ST_POLE) f = F_PY_CLIMB0 + (udiv16((u16)PX(P->y), 6) & 1);   /* (on a ladder y >= 0) */
  else if (S.fanT > 0) f = F_PY_FAN;
  else if (P->st == ST_AIR) f = P->vy < 0 ? F_PY_JUMP : F_PY_FALL;
  else if (ABS(P->vx) > 51) f = F_PY_RUN0 + ((S.frame >> 3) & 3);
  else if ((umod32_16(S.frame, 200)) > 192) f = F_PY_BLINK;
  spr_frame(f, x - 8, y - 16, fl);
}
static u16 kick_base(u16 f) {
  if (f == F_WISP0 || f == F_WISP1 || f == F_WISP_S0 || f == F_WISP_S1) return F_WISP0;
  if (f == F_TANUKI_S0 || f == F_TANUKI_S1 || f == F_TANUKI0 || f == F_TANUKI1) return F_TANUKI_S0;
  if (f == F_CROW0 || f == F_CROW1) return F_CROW0;
  if (f == F_KASA0 || f == F_KASA1) return F_KASA0;
  if (f == F_TANUKI_BALL) return F_TANUKI_BALL;
  return F_DARUMA0;
}
static void draw_enemy(Actor *e, s16 wx) {
  s16 x = PX(e->x) - 8 + wx, y = PX(e->y) - 16; u16 f = 0; u8 fl = e->dir < 0 ? SF_H : 0, side = e->st == ES_WALK || e->st == ES_FALL;
  if (e->st == ES_WAIT) return;
  if (e->type == EN_ONI) {
    s16 ox = PX(e->x) - 12 + wx, oy = PX(e->y) - 32;
    f = side ? F_ONI_S0 + ((e->t >> 4) & 1) : e->st == ES_CLIMB ? F_ONI_B0 + ((e->t >> 4) & 1) : F_ONI0;
    if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1) { if (S.frame & 1) spr_frame(f, ox, oy, 0); } return; }
    if (e->st == ES_STUN) { spr_frame(F_STARS, ox + 4, oy - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, ox, oy, 0); return; }
    spr_frame(f, ox, oy, e->dir < 0 ? SF_H : 0); return;
  }
  if (e->st == ES_CLIMB && (e->type == EN_WISP || e->type == EN_TANUKI)) {
    s16 dy = e->type == EN_WISP ? ((ISIN((u8)(e->t * 1157 >> 8)) * 3 + 16384) >> 15) - 1 : 0;
    spr_frame((e->type == EN_WISP ? F_WISP_B0 : F_TANUKI_B0) + ((e->t >> 3) & 1), x, y + dy, 0); return;
  }
  if (e->type == EN_WISP) { f = (side ? F_WISP_S0 : F_WISP0) + ((e->t >> 4) & 1); y += ((ISIN((u8)(e->t * 1157 >> 8)) * 3 + 16384) >> 15) - 1; }
  else if (e->type == EN_TANUKI) { f = e->st == ES_ROLL || (e->st == ES_FALL && e->roll > 0) ? F_TANUKI_BALL : e->st == ES_CROUCH ? F_TANUKI1 : F_TANUKI_S0 + ((e->t >> 3) & 1); if (e->st == ES_CROUCH) y++; }
  else if (e->type == EN_CROW) f = F_CROW0 + ((e->t >> 3) & 1);
  else if (e->type == EN_KASA) f = e->st == ES_HOP || e->st == ES_FALL ? F_KASA1 : F_KASA0;
  if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1 ? (umod32_16(S.frame, 3) == 0) : 1) spr_frame(f, x, y, fl); return; }
  if (e->st == ES_KICKED) { spr_rot(kick_base(f), x, y, (s32)e->t * 102, fl); return; }
  if (e->st == ES_STUN) { spr_frame(F_STARS, x + 4, y - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, x, y, ((e->t >> 3) & 1) ? SF_H : 0); return; }
  if (e->type == EN_TANUKI && e->st == ES_ROLL) { spr_rot(F_TANUKI_BALL, x, y, e->dir < 0 ? -((s32)e->t * 90) : (s32)e->t * 90, 0); return; }
  spr_frame(f, x, y, fl);
}
static void draw_daruma(Actor *d, s16 wx) {
  s16 x = PX(d->x) - 8 + wx, y = PX(d->y) - 16; s32 q; u8 k;
  if (d->hot && (S.frame & 2)) spr_frame(F_HOTBOX, x, y, 0);
  if (d->st == ES_LAD) { spr_frame(F_DARUMA_BACK, x, y, 0); return; }
  if (d->st == ES_WOB) { s32 kk = 256 - d->wt * 256 / WOB_T; s32 sway = ((s32)ISIN((u8)(d->wt * 4700 >> 8)) * 115 >> 14) * kk >> 8; sway = sway * kk >> 8; spr_rot(F_DARUMA0, x, y, sway, 0); return; }
  q = d->rot >> 8; k = (u8)(((q % 4) + 4) % 4);
  { static const u16 FR[4] = { F_DARUMA0, F_DARUMA_SIDE, F_DARUMA_BACK, F_DARUMA_SIDE };
    if (d->st == ES_KICKED) spr_rot(FR[k], x, y, (s32)d->t * 77, k == 3); else spr_frame(FR[k], x, y, k == 3 ? SF_H : 0); }
}
static void draw_tengu(void) {
  s16 x = L.perch.x, y = L.perch.y - 24; u16 f = F_TG_IDLE0 + ((S.frame >> 4) & 1); u8 fl;
  if (S.tg_st == 4) return;
  if (S.tg_st == 1) f = S.tg_t < 24 ? F_TG_THROW : F_TG_IDLE0;
  if (S.tg_st == 2) { f = F_TG_ANGRY; x += (S.frame & 2) ? 1 : -1; }
  if (S.tg_st == 3) { f = F_TG_FLY0 + ((S.frame >> 2) & 1); y -= (s16)((s32)S.tg_t * S.tg_t * 3 / 100); x += (s16)(S.tg_t * 6 / 10); }
  fl = (S.P.x < FX(x + 12) && S.tg_st != 3) ? SF_H : 0;
  spr_frame(f, x, y, fl);
}
static void draw_wind(Wind *w, s16 wx) {
  u16 f = F_WIND0_0 + w->seed * 30 + w->t; s16 x = w->x + wx;
  if (x < -80 || x > 400 || !spr_stream(f)) return;   /* the copies a screen away only when they reach the screen */
  if (w->dir > 0) spr_frame(f, w->x + wx, w->y, 0);
  else spr_frame(f, w->x + wx - WIND_W - 2 * WIND_X0, w->y, SF_H);
}
static void draw_mallet(const Mallet *m) {
  u8 c = mallet_cycle(m), down = c >= 70 && c < 84; s16 h, hy;
  if (c < 40) h = 4 + udiv16((u16)c * 55, 100); else if (c < 70) h = 26; else if (c < 74) h = 26 - (c - 70) * 13 / 2; else if (c < 84) h = 0; else h = udiv16((u16)(c - 84) * 35, 100);
  hy = m->y - 22 - h;
  if (c >= 70 && c < 76) { u8 i; for (i = 0; i < 4; i++) dot(FX(m->x + 2 + i * 7), FX(m->y - 15 - (c - 70)), LIDX['7'], 0); }
  spr_frame(F_KINEFULL, m->x, hy, 0);
  spr_frame(down ? F_USU_MOCHI_FLAT : F_USU_MOCHI, m->x + 3, m->y - 16 + (down ? 1 : 0), 0);
  spr_frame(F_USU, m->x, m->y - 13, 0);
}
static void draw_actors(void) {
  /* three passes (on screen, then the copies a screen to either side) in the same order as ever; which actors stand
     near an edge is worked out once in the first pass (testing every actor in every pass cost ~2 lines a frame) */
  static const s16 wxs[3] = { 0, -320, 320 }; u8 k, i, el[MAX_EN], er[MAX_EN], dl[MAX_DAR], dr[MAX_DAR], nl = 0, nr = 0, ndl = 0, ndr = 0, pside;
  { s16 px = PX(S.P.x); pside = px > 320 - 64 ? 1 : px < 64 ? 2 : 0; }
  spr_stream_begin();
  for (k = 0; k < 3; k++) {
    s16 wx = wxs[k];
    if (k == 0 || pside == k) draw_player(wx);
    for (i = 0; i < MAX_WINDS; i++) if (S.winds[i].t >= 0 && S.winds[i].t < 30) draw_wind(&S.winds[i], wx);
    if (k == 0) {
      for (i = 0; i < MAX_DAR; i++) { Actor *d = &S.dar[i]; s16 px; if (!d->used) continue; px = PX(d->x); draw_daruma(d, 0); if (px > 320 - 64) dl[ndl++] = i; else if (px < 64) dr[ndr++] = i; }
      for (i = 0; i < S.nen; i++) { Actor *e = &S.en[i]; s16 px; if (e->st == ES_WAIT) continue; px = PX(e->x); draw_enemy(e, 0); if (px > 320 - 64) el[nl++] = i; else if (px < 64) er[nr++] = i; }
    } else if (k == 1) { for (i = 0; i < ndl; i++) draw_daruma(&S.dar[dl[i]], wx); for (i = 0; i < nl; i++) draw_enemy(&S.en[el[i]], wx); }
    else { for (i = 0; i < ndr; i++) draw_daruma(&S.dar[dr[i]], wx); for (i = 0; i < nr; i++) draw_enemy(&S.en[er[i]], wx); }
  }
  spr_stream_end();
}
static void draw_bonus_sprites(void) {
  Player *P = &S.P; u8 i;
  draw_pops(); draw_fx();
  if (!(S.mode == M_BEND && S.b_res == 2 && S.t > 30)) {
    u16 f = P->st == ST_SINK ? (S.b_sink < 5 ? F_PY_FALL : F_PY_STAND) : P->vy < -256 ? F_PY_JUMP : P->vy > 256 ? F_PY_FALL : F_PY_CHEER;
    if (S.mode == M_BEND && S.b_res == 1) f = ((S.t >> 4) & 1) ? F_PY_CHEER : F_PY_STAND;
    if (S.mode == M_BEND && S.b_res == 2) f = F_PY_OUCH;
    if (!(S.mode == M_BEND && S.b_res == 2 && PX(P->y) - 16 > 203 - 8)) spr_frame(f, PX(P->x) - 8, PX(P->y) - 16, P->face < 0 ? SF_H : 0);
  }
  for (i = 0; i < N_BONUS_DANGO; i++) if (!S.b_got[i]) { u8 bob = ISIN((u8)((S.frame + i * 9) * 745 >> 8)) > 9830 ? 1 : 0; spr_frame(F_DANGO_P, BONUS_DANGO[i][0] - 4, BONUS_DANGO[i][1] - 16 + bob, 0); }
  for (i = 0; i < 3; i++) {
    s32 d = S.pad_d[i]; s16 di = (s16)((d + (d >= 0 ? 128 : -128)) / 256); u16 f;
    if (di < -4) di = -4; if (di > 8) di = 8;
    f = F_PAD8_0 + i * 13 + (di + 4);
    spr_slot_frame(i, f, (BONUS_PADS[i][0] + BONUS_PADS[i][1]) / 2, BONUS_TOP, 0);
  }
}
static void set_scroll(void) {
  if (S.shake) { shx = (s16)(rnd16() % 5) - 2; shy = (s16)(rnd16() % 5) - 2; } else shx = shy = 0;
  spr_dx = shx; spr_dy = shy;
}
void game_vblank(void) {
  {
    vdp_reg(15, 2);
    extern s16 st_shx, st_shy;
    s16 ax = shx, ay = shy, bx = shx, by = shy;
    if (screen_kind == SK_STORY) { ax = ay = 0; bx = st_shx; by = st_shy; }   /* the story shakes its scene, not its text */
    else if (screen_kind != SK_PLAY) ax = ay = bx = by = 0;
    if (screen_kind == SK_PLAY) { u8 i; bx += par_bx; by -= par_oy8 >> 3; for (i = 0; i < par_nq; i++) par_write(par_q[i][0], par_q[i][1]); par_nq = 0; vdp_reg(15, 2); }
    vdp_vram_addr(VR_HSCROLL); VDP_DATA = ax; VDP_DATA = bx;
    vdp_vsram_addr(0); VDP_DATA = -ay; VDP_DATA = -by;
    { extern u8 st_disp_on; if (st_disp_on) { st_disp_on = 0; vdp_display(1); } }
  }
}
/* (u8)(x * 34 / 10) without gcc's 32-bit library divide (~2 lines a frame for the two fans on the later stages): it repeats
   every 1280 (34 × 1280 / 10 = 17 × 256), so x mod 1280 (from x / 1280 = (x >> 8) / 5, one divu) and then 16-bit math */
static inline u8 ph34(u32 x) {
  if (x >= 0x4FFFF00UL) return (u8)(x * 34 / 10);
  { u16 y = (u16)(x - mulu16(udiv16(x >> 8, 5), 1280)); return (u8)udiv16(mulu16(y, 34), 10); }
}
/* The dango bob a pixel while ISIN of their phase is high: dango i's phase is (frame + 9 i) * 745 (its low 16 bits are all
   the >> 8 and (u8) keep), so it moves 745 a frame and crosses each edge of the high part ([blo, blo + bn) in the top
   byte) on exactly one frame: dango i crosses edge E on the frame its offset i * 6705 is in [E - frame * 745, + 745).
   That window slides down by 745 a frame, so with the offsets sorted the dango to redraw are the ones just before
   where the window started the frame before (pk[]). Looking at every dango instead (a third of them a frame) cost
   ~5 lines of the 68000 on 5-1, and a bob could land two frames late. */
#define KV(i) ((u16)mulu16((i), 6705))   /* dango i's phase offset (9 i * 745, low 16 bits) */
static void dango_bobs(void) {
  static u8 blo = 0xFF, bn, ser = 0xFF, nk, ki[MAX_DANGO], pk[2];   /* (the RAM is tight: the offsets are i * 6705 again where read) */
  extern u8 lv_serial; u16 ph = (u16)S.frame * 745; u8 i, e;
  if (blo == 0xFF) { u16 a; blo = 0; bn = 0; for (a = 0; a < 256; a++) if (ISIN(a) > 9830) { if (!bn) blo = a; bn++; } }
  if (ser != lv_serial || nk != L.ndango) {   /* the offsets, sorted (insertion: 48 at most, once a level) */
    ser = lv_serial; nk = L.ndango; dk_full = 1;
    for (i = 0; i < nk; i++) { u16 v = KV(i); u8 j = i; while (j && KV(ki[j - 1]) > v) { ki[j] = ki[j - 1]; j--; } ki[j] = i; }
  }
  if (!nk) return;
  if (dk_full || S.frame != dk_last + 1) {   /* a new level, or frames not drawn: every dango, and where the windows start */
    dk_full = 0;
    for (i = 0; i < nk; i++) {
      u8 bob = (u8)((u8)((u16)(ph + KV(i)) >> 8) - blo) < bn, want = S.got[i] ? 2 : bob;
      if (dango_bob[i] != want) { dango_bob[i] = want; dango_cells(i, !S.got[i], bob); }
    }
    for (e = 0; e < 2; e++) {
      u16 lo = (u16)(((u16)(u8)(e ? blo + bn : blo) << 8) - ph); u8 a = 0;
      while (a < nk && KV(ki[a]) < lo) a++;
      pk[e] = a < nk ? a : 0;
    }
  } else for (e = 0; e < 2; e++) {
    u16 lo = (u16)(((u16)(u8)(e ? blo + bn : blo) << 8) - ph); u8 a = pk[e], n;
    for (n = 0; n < nk; n++) {
      u8 j = a ? a - 1 : nk - 1, d = ki[j], bob; u16 v = KV(d);
      if ((u16)(v - lo) >= 745) break;
      a = j; if (dango_bob[d] == 2) continue;
      bob = (u8)((u8)((u16)(ph + v) >> 8) - blo) < bn;
      if (dango_bob[d] != bob) { dango_bob[d] = bob; dango_cells(d, 1, bob); }
    }
    pk[e] = a;
  }
  dk_last = S.frame;
}
/* ---- the background's life (こあ 2026-12-12「背景を結構アニメさせたり」; the browser's drawAmbient, which draws it
   half-transparent between the scenery and the tiles). Here: the lights in the scenery flicker through two palette
   slots of their own (tools/gfx.js FLK), and the small things are one-pixel sprites put last (the first to go when a
   line is full): stars brightening into a cross, fireflies, falling leaves and petals, dust and embers rising, glints
   on the waves, crows, a shooting star. Stars, glints, crows and the shooting star sit on the scenery and drift with
   it; the motes are nearer (twice the drift). Everything comes from the frame count and ROM tables (gfx.js), no RAM. */
static inline u16 amb_at(char ch, u8 shape) { u8 pc = spc[LIDX[(u8)ch]]; return ((u16)(pc >> 4) << 13) | (VT_MISC + shape * 15 + (pc & 15) - 1); }
static inline u16 amb_pal(char ch) { return (u16)(spc[LIDX[(u8)ch]] >> 4) << 13; }
static inline s16 amb_wrap(s16 x) { if (x < 0) x += 320; else if (x >= 320) x -= 320; return x; }   /* x within one width of the screen */
/* Room for the small things? They are decoration: on a frame whose work is already near the next V-blank (line AMB_LAST of
   224, or past the blank) they are left out, so they never make a frame late (60 fps first; they come back next frame). */
#define AMB_LAST 180
static u8 amb_room(void) { extern u16 frame_vf; u8 v = VDP_HV >> 8; return vframe == frame_vf && (v >= 0xE0 || v < AMB_LAST); }
static void draw_ambient(u8 th) {
  u16 f = (u16)S.frame; s16 oy = par_oy8 >> 3, x, y; u8 i;
  if (!amb_room()) return;
  /* the lights: 0.6 + 0.25 sin(f/7 + 2.1k) + 0.15 sin(f/2.9 + 5.3k), in four steps (every other frame) */
  if (nflk_lv && !(f & 1)) for (i = 0; i < nflk_lv; i++) {
    const u16 *q = flk_lv + i * 5;
    s16 v = (s16)((muls16(ISIN((u8)((u16)mulu16(f, 93) >> 4) + i * 86), 25) + muls16(ISIN((u8)((u16)mulu16(f, 225) >> 4) + i * 216), 15)) >> 12);   /* ±160 */
    u8 k = v < -80 ? 0 : v < 0 ? 1 : v < 80 ? 2 : 3;
    if (pal_buf[q[0]] != q[1 + k]) pal_set((u8)q[0], q[1 + k]);
  }
  /* stars: a dot, brightening into a cross for a moment */
  { const AmbStar *a = AMB_STAR + AMB_STAR_I[th], *e = AMB_STAR + AMB_STAR_I[th + 1];
    if (a < e) { u16 dot = amb_at('6', 0), cross = amb_pal('6') | VT_AMB_STAR;
      for (; a < e; a++) {
        u16 ph = (f + a->off) & (a->lng ? 511 : 255);
        if (ph > 30) continue;
        x = amb_wrap((s16)a->x - par_bw); y = (s16)a->y - oy;
        if (ph > 10 && ph < 20) spr_put8(cross, x - 1, y - 1); else spr_put8(dot, x, y);
      } } }
  /* motes: each theme's path (y and sway against t8, 0..255 over the span) is a ROM table (tools/gfx.js) */
  if (th < 4) { const AmbMote *m = AMB_MOTE + AMB_MOTE_I[th], *e = AMB_MOTE + AMB_MOTE_I[th + 1];
    const u8 *py = AMB_MY + ((u16)th << 8); const s8 *psw = AMB_MSW + ((u16)th << 8);
    static const char COL[4][3] = { "ih", "st", "FE", "oqn" };
    u16 at[4]; u8 k = 0, c = 0, nc = th == TH_CASTLE ? 3 : 2, leaf = th < 2;
    if (leaf) { at[0] = amb_at(COL[th][0], 1); at[1] = amb_at(COL[th][1], 1); at[2] = amb_at(COL[th][0], 2); at[3] = amb_at(COL[th][1], 2); }
    else { at[0] = amb_at(COL[th][0], 0); at[1] = amb_at(COL[th][1], 0); at[2] = amb_at(COL[th][nc - 1], 0); }
    for (; m < e; m++, k++) {
      u8 t8 = (u8)((u16)(mulu16(f, m->sp) >> 6) + m->ph), a;
      if ((u8)(t8 - 10) > 235) continue;   /* fading in and out at the ends */
      x = amb_wrap((s16)m->x0 + psw[(u8)(t8 + m->sph)] - par_mw); y = py[t8] - oy;
      if (leaf) a = (k & 1) | ((u8)((f + (k << 4) + k) >> 3) & 2);   /* a leaf or petal turning over */
      else { a = c; if (++c == nc) c = 0; }
      spr_put8(at[a], x, y);
    } }
  if (th == TH_BAMBOO) {   /* fireflies wandering low among the stalks, glowing on and off */
    static const s16 X0[5] = { 34, 98, 166, 226, 292 }, Y0F[5] = { 168, 182, 160, 192, 174 };
    static const u16 K1[5] = { 116, 101, 89, 80, 72 }, K2[5] = { 222, 192, 168, 150, 135 }, K3[5] = { 261, 212, 179, 155, 137 };   /* 65536 / (2π · (90 + 13i), (47 + 7i), (40 + 9i)) */
    u16 dim = amb_at('h', 0), lit = amb_at('l', 0); s16 drift = (s16)(mulu16(f, 10) >> 8) - par_mw;
    for (i = 0; i < 5; i++) {
      s16 on = ISIN((u8)((mulu16(f, K3[i]) >> 8) + i * 70));
      if (on < 4900) continue;
      x = X0[i] + (ISIN((u8)((mulu16(f, K1[i]) >> 8) + i * 41)) >> 9) + drift;   /* ±32 */
      while (x < 0) x += 320; while (x >= 320) x -= 320;
      y = Y0F[i] + (ISIN((u8)((mulu16(f, K2[i]) >> 8) + i * 82)) >> 11) - oy;   /* ±8 */
      spr_put8(on > 11000 ? lit : dim, x, y);
    }
  } else if (th == TH_SHRINE) {   /* moonlight glinting on the waves */
    static const s16 GX[5] = { 20, 84, 150, 214, 270 }; static const u8 GR[5] = { 3, 7, 1, 5, 8 };
    u16 gl = amb_at('4', 1); s16 drift = (s16)(mulu16(f, 38) >> 8) - par_bw;
    for (i = 0; i < 5; i++) {
      s16 a = ISIN((u8)((mulu16(f, 13) >> 4) + i * 94));   /* sin(f/50 + 2.3 i) */
      if (a < 6000) continue;
      x = GX[i] + drift; while (x < 0) x += 320; while (x >= 320) x -= 320;
      spr_put8(gl, x, 152 + GR[i] * 8 - oy);
    }
  } else if (th == TH_CASTLE) {   /* crows crossing the sky, slowly */
    u16 pal = amb_pal('1');
    for (i = 0; i < 2; i++) {
      u16 w = umod32_16((u16)(mulu16(f, i ? 64 : 46) >> 8) + i * 170, 360);
      x = amb_wrap((s16)w - 20 - par_bw); y = 34 + i * 22 + (ISIN((u8)((mulu16(f, 68) >> 8) + i * 41)) >> 12) - oy;
      spr_put8(pal | (VT_AMB_CROW + (((f >> 3) + i) & 1)), x - 2, y - 1);
    }
  } else if (th == TH_MOON) {   /* a shooting star every 12 seconds, faint and short */
    u16 sp = umod32_16(S.frame, 720);
    if (sp < 26) { u16 h = (u16)((S.frame - sp) * 0x9E37 >> 7);
      x = amb_wrap(120 + (s16)umod32_16(h, 160) - (s16)(sp * 3) - par_bw); y = 10 + (s16)umod32_16(h >> 8, 40) + (s16)((sp * 3) >> 1) - oy;
      spr_frame(F_AMB_SSTAR, x - 15, y, 0); }
  }
}
void draw_play(void) {
  u8 i;
  if (screen_kind != SK_PLAY) return;
  set_scroll();
  if (!S.paused) par_step();
  if (S.paused) shx = shy = spr_dx = spr_dy = 0;
  spr_begin();
  hud_sprites(); 
  if (S.bon) { draw_bonus_sprites(); draw_hud(); draw_overlays(); TM(15, draw_ambient(TH_NIGHT)); spr_end(); return; }
  update_dyn(); 
  /* dango on plane A */
  TM(9, dango_bobs());
  TM(13, draw_pops());
  TM(14, draw_fx());
  if (S.onibi_on && !(S.ob_stun > 0 && (S.frame & 1))) spr_frame(F_ONIBI0 + ((S.frame >> 3) & 1), PX(S.ob_x) - 8, PX(S.ob_y) - 8, 0);
  TM(12, draw_actors());
  TM(10, for (i = 0; i < L.ncloud; i++) spr_frame(F_CLOUD_BAMBOO + DEF->theme, PX(L.cloud[i].x), PX(L.cloud[i].y), 0));
  TM(11, {   /* (VBTEST builds time the pieces: tools/perf.py) */
  if (S.moon_on) { u16 k = S.moon_t; s16 dy = k < 30 ? -30 + k : (s16)((ISIN((u8)(k < 15000 ? udiv16(mulu16(k, 41), 10) : (u32)k * 41 / 10)) * 2 + 8192) >> 14);
    spr_frame(F_MOON, S.moon_x, S.moon_y + dy, 0); if (ISIN((u8)udiv16(mulu16(k - (u16)mulu16(udiv16(k, 640), 640), 68), 10)) > -8000 && (S.frame & 1)) spr_frame(F_GLOW, S.moon_x, S.moon_y, 0); }
  if (!S.tut || DEF->goal == GOAL_MOON) draw_tengu();
  /* the fans bob by ISIN(ph34(frame + 40 i)): stepped a frame at a time (y = x mod 1280, v = y * 34 / 10, r its remainder)
     rather than two divides a fan a frame */
  { static u32 flast = 0xFFFFFFFFUL; static u16 fy[MAX_FANS]; static u8 fv[MAX_FANS], fr[MAX_FANS];
    u8 step = S.frame == flast + 1; flast = S.frame;
    for (i = 0; i < L.nfan; i++) {
      if (!step) { u32 x = S.frame + i * 40; fv[i] = ph34(x); fy[i] = (u16)umod32_16(x, 1280); fr[i] = (u8)(mulu16(fy[i], 34) - mulu16(udiv16(mulu16(fy[i], 34), 10), 10)); }
      else if (++fy[i] == 1280) { fy[i] = 0; fv[i] = 0; fr[i] = 0; }   /* 1280 * 34 / 10 = 17 * 256 */
      else { fv[i] += 3; fr[i] += 4; if (fr[i] >= 10) { fr[i] -= 10; fv[i]++; } }
    }
    for (i = 0; i < L.nfan; i++) { s16 b; if (S.fanGot[i]) continue; b = (s16)((ISIN(fv[i]) * 2 + 8192) >> 14); spr_frame(F_FAN, L.fan[i].x - 8, L.fan[i].y - 18 + b, 0); if (S.frame & 1) spr_frame(F_GLOW, L.fan[i].x - 8, L.fan[i].y - 20 + b, 0); } }
  if (S.item_on && (S.item_t > 120 || ((S.item_t >> 3) & 1))) spr_frame(F_KAKI + S.item_kind, S.item_x - 8, S.item_y - 16, 0);
  });
  TM(12, for (i = 0; i < L.nmallet; i++) draw_mallet(&L.mallet[i]);
  for (i = 0; i < L.nspring; i++) { Spring *s = &L.spring[i]; spr_frame(s->hit ? F_SPRING1 : F_SPRING0, s->x, s->y, 0); if (s->hit) s->hit--; });
  draw_hud(); 
  draw_overlays(); 
  TM(15, draw_ambient(DEF->theme));
  spr_end(); 
}
