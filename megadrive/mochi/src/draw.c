/* PETTANTAN! (Mega Drive) — the play screen: backdrop on plane B, dango and moving tiles on plane A, actors as sprites,
   the HUD on the window plane, banners on plane A canvases. A port of game.js draw(). */
#include "game.h"
#include "leaves.h"
#include "gfx.h"
#include "texts.h"
#include "between.h"

u8 screen_kind;
static u8 cur_lv = 0xFF;
static u8 dim_lv, sh_want, go_scene;   /* how far the background palettes are faded, and the shadow mode (bg_dim) */
#ifdef BTPROF
#ifndef BP_MODE_X
#define BP_MODE_X 0xFF
#endif
extern u32 big_ram[];
void bp_mark(u8 k) {
  { extern u16 mq_count(void); if (k == 1) BPV[37] = mq_count(); else if (k == 3) BPV[38] = mq_count(); else if (k == 7) BPV[39] = mq_count(); }
  u16 hv = VDP_HV >> 8; u32 v = (u32)vframe * 262 + (hv >= 0xE0 ? hv - 0xE0 : hv + 38); bp_m[k] = v;
  if (k == 0) { bp_t = S.t; bp_mode = S.mode; BPV[14] = (u16)(v - *(u32 *)(BPV + 16)); *(u32 *)(BPV + 16) = v; }
  if (k == 7 && ((bp_mode >= 13 && bp_mode <= 15) || bp_mode == 9 || bp_mode == BP_MODE_X) && (u16)(bp_t - BPV[12]) < 120) { u8 j; u16 *L = (u16 *)(big_ram + 9048) + (bp_t - BPV[12]) * 8; for (j = 1; j < 8; j++) { L[j - 1] = bp_m[j] > bp_m[0] ? (u16)(bp_m[j] - bp_m[0]) : 0; bp_m[j] = 0; } L[7] = BPV[14]; }
}
#define BPM(k) bp_mark(k)
#else
#define BPM(k)
#endif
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
/* the screens between stages keep their state in big_ram (the bss has no room left: the stack runs down to just above
   it), clear of the play's canvases (ov_ram), the scenery's cache (from 7600) and CLEAR's (8100..8588); the screens
   outside the play use all of big_ram (screens.c fc), so play_screen clears it */
typedef struct {
  u16 dim_to;                           /* the colour the background fades toward */
  s8 go_shy;                            /* the crush's and the slam's shake (planes A and B, game_vblank) */
  u8 go_ra, go_rb;                      /* the play going (go_depart): plane A rows / plane B rows done (P2/P3 cells, then all) */
  u8 go_ri, go_pd, go_ls, go_fm, go_ok; /* GAME OVER: its bank's runs up; PAST DUE in the canvas; line scroll (1: to set up); the front bank's columns written; the play cleared */
  u8 go_col[64];                        /* plane B column -> scenery column (go_depart) */
  u8 cl_txt, co_dig, co_tab[2], co_inc; /* CLEAR's text, CONTINUE's digit, tablets and incense as drawn */
  char led_d[5]; u8 led_c;              /* CLEAR's ledger: the bonus's digits as drawn, and their colour */
  u8 en_ph, en_st, en_ks;               /* THE END: the stars' step, the pounding's state and the King's on screen */
  struct { u8 x, y, w, h, on; } cov;    /* a planned screen's rectangle (draw_clear ...) */
  u8 unc;                               /* the rectangle given back a few rows a frame (bt_uncover_step) */
} BtVars;
#define BV (*(BtVars *)(big_ram + 8600))
#define dim_to BV.dim_to
#define go_shy BV.go_shy
#define cl_txt BV.cl_txt
#define co_dig BV.co_dig
#define co_tab BV.co_tab
#define co_inc BV.co_inc
#define bt_cov BV.cov
static inline u8 bt_covered(u8 x, u8 y) { return bt_cov.on && (u8)(x - bt_cov.x) < bt_cov.w && (u8)(y - bt_cov.y) < bt_cov.h; }
static u8 covered(Canvas *c, u8 x, u8 y) {
  if (!c->shown || x < c->cx || y < c->cy || x >= c->cx + c->cw || y >= c->cy + c->ch) return 0;
  return c->tpal[(u16)mulu16((u8)(y - c->cy), c->cw) + (x - c->cx)] != 0xFF;   /* mulu.w, not a library multiply */
}
static void pa_set(u8 x, u8 y, u16 v) {
  if (x >= 40 || y >= 28 || planeA_shadow[y * 40 + x] == v) return;
  planeA_shadow[y * 40 + x] = v;
  if (covered(&ov, x, y) || covered(&ov2, x, y) || bt_covered(x, y)) return;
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
    if ((ov.shown && covered(&ov, c, r + j)) || (ov2.shown && covered(&ov2, c, r + j)) || bt_covered(c, r + j)) continue;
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
        if (ov.shown || ov2.shown || bt_cov.on) { for (j = 0; j < n; j++) if (!covered(&ov, x + j, y) && !covered(&ov2, x + j, y) && !bt_covered(x + j, y)) map_queue1(VR_PLANEA + ((u16)y * PLANE_W + x + j) * 2, buf[j]); }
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
  par_acc += d >> 5;   /* 1/32 of the run: just a touch (こあ 2026-12-12: 1/8 felt off) */
#endif
  o = par_acc >> 8; oc = (s16)(o >> 3);
  while (par_wlo > oc) { par_wlo--; par_col(par_wlo); if (par_whi - par_wlo > 63) par_whi--; }
  while (par_whi < oc + 40) { par_whi++; par_col(par_whi); if (par_whi - par_wlo > 63) par_wlo++; }
  par_bx = (s16)-o;
  { s16 dd = (s16)o - par_olast; par_olast = (s16)o;
    par_bw += dd; while (par_bw >= 320) par_bw -= 320; while (par_bw < 0) par_bw += 320;
    par_mw += dd * 2; while (par_mw >= 320) par_mw -= 320; while (par_mw < 0) par_mw += 320; }
  /* up and down: ±2 px over the screen's height, eased a pixel every eighth frame (in 1/8 px) */
  ty = (s16)(((s16)(S.P.y >> 8) - 112) * 9 >> 6);   /* -15..15 eighths */
  if (par_oy8 < ty - 1) par_oy8++; else if (par_oy8 > ty + 1) par_oy8--;
}
static void hud_reset(void);
static u16 mkey = 0xFFFF;   /* what the meter tiles in VRAM show (draw_player) */
/* the scenery that sways (tools/gfx.js SWAY_GFX: the stages and the bonus; こあ2 2026-12-13「これらの演出も移植3作に」):
   the swaying cells have VRAM tiles of their own, rewritten in V-blank from a stream of (tile, picture) pairs, one step
   of it every SwayGfx.step frames, SwayGfx.pace tiles a V-blank (a little over the average), SW_CAP when a step behind.
   Its state is in big_ram (the bss has no room), clear of BtVars and the PROF builds' buffers (8800..). */
typedef struct { const SwayGfx *g; u16 p, end, k, due; u8 tick; u8 room; u16 cmd; } SwVars;
#define SW (*(SwVars *)(big_ram + 8700))
#ifndef SWOFF
#define SWOFF 0
#endif
static void sway_init(u8 lv) {   /* (the display is off) the swaying cells' first picture */
  memset(&SW, 0, sizeof SW);
  if (lv < N_SWAY && SWAY_GFX[lv].k) {
    const SwayGfx *g = &SWAY_GFX[lv]; const u16 *q = g->init; u16 n;
    for (n = g->ninit; n; n--, q += 2) vdp_dma_now(q[0] << 5, g->tiles + ((u32)q[1] << 3), 16);
    SW.g = g; SW.p = g->start[0]; SW.end = g->start[1];
  }
}
static void sway_tick(u8 on) {   /* draw_play: a step falls due every g->step frames while the stage is in play */
  if (!SW.g) return;
  if (!on) { SW.due = 0; return; }
  if (++SW.tick >= SW.g->step) { SW.tick = 0; if (SW.due < 8) SW.due++; }
}
extern void sway_send(const u16 *q, u16 n, u32 base, u16 *cmd);   /* lib68k.s */
/* main.c, as a frame's work ends: whether it left room (the V-interrupt's time comes out of the next frame's: a busy
   stretch, fanning on stage 5, skips the swaying and lets its steps wait, as draw_ambient's amb_room does) */
#define SW_LAST 150
void sway_mark(void) { extern u16 frame_vf; u8 v = VDP_HV >> 8; SW.room = vframe == frame_vf && (v >= 0xE0 || v < SW_LAST); }
static void sway_vblank(void) {   /* game_vblank: the due steps' tiles, up to cap */
  const SwayGfx *g = SW.g; u16 p = SW.p, e = SW.end, k = SW.k, cap = SW.due > 1 ? g->pace * 2 : g->pace;   /* (spread over the step's frames; twice that when behind) */
  u32 base;
  if (!SW.due || !SW.room || SWOFF) return;
  base = (u32)g->tiles >> 1;
  for (;;) {
    if (p == e) { if (++k == g->k) k = 0; p = g->start[k]; e = g->start[k + 1]; if (!--SW.due) break; continue; }
    if (!cap) break;
    { u8 v = VDP_HV >> 8; u16 n = e - p; if (v < 0xE0 || v >= 0xFB) break;   /* only while the blank lasts (a DMA in the display holds the 68000 ~2 lines a tile): the rest next frame */
      if (n > cap) n = cap; if (n > 4) n = 4; sway_send(g->ops + (p << 1), n, base, &SW.cmd); p += n; cap -= n; }
  }
  SW.p = p; SW.end = e; SW.k = k;
}
void play_screen(u8 lv) {
  mkey = 0xFFFF;
  const LevelGfx *G = &LEVEL_GFX[lv]; u8 i, y; static u16 row[40];
  wait_vblank(); vdp_display(0);
  screen_kind = SK_PLAY; cur_lv = lv; dim_lv = 0; sh_want = 0; memset(&BV, 0, sizeof BV);
  pal_buf[0] = 0; for (i = 1; i < 16; i++) pal_buf[i] = G->pal[i];
  for (i = 0; i < 16; i++) pal_buf[16 + i] = G->pal[16 + i];
  for (i = 0; i < 32; i++) pal_buf[32 + i] = PAL_SPR[i];
  pal_buf[0] = 0; pal_dirty = 1;
  vdp_reg(12, 0x81); vdp_reg(18, 0x02); vdp_reg(17, 0);
  { /* the backdrop's tiles, packed in chunks of 256 (tools/gfx.js): each unpacked into big_ram (nothing of the play
       lives there yet) and sent up */
    extern void lz_dec(const u16 *s, u16 *d, u16 n); const u16 *z = G->tiles; u16 k, nch = z[0], left = G->ntiles;
    for (k = 0; k < nch && left; k++) { u16 nt = left > 256 ? 256 : left; lz_dec(z + z[1 + k], (u16 *)big_ram, nt * 16); vdp_dma_now((VT_BG + k * 256) * 32, big_ram, nt * 16); left -= nt; }
  }
  memset(dyn_slot, 0xFF, sizeof dyn_slot);
  for (i = 0; i < G->ndyn; i++) { dyn_slot[G->dynkey[i]] = i; dyn_pal[G->dynkey[i]] = G->dynpal[i]; }
  if (G->ndyn) vdp_dma_now(VT_DYN * 32, G->dyn, G->ndyn * 16);
  vdp_dma_now(VT_DANGO * 32, DANGO_TILES, 5 * 16);
  vdp_dma_now(VT_MISC * 32, MISC_TILES, 45 * 16);
  vdp_dma_now(VT_FONT * 32, FONT_TILES, 128 * 16);
  par_setup(G->map);
  vdp_fill(VR_PLANEA, 0x1000, 0); memcpy(planeA_shadow, G->tmap, sizeof planeA_shadow);
  sway_init(lv);   /* (after the clear: some of its tiles are plane A's unseen rows 29-31) */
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
static u32 h_score = 0xFFFFFFFF, h_hi; static u8 h_tm; static u8 h_mid = 0xFF, h_bonusc = 0xFF, h_fan = 0xFF, h_tut = 0xFF, h_bl = 0xFF; static s16 h_bonus = -1, h_bt = -1, h_bn = -1;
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
      h_bl = 1; h_tm = S.tmode; cv_text(&hud, "1UP", 8, 0, PC('p'), 0, 1, 0); cv_text(&hud, S.tmode ? "TIME" : "BONUS", 312, 0, PC('p'), 2, 1, 0);
      mid_render(1, hi); mid_save(1); hs_set(hs_hc, hs_h);
      mid_render(0, hi); mid_save(0); h_midc = 1; h_mid = 0; h_hi = hi;
    }
    if (mid != h_mid) { h_mid = mid; mid_load(mid, 0); h_mid2 = 1; }
    else if (h_mid2) {   /* the kept HI-SCORE side holds the hi of when it was kept: put in the digits that changed since, in the same frame */
      h_mid2 = 0; mid_load(mid, 1);
      if (mid == 1) { hs_set(hs_h, hs_hc); h_hi = hi; game_num(hi, b, 6); hud_num(b, hs_h, 160, 8, PC('7'), 1, 104, 112); }
    }
    else if (mid == 1 && hi != h_hi) { h_hi = hi; game_num(hi, b, 6); hud_num(b, hs_h, 160, 8, PC('7'), 1, 104, 112); }
    if (h_tm != S.tmode) { h_tm = S.tmode; cv_rect(&hud, 272, 0, 40, 8, PC_BLACK); cv_text(&hud, S.tmode ? "TIME" : "BONUS", 312, 0, PC('p'), 2, 1, 0); }   /* after a TIME OVER */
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
static s16 intro_h;   /* (the bonus stage's banner) */
static const u16 *ja_quote(u8 i) { return TX_QUOTE_JA[i]; }
static const u16 *en_quote(u8 i) { return TX_QUOTE_EN[i]; }
/* the tutorial's line, under the HUD */
static const u16 *tut_line(u8 i, u8 k) {
  return (S.ja ? TX_TUT_JA : TX_TUT_EN)[i * 3 + k];
}
static __attribute__((noinline)) void draw_tutcap(void) {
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
/* ---- the screens between stages (the arcade's design, PR #6152; tools/between.js) ----
   The arcade dims the play behind them with a dither. Here: the VDP's shadow mode (every low-priority plane pixel at half
   brightness, whatever its palette: some scenery cells use the sprite palettes), the overlay canvases and their sprites
   being high priority. It is a switch, so the background palettes P0/P1 first fade to half (lv 8 of 16) and the frame
   the shadow comes on they are back to full; they can fade on under it for a deeper dim. The play's sprites are not drawn
   under the shadow (P3's colours 14 and 15 would act as shadow/highlight there). */
static void bg_dim(u8 lv, u8 sh, u16 to) {   /* lv/16 of the way from the level's colours to colour to */
  const u16 *src; u8 i, k; u16 m[3][8], *d = pal_buf;
  if (cur_lv == 0xFF) return;
  sh_want = sh;
  if (lv == dim_lv && to == dim_to) return;
  dim_lv = lv; dim_to = to; src = LEVEL_GFX[cur_lv].pal;
  /* each component's 8 levels, by table (a multiply in the loop was gcc's 32-bit one: ~160 lines of the 68000) */
  for (k = 0; k < 3; k++) { u8 tv = (u8)((to >> (1 + 4 * k)) & 7), a = 8 + tv * lv, j, sh = 1 + 4 * k; for (j = 0; j < 8; j++, a += 16 - lv) m[k][j] = (u16)(a >> 4) << sh; }   /* (each in place) */
  for (i = 32; i; i--) { u16 c = *src++; *d++ = m[0][(c >> 1) & 7] | m[1][(c >> 5) & 7] | m[2][(c >> 9) & 7]; }   /* (straight into the palette buffer: pal_set's call a colour cost ~1 line) */
  pal_dirty = 1;
}
static const u16 *bt_p;
/* n cells into the canvas's RAM: the tile's 32 bytes copied inline (cv_tile, a call and memcpy a cell, cost ~1000 cycles
   of the 68000: ~100 cells a frame; this ~250) */
static void bt_cells(Canvas *c, const u16 *q, u16 n) {
  u32 *tiles = c->tiles, mr = 0; u8 *dirty = c->dirty, *tpal = c->tpal, cw = c->cw, ly = 0xFF; u16 rs = 0;
  for (; n; n--, q += 2) {
    u8 y = (u8)(q[0] >> 8); u16 t, r = q[1]; u32 *d;
    if (y != ly) { ly = y; rs = (u16)mulu16(y, cw); }   /* (the cells come row by row) */
    t = rs + (u8)q[0]; d = tiles + ((u32)t << 3);
    if (r == 0xFFFF) { if (tpal[t] != 0xFF) { d[0] = d[1] = d[2] = d[3] = d[4] = d[5] = d[6] = d[7] = 0; tpal[t] = 0xFF; mr |= 1UL << y; } continue; }
    { const u32 *s = BT_TILES + ((u32)(r & 0x1FFF) << 3); u8 p = (u8)(r >> 13);
      __asm__ volatile("move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\t"
                       "move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+" : "+a"(s), "+a"(d) : : "memory");
      dirty[t] = 1; if (tpal[t] != p) { tpal[t] = p; mr |= 1UL << y; } }
  }
  c->maprows |= mr; c->anyd = 1;
}
/* the cells of a screen's frames up to t (tools/between.js: t, n, n × (cell y << 8 | x, tile | (palette - 2) << 13)) */
static u8 bt_play(Canvas *c, const u16 **pp, u16 t) {
  u8 any = 0; const u16 *p = *pp;
  while (p[0] != 0xFFFF && p[0] <= t) { u16 n = p[1]; bt_cells(c, p + 2, n); p += 2 + 2 * n; any = 1; }
  *pp = p; return any;
}
/* a planned screen (tools/between.js plan): each frame's tiles were sent ahead into VRAM (VT_TEXT + slot), the frame
   itself is map words (0: the play's own cell, planeA_shadow). Its rectangle is kept from the dango's writes (bt_cov)
   and given back to the play when it closes. */
static const u16 *pl_p;
/* a run's map words: the plan's (+ VT_TEXT), 0 = the play's own cell (planeA_shadow, step bytes apart); ~50 cycles a word
   (gcc's loop cost ~200: a scroll unrolling, ~110 words a frame, took ~40 lines) */
static void pl_copy(u16 *q, const u16 *w, const u16 *sh, u16 k, u16 step) {
  if (!k) return;
  k--;
  __asm__ volatile(
    "1: move.w (%1)+,%%d0\n\t"
    "beq.s 2f\n\t"
    "add.w %5,%%d0\n\t"
    "move.w %%d0,(%0)+\n\t"
    "adda.w %4,%2\n\t"
    "dbra %3,1b\n\t"
    "bra.s 3f\n"
    "2: move.w (%2),(%0)+\n\t"
    "adda.w %4,%2\n\t"
    "dbra %3,1b\n"
    "3:"
    : "+a"(q), "+a"(w), "+a"(sh), "+d"(k) : "d"(step), "i"(VT_TEXT) : "d0", "cc", "memory");
}
static void pl_run(const u16 **pp, s16 t) {
  const u16 *p = *pp;
  while (p[0] != 0x7FFF && (s16)p[0] <= t) {
    u16 n = p[1]; p += 2;
    for (; n; n--, p += 3) vdp_dma_vram((VT_TEXT + p[1]) * 32, BT_UP + ((u32)p[0] << 3), p[2] * 16);
    n = *p++;
    for (; n; n--) {
      u8 x = (u8)p[0], y = (u8)(p[0] >> 8), k = (u8)p[1] & 0x3F; const u16 *w = p + 2; u16 a = VR_PLANEA + ((u16)y * PLANE_W + x) * 2;
      if (p[1] & 0x40) vdp_dma_map(a, w, k, p[1] & 0x80);   /* (the words as they are, by DMA: tools/between.js plan o.cols) */
      else { const u16 *sh = planeA_shadow + (u16)mulu16(y, 40) + x; u16 *q = p[1] & 0x80 ? map_queue_v(a, k) : map_queue_n(a, k);   /* (0x80: down the column) */
        pl_copy(q, w, sh, k, p[1] & 0x80 ? 80 : 2); }
      p += 2 + k;
    }
  }
  *pp = p;
}
static void bt_cover(u8 x, u8 y, u8 w, u8 h) { BV.unc = 0; bt_cov.x = x; bt_cov.y = y; bt_cov.w = w; bt_cov.h = h; bt_cov.on = 1; }
static void bt_uncover(void) { if (bt_cov.on) { bt_cov.on = 0; planeA_restore(bt_cov.x, bt_cov.y, bt_cov.w, bt_cov.h); } }
static void bt_uncover_step(u8 n) {   /* the rectangle given back n rows a frame from the top (CONTINUE into READY!: the 26 rows at
   once were ~1000 words for the V-blank, the frame READY! comes; it goes in four, a wipe down) */
  u8 k;
  if (!BV.unc) return;
  if (!bt_cov.on) { BV.unc = 0; return; }
  k = bt_cov.h < n ? bt_cov.h : n;
  planeA_restore(bt_cov.x, bt_cov.y, bt_cov.w, k);
  if (ov.shown && bt_cov.y + k > ov.cy && bt_cov.y < ov.cy + ov.ch) ov.mapdirty = 1;   /* (READY!'s cells: its map again after) */
  bt_cov.y += k; bt_cov.h -= k; if (!bt_cov.h) { bt_cov.on = 0; BV.unc = 0; }
}
#define RCX(x, y, w, h) (x) * 8, (y) * 8, (w) * 8, (h) * 8   /* a region's cells -> ov_open's pixels */
#define RC(r) RCX(r)
/* the third canvas of the screens (CONTINUE's censer): its struct and RAM in big_ram (the bss is full) */
#define ov3 (*(Canvas *)(big_ram + 8200))
#define ov3_ram (big_ram + 1200)
static const u16 *bt_p2, *bt_p3;
/* STAGE CLEAR: the IOU scroll unrolls, CLEAR! bounces on in red, Pyon cheers with the stage's skewer, the bonus is
   entered in ink and counted into the score, and the Mochi King's seal is slammed on it: PAID. The scroll is a plan;
   the row of STAGE n (ROUND r  STAGE n) under the letters and the ledger are canvases ov2 and ov. */
/* the ledger: the stage's name and BONUS are drawn ahead into it while hidden (from 62, three letters a frame: cv_text
   costs ~13 lines a letter), it shows at 91; then only the bonus's digits that change (one or two a frame as it is
   counted into the score), and the score's line when the count is done, over the three frames after */
#define LED_T0 62
typedef struct { u8 rod[5]; u8 sw; } ClVars;   /* the soroban's rods as drawn (0xFF: not yet), the stroke's width */
#define CLV (*(ClVars *)(big_ram + 8280))   /* (between CL_TM and TXC) */
static void led_text(const char *s, u8 i, s16 x, s16 y, u8 pc, u8 n) {   /* letters i..i+n-1 of s at x (s's first letter) */
  char b[8]; u8 j;
  for (j = 0; j < n && s[i + j]; j++) b[j] = s[i + j];
  b[j] = 0; if (j) cv_text(&ov, b, x + 8 * i, y, pc, 0, 1, 0);
}
static void cl_dig5(u16 v, char *d) {   /* five digits with the 68000's divu.w (game_num's 32-bit divides: ~12 lines) */
  u8 i; for (i = 5; i; i--) { u32 a = v; __asm__("divu.w #10,%0" : "+d"(a)); d[i - 1] = '0' + (char)(a >> 16); v = (u16)a; }
  d[5] = 0;
}
static void led_digits(void) {   /* the bonus, right-aligned at 246: only the digits that changed */
  char d[8]; s16 b = S.bonus < 0 ? 0 : S.bonus; u8 i, n, pc = b > 0 ? BT_PC_RED : BT_PC_PALE; const s16 y = BT_CL_BONY;
  cl_dig5((u16)b, d);
  if (pc != BV.led_c) { BV.led_c = pc; memset(BV.led_d, 0, 5); }
  for (i = 0, n = 0; i < 5 && n < 3; i++) if (d[i] != BV.led_d[i]) { s16 x = 207 + 8 * i; BV.led_d[i] = d[i]; cv_rect(&ov, x, y, 8, 7, BT_PC_PAPER); led_text(d, i, 207, y, pc, 1); n++; }   /* (three a frame at most: the rest the next) */
}
static __attribute__((noinline)) void clear_ledger(u16 t) {
  const s16 lx = BT_CL_LEDX, ly = BT_CL_LEDY;
  if (t <= 90) {   /* (hidden) */
    u8 k = (u8)(t - LED_T0), nl = 0; const char *nm = DEF->name;
    while (nm[nl]) nl++;
    if (k == 0) { BV.led_c = 0xFF; }
    if (k * 3 < nl) led_text(nm, k * 3, lx, ly, BT_PC_NAME, 3);
    else { u8 j = k - (nl + 2) / 3; if (j < 2) led_text("BONUS", j * 3, lx, BT_CL_BONY, BT_PC_INK, 3); else if (j == 2) led_digits(); }
    return;
  }
  if (S.clearT && t > S.clearT && t - S.clearT < 4) {   /* SCORE 0001234, right-aligned at 246 (x 143), after the bonus's last change (all five digits go pale) */
    u8 k = (u8)(t - S.clearT); char u[16] = "SCORE "; game_num(S.score, u + 6, 7);
    if (k == 1) led_text(u, 0, 143, BT_CL_SCOREY, BT_PC_INK, 6);
    else led_text(u, k == 2 ? 6 : 10, 143, BT_CL_SCOREY, BT_PC_INK, k == 2 ? 4 : 3);
  } else led_digits();
  /* the brush stroke through the stage's name (the arcade's: two rows of red, its tip once it is through), what grew this frame */
  if (S.clearT && t >= S.clearT + 10 && t <= S.clearT + 18) {
    u8 d = (u8)(t - S.clearT - 10), w = BT_CL_STRW[S.stage * 9 + d], o = CLV.sw; s16 w2 = (s16)w - 4, o2 = (s16)o - 4;
    if (w > o) { cv_rect(&ov, lx - 3 + o, ly + 3, w - o, 2, BT_PC_RED); if (w2 > 0) { if (o2 < 0) o2 = 0; cv_rect(&ov, lx - 2 + o2, ly + 5, w2 - o2, 1, BT_PC_RED2); } CLV.sw = w; }
    if (d == 8) cv_rect(&ov, lx + w - 3, ly + 2, 1, 1, BT_PC_RED);
  }
}
/* the row of STAGE n under CLEAR!'s letters: the region's cells as they come (their refs kept in CLR), and once the scroll
   is open under the text, every change rebuilt: the plain paper, the text on it, then the pixels where the region's
   cell differs from the paper (the letters going by) over that */
#define CLR ((u16 *)(big_ram + 8240))   /* (18 × 2 refs) */
#define CLC ((u8 *)(big_ram + 8260))    /* (which of them changed) */
#define TXC (big_ram + 8300)             /* (the paper with the text: 36 tiles) */
static void cl_cell(u8 i) {   /* cell i of the row: the paper with the text, the region's pixels over it where they differ from the paper, but
                                  never over the text (the letters bouncing in went over STAGE n's G and 3: こあ2「CLEARが表示されるとGと被っている」) */
  u16 c = CLR[i], b = BT_CLTEXT_BASE[i]; u32 *w = ov2.tiles + ((u32)i << 3); const u32 *tx = TXC + ((u32)i << 3); u8 k, pal;
  if (c == 0xFFFF) { u16 q[2]; q[0] = ((u16)(i / 18) << 8) | (i % 18); q[1] = 0xFFFF; bt_cells(&ov2, q, 1); return; }
  if (c == b) { for (k = 0; k < 8; k++) w[k] = tx[k]; pal = (u8)(b >> 13); }
  else { const u32 *rt = BT_TILES + ((u32)(c & 0x1FFF) << 3), *bt = b == 0xFFFF ? 0 : BT_TILES + ((u32)(b & 0x1FFF) << 3);
    for (k = 0; k < 8; k++) { u32 rv = rt[k], pb = bt ? bt[k] : 0, d = rv ^ pb, m = d | (d >> 1), e = tx[k] ^ pb, n = e | (e >> 1);
      m |= m >> 2; m &= 0x11111111UL; m = (m << 4) - m; n |= n >> 2; n &= 0x11111111UL; n = (n << 4) - n; m &= ~n; w[k] = (tx[k] & ~m) | (rv & m); }   /* (the text's own pixels stay on top) */
    pal = (u8)(c >> 13);
    if (pal != (u8)(BT_PC_STAGE >> 4)) for (k = 0; k < 8; k++) {   /* the cell takes the letters' palette: the text's colour as its nearest there */
      u32 v = w[k], o = 0, e = tx[k] ^ (bt ? bt[k] : 0); u8 j;
      for (j = 0; j < 8; j++, v <<= 4, e <<= 4) o = (o << 4) | ((e >> 28) ? BT_TXMAP[v >> 28] : (v >> 28));
      w[k] = o; } }
  ov2.dirty[i] = 1; ov2.anyd = 1; if (ov2.tpal[i] != pal) { ov2.tpal[i] = pal; ov2.maprows |= 1UL << (i / 18); }
}
#define CL_TM ((u8 *)(big_ram + 8270))   /* (cells the text is in) */
static __attribute__((noinline)) void cl_text(u16 t) {   /* (noinline, like clear_ledger: their frames apart) */
  const u16 *p = bt_p2; u8 i, t0 = S.round > 1 ? 28 : 26;
  if (!(cl_txt & 0x80)) {   /* the text on the paper, a letter a frame, before the scroll comes (ov2 not shown yet): kept in TXC */
    char r[24]; u8 n = 0; const char *z;
    if (S.round > 1) { z = "ROUND "; while (*z) r[n++] = *z++; game_num(S.round, r + n, 1); while (r[n]) n++; r[n++] = ' '; r[n++] = ' '; }
    z = "STAGE "; while (*z) r[n++] = *z++; r[n++] = '1' + S.stage; r[n] = 0;
    if (!cl_txt) { u16 *q = (u16 *)(big_ram + 8100); /* (GAME OVER's row buffer, free here: 144 bytes off the stack) */ for (i = 0; i < 36; i++) { q[i * 2] = ((u16)(i / 18) << 8) | (i % 18); q[i * 2 + 1] = BT_CLTEXT_BASE[i]; } bt_cells(&ov2, q, 36); }
    else if (cl_txt <= n) { char one[2]; s16 x = 160 - cv_tw(r, 1) / 2 + (cl_txt - 1) * 8; one[0] = r[cl_txt - 1]; one[1] = 0; if (one[0] != ' ') cv_text(&ov2, one, x, BT_CL_TEXTY, BT_PC_STAGE, 0, 1, 0); }
    else {
      memcpy(TXC, ov2.tiles, 36 * 32);
      for (i = 0; i < 36; i++) { const u32 *a = TXC + ((u32)i << 3), *b = BT_TILES + ((u32)(BT_CLTEXT_BASE[i] & 0x1FFF) << 3); u8 k, d = 0; for (k = 0; k < 8; k++) d |= a[k] != b[k]; CL_TM[i] = d; }
      cv_clear(&ov2); cl_txt = 0x80; return;
    }
    cl_txt++; return;
  }
  while (p[0] != 0xFFFF && p[0] <= t) { u16 n = p[1]; const u16 *q = p + 2; for (; n; n--, q += 2) { u8 j = (u8)((q[0] >> 8) * 18 + (u8)q[0]); CLR[j] = q[1]; CLC[j] = 1; } p = q; }
  bt_p2 = p;
  if (t >= t0 && !(cl_txt & 0x40)) { cl_txt |= 0x40; for (i = 0; i < 36; i++) if (CL_TM[i]) CLC[i] = 1; }   /* the text shows from t0 */
  for (i = 0; i < 36; i++) if (CLC[i]) {
    CLC[i] = 0;
    if ((cl_txt & 0x40) && CL_TM[i]) cl_cell(i);
    else { u16 q[2]; q[0] = ((u16)(i / 18) << 8) | (i % 18); q[1] = CLR[i]; bt_cells(&ov2, q, 1); }
  }
  { u16 bud = 20; cv_flushb(&ov2, &bud); }   /* (when the text comes on, all 36 cells at once would take the blank past its end, with the plan's own) */
}
/* CLEAR's sprites (tools/between.js CL_SPR): their tiles at the end of the sprites' cache, sent up under the shadow */
#define CL_SV (VT_SPR + 336 - SPR_STREAM_N - BT_CL_NSPR)
#define CLS(n) (0x8000 | (BT_CLP_##n << 13) | (CL_SV + BT_CLS_##n))   /* (high priority: over the scroll on plane A) */
static const u16 *const CL_ROD[5] = { BT_ROD0_EV, BT_ROD1_EV, BT_ROD2_EV, BT_ROD3_EV, BT_ROD4_EV };
static void bt_pic(Canvas *c, const u16 *P, u8 from, u8 k);
static void cl_box(u8 i, s16 x, s16 y) { spr_tile(CL_SV + BT_CLS_BOX0 + i * 4, x + 1, y + 1, 2, 2, 0x8000 | BT_CLP_BOX0 << 13); }   /* (the red inside the box's frame) */
/* the souls of the collected dango, one every 4 frames from 230 until the bonus is counted in, each flying 22 frames into
   the soroban with four dots of its trail behind (the arcade's drawClear: the positions are BT_CL_SOUL) */
static void cl_souls(u16 t) {   /* (the sprite table written directly: spr_tile's six-argument call a sprite cost ~2 lines, 30 of them a frame) */
  u16 end = S.clearT ? S.clearT : t, t0; u8 j, c;
  static const u16 SOUL_A[3] = { 0x8000 | BT_CLP_SOUL0 << 13 | (CL_SV + BT_CLS_SOUL0), 0x8000 | BT_CLP_SOUL1 << 13 | (CL_SV + BT_CLS_SOUL1), 0x8000 | BT_CLP_SOUL2 << 13 | (CL_SV + BT_CLS_SOUL2) };
  const u16 d1 = 0x8000 | BT_CLP_DOT1 << 13 | (CL_SV + BT_CLS_DOT1), d2 = 0x8000 | BT_CLP_DOT2 << 13 | (CL_SV + BT_CLS_DOT2);
  const s16 ox = spr_dx + 128, oy = spr_dy + 128;
  j = t < 252 ? 0 : (u8)((t - 252) >> 2);   /* (the first that may still be flying) */
  c = (u8)umod32_16(j, 3);
  for (t0 = 230 + (u16)j * 4; t0 <= end && t0 <= t; t0 += 4, j++, c = c == 2 ? 0 : c + 1) {
    u8 a = (u8)(t - t0), q; const s16 *p = BT_CL_SOUL + (u16)mulu16(j & 31, 44), *e;
    if (a >= 22) continue;
    if (nspr > 75) return;
    e = p + a * 2; { u16 *s = sat + ((u16)nspr << 2); s[0] = e[1] - 5 + oy; s[1] = 0x0500 | (nspr + 1); s[2] = SOUL_A[c]; s[3] = e[0] - 5 + ox; nspr++; }
    for (q = 1; q <= 4; q++) { u16 *s = sat + ((u16)nspr << 2); e = p + (a > q ? a - q : 0) * 2; s[0] = e[1] - 2 + oy; s[1] = nspr + 1; s[2] = q > 2 ? d1 : d2; s[3] = e[0] - 2 + ox; nspr++; }
  }
}
static __attribute__((noinline)) void draw_clear(void) {   /* (not inlined: each screen's locals would stack up in draw_overlays' frame, and the stack has little room above the bss) */
  u16 t = S.t; u8 i;

  if (ov_id != OV_CLEAR) {
    ov_id = OV_CLEAR; bt_cover(BT_CL_CX, BT_CL_CY, BT_CL_CW, BT_CL_CH); pl_p = BT_CLEAR_PL; cl_txt = 0; memset(CLR, 0xFF, 36 * 2); memset(CLC, 0, 36);
    ov_open(&ov2, RC(BT_R_CLTEXT), VT_TEXT + BT_CL_POOL, ov2_ram, 1); ov2_id = OV_CLEAR; bt_p2 = BT_CLTEXT_EV;
    ov_open(&ov, RC(BT_R_LEDGER), VT_TEXT + BT_CL_POOL + 36, ov_ram, 1); bt_p = BT_LEDGER_EV; ov_key = 0xFFFF;
    memset(CLV.rod, 0xFF, 5); CLV.sw = 0;
  }
  if (S.clearT && t >= S.clearT) { if (t == S.clearT) pl_p = BT_SEAL_PL; pl_run(&pl_p, (s16)(t - S.clearT)); }
  else { if (t == 142) pl_p = BT_SEALPRE_PL; BPM(1); pl_run(&pl_p, (s16)t); }   /* (from 142 the seal's tiles go up ahead) */
  BPM(2);
  cl_text(t);
  /* the ledger: its paper and words sent ahead (hidden), shown at 91; the soroban's rods as their beads change */
  bt_play(&ov, &bt_p, t);
  if (t >= LED_T0) clear_ledger(t);
  BPM(4);
  if (t > 90) {
    char d[8]; cl_dig5(S.bonus < 0 ? 0 : (u16)S.bonus, d);
    for (i = 0; i < 5; i++) { u8 k = (u8)(d[i] - '0'); if (t >= BT_CL_RODT[i] && CLV.rod[i] != k) { bt_pic(&ov, CL_ROD[i], CLV.rod[i], k); CLV.rod[i] = k; } }
    cv_flush(&ov);
  } else cv_upload(&ov, 32);
  BPM(5);
  /* the sprites: their tiles up under the shadow (the play's sprites are no longer drawn), Pyon's frames ahead */
  if (t == 30) { spr_reserve_end(BT_CL_NSPR); vdp_dma_vram(CL_SV * 32, BT_CL_SPR, 24 * 16); }
  else if (t == 31) vdp_dma_vram((CL_SV + 24) * 32, BT_CL_SPR + 24 * 8, (BT_CL_NSPR - 24) * 16);
  else if (t == 34) spr_preload(F_PY_STAND_X2); else if (t == 35) spr_preload(F_PY_CHEER_X2);   /* (ahead, on quiet frames: a frame's hunt for room costs ~60 lines) */
  if (t > 40) spr_frame((t >> 4) & 1 ? F_PY_CHEER_X2 : F_PY_STAND_X2, BT_CL_PYX - 2, BT_CL_PYY - BT_CL_HOP[t & 511], SF_PRI);
  /* the PAID seal's sparkles, the stamp coming down on this stage's debt, the debts paid (red) */
  if (S.clearT && t >= S.clearT + 6 && t < S.clearT + 30) {
    const s8 *p = BT_CL_SPK + (u16)mulu16(S.stage, 480) + (u16)mulu16(t - S.clearT - 6, 20);
    for (i = 0; i < 10; i++, p += 2) spr_put8((i + (t >> 2)) & 1 ? CLS(SPARKM) : CLS(SPARKL), BT_CL_SEALX + p[0], BT_CL_SEALY + p[1]);
  }
  /* the stage's name past the ledger's right edge (x 248: MOCHI WORKSHOP's P), and the stroke's end there once it comes */
  if (t > 90) { u8 k = BT_CL_NBOT[S.stage];
    if (S.clearT && t >= S.clearT + 10) { u8 q = BT_CL_TAIL[S.stage * 9 + (t <= S.clearT + 18 ? t - S.clearT - 10 : 8)]; if (q != 0xFF) k = q; }
    if (BT_CL_NTOP[S.stage] != 0xFF) spr_put8(0x8000 | (BT_CLP_TAIL << 13) | (CL_SV + BT_CL_NTOP[S.stage]), 248, ((BT_CL_LEDY + 2) & ~7) - 8);
    if (k != 0xFF) spr_put8(0x8000 | (BT_CLP_TAIL << 13) | (CL_SV + k), 248, (BT_CL_LEDY + 2) & ~7); }
  if (S.clearT && t >= S.clearT && t < S.clearT + 6) {
    s16 sz = 26 - 2 * (s16)(t - S.clearT), x = BT_CL_DEBX + S.stage * 18 + 7 - (sz >> 1), y = BT_CL_DEBY + 7 - (sz >> 1);
    spr_tile(CL_SV + BT_CLS_STAMP, x, y, 2, 2, 0x8000 | BT_CLP_STAMP << 13); spr_tile(CL_SV + BT_CLS_STAMP, x + sz - 16, y, 2, 2, 0x8000 | BT_CLP_STAMP << 13);
    spr_tile(CL_SV + BT_CLS_STAMP, x, y + sz - 16, 2, 2, 0x8000 | BT_CLP_STAMP << 13); spr_tile(CL_SV + BT_CLS_STAMP, x + sz - 16, y + sz - 16, 2, 2, 0x8000 | BT_CLP_STAMP << 13);
  }
  for (i = 0; i < 5; i++) if (t > 70 + i * 4 && (i < S.stage || (i == S.stage && S.clearT && t >= S.clearT + 6))) cl_box(i, BT_CL_DEBX + i * 18, BT_CL_DEBY);
  BPM(2);
  if (t > 230) cl_souls(t);
  BPM(6);
}
/* THE STAGE CARD as the arcade tells it since PR #6214 (game.js drawIntro; tools/between.js introPic): Kurobane swoops in
   and pulls the notice open by its right roller, sits on its cap and flies off as it rolls up; STAGE n bounces in, the
   Mochi King nods, his seal comes down, the stage's name on its ribbon, his word typed out in ink and signed, and what is
   owed: the dango (x n) and the debtors' mugshots dropping in. The scroll is a plan (one for each language); the number
   and the seal are pictures in ov2 (BT_R_INB), the ribbon pictures in ov (BT_R_INAE / INAJ), where the word and ROUND r
   are written as they come; Kurobane, the dango and the mugshots are sprites. */
typedef struct { u8 dk, rk, qn, rn, nd, debt[6]; u8 qs; s16 qx; const u16 *q; } InVars;   /* the pictures in, the word's letters written (and where the next goes), ROUND r's, the debtors */
#define IV (*(InVars *)(big_ram + 8280))   /* (CLEAR's: not up at the same time) */
#define IN_QB ((u16 *)(big_ram + 8300))    /* (ROUND r's word on stage 1: 48 letters) */
#define IN_SV (VT_SPR + 336 - SPR_STREAM_N - BT_IN_NSPR)
static void bt_skip(const u16 **pp, u16 t) { const u16 *p = *pp; while (p[0] != 0xFFFF && p[0] <= t) p += 2 + 2 * p[1]; *pp = p; }
static void in_open(void) {
  static const u8 EXTRA[5] = { EN_TANUKI, EN_ONI, EN_WISP, EN_CROW, EN_TANUKI }, ORDER[5] = { EN_TANUKI, EN_WISP, EN_CROW, EN_KASA, EN_ONI };
  u8 seen = 0, i; u16 *q = IN_QB;
  for (i = 0; i < L.nspawn; i++) seen |= 1 << L.spawn[i].type;
  for (i = 0; i + 1 < S.round && i < 5; i++) seen |= 1 << EXTRA[i];
  if (S.gm == GM_ARCADE) seen |= 1 << EN_KASA;
  IV.nd = 0; for (i = 0; i < 5; i++) if (seen & (1 << ORDER[i])) IV.debt[IV.nd++] = i;
  IV.debt[IV.nd++] = 5;   /* (the daruma he throws) */
  IV.dk = BT_INDIG_IX[5 * BT_IN_NDIG]; IV.rk = BT_INRIB_IX[5 * BT_IN_NRIB];   /* (the card's pictures without the stage's) */ IV.qn = IV.rn = 0; IV.qs = 0;
  if (S.round > 1 && S.stage == 0) {   /* ROUND r: I FOUND MORE DEBTORS. */
    char d[4]; u8 k = 0; const char *z; game_num(S.round, d, 1);
    if (S.ja) { while (d[k]) *q++ = TX_digits_ja[d[k++] - '0']; k = 0; { const u16 *rj = S.round > 2 ? TX_round3_ja : TX_round_ja; while (rj[k]) *q++ = rj[k++]; } }
    else { z = "ROUND "; while (*z) *q++ = (u8)*z++; while (d[k]) *q++ = (u8)d[k++]; z = S.round > 2 ? ": TH-THIS TIME FOR SURE..." : ": I FOUND MORE DEBTORS."; while (*z) *q++ = (u8)*z++; }   /* (round 3 on: game.js ROUND_Q) */
    *q = 0; IV.q = IN_QB;
  } else IV.q = S.ja ? ja_quote(S.stage) : en_quote(S.stage);
  IV.qx = 160 - cv_wtw(IV.q) / 2;
}
static __attribute__((noinline)) void draw_intro(void) {
  u16 t = S.t; s16 T = (s16)t - 16; u8 i;
  if (ov_id != OV_INTRO) {
    ov_id = OV_INTRO; bt_cover(0, BT_IN_CY, 40, S.ja ? BT_IN_CH_JA : BT_IN_CH_EN); pl_p = S.ja ? BT_INJA_PL : BT_INEN_PL;
    if (S.ja) { ov_open(&ov, RC(BT_R_INAJ), VT_TEXT + BT_IN_POOL, ov_ram, 1); bt_p = BT_INAJ_EV; }
    else { ov_open(&ov, RC(BT_R_INAE), VT_TEXT + BT_IN_POOL, ov_ram, 1); bt_p = BT_INAE_EV; }
    ov_open(&ov2, RC(BT_R_INB), VT_TEXT + BT_IN_POOL + BT_IN_NA_JA, ov2_ram, 1); ov2_id = OV_INTRO; bt_p2 = BT_INB_EV;
    in_open();
  }
  BPM(2); pl_run(&pl_p, (s16)t); BPM(4);
  /* the canvases: their cells as the plan's picture has them; the number's, the seal's and the ribbon's pictures over */
  if (t < BT_IN_UNTIL) { bt_play(&ov, &bt_p, t); if (t < BT_IN_DIG0) bt_play(&ov2, &bt_p2, t); }   /* (from 51 ov2 is the stage's pictures alone; from 132, as the scroll rolls up, the plan writes the ends over the canvases' cells, which stay as they are) */
  if (t >= BT_IN_DIG0 && t < 132) { u8 k = BT_INDIG_IX[S.stage * BT_IN_NDIG + (t < BT_IN_DIG0 + BT_IN_NDIG ? t - BT_IN_DIG0 : BT_IN_NDIG - 1)]; if (k != IV.dk) { bt_pic(&ov2, BT_INDIG_EV, IV.dk, k); IV.dk = k; } }
  if (t >= BT_IN_RIB0 && t < BT_IN_RIB0 + BT_IN_NRIB) { u8 k = BT_INRIB_IX[S.stage * BT_IN_NRIB + t - BT_IN_RIB0]; if (k != IV.rk) { bt_pic(&ov, BT_INRIB_EV, IV.rk, k); IV.rk = k; } }
  /* his word, typed out (0.8 letters a frame, Japanese 0.5) from 68, in ink with its light shadow; ROUND r beside the seal */
  if (T > 52 && t < 132) {
    u8 n = (u8)(S.ja ? (T - 52) >> 1 : ((u16)(T - 52) * 4) / 5);
    if (IV.qn < n && IV.q[IV.qn]) { u16 one[2]; one[0] = IV.q[IV.qn]; one[1] = 0; IV.qx += cv_wtexts(&ov, one, IV.qx, S.ja ? BT_IN_QY_EN - 2 : BT_IN_QY_EN - 4, BT_PC_INK, BT_PC_PALE); IV.qn++; }
  }
  if (S.round > 1 && t >= 70 && IV.rn < 7) { char r[10] = "ROUND "; r[6] = '0' + (S.round > 9 ? 9 : S.round); r[7] = 0; if (r[IV.rn] != ' ') { char one[2]; one[0] = r[IV.rn]; one[1] = 0; cv_text(&ov, one, 275 - 27 + IV.rn * 8, 80, BT_PC_STAGE, 0, 1, 0); } IV.rn++; }
  BPM(5); if (t < BT_IN_FROM) { cv_upload(&ov, 16); cv_upload(&ov2, 16); } else if (t < BT_IN_UNTIL) { cv_flush(&ov); cv_flush(&ov2); } BPM(6);   /* (hidden, their tiles going up, until the plan hands their cells over) */
  /* the sprites: their tiles at the end of the cache (t 1, 2), Kurobane, the dango and the mugshots */
  if (t == 1) { spr_reserve_end(BT_IN_NSPR); vdp_dma_vram(IN_SV * 32, BT_IN_SPR, 33 * 16); }
  else if (t == 2) vdp_dma_vram((IN_SV + 33) * 32, BT_IN_SPR + 33 * 8, (BT_IN_NSPR - 33) * 16);
  if (t <= 150) { const s16 *g = BT_IN_TG + t * 3; if (g[2] != 0xFF) { static const u16 TGF[4] = { F_TG_FLY0, F_TG_FLY1, F_TG_IDLE0, F_TG_IDLE1 }; spr_frame(TGF[g[2]], g[0], g[1], SF_H | SF_PRI); } }
  if (T > 60 && t < 134) {
    char d[6]; u8 nl = 0; s16 ry = S.ja ? BT_IN_RY_JA : BT_IN_RY_EN, lw, w, rx;
    game_num(L.ndango, d, 1); while (d[nl]) nl++;
    lw = 8 + 4 + (s16)(nl + 1) * 8 - 1; w = lw + 14 + (s16)IV.nd * 21 - 3; rx = 160 - (w >> 1);
    spr_frame(F_DANGO_P, rx, ry + 1, SF_PRI);
    spr_tile(IN_SV + BT_INS_CHX, rx + 12, ry + 6, 1, 1, 0x8000 | BT_INP_CHX << 13);
    for (i = 0; i < nl; i++) spr_tile(IN_SV + BT_INS_CH0 + (d[i] - '0'), rx + 20 + i * 8, ry + 6, 1, 1, 0x8000 | BT_INP_CH0 << 13);
    for (i = 0; i < IV.nd; i++) { s16 dd = T - (66 + i * 5); if (dd <= 0) break; { u8 m = IV.debt[i]; s16 mx = rx + lw + 14 + i * 21, my = ry - BT_IN_BNC[dd > 8 ? 8 : dd];
      static const u8 MP[6] = { BT_INP_MUG0, BT_INP_MUG1, BT_INP_MUG2, BT_INP_MUG3, BT_INP_MUG4, BT_INP_MUG5 };
      spr_tile(IN_SV + BT_INS_MUG0 + m * 9, mx, my - 1, 3, 3, 0x8000 | (u16)MP[m] << 13); } }
  }
}
/* CONTINUE? as the arcade tells it since PR #6214 (bitbox/games/mochi/screens.js; tools/btstory.js): the plaque with the
   seconds drops in, the incense burns down in the censer, YES / NO hang on votive tablets, and Kurobane hovers flicking a
   bill at Tsukimi every second. NO or the incense out: PAY UP!, the avalanche of bills, PAST DUE slams on the pile, her
   ears and a white flag poke out (then GAME OVER). YES: she flips a coin into the censer, the bills burn, PAID! and he
   flies off in a huff (TCH!).
   The play stays behind under the shadow, so all of it is high priority. The plaque is a plan (its digit canvas ov at
   VT_DIG); everything on the floor is the layered canvas (lc_*); what moves freely are sprites from banks (ss_*). */
#define CO_T0 11
static void bt_pic(Canvas *c, const u16 *P, u8 from, u8 k) {   /* picture k of a set (tools/between.js pics): the cells that differ from picture from (0xFF: all) */
  u8 x, y, cw = (u8)P[2], ch = (u8)P[3]; u16 sz = (u16)mulu16(cw, ch), n = 0, cell = ((u16)(P[1] - c->cy) << 8) | (u8)(P[0] - c->cx);
  const u16 *r = P + 4 + (u16)mulu16(k, sz), *o = from == 0xFF ? 0 : P + 4 + (u16)mulu16(from, sz); u16 *q = (u16 *)(big_ram + 8100), *w = q;   /* (CLEAR's and GAME OVER's buffer: free here) */
  for (y = ch; y; y--, cell += 0x100 - cw) for (x = cw; x; x--, r++, cell++) { if (o && *o++ == *r) continue; *w++ = cell; *w++ = *r; n++; }
  if (n) bt_cells(c, q, n);
}
/* ---- the layered canvas: cells BT_LC_CX.. × BT_LC_CY.. of plane A, each put together from the layers' tiles that cover
   it (bottom up: a tile's colour 0 is clear), in its one palette, into its own VRAM slot (VT_LC + BT_LC_SLOT) ---- */
typedef struct {
  u8 cur[LC_N];             /* each layer's picture */
  u8 live;                  /* the map follows the cells (after the drop-in) */
  u16 ndl, ph, pt, qn;      /* dirty cells; the ring of composed cells waiting for their DMA (head, tail, count) */
  u16 bi; u8 ini;           /* the first pictures (the base, the incense, the tablets) put in over the first frames: the list, the pairs done */
  u8 sb, ri[2];             /* the scene's sprite bank (1 YES, 2 the crush), runs of the count's / the scene's bank up */
  u8 pile;                  /* the pile's picture */
  const u16 *mp, *mq; u16 mna, mnb; u8 ml, mk, mon;   /* a change of picture going on over frames (lc_mark_run): the lists, layer, target, on */
  const u16 *dp;            /* the drop-in's map runs (BT_LCDROP_PL) */
  s8 sw[14];                /* the smoke's puffs' sway */
  u8 dn;                    /* the digit whose tiles are at VT_DIG */
  u16 vf;                   /* vframe as the frame began (lc_late) */
  u8 vis[BT_LC_NC];         /* the cell holds something */
  u8 dirty[BT_LC_NC];       /* 1: to compose, 3: composed this pass */
  u8 inq[BT_LC_NC];         /* 1: in the queue, 3: and its map word to write when it is up */
  u16 cm[BT_LC_NMI];        /* the shared cells' layers that are there (bits) */
  u16 om[BT_LC_NMI];        /* and which of them are opaque (the ones under the top one need not be drawn) */
  u16 dl[BT_LC_NC];         /* (from here on nothing needs clearing at the start) */
  u16 q[BT_LC_NC];
  u16 crf[BT_LC_NMI * LC_N]; /* the shared cells' layers' tiles (BT_LC_MT; those in cm) */
} LcVars;
#define LV (*(LcVars *)(big_ram + 3000))   /* (~5 KB: to 4300) */
#define LCT (big_ram + 600)                /* the slots' tiles (to 600 + 8 × BT_LC_NSLOT) */
static const u8 HB8[256] = {
#define H4(n) n,n,n,n
#define H16(n) H4(n),H4(n),H4(n),H4(n)
  0,0,1,1,2,2,2,2,3,3,3,3,3,3,3,3,H16(4),H16(5),H16(5),H16(6),H16(6),H16(6),H16(6),H16(7),H16(7),H16(7),H16(7),H16(7),H16(7),H16(7),H16(7)
#undef H16
#undef H4
};   /* the top bit of a byte */
#define LC_LATE 112   /* (the V counter's line in the picture: about 150 lines into the frame, the rest of it needs ~70) */
static u8 lc_late(void) { u8 v = VDP_HV >> 8; return vframe != LV.vf || (v >= LC_LATE && v < 0xE0); }
static u8 lc_late2(u8 lim) { u8 v = VDP_HV >> 8; return vframe != LV.vf || (v >= lim && v < 0xE0); }
static void lc_cellmap(u16 c);
#define LC_ENQ(c) do { LV.inq[c] = 1; LV.q[LV.pt] = (c); if (++LV.pt == BT_LC_NC) LV.pt = 0; LV.qn++; } while (0)
static void lc_touch(u8 l, u16 c, u16 ref) {   /* layer l's tile at cell c is now ref (0xFFFF: none) */
  if (BT_LC_ONE[c]) {   /* only this layer ever covers it: its tile is the cell's */
    if (ref == 0xFFFF) { if (LV.vis[c]) { LV.vis[c] = 0; if (LV.live) lc_cellmap(c); } return; }
    { u32 *o = LCT + ((u32)BT_LC_SLOT[c] << 3); const u32 *s = BT_TILES + ((u32)ref << 3);
      __asm__ volatile("move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\t"
                       "move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+" : "+a"(s), "+a"(o) : : "memory"); }
    if (!LV.inq[c]) LC_ENQ(c);
    if (!LV.vis[c]) { LV.vis[c] = 1; if (LV.live) LV.inq[c] = 3; }
    return;
  }
  { u8 mi = BT_LC_MI[c]; LV.crf[(u16)mulu16(mi, LC_N) + l] = ref; { u16 bit = 1 << l; if (ref == 0xFFFF) { LV.cm[mi] &= ~bit; LV.om[mi] &= ~bit; } else { LV.cm[mi] |= bit; if (BT_LC_OPQ[ref]) LV.om[mi] |= bit; else LV.om[mi] &= ~bit; } } }   /* a shared cell: its layers' tiles (and which are there) are kept, it is put together in lc_compose */
  if (!LV.dirty[c]) { LV.dirty[c] = 1; LV.dl[LV.ndl++] = c; }
}
static void lc_mark(u8 l, u8 a, u8 b) {   /* layer l from picture a to b: the cells that differ */
  const u16 *p = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + a], *q = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + b]; u16 na = *p++, nb = *q++;
  while (na || nb) {   /* (both lists go by cell) */
    if (na && nb && p[0] == q[0]) { if (p[1] != q[1]) lc_touch(l, q[0], q[1]); p += 2; q += 2; na--; nb--; }
    else if (na && (!nb || p[0] < q[0])) { lc_touch(l, p[0], 0xFFFF); p += 2; na--; }
    else { lc_touch(l, q[0], q[1]); q += 2; nb--; }
  }
}
static void lc_steps(u8 l, const u16 *p) {   /* (cell, tile) pairs, count first */
  u16 n = *p++;
  for (; n; n--, p += 2) lc_touch(l, p[0], p[1]);
}
static void lc_mark_run(void) {   /* lc_mark, for as long as the frame has time (then the next frame goes on) */
  const u16 *p = LV.mp, *q = LV.mq; u16 na = LV.mna, nb = LV.mnb; u8 l = LV.ml, c = 0;
  while (na || nb) {
    if (!(++c & 7) && lc_late2(LC_LATE - 20)) break;
    if (na && nb && p[0] == q[0]) { if (p[1] != q[1]) lc_touch(l, q[0], q[1]); p += 2; q += 2; na--; nb--; }
    else if (na && (!nb || p[0] < q[0])) { lc_touch(l, p[0], 0xFFFF); p += 2; na--; }
    else { lc_touch(l, q[0], q[1]); q += 2; nb--; }
  }
  LV.mp = p; LV.mq = q; LV.mna = na; LV.mnb = nb;
  if (!na && !nb) { LV.mon = 0; LV.cur[l] = LV.mk; }
}
static void lc_set(u8 l, u8 k) {   /* layer l to picture k: a step on or back by one from the table, else the pictures compared */
  u8 o = LV.cur[l];
  if (o == k || (LV.mon && LV.ml == l)) return;   /* (a change of this layer still going on: after it) */
  if (l == LC_DEBT || l == LC_PD) {   /* (GAME OVER's line blinking, PAST DUE baked in: over as many frames as it takes, a frame of it is busy enough) */
    if (LV.mon) return;   /* (after the change going on: asked again next frame) */
    LV.mp = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + o]; LV.mq = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + k]; LV.mna = *LV.mp++; LV.mnb = *LV.mq++; LV.ml = l; LV.mk = k; LV.mon = 1;
    lc_mark_run(); return; }
  if ((k > o ? k - o : o - k) <= 4 && l != LC_TABS) {   /* a few steps on or back from the table (each touches only what changes) */
    while (o != k) { u8 fw = k > o; const u16 *p = BT_LC_ST + BT_LC_STX[BT_LC_LB[l] + (fw ? o : o - 1)]; u16 n = *p++; for (; n; n--, p += 3) lc_touch(l, p[0], fw ? p[2] : p[1]); o = fw ? o + 1 : o - 1; } }
  else if (k == o + 1 || k + 1 == o) { u8 fw = k > o; const u16 *p = BT_LC_ST + BT_LC_STX[BT_LC_LB[l] + (fw ? o : k)]; u16 n = *p++; for (; n; n--, p += 3) lc_touch(l, p[0], fw ? p[2] : p[1]); }
  else if (l == LC_TABS && !k && LV.live) {   /* the rope and tablets gone (their cells are theirs alone): the play's own cells back, a row at a time */
    const u16 *p = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + o]; u16 n = *p++; u8 y;
    for (; n; n--, p += 2) LV.vis[p[0]] = 0;
    for (y = BT_LC_TABY; y < BT_LC_TABY + 7; y++) map_queue(VR_PLANEA + ((u16)y * PLANE_W + 8) * 2, planeA_shadow + (u16)mulu16(y, 40) + 8, 20);
  }
  else if (!LV.mon) {   /* the two pictures compared, over as many frames as it takes (the layer stays as it is meanwhile) */
    LV.mp = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + o]; LV.mq = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + k]; LV.mna = *LV.mp++; LV.mnb = *LV.mq++; LV.ml = l; LV.mk = k; LV.mon = 1;
    lc_mark_run(); return; }
  else lc_mark(l, o, k);
  LV.cur[l] = k;
}
#define lc_word(c) BT_LC_W[c]
static void lc_cellmap(u16 c) { map_queue1(BT_LC_VA[c], LV.vis[c] ? lc_word(c) : planeA_shadow[BT_LC_CY * 40 + c]); }   /* (after the drop-in) */
static void lc_compose(void) {   /* the shared cells that changed: their layers' tiles bottom up (a tile's colour 0 is clear); what the frame has no time for waits for the next */
  u16 i;
  for (i = 0; i < LV.ndl; i++) {
    if ((i & 3) == 3 && lc_late()) { u16 k; for (k = i; k < LV.ndl; k++) LV.dl[k - i] = LV.dl[k]; LV.ndl -= i; return; }
    u16 c = LV.dl[i]; u8 mi = BT_LC_MI[c]; const u16 *r = LV.crf + (u16)mulu16(mi, LC_N); u32 *o = LCT + ((u32)BT_LC_SLOT[c] << 3); u8 v = 0; u16 m = LV.cm[mi], om = LV.om[mi];
    LV.dirty[c] = 0;
    if (om) { u8 h = om >= 256 ? 8 + HB8[om >> 8] : HB8[om]; m >>= h; r += h; }   /* (from the top opaque layer up) */
    for (; m; m >>= 1, r++) {   /* (only the layers that are there) */
      const u32 *s; u32 *d = o;
      if (!(m & 1)) continue;
      s = BT_LC_MT + ((u32)*r << 4);
      if (!v) { v = 1; __asm__ volatile("move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\t"
                                        "move.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+\n\tmove.l (%0)+,(%1)+" : "+a"(s), "+a"(d) : : "memory"); }
      else { const u32 *m = s + 8; u32 x;   /* d = (d & ~mask) | tile, the inverted mask stored after the tile */
#define MRG "move.l (%1),%3\n\tand.l (%2)+,%3\n\tor.l (%0)+,%3\n\tmove.l %3,(%1)+\n\t"
        __asm__ volatile(MRG MRG MRG MRG MRG MRG MRG MRG : "+a"(s), "+a"(d), "+a"(m), "=&d"(x) : : "memory");
#undef MRG
      }
    }
    if (v && !LV.inq[c]) LC_ENQ(c);
    if (v != LV.vis[c]) { LV.vis[c] = v; if (!LV.live) continue; if (v) LV.inq[c] = 3; else lc_cellmap(c); }   /* (a cell coming on: its map when its tile is up) */
  }
  LV.ndl = 0;
}
static u16 lc_upload(u16 bud) {   /* the composed cells' tiles, up to bud (runs of slots in one DMA each) */
  u16 ph = LV.ph, n = LV.qn; u16 *q = LV.q; u8 *inq = LV.inq;
  while (n && bud) {
    u16 c = q[ph], s = BT_LC_SLOT[c], e = s + 1, k = 1, j = ph + 1;   /* (slots s..e-1; the ring's cells k) */
    if (j == BT_LC_NC) j = 0;
    if (s < BT_LC_NMAIN) while (k < n) { u16 s2 = BT_LC_SLOT[q[j]]; if (s2 < e || s2 > e + 3 || s2 >= BT_LC_NMAIN || s2 + 1 - s > bud) break; e = s2 + 1; k++; if (++j == BT_LC_NC) j = 0; }   /* (up to 3 slots between taken along: one DMA, not several) */
    vdp_dma_vram((s < BT_LC_NMAIN ? VT_LC + s : BT_LC_XV[s - BT_LC_NMAIN]) * 32, LCT + ((u32)s << 3), (e - s) * 16);   /* (the slots past NMAIN: tiles of the count's frames the crush no longer draws) */
    bud = bud > e - s ? bud - (e - s) : 0; n -= k;
    for (; k; k--) { c = q[ph]; if (++ph == BT_LC_NC) ph = 0; if (inq[c] == 3 && LV.vis[c]) lc_cellmap(c); inq[c] = 0; }
  }
  LV.ph = ph; LV.qn = n;
  return bud;
}
/* ---- the scene's sprites: frames of BT_SS_* whose tiles are at fixed VRAM places, loaded bank by bank ---- */
static u16 ss_load(const u16 *runs, u8 *ri, u16 bud, u8 cache, u8 lim) {   /* the bank's next runs (up to run lim), up to bud tiles (cache: the sprites' cache may be written) */
  const u16 *r = runs + (u16)mulu16(*ri, 3);
  while (r[0] != 0xFFFF && *ri < lim) {
    u16 t0 = r[0], v = r[1], n = r[2]; u8 k = 1;
    if ((!cache && v >= VT_SPR && v < VT_SPR + VT_SPRN) || n > bud) break;
    while (r[k * 3] != 0xFFFF && *ri + k < lim && r[k * 3] == t0 + n && r[k * 3 + 1] == v + n && n + r[k * 3 + 2] <= bud && (cache || v + n >= VT_SPR + VT_SPRN || v + n < VT_SPR)) { n += r[k * 3 + 2]; k++; }
    vdp_dma_vram(v * 32, BT_SS_TILES + ((u32)t0 << 3), n * 16);
    bud -= n; *ri += k; r += k * 3;
  }
  return bud;
}
static void ss_put(u16 f, s16 x, s16 y) {   /* frame f with its origin at (x, y), once its tiles are up */
  u16 need = BT_SS_NEED[f], k; const s16 *p;
  if ((need & 0x3FFF) > (need & 0x8000 ? LV.ri[1] : need & 0x4000 ? BV.go_ri : LV.ri[0])) return;   /* (0x4000: GAME OVER's bank) */
  p = BT_SS_PT + ((u16)BT_SS_FR[f * 2] << 2); k = BT_SS_FR[f * 2 + 1];
  x += spr_dx + 128; y += spr_dy + 128;
  for (; k; k--, p += 4) {
    s16 hx = x + p[0], hy = y + p[1]; u16 *e;
    if (nspr >= 80) return;
    if (hx <= 96 || hx >= 448 || hy <= 96 || hy >= 352) continue;
    e = sat + ((u16)nspr << 2); e[0] = hy; e[1] = p[2] | (nspr + 1); e[2] = p[3]; e[3] = hx; nspr++;
  }
}
static s16 bob9(u16 t) { return (s16)((ISIN((u8)(mulu16(t, 1159) >> 8)) * 2 + 8192) >> 14); }   /* round(sin(t / 9) × 2) */
static void go_depart(u8 u);
static void go_plaque_off(void);
static const u16 ZROW[64];
static void go_reset(void) { BV.go_ra = BV.go_rb = BV.go_ri = BV.go_pd = BV.go_ls = BV.go_fm = BV.go_ok = 0; go_shy = 0; }
/* CONTINUE? (and GAME OVER's crush when no continue is left: go, from draw_gameover with ov_id OV_GAMEOVER, u = t: no
   plaque, no incense, no tablets, Kurobane flying in) */
static __attribute__((noinline)) void draw_continue(void) {
  u8 go = ov_id == OV_GAMEOVER;
  u16 t = S.t, te = go ? 0 : S.cend != 0xFFFF ? S.cend : t, q60 = udiv16(te, 60), f = te - (u16)mulu16(q60, 60), bud;
  u8 u = go ? (u8)t : S.crush, yes = go ? 0xFF : S.cyes, cr = u != 0xFF, pay = yes != 0xFF, cs = S.cs & 1, i, thrown = q60 > 9 ? 9 : (u8)q60, landed, a = 0, b = 0;
  s16 n = 9 - (s16)q60, tt = go ? 100 : (s16)t - CO_T0, yo = tt < 0 ? 32 : tt < 18 ? BT_CO_YO[tt] : 0, yu = tt < 1 ? 32 : tt < 19 ? BT_CO_YO[tt - 1] : 0, shk = cr && u >= 110 && u < 122 ? BT_SHK[u - 110] : 0, len;
  if (n < 0) n = 0;
  if (ov_id != OV_CONT && !go) {
    ov_id = OV_CONT; bt_cover(0, 2, 40, 26); pl_p = BT_PLAQUE_PL;
    memset(&LV, 0, (u16)(u32)&((LcVars *)0)->dl); LV.dn = 0xFF;
    LV.dp = BT_LCDROP_PL; go_reset();
  }
  LV.vf = vframe;
  if (LV.ini < 3 && t && (!go || t >= 9)) {   /* (GAME OVER: once the play is no longer drawn) the first pictures, as many cells a frame as there is time for (the play is still drawn under the dimming until 9): all up before the drop-in at 11 */
    static const u8 L3[3] = { LC_BASE, LC_STICK, LC_TABS };
    for (;;) {
      u8 l = L3[LV.ini], k = l == LC_BASE ? go : l == LC_STICK ? 1 + 51 * 3 + 2 : 2 + cs * 44;   /* (GAME OVER's floor has no censer) */   /* (the incense whole, its tip on; the chosen tablet still) */
      const u16 *p = BT_LC_D + BT_LC_IX[BT_LC_LB[l] + k]; u16 n = *p++;
      for (p += LV.bi * 2; LV.bi < n; LV.bi++, p += 2) { if (!(LV.bi & 3) && lc_late2(go ? LC_LATE - 40 : LC_LATE + 48)) break; lc_touch(l, p[0], p[1]); }   /* (nothing to compose yet: later than lc_late) */
      if (LV.bi < n) break;
      LV.cur[l] = k; LV.bi = 0; if (++LV.ini == 3 || go) { LV.ini = 3; break; }
    }
  }
  BPM(2);
  if (t == 9) spr_reserve_end(VT_SPR + VT_SPRN - SPR_STREAM_N - 1236);   /* the shadow is on (no play sprites): the cache's end is the scene's */
  go_shy = (s8)shk; spr_dy += shk;
  if (!go) pl_run(&pl_p, tt);
  bud = tt < 18 ? 40 : 64;
  /* the floor's layers as at t */
  if (pay) { s16 k = (s16)yes - 18; len = k <= 0 ? 0 : k >= 16 ? 52 : (s16)((52 * k + 8) >> 4); }
  else len = te < 600 ? (s16)udiv16(mulu16(52, 600 - te) + 300, 600) : 0;
  if (LV.mon) lc_mark_run();   /* (a change of picture from an earlier frame goes on first) */
  if (LV.ini == 3 && !go) lc_set(LC_STICK, len ? (u8)(1 + (len - 1) * 3 + (cr && u >= 14 ? 0 : (t >> 2) & 1 ? 1 : 2)) : 0);
  BPM(5);
  if (LV.ini < 3 || go) ;   /* (the incense and the tablets: still being put in; none in GAME OVER) */
  else if ((cr && u >= 40) || pay) lc_set(LC_TABS, cr && u >= 40 ? 0 : 1);
  else { u8 ph = t < CO_T0 + 18 ? 0 : (u8)umod32_16(t - (CO_T0 + 18), 44), o = LV.cur[LC_TABS];   /* the chosen tablet swings once it has landed: a step's cells from the table */
    if (!(LV.mon && LV.ml == LC_TABS) && o >= 2 + cs * 44 && o < 46 + cs * 44) { u8 a = o - 2 - cs * 44, d = ph >= a ? ph - a : ph + 44 - a;
      if (d <= 4) { for (; a != ph; a = a == 43 ? 0 : a + 1) lc_steps(LC_TABS, BT_LC_TD + BT_LC_TDX[cs * 44 + a]); LV.cur[LC_TABS] = 2 + cs * 44 + ph; } else lc_set(LC_TABS, 2 + cs * 44 + ph); }
    else lc_set(LC_TABS, 2 + cs * 44 + ph); }
  landed = t >= 94 ? (u8)udiv16(t - 34, 60) : 0; if (landed > thrown) landed = thrown;
  if (pay && yes > 18) { b = (u8)((yes - 17) >> 1); if (b > thrown) b = thrown; if (yes >= 32) { a = (u8)((yes - 30) >> 1); if (a > b) a = b; } }
  lc_set(LC_BURN, a < b ? a * 10 + b : 0); lc_set(LC_PRE, b < landed ? b * 10 + landed : 0);
  lc_set(LC_SHAD, cr && u > 24 ? (u > 44 ? 44 : u) - 24 : 0); lc_set(LC_PY, cr && u >= 22);
  if (cr) { while (LV.pile + 1 < BT_LC_PILEN && BT_LC_PILEU[LV.pile + 1] <= u) LV.pile++; lc_set(LC_PILE, LV.pile); }
  if (cr && u >= 124) { u8 h = u < 132 ? BT_LC_EARS[u - 124] : 10; lc_set(LC_EARS, h < 10 ? 1 + h : ((u >> 4) & 3) == 0 ? 12 : 11); }
  if (go && u >= 110) lc_set(LC_PD, 1);   /* PAST DUE once it has landed (CONTINUE's plaque is over its top: there it stays a sprite until GAME OVER) */
  if (cr && u >= 138) lc_set(LC_FLAG, u < 146 ? BT_LC_FLAG[u - 138] : BT_LC_FLAGQ[umod32_16(((u32)u * 16297 + 8192) >> 14, BT_LC_CLOTH)]);
  BPM(3);
  lc_compose(); BPM(4);
  /* the seconds: a sprite over the bare plaque (only its tiles change, once a second) */
  if (!go && !pay && n != LV.dn && t >= 10) { const u16 *g = BT_DIG + n * 5; LV.dn = (u8)n; vdp_dma_vram(VT_DIG * 32, BT_SS_TILES + ((u32)g[1] << 3), g[2] * 16); bud = bud > g[2] ? bud - g[2] : 0; }
  bud = lc_upload(bud);
  bud = ss_load(BT_SSU_COUNT, &LV.ri[0], bud, t >= 10, 0xFF);   /* (the cache's frames drawn on 9 are still there that frame) */
  if (pay || cr) { u8 sb = pay ? 1 : 2; if (LV.sb != sb) { LV.sb = sb; LV.ri[1] = 0; } bud = ss_load(pay ? BT_SSU_YES : BT_SSU_CRUSH, &LV.ri[1], bud, 1, 0xFF); }
  if (cr) { go_depart(u);
    if (u >= 160 && u < 167) map_queue(VR_HSCROLL + 4 + (u16)(u - 160) * 128, ZROW, 64);   /* GAME OVER's line scroll table ahead (lines 1..223: nothing, while the screen is still scrolled whole) */
    if (u == 168 && !go) go_plaque_off();   /* (the plaque goes in the dark, ahead of GAME OVER's busy first frame) */
    if (BV.go_ok) bud = ss_load(BT_SSU_GO, &BV.go_ri, bud, 1, BT_GO_RA); }   /* the play goes into the night; then GAME OVER's clouds and King into its VRAM */
  if (!go && tt >= 0 && !LV.live) { pl_run(&LV.dp, tt); if (tt >= 10) LV.live = 1; }   /* the drop-in (then the map follows the cells) */
  BPM(6);
  if (tt < 0) { spr_dy -= shk; return; }
  /* the sprites, front first */
  if (!go && !cr && !pay) { char c[12] = "CREDIT "; u8 n0 = nspr, k; game_num(S.cont, c + 7, 1); spr_text(c, 160, 198, 1, 1); for (k = n0; k < nspr; k++) sat[k * 4 + 2] |= 0x8000; }   /* (above the shadow) */
  if (pay) { u8 y = yes > 50 ? 50 : yes;   /* Kurobane: YES sends him off in a huff */
    if (yes < 26) ss_put(SS_BUB_TCH, BT_BUBX_TCH, BT_BUBY);
    ss_put(yes < 20 ? SS_KT_ANGRY : (yes >> 2) & 1 ? SS_KT_FLY0 : SS_KT_FLY1, BT_K_OFF[y * 2], BT_K_OFF[y * 2 + 1]); }
  else if (!cr) ss_put(te >= 60 && f < 10 ? SS_KT_THROW : (t >> 3) & 1 ? SS_KT_FLY0 : SS_KT_FLY1, KT_X, KT_Y + bob9(t) - (tt < 18 ? BT_K_DROP[tt] : 0));   /* hovering, a bill a second */
  else {   /* the bailiff: PAY UP!, then laughing */
    if (u >= 6 && u < 76) ss_put(SS_BUB_PAYUP, BT_BUBX_PAYUP, BT_BUBY); else if (u >= 80) ss_put(SS_BUB_HAW, BT_BUBX_HAW, BT_BUBY);
    ss_put(u < 60 ? SS_KT_THROW : (u >> 3) & 1 ? SS_KT_ANGRY : SS_KT_IDLE0, KT_X + (go && u < 24 ? BT_K_ENTER[u] : 0), KT_Y + bob9(u));   /* (GAME OVER: flying in from the right) */
    if (u < BT_CRN && BT_CRN0[u] <= LV.ri[0] && BT_CRN1[u] <= LV.ri[1]) {   /* the avalanche: its hardware sprites ready made, shifted by the shake */
      const u16 *p = BT_CRH + ((u16)BT_CRHX[u] << 2); u16 k = BT_CRHX[u + 1] - BT_CRHX[u], *q = sat + ((u16)nspr << 2), l = nspr + 1, dx = spr_dx, dy = spr_dy;
      if (k > 80 - nspr) k = 80 - nspr;
      nspr += k;
      for (; k; k--, l++) { *q++ = *p++ + dy; *q++ = *p++ | l; *q++ = *p++; *q++ = *p++ + dx; }
    }
  }
  if (pay && yes >= 16 && yes < 30) { ss_put(SS_SPARK0 + 3 - ((yes - 16) >> 2), CO_CX, CO_GY - 22); ss_put(SS_SPARK2B, CO_CX - 8, CO_GY - 30); }
  if (pay && yes < 18) { const s16 *p = BT_COIN + yes * 3; ss_put((u16)p[0], p[1], p[2]); }
  if (n <= 3 && !cr && !pay) { u8 m = (u8)umod32_16(t, 24); ss_put(SS_SWEAT, CO_TX - 15, CO_GY - 30 + (s16)udiv16(m + 1, 3)); }
  if (!cr || u < 22) ss_put(pay ? (yes < 16 ? SS_PY_FAN : SS_PY_CHEER) : umod32_16(t >> 5, 3) == 2 ? SS_PY_BLINK : SS_PY_STAND, CO_TX - 16, CO_GY - 32 + yu);
  /* the bills he flicked: in the air for 34 frames, then lying (layer pre); YES sets them alight one after another */
  for (i = 0; i < thrown; i++) {
    u16 t0 = (u16)(i + 1) * 60;
    if (i < b) { s16 g = (s16)yes - 18 - i * 2, x = CO_TX + BT_PRE_DX[i]; if (g < 14) ss_put(SS_FLAME0 + (g >> 1), x, CO_GY - 3); else if (g < 30) ss_put(SS_ASH14 + ((g - 14) >> 1), x, CO_GY - 3); continue; }
    if (t - t0 < 34) { const s16 *p = BT_PRE_FLY + (u16)(i * 34 + t - t0) * 3; ss_put((u16)p[0], p[1], p[2]); }
  }
  if (!go && !pay && (!cr || u < 40) && (t >> 3) & 1) { u8 n0 = nspr; spr_char('>', cs ? 134 : 72, 120 - yo, 1); if (nspr > n0) sat[n0 * 4 + 2] |= 0x8000; }   /* by the chosen tablet, blinking */
  /* the smoke curling up from the tip (dying away when the bills come) */
  { s16 tip = CO_GY - 15 + yu - 4 - len; u8 ns = 14;
    if (cr) { ns = 0; if (u < 60 && !go) while (ns < 14 && mulu16(60, ns) < mulu16(14, 60 - u)) ns++; }   /* (the arcade's i < 14 × (1 - u / 60)) */
    {
      u16 ph = umod32_16((u32)t * 6, 700), t2 = t << 1;
      s16 hx0 = CO_CX + 128 + spr_dx, hy0 = tip - 2 + 128 + spr_dy;
      for (i = 0; i < ns; i++, ph = ph >= 650 ? ph - 650 : ph + 50) {   /* ph: tenths of a pixel up the column, 0..69.9 */
        const u8 *e = BT_SMOKE + ph * 2; s16 hy = hy0 - e[0]; u16 *q;
        if (!((i ^ t) & 1)) LV.sw[i] = (s8)(muls16(ISIN((u8)((u16)((ph + t2) * 29) >> 6)) >> 6, e[1]) >> 11);   /* (its sway: half the puffs a frame, the rest as last frame) */
        if (hy <= 128 || nspr >= 80) continue;
        q = sat + ((u16)nspr << 2); q[0] = hy; q[1] = nspr + 1; q[2] = 0x8000 | (2 << 13) | (VT_MISC + (ph < 240 ? 15 : 0) + (ph < 240 ? BT_P2_SMOKE0 : ph < 480 ? BT_P2_SMOKE1 : BT_P2_SMOKE2) - 1); q[3] = hx0 + LV.sw[i]; nspr++;
      } } }
  if (!pay && LV.dn == n) {   /* the seconds, popping up as each comes, the last three shaking */
    static const u8 POP[6] = {4, 3, 3, 2, 1, 1}; const u16 *g = BT_DIG + n * 5; const s16 *p = BT_SS_PT + ((u16)BT_SS_FR[g[0] * 2] << 2); u16 k = BT_SS_FR[g[0] * 2 + 1];
    s16 x = (s16)g[3] + (n <= 3 && !cr && ((t >> 1) & 1)) + 128 + spr_dx, y = (s16)g[4] - yo - (!cr && f < 6 ? POP[f] : 0) + 128 + spr_dy;
    for (; k; k--, p += 4) { u16 *q; if (nspr >= 80) break; q = sat + ((u16)nspr << 2); q[0] = y + p[1]; q[1] = p[2] | (nspr + 1); q[2] = p[3] + VT_DIG; q[3] = x + p[0]; nspr++; }
  }
  if (pay) for (i = 0; i < 5; i++) { s16 j = (s16)yes - (4 + i * 2); if (j <= 0) continue; if (j > 8) j = 8; ss_put(SS_PAID0 + i, BT_SS_PAID_X[i], BT_SS_PAID_Y + BT_PD_DROP[j]); }   /* PAID! bouncing in */
  spr_dy -= shk;
}
/* ---- GAME OVER (the arcade's drawOver, PR #6214): u = (crushed ? 170 : 0) + t, v = u - 170 ----
   Before v 0 the crush goes on (CONTINUE's, or draw_continue's GAME OVER way when no continue was left), and the play
   goes into the night under the shadow (go_depart): its P2 / P3 cells (which no palette fade dims) are taken away a row a
   frame while the bills come down, the rest fades all the way to the night's colour (draw_play) and is then cleared.
   From v 0 there is no shadow: plane B is the front bank of clouds (rolling in from the right, each line wavering: line
   scroll), VRAM 1..447 its tiles, the back bank's and the Mochi King's, P0 / P1 the clouds' and the King's colours. The
   King and the back bank are low-priority sprites (under the front bank and the canvas), the seal a plan on plane A. */
static u8 lc_owns(u8 x, u8 y) {   /* plane A cell (x, y) shows something of the scene's, not the play's */
  if (y >= BT_LC_CY && y < BT_LC_CY + BT_LC_CH && LV.vis[(u16)mulu16(y - BT_LC_CY, 40) + x]) return 1;
  return ov_id == OV_CONT && y >= 2 && y < 16 && x >= 9 && x < 32 && ((BT_PLQ[y - 2] >> (x - 9)) & 1);
}
static void go_rowA(u8 y, u8 all) {   /* plane A row y: its P2 / P3 cells (all: every cell) to nothing, where the play's cell shows */
  u16 *sh = planeA_shadow + (u16)mulu16(y, 40); u8 x = 0, own[40];   /* (lc_owns for the row at once: a call a cell cost ~50 lines a row) */
  { const u8 *vr = y >= BT_LC_CY && y < BT_LC_CY + BT_LC_CH ? LV.vis + (u16)mulu16(y - BT_LC_CY, 40) : (const u8 *)ZROW;
    u32 pm = ov_id == OV_CONT && y >= 2 && y < 16 ? BT_PLQ[y - 2] << 9 : 0;
    for (x = 0; x < 40; x++, pm >>= 1) own[x] = vr[x] | (u8)(pm & 1);
    x = 0; }
  while (x < 40) {
    u8 x0, any = 0;
    while (x < 40 && own[x]) x++;
    x0 = x;
    while (x < 40 && !own[x]) { u16 w = sh[x]; if (w && (all || ((w >> 13) & 3) >= 2)) { sh[x] = 0; any = 1; } x++; }
    if (any) map_queue(VR_PLANEA + ((u16)y * PLANE_W + x0) * 2, sh + x0, x - x0);
  }
  if (all) for (x = 0; x < 40; x++) sh[x] = 0;   /* (under the scene's cells too: what they give back when they go) */
}
static void go_rowB(u8 r, u8 all) {   /* plane B row r (0..31): its P2 / P3 cells to nothing (all: every cell) */
  u16 *row = (u16 *)(big_ram + 8100); const u16 *m; u8 p;
  if (all) { map_queue(VR_PLANEB + (u16)r * PLANE_W * 2, ZROW, 64); return; }
  m = par_map + (u16)mulu16(r, 40);
  for (p = 0; p < 64; p++) { u16 w = m[BV.go_col[p]]; row[p] = ((w >> 13) & 3) >= 2 ? 0 : w; }
  map_queue(VR_PLANEB + (u16)r * PLANE_W * 2, row, 64);
  if (r == 27) map_queue(VR_PLANEB + 28 * PLANE_W * 2, row, 64);   /* (rows 28..31: the bottom row and the top row again, par_write) */
  if (r == 0) for (p = 29; p < 32; p++) map_queue(VR_PLANEB + (u16)p * PLANE_W * 2, row, 64);
}
static void go_depart(u8 u) {   /* the play into the night (u: the crush's frame) */
  u8 ta, tb, k;
  ta = u < 30 ? 0 : u >= 85 ? 28 : (u8)((u - 29) >> 1); tb = u < 31 ? 0 : u >= 86 ? 28 : (u8)((u - 30) >> 1);   /* the P2 / P3 cells, a row a frame, the planes in turn (u 30..85) */
  if (u >= 141) tb = 28 + (u >= 156 ? 32 : (u8)(u - 140) * 2);           /* then (dark by u 140) everything, two rows of each plane a frame */
  if (u >= 142) ta = 28 + (u >= 156 ? 28 : (u8)(u - 141) * 2);
  if (!BV.go_rb && tb) { s32 w = par_wlo; s16 c = (s16)(w % 40); if (c < 0) c += 40; for (; w <= par_whi; w++) { BV.go_col[w & 63] = (u8)c; if (++c == 40) c = 0; } }   /* (once, before the first row: one divide, the rest counted) */
  for (k = 0; k < 4 && BV.go_rb < tb; k++, BV.go_rb++) go_rowB(BV.go_rb < 28 ? BV.go_rb : BV.go_rb - 28, BV.go_rb >= 28);
  for (k = 0; k < 4 && BV.go_ra < ta; k++, BV.go_ra++) go_rowA(BV.go_ra < 28 ? BV.go_ra : BV.go_ra - 28, BV.go_ra >= 28);
  if (BV.go_ra == 56 && BV.go_rb == 60) BV.go_ok = 1;
}
static void go_plaque_off(void) {   /* CONTINUE's plaque goes (its cells to nothing, but where the canvas shows) */
  u8 y;
  for (y = 2; y < 16; y++) { u32 m = BT_PLQ[y - 2]; u8 x = 0, off[23];   /* (off: the plaque's cell and not the canvas's; worked out a row at once, a call a cell cost a frame) */
    const u8 *vr = y >= BT_LC_CY && y < BT_LC_CY + BT_LC_CH ? LV.vis + (u16)mulu16(y - BT_LC_CY, 40) + 9 : (const u8 *)ZROW;
    if (!m) continue;
    if (vr == (const u8 *)ZROW && !(m & (m + 1))) { u8 n = 0; u16 *q; while (m) { m >>= 1; n++; } q = map_queue_n(VR_PLANEA + ((u16)y * PLANE_W + 9) * 2, n); while (n--) *q++ = 0; continue; }   /* (above the canvas: one run; ~100 cycles a cell otherwise) */
    for (x = 0; x < 23; x++, m >>= 1) off[x] = (m & 1) && !vr[x];
    x = 0;
    while (x < 23) { u8 x0; while (x < 23 && !off[x]) x++; x0 = x; while (x < 23 && off[x]) x++; if (x > x0) { u8 n = x - x0; u16 *q = map_queue_n(VR_PLANEA + ((u16)y * PLANE_W + 9 + x0) * 2, n); while (n--) *q++ = 0; } } }
}
static void ss_mask(u16 f, s16 x, s16 y, u32 mask, u8 wb) {   /* frame f's parts in mask (bits), each band of 16 lines (BT_GO_BANDY) wavering by wb (2 bits each; 0xFF: none) */
  u16 need = BT_SS_NEED[f], k; const s16 *p; u8 j;
  if ((need & 0x3FFF) > BV.go_ri) return;
  p = BT_SS_PT + ((u16)BT_SS_FR[f * 2] << 2); k = BT_SS_FR[f * 2 + 1];
  x += spr_dx + 128; y += spr_dy + 128;
  for (j = 0; k; k--, p += 4, j++, mask >>= 1) {
    s16 hx = x + p[0], hy = y + p[1]; u16 *e;
    if (!(mask & 1)) continue;
    if (nspr >= 80) return;
    if (wb != 0xFF) { u8 b = 0; while (b < 3 && BT_GO_BANDY[b + 1] <= p[1]) b++; hx += ((wb >> (b * 2)) & 3) - 1; }
    if (hx <= 96 || hx >= 448 || hy <= 96 || hy >= 352) continue;
    e = sat + ((u16)nspr << 2); e[0] = hy; e[1] = p[2] | (nspr + 1); e[2] = p[3]; e[3] = hx; nspr++;
  }
}
static void go_chunk(const char *s, u8 i, s16 x0, s16 y, u8 pc) {   /* letters i..i+2 of a line drawn at x0 */
  char b[4]; u8 j;
  for (j = 0; j < 3 && s[i + j]; j++) b[j] = s[i + j];
  b[j] = 0; if (j) cv_text(&ov2, b, x0 + 8 * i, y, pc, 0, 1, 1);
}
static __attribute__((noinline)) void draw_gameover(void) {
  u16 t = S.t, u = S.crushed ? 170 + t : t, bud; s16 v = (s16)u - 170, shk; u8 i, vv;
  if (ov_id != OV_GAMEOVER) {   /* straight from the play (no continue was left): the crush first, CONTINUE's way */
    ov_id = OV_GAMEOVER; bt_cover(0, 2, 40, 26);
    memset(&LV, 0, (u16)(u32)&((LcVars *)0)->dl); LV.dn = 0xFF; LV.live = 1; go_reset();
  }
  if (v < 0) { draw_continue(); return; }
  vv = v > BT_GO_VE ? BT_GO_VE : (u8)v;
  LV.vf = vframe;
  if (!BV.go_ls) {   /* the scene's first frame */
    BV.go_ls = 1; pl_p = BT_GOSEAL_PL;
    ov_open(&ov2, 104, 208, 112, 16, BT_GO_SCV, ov2_ram, 1); ov2_id = OV_GAMEOVER;
  }
  BPM(5); shk = v >= 46 && v < 56 ? BT_GO_SHK[v - 46] : 0; go_shy = (s8)shk; spr_dy += shk;
  /* the sprites, front first: the ink, PAST DUE (until the canvas has it), Kurobane, the HAs, the King, the back bank */
  if (v >= 46) { const s16 *p = BT_GO_INK + (u16)((v > 56 ? 56 : v) - 46) * 48; for (i = 0; i < 16; i++, p += 3) ss_put((u16)p[0], p[1], p[2]); }
  if (!BV.go_pd) ss_put(SS_PASTDUE, BT_PASTDUE_X, BT_PASTDUE_Y);
  if (v < 20) ss_put((u >> 3) & 1 ? SS_KT_ANGRY : SS_KT_IDLE0, KT_X, KT_Y + bob9(u));
  else { const s16 *p = BT_GO_KL + ((v > 50 ? 50 : v) - 20) * 2; ss_put(v < 50 ? ((v >> 2) & 1 ? SS_KT_FLY0 : SS_KT_FLY1) : ((v >> 4) & 1 ? SS_KT_IDLE1 : SS_KT_IDLE0), p[0], p[1]); }
  if (v > 12) {
    s16 ky = BT_GO_KY[(v > 44 ? 44 : v) - 12];
    for (i = 0; i < 3; i++) { s16 t0 = 30 + i * 22; if (v >= t0) { u8 f = (u8)umod32_16(v - t0, 66); if (f < 40) { const s16 *p = BT_GO_HA + (i * 40 + f) * 2; ss_put(f < 30 ? SS_HA_M : SS_HA_N, p[0], ky + p[1]); } } }
    if (v > 20 && (v >> 3) & 1) ss_mask(SS_KINGEYE, 196, ky, 0xFF, 0xFF);
    ss_mask(SS_KING, 196, ky, BT_GO_KM[vv], 0xFF);
  }
  ss_mask(SS_CLOUDB, BT_GO_BX[vv], BT_GO_BY, BT_GO_BM[vv], BT_GO_WB[umod32_16(t, 900)]);
  spr_dy -= shk; 
  /* the canvas: the incense gone, PAST DUE in (one change of picture at a time), her ears, the flag, the line */
  if (LV.mon) lc_mark_run();
  else if (LV.cur[LC_STICK]) lc_set(LC_STICK, 0);
  else if (!LV.cur[LC_PD]) lc_set(LC_PD, 1);
  lc_set(LC_EARS, ((u >> 4) & 3) == 0 ? 12 : 11);
  lc_set(LC_FLAG, BT_LC_FLAGQ[umod32_16(((u32)u * 16297 + 8192) >> 14, BT_LC_CLOTH)]);
  if (v > 70) lc_set(LC_DEBT, (v >> 5) & 1 ? 1 : 2);
  lc_compose(); 
  bud = lc_upload(64);
  if (LV.cur[LC_PD] && !LV.mon && !LV.ndl && !LV.qn) BV.go_pd = 1;
  if (BV.go_ok) bud = ss_load(BT_SSU_GO, &BV.go_ri, bud, 1, BV.go_pd ? 0xFF : BT_GO_RA);   /* (the rest where the crush's frames were: once PAST DUE no longer needs its sprite) */
  if (BV.go_pd && v >= 4) pl_run(&pl_p, v);   /* the seal (its tiles go up from v 4, partly where PAST DUE's sprite was) */
  /* the front bank: its map once its tiles are up (the last columns from v 2: further right they would wrap round to the left edge), its lines' scroll */
  if (BV.go_ri >= BT_GO_RF) {
    u8 r;
    if (!(BV.go_fm & 1)) { BV.go_fm |= 1; for (r = 0; r < 8; r++) map_queue(VR_PLANEB + (u16)((BT_GO_FY >> 3) + r) * PLANE_W * 2, BT_GO_FMAP + r * 26, 23); }
    if (v >= 2 && !(BV.go_fm & 2)) { BV.go_fm |= 2; for (r = 0; r < 8; r++) map_queue(VR_PLANEB + ((u16)((BT_GO_FY >> 3) + r) * PLANE_W + 23) * 2, BT_GO_FMAP + r * 26 + 23, 3); }
  }
  { s16 *hs = (s16 *)(big_ram + 8100), X = BT_GO_FX[vv] - 1; const u8 *w = BT_GO_WF + (umod32_16(t, 900) << 4); u8 j;   /* (4 lines a byte, constant shifts: a variable shift a line cost ~16 lines) */
    for (j = 0; j < 16; j++, hs += 4) { u8 b = *w++; hs[0] = X + (b & 3); hs[1] = X + ((b >> 2) & 3); if (j < 15) { hs[2] = X + ((b >> 4) & 3); hs[3] = X + (b >> 6); } } }
  /* SCORE n under the line: drawn ahead (three letters a frame), its tiles sent ahead, shown with the line */
  if (S.score > 0) {
    if (v >= 50 && v < 55) { char s2[16] = "SCORE "; u8 n = 6; game_num(S.score, s2 + 6, 1); while (s2[n]) n++; go_chunk(s2, (u8)(v - 50) * 3, 160 - (n * 8 - 1) / 2, 208, PC('7')); }
    if (v >= 50 && v <= 70) cv_upload(&ov2, 16); else if (v > 70) cv_flush(&ov2);
  }
}
/* THE END (the game won): the arcade's drawTheEnd. Pyon pounds mochi on the full moon, golden clouds drift across its
   foot, petals fall, and the scroll opens: THE END bounces in, THANK YOU FOR PLAYING!, the score, the END seal. The
   night is plane B, loaded whole while the display is off (its stars' twinkle and the pounding: map words); the
   scroll a plan on plane A (over the sprites); SCORE n canvas ov3, drawn ahead while hidden; Pyon, the clouds and
   the petals sprites (tools/between.js). Called by screens.c scr_gameover_draw, first after full_screen. */
static void en_cells(const u16 *e) {   /* a state's runs of cells onto plane B: count, then (cell, n, n words) */
  u16 nr = *e++;
  for (; nr; nr--) { u16 c = e[0], y = udiv16(c, 40); u8 n = (u8)e[1], k; u16 *q = map_queue_n(VR_PLANEB + ((y << 6) + c - (u16)mulu16(y, 40)) * 2, n); e += 2; for (k = 0; k < n; k++) q[k] = *e++; }
}
/* one firework (the arcade's firework(j, f): j which, f frames since it went up): the rising spark, the flash, the ring of
   embers (tools/between.js E_FW) that droop, change colour and blink out; behind the moon's halo none is drawn */
static void en_firework(u16 j, u8 f) {
  const s16 *P = BT_FW_J + umod32_16(j, BT_FW_NJ) * 4; s16 x = P[0], y = P[1]; u8 i, e, kind, set = (u8)P[3];
  if (f < 16) { spr_put8((BT_FW_PRISE << 13) | (1 + BT_EN_NT + BT_FW_RISE), x - 3, 134 - (s16)((u16)mulu16(134 - y, BT_FW_RISEK[f]) >> 8)); return; }
  e = f - 16;
  if (e < 6) spr_tile(1 + BT_EN_NT + BT_FW_FLASH + e * 4, x - 8, y - 8, 2, 2, BT_FW_PFLASH << 13);
  kind = e <= 22 ? 0 : e <= 35 ? 1 : e <= 41 ? 2 : 3;
  { const s8 *o = BT_FW_OFS + (u16)mulu16((u16)P[2] * 64 + e, BT_FW_N * 2); u16 a = ((u16)BT_FW_EPAL[set] << 13) | (1 + BT_EN_NT + BT_FW_EMB + (set * 4 + kind) * BT_FW_N);
    for (i = 0; i < BT_FW_N; i++, o += 2) {
      s16 sx = x + o[0], sy = y + o[1], dx = sx + 4 - 160, dy = sy + 4 - 76;
      if (e >= 40 && ((i + f) & 1)) continue;   /* (the last of it blinking out) */
      if (!(i & 3)) { u8 v = VDP_HV >> 8; if (v >= 0xD4 && v < 0xE0) return; }   /* (a frame too busy: the rest of this burst waits a frame rather than the whole frame waiting) */
      if (dx > -67 && dx < 67) { if (dx < 0) dx = -dx; if (dy < 0) dy = -dy; if (dy <= 66 && dx < BT_FW_MOON[dy]) continue; }   /* (behind the moon) */
      spr_put8(a + i, sx, sy);
    } }
}
/* the cast walks by on the golden clouds (the yokai who paid, the ones between with a balloon), Kurobane flying over them */
static void en_cast(u16 t) {
  static const u16 CA[6][2] = { { F_TANUKI0, F_TANUKI1 }, { F_WISP0, F_WISP1 }, { F_DARUMA0, F_DARUMA_SIDE }, { F_KASA0, F_KASA1 }, { F_CROW0, F_CROW1 }, { F_ONI0, F_ONI1 } };
  s16 base = (s16)umod32_16(t >> 1, 560) - 210, x; u8 i;
  x = base + 6 * 30 + 10;
  if (x > -30 && x < 330) spr_frame((t >> 3) & 1 ? F_TG_FLY0 : F_TG_FLY1, x, 30 - 16 + (s16)((ISIN((u8)(mulu16(t, 869) >> 8)) * 3 + 8192) >> 14), 0);
  for (i = 0; i < 6; i++) {
    u8 big = i == 5, step = ((t >> 3) + i) & 1; s16 h = big ? 32 : 16, y;
    x = base + (5 - i) * 30; if (x < -30 || x > 330) continue;
    y = 146 - 16 - h;
    if (!big && (i & 1)) spr_tile(1 + BT_EN_NT + BT_FW_BALLOON, x + 3, y - 15, 1, 2, BT_FW_PBALLOON << 13);
    spr_frame(CA[i][step], x, y - (step && !big ? 1 : 0), 0);
  }
}
void draw_theend(u8 first) {
  u16 t = S.t; u8 i;
  BPM(2); BPM(6);
  if (first) {   /* (the display is off) */
    u16 y; const u16 *m = BT_EN_MAP;
    vdp_dma_now(32, BT_EN_TILES, BT_EN_NT * 16);
    for (y = 0; y < 28; y++) { u8 x; vdp_vram_addr(VR_PLANEB + y * PLANE_W * 2); for (x = 0; x < 40; x++) VDP_DATA = *m++; }
    spr_reserve(BT_EN_NSPR); vdp_dma_now(VT_SPR * 32, BT_EN_SPR, BT_EN_NSPR * 16);
    vdp_dma_now((1 + BT_EN_NT) * 32, BT_EN_FW, BT_EN_FWN * 16);   /* the fireworks', the crumbs' and the balloons' tiles after the night's */
    pl_p = BT_THEEND_PL; ov_open(&ov3, RC(BT_R_ESCORE), VT_TEXT + BT_EN_POOL, ov3_ram, 1); bt_p3 = BT_ESCORE_EV;
    BV.en_ph = BV.en_st = BV.en_ks = 0;   /* (the map as loaded: step 0, the mallet up, the King's first look) */
  }
  { u8 ph = (u8)umod32_16(t >> 4, 7), st = !((t >> 4) & 1) ? 0 : (t & 15) < 5 ? 1 : 2;
    if (ph != BV.en_ph) { BV.en_ph = ph; en_cells(BT_EN_STARS + BT_EN_STARS_IX[ph]); }
    if (st != BV.en_st) { BV.en_st = st; en_cells(BT_EN_POUND + BT_EN_POUND_IX[st]); }
    { u8 ks = (t >> 3) & 3; if (ks != BV.en_ks) { BV.en_ks = ks; en_cells(BT_EN_KING + BT_EN_KING_IX[ks]); } } }
  BPM(3); pl_run(&pl_p, (s16)t); BPM(4);
  /* SCORE n: on its paper (from 41) three letters a frame while hidden, its tiles sent ahead, shown at 61 */
  bt_play(&ov3, &bt_p3, t);
  if (t >= 42 && t < 47) { char u[16] = "SCORE "; s16 n = 6; game_num(S.score, u + 6, 1); while (u[n]) n++;
    { u8 k = (u8)(t - 42) * 3, j; char b[4]; for (j = 0; j < 3 && u[k + j]; j++) b[j] = u[k + j]; b[j] = 0;
      if (j) cv_text(&ov3, b, 160 - (n * 8 - 1) / 2 + 8 * k, 185, BT_EN_SCORE_PC, 0, 1, 0); } }
  if (t > 60) cv_flush(&ov3); else cv_upload(&ov3, 16);
  /* the sprites, front first: the petals (behind the scroll), Kurobane and the cast, the golden clouds, the King's crumb, Pyon, the fireworks */
  { /* x = (53 i + 0.4 t + 10 sin(t / 20 + i)) mod 330, y = (37 i + (0.5, 0.7, 0.9) t) mod 250, in 128ths and 64ths: the
       parts that grow with t taken mod once a frame, each petal's start from a table (a divide a petal cost ~3 lines) */
    u16 xt = (u16)umod32_16(mulu16(t, 51), 42240), yt[3]; u8 a0 = (u8)((u16)mulu16(t, 521) >> 8);
    yt[0] = (u16)umod32_16(mulu16(t, 32), 16000); yt[1] = (u16)umod32_16(mulu16(t, 45), 16000); yt[2] = (u16)umod32_16(mulu16(t, 58), 16000);
    for (i = 0; i < 18; i++) {
      u32 v = (u32)xt + BT_EN_PX[i]; s32 w; u16 Y = yt[BT_EN_PC[i]] + BT_EN_PY[i];
      if (v >= 42240) v -= 42240;
      w = (s32)v + BT_EN_PSIN[(u8)(a0 + i * 41)]; if (w < 0) w += 42240; else if (w >= 42240) w -= 42240;
      if (Y >= 16000) Y -= 16000;
      spr_put8(((i & 1 ? BT_EN_PPAL1 : BT_EN_PPAL0) << 13) | (VT_SPR + 21 + (i & 1)), (s16)((u16)w >> 7) - 5, (s16)(Y >> 6) - 5 - 16);
    } }
  { static const u16 PRE[14] = { F_TG_FLY0, F_TG_FLY1, F_TANUKI0, F_TANUKI1, F_WISP0, F_WISP1, F_DARUMA0, F_DARUMA_SIDE, F_KASA0, F_KASA1, F_CROW0, F_CROW1, F_ONI0, F_ONI1 };
    if (t >= 1 && t <= 14) spr_preload(PRE[t - 1]); }   /* (the cast's frames into the cache ahead, a frame each: a hunt for room in a busy frame cost ~60 lines) */
  en_cast(t); BPM(5);
  for (i = 0; i < 4; i++) {
    s16 x = (s16)(umod32_16(mulu16(i, 97 * 4) + t, 1600) >> 2) - 40 - 7, y = 130 + (i & 1) * 12 - 16 - 12;
    spr_tile(VT_SPR, x, y, 4, 3, BT_EN_CPAL << 13); spr_tile(VT_SPR + 12, x + 32, y, 3, 3, BT_EN_CPAL << 13);
  }
  { u8 f = (u8)umod32_16(t, 96); if (f < 40) spr_put8((BT_FW_PCRUMB << 13) | (1 + BT_EN_NT + (f > 20 ? BT_FW_CRUMB3 : BT_FW_CRUMB)), 222, 78 - 16 - 4 - (s16)((f * 2 + 2) / 5)); }   /* a crumb of mochi off the King's chewing */
  spr_frame((t >> 4) & 1 ? F_PY_CHEER_X2 : F_PY_STAND_X2, BT_EN_PYX, BT_EN_PYY, 0); BPM(6);
  if (t > 24) { u16 tt = t - 24, j1 = udiv16(tt, 22), j; for (j = j1 >= 3 ? j1 - 3 : 0; j <= j1; j++) { u16 f = tt - (u16)mulu16(j, 22); if (f < 80) en_firework(j, (u8)f); } }
}
static void draw_overlays(void) {
  u8 want = OV_NONE, closed = 0;
  if (S.mode == M_INTRO) want = OV_INTRO;
  else if (S.mode == M_READY && !S.tut) want = OV_READY;
  else if (S.mode == M_CLEAR && S.tut && S.t > 30) want = OV_TCLEAR;
  else if (S.mode == M_CLEAR && !S.tut) want = OV_CLEAR;
  else if (S.mode == M_GAMEOVER) want = OV_GAMEOVER;
  else if (S.mode == M_CONTINUE) want = OV_CONT;
  else if (S.mode == M_BINTRO) want = OV_BINTRO;
  else if (S.mode == M_BEND && S.t > 20) want = OV_BEND;
  else if (S.tut && S.mode != M_CLEAR) want = OV_TUT;
  if (want == OV_GAMEOVER && ov_id == OV_CONT) ov_id = OV_GAMEOVER;   /* the crush goes on into GAME OVER: the scene stays */
  else if (want != ov_id && ov_id) {
    closed = 1;
    if (ov_id == OV_INTRO) { ov.shown = ov2.shown = 0; bt_cov.on = 0; }   /* (the card has rolled itself up: the plan's last frames gave the play's cells back, nothing to restore, where restoring the whole cover was ~1000 words at once) */
    if (ov_id == OV_GAMEOVER || ov_id == OV_CLEAR || ov_id == OV_INTRO) ov_close(&ov2, &ov2_id);
    if (ov_id == OV_INTRO || ov_id == OV_CLEAR) spr_flush_cache();   /* (the cache's end back to the play) */
    if (ov_id == OV_GAMEOVER) go_reset();   /* (the line scroll and the shake off: the next game's play) */
    if (ov_id == OV_CONT) { go_shy = 0; spr_flush_cache(); }   /* (the cache's end back to the play) */   /* (the cache's end back to the play) */
    if (want == OV_READY && bt_cov.on) BV.unc = 1; else { BV.unc = 0; bt_uncover(); }
    ov_close(&ov, &ov_id);
  }
  bt_uncover_step(7);
  switch (want) {
    case OV_INTRO: draw_intro(); break;
    case OV_READY:
      /* READY!: its tiles made ahead (tools/between.js; drawn here it cost ~400 lines, the frame the stage card or a life
         lost hands over to it), a DMA from the ROM; the canvas only for its map (blinking) and to keep the play off it */
      if (ov_id != OV_READY && closed) break;   /* (the frame a screen hands over is busy enough: READY! the next) */
      if (ov_id != OV_READY) { u16 k; ov_open(&ov, BT_READY_BOX, VT_TEXT, ov_ram, 1); ov_id = OV_READY;
        for (k = 0; k < BT_READY_N; k++) { ov.tpal[k] = 2; ov.dirty[k] = 0; } ov.anyd = 0; vdp_dma_vram(VT_TEXT * 32, BT_READY_T, BT_READY_N * 16); ov_vis = 0; }
      { u8 vis = ((S.t >> 3) % 4) != 3; if (vis != ov_vis) { ov_vis = vis; if (vis) { ov.mapdirty = 1; cv_flush(&ov); } else cv_hide(&ov); } else if (vis) cv_flush(&ov); }
      break;
    case OV_TCLEAR:
      if (ov_id != OV_TCLEAR) { banner_open(&ov, &ov_id, OV_TCLEAR, "TUTORIAL CLEAR!", PC('m'), -16, 0); ov_key = 0; }
      if (S.t > 90 && !ov_key) { ov_key = 1; ov_open(&ov, 0, 72, 320, 60, VT_TEXT, ov_ram, 1); banner(&ov, "TUTORIAL CLEAR!", PC('m'), -16); cv_text(&ov, "NOW PICK A MODE AND PLAY!", 160, 136 - 16, PC('7'), 1, 1, 1); }
      cv_flush(&ov); break;
    case OV_CLEAR: draw_clear(); break;
    case OV_GAMEOVER: draw_gameover(); break;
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
  if (!S.paused && ov2_id == OV_PAUSE) ov_close(&ov2, &ov2_id);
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
  if (S.mode == M_DYING && S.bonus <= 0 && !S.tut && S.t < 190) spr_text("TIME OVER", 160, 92, 2, 1);   /* the miss of a TIME OVER */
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
static inline __attribute__((always_inline)) void draw_enemy(Actor *e, s16 wx) {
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
    if (e->type == EN_WISP) spr_frame(F_WISP_B0_G + ((e->t >> 3) & 1), x, y + dy, 0); else spr_frame(F_TANUKI_B0 + ((e->t >> 3) & 1), x, y, 0);
    return;
  }
  if (e->type == EN_WISP) { f = (side ? F_WISP_S0 : F_WISP0) + ((e->t >> 4) & 1); y += ((ISIN((u8)(e->t * 1157 >> 8)) * 3 + 16384) >> 15) - 1; }
  else if (e->type == EN_TANUKI) { f = e->st == ES_ROLL || (e->st == ES_FALL && e->roll > 0) ? F_TANUKI_BALL : e->st == ES_CROUCH ? F_TANUKI1 : F_TANUKI_S0 + ((e->t >> 3) & 1); if (e->st == ES_CROUCH) y++; }
  else if (e->type == EN_CROW) f = F_CROW0 + ((e->t >> 3) & 1);
  else if (e->type == EN_KASA) f = e->st == ES_HOP || e->st == ES_FALL ? F_KASA1 : F_KASA0;
  if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1 ? (umod32_16(S.frame, 3) == 0) : 1) { if (e->type == EN_WISP) spr_frame(f + F_WISP0_G - F_WISP0, x, y, fl); else spr_frame(f, x, y, fl); } return; }
  if (e->st == ES_KICKED) { spr_rot(kick_base(f), x, y, (s32)e->t * 102, fl); return; }
  /* the wisp's glow (the arcade's bloom): the same frame with its halo baked in, 24×16 at -4,0 (gfx.js wisp*_g) — one
     sprite as before, so it costs the 68000 nothing (a halo sprite of its own cost stage 3 46 dropped frames in 2400) */
  if (e->type == EN_WISP) f += F_WISP0_G - F_WISP0;   /* (the frame's -4,0 is in SPR_FRAMES) */
  if (e->st == ES_STUN) { spr_frame(F_STARS, x + 4, y - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, x, y, ((e->t >> 3) & 1) ? SF_H : 0); return; }
  if (e->type == EN_TANUKI && e->st == ES_ROLL) { spr_rot(F_TANUKI_BALL, x, y, e->dir < 0 ? -((s32)e->t * 90) : (s32)e->t * 90, 0); return; }
  spr_frame(f, x, y, fl);
}
static inline __attribute__((always_inline)) void draw_daruma(Actor *d, s16 wx) {
  s16 x = PX(d->x) - 8 + wx, y = PX(d->y) - 16; s32 q; u8 k;
  if (d->hot && (S.frame & 2)) spr_frame(F_HOTBOX, x, y, 0);
  if (d->st == ES_LAD) { spr_frame(F_DARUMA_BACK, x, y, 0); return; }
  if (d->st == ES_WOB) {   /* (0 <= wt < WOB_T; |a| <= 115, kk <= 256: muls.w and divu.w, not gcc's 32-bit library calls) */
    s16 kk = 256 - (s16)udiv16((u16)d->wt << 8, WOB_T), a = (s16)((s32)ISIN((u8)(d->wt * 4700 >> 8)) * 115 >> 14); s32 sway = muls16(a, kk) >> 8;
    sway = muls16((s16)sway, kk) >> 8; spr_rot(F_DARUMA0, x, y, sway, 0); return; }
  q = d->rot >> 8; k = (u8)(q & 3);   /* (((q % 4) + 4) % 4) */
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
  if (screen_kind == SK_BOOT) { extern void boot_vblank(void); boot_vblank(); return; }   /* the BITBOX boot logo (boot.c) */
  {
    vdp_reg(15, 2);
    extern s16 st_shx, st_shy;
    s16 ax = shx, ay = shy, bx = shx, by = shy;
    if (screen_kind == SK_STORY) { ax = ay = 0; bx = st_shx; by = st_shy; }   /* the story shakes its scene, not its text */
    else if (screen_kind != SK_PLAY) ax = ay = bx = by = 0;
    if (screen_kind == SK_PLAY) { u8 i; ay += go_shy; by += go_shy; if (!BV.go_ls) { bx += par_bx; by -= par_oy8 >> 3; } for (i = 0; i < par_nq; i++) par_write(par_q[i][0], par_q[i][1]); par_nq = 0; vdp_reg(15, 2); sway_vblank(); }
    vdp_reg(12, screen_kind == SK_PLAY && sh_want ? 0x89 : 0x81);   /* H40, shadow/highlight (bg_dim) */
    if (screen_kind == SK_SEL) { extern void ms_vblank(void); vdp_reg(11, 3); vdp_vsram_addr(0); VDP_DATA = 0; VDP_DATA = 0; ms_vblank(); }   /* the mode select: line scroll (its table is select.c's) */
    else if (screen_kind == SK_PLAY && BV.go_ls) {   /* GAME OVER's front bank of clouds: line scroll, its lines (where plane B's vertical scroll puts them) each their own */
      const s16 *hs = (const s16 *)(big_ram + 8100); s16 s0 = BT_GO_FY + by, k0 = 0, k1 = 62, y;
      vdp_reg(11, 3);
      /* (the table's other lines were zeroed ahead, draw_continue u 160..166) */
      if (s0 < 0) k0 = -s0; if (s0 + 62 > 224) k1 = 224 - s0;
      vdp_reg(15, 4); vdp_vram_addr(VR_HSCROLL + 2 + ((s0 + k0) << 2)); for (y = k0; y < k1; y++) VDP_DATA = hs[y];
      vdp_reg(15, 2);
    } else vdp_reg(11, 0);
    if (screen_kind != SK_SEL) { vdp_vram_addr(VR_HSCROLL); VDP_DATA = ax; VDP_DATA = bx;
      vdp_vsram_addr(0); VDP_DATA = -ay; VDP_DATA = -by; }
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
  if (dim_lv) goto small;   /* (the faded palettes are bg_dim's) */
  /* the lights: 0.6 + 0.25 sin(f/7 + 2.1k) + 0.15 sin(f/2.9 + 5.3k), in four steps (every other frame) */
  if (nflk_lv && !(f & 1)) for (i = 0; i < nflk_lv; i++) {
    const u16 *q = flk_lv + i * 5;
    s16 v = (s16)((muls16(ISIN((u8)((u16)mulu16(f, 93) >> 4) + i * 86), 25) + muls16(ISIN((u8)((u16)mulu16(f, 225) >> 4) + i * 216), 15)) >> 12);   /* ±160 */
    u8 k = v < -80 ? 0 : v < 0 ? 1 : v < 80 ? 2 : 3;
    if (pal_buf[q[0]] != q[1 + k]) pal_set((u8)q[0], q[1 + k]);
  }
small:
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
  if (!S.paused && S.mode != M_CONTINUE && !(S.mode == M_GAMEOVER && !S.fin)) par_step();   /* (the scenery stays: GAME OVER takes plane B) */
  if (S.paused) shx = shy = spr_dx = spr_dy = 0;
  spr_begin();
  BPM(3); { s16 t = S.t, lv = 0; u8 sh = 0; u16 to = 0; go_scene = 0;   /* the arcade's dim behind the screens between stages (bg_dim) */
    if (S.mode == M_CLEAR && !S.tut) { if (t >= 24) sh = 1; else if (t > 10) lv = (t - 10) * 8 / 14; }                       /* 9/16 (the scroll opens under the shadow) */
    else if (S.mode == M_INTRO && !S.tut) { to = BT_GO_NIGHT; lv = t < 12 ? (t * 9 + 6) / 12 : t < 134 ? 9 : t < 150 ? ((150 - t) * 9 + 8) / 16 : 0; }   /* the arcade's dim behind the stage card (the background only: the sprites share the card's palettes) */
    else if (S.mode == M_CONTINUE || (S.mode == M_GAMEOVER && !S.fin)) {   /* toward the night's '1' (twice it under the shadow): 12/16 (CONTINUE), 13/16 (GAME OVER) */
      s16 u = S.mode == M_CONTINUE ? (S.crush == 0xFF ? -1 : S.crush) : S.crushed ? 170 + t : t, go = S.mode == M_GAMEOVER;
      to = BT_GO_NIGHT; if (t < 9 && !(go && S.crushed)) lv = t; else { sh = 1; to = BT_GO_NIGHT2; lv = t >= 18 || S.crushed ? 8 : (t - 9) * 8 / 9; if (go && t >= 18) lv = t >= 26 ? 10 : 8 + (t - 18) / 4; }
      if (u >= 110) lv = (go ? 10 : 8) + (u >= 140 ? (go ? 6 : 8) : (u - 110) * (go ? 6 : 8) / 30);   /* then all the way into the night (go_depart clears it) */
      if (u >= 170) {   /* GAME OVER's scene: no shadow, the clouds' and the King's palettes */
        if (dim_lv != 0xFE) { u8 k; for (k = 0; k < 32; k++) pal_buf[k] = BT_GO_PAL[k]; pal_buf[0] = BT_GO_NIGHT; pal_dirty = 1; dim_lv = 0xFE; }
        sh_want = 0; go_scene = 1; } }
    if (!go_scene) bg_dim((u8)lv, sh, to); }
  hud_sprites();
  sway_tick(!S.paused && !sh_want && (S.bon || S.mode == M_READY || S.mode == M_PLAY || S.mode == M_DYING));
  if (sh_want || go_scene) { BPM(1); draw_hud(); BPM(6); draw_overlays(); spr_end(); return; }   /* (under the shadow: the play's sprites are dimmed away) */
  if (S.bon) { draw_bonus_sprites(); draw_hud(); draw_overlays(); TM(15, draw_ambient(TH_NIGHT)); spr_end(); return; }
  update_dyn(); 
  /* dango on plane A */
  TM(9, dango_bobs());
  TM(13, draw_pops());
  TM(14, draw_fx());
  if (S.onibi_on && !(S.ob_stun > 0 && (S.frame & 1))) spr_frame(F_ONIBI0_G + ((S.frame >> 3) & 1), PX(S.ob_x) - 8, PX(S.ob_y) - 8, 0);   /* (with its glow, gfx.js) */
  TM(12, draw_actors());
  TM(10, for (i = 0; i < L.ncloud; i++) spr_frame(F_CLOUD_BAMBOO + DEF->theme, PX(L.cloud[i].x), PX(L.cloud[i].y), 0));
  TM(11, {   /* (VBTEST builds time the pieces: tools/perf.py) */
  if (S.moon_on) { u16 k = S.moon_t; s16 dy = k < 30 ? -30 + k : (s16)((ISIN((u8)(k < 15000 ? udiv16(mulu16(k, 41), 10) : (u32)k * 41 / 10)) * 2 + 8192) >> 14);
    spr_frame(F_MOON_G, S.moon_x, S.moon_y + dy, 0); if (ISIN((u8)udiv16(mulu16(k - (u16)mulu16(udiv16(k, 640), 640), 68), 10)) > -8000 && (S.frame & 1)) spr_frame(F_GLOW, S.moon_x, S.moon_y, 0); }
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
