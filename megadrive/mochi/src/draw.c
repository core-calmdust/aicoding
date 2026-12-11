/* PETTANTAN! (Mega Drive) — the play screen: backdrop on plane B, dango and moving tiles on plane A, actors as sprites,
   the HUD on the window plane, banners on plane A canvases. A port of game.js draw(). */
#include "game.h"
#include "gfx.h"
#include "texts.h"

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
static u8 spc[64];                   /* letter -> sprite palette<<4 | index (P2/P3) */
static u8 meter_tiles_pc[3];
static s16 shx, shy;
void game_num(u32 v, char *o, u8 pad);

/* ---- plane A cells: the shadow copy, written through unless a canvas covers the cell ---- */
static u8 covered(Canvas *c, u8 x, u8 y) {
  if (!c->shown || x < c->cx || y < c->cy || x >= c->cx + c->cw || y >= c->cy + c->ch) return 0;
  return c->tpal[(y - c->cy) * c->cw + (x - c->cx)] != 0xFF;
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
static u16 dango_attr(u8 k) { return TILE_ATTR(DANGO_PAL, 0, 0, 0, VT_DANGO + k); }
static void dango_cells(u8 i, u8 show, u8 bob) {
  u8 c = (u8)((L.dango[i].x - 4) >> 3), r = (u8)((L.dango[i].y - 16) >> 3), r2 = r + 2;
  u16 below = r2 < 28 ? planeA_shadow[r2 * 40 + c] : 1;
  u8 bel_ok = below == 0 || (below & 0x7FF) == VT_DANGO + 4;
  if (!show) { pa_set(c, r, 0); pa_set(c, r + 1, 0); if (bel_ok) pa_set(c, r2, 0); return; }
  if (!bob) { pa_set(c, r, dango_attr(0)); pa_set(c, r + 1, dango_attr(1)); if (bel_ok) pa_set(c, r2, 0); }
  else { pa_set(c, r, dango_attr(2)); pa_set(c, r + 1, dango_attr(3)); if (bel_ok) pa_set(c, r2, dango_attr(4)); }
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
    u8 bp = S.frame % 240, on = bp < 190, warn = bp >= 150 && bp < 190, hide = warn && ((S.frame >> 2) & 1);
    u16 key = (u16)((on ? 1 : 0) | (hide ? 2 : 0)) | ((u16)((S.frame >> 4) % 5) << 2);
    if (key != blink_key) {
      blink_key = key;
      for (y = 0; y < 28; y++) for (x = 0; x < 40; x++) if (L.g[y * 40 + x] == T_BLINK) {
        u16 a;
        if (!on) a = dyn_attr(DK_BLINKOFF);
        else if (hide) a = 0;
        else a = dyn_attr(((x + (S.frame >> 4)) % 5 == 0 ? DK_BLINKS0 : DK_BLINK0) + (x & 1));
        pa_set(x, y, a);
      }
    }
  }
}
static void hud_reset(void);
void play_screen(u8 lv) {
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
  for (y = 0; y < 28; y++) put_map_row(VR_PLANEB, 0, y, G->map + y * 40, 40);
  vdp_fill(VR_PLANEB + 28 * 128, 4 * 128, 0);
  vdp_fill(VR_PLANEA, 0x1000, 0); memset(planeA_shadow, 0, sizeof planeA_shadow);
  vdp_fill(VR_WINDOW, 0x100, 0);
  ov.shown = ov2.shown = 0; ov_id = ov2_id = 0; ov_vis = 0;
  conv_phase = 0xFF; blink_key = 0xFFFF;
  if (lv != STAGE_BONUS) {
    put_dyn_static();
    for (i = 0; i < L.ndango; i++) { dango_bob[i] = 0; if (!S.got[i]) dango_cells(i, 1, 0); }
  }
  /* write the queued plane A cells now (display is off) */
  wait_vblank();
  spr_init(VT_SPR, 336);
  cv_setup(0x0C);
  { u8 l; for (l = 0; l < N_LETTERS; l++) { u16 want = LETTER_MD[l], bd = 0xFFFF; u8 p, k, b = 0x21;
      for (p = 2; p < 4; p++) for (k = 1; k < 16; k++) { u16 c = pal_buf[p * 16 + k]; s16 r = ((c >> 1) & 7) - ((want >> 1) & 7), g = ((c >> 5) & 7) - ((want >> 5) & 7), bl = ((c >> 9) & 7) - ((want >> 9) & 7); u16 d = 3 * r * r + 4 * g * g + 2 * bl * bl; if (d < bd) { bd = d; b = (p << 4) | k; } }
      spc[l] = b; } }
  cv_init(&hud, VR_WINDOW, 0, 0, 40, 2, VT_HUD, hud_ram, 1);
  hud_reset();
  (void)row; (void)meter_tiles_pc;
  wait_vblank(); vdp_display(1);
}

/* ---- the HUD (window plane, rows 0-1) ---- */
static u32 h_score = 0xFFFFFFFF, h_hi; static u8 h_mid = 0xFF, h_bonusc = 0xFF, h_fan = 0xFF, h_tut = 0xFF, h_bl = 0xFF; static s16 h_bonus = -1, h_bt = -1, h_bn = -1;
static void hud_reset(void) { cv_rect(&hud, 0, 0, 320, 16, PC_BLACK); h_score = 0xFFFFFFFF; h_mid = 0xFF; h_bonus = -1; h_bonusc = 0xFF; h_fan = 0xFF; h_tut = 0xFF; h_bl = 0xFF; h_bt = -1; h_bn = -1; }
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
    { u16 k = S.pow > 0 ? (u16)((s32)S.pow * 256 / powT()) : 0; u8 key = k ? (u8)(k >> 3) + 1 : 0; if (key != h_fan) { h_fan = key; cv_rect(&hud, 238, 6, 24, 4, PC_BLACK); if (k) { cv_rect(&hud, 238, 6, 24, 4, PC_BLACK); cv_rect(&hud, 238, 6, (s16)((24 * k + 255) >> 8), 4, k > 128 ? PC('x') : k > 51 ? PC('m') : PC('p')); } } }
    cv_flush(&hud); return;
  }
  if (S.bon) {
    if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); cv_rect(&hud, 8, 8, 48, 8, PC_BLACK); cv_text(&hud, b, 8, 8, PC('7'), 0, 1, 0); }
    if (h_mid != 0xFE) { h_mid = 0xFE; cv_rect(&hud, 0, 0, 320, 8, PC_BLACK); cv_text(&hud, "1UP", 8, 0, PC('p'), 0, 1, 0); cv_text(&hud, "BONUS STAGE", 160, 0, PC('m'), 1, 1, 0); cv_text(&hud, "TIME", 312, 0, PC('p'), 2, 1, 0); }
    if (h_bl != S.b_lv) { u8 i; h_bl = S.b_lv; cv_rect(&hud, 60, 0, 36, 16, PC_BLACK);
      for (i = 0; i < 4; i++) { if (i <= S.b_lv) cv_rect(&hud, 65 + i * 7, 13 - i * 2, 3, 1 + i * 2, i == 3 ? PC('m') : PC('x')); } }
    if (h_bn != S.b_n) { char t[12]; u8 n; h_bn = S.b_n; game_num(S.b_n, t, 1); n = 0; while (t[n]) n++; t[n++] = '/'; game_num(N_BONUS_DANGO, t + n, 1); cv_rect(&hud, 120, 8, 80, 8, PC_BLACK); cv_text(&hud, t, 160, 8, PC('7'), 1, 1, 0); }
    { s16 sec = (S.b_t + 59) / 60; s16 key = sec * 2 + (sec <= 5 && ((S.frame >> 3) & 1)); if (key != h_bt) { h_bt = key; game_num(sec < 0 ? 0 : sec, b, 2); cv_rect(&hud, 280, 8, 40, 8, PC_BLACK); cv_text(&hud, b, 312, 8, (key & 1) ? PC('p') : PC('7'), 2, 1, 0); } }
    cv_flush(&hud); return;
  }
  if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); cv_rect(&hud, 8, 8, 48, 8, PC_BLACK); cv_text(&hud, b, 8, 8, PC('7'), 0, 1, 0); }
  {
    u8 mid = ((S.frame - S.stageF) / 180) % 2;
    u32 hi = sav_scores(S.gm)[0].s; if (S.score > hi) hi = S.score;
    if (mid != h_mid || (mid == 1 && hi != h_hi)) {
      h_mid = mid; h_hi = hi;
      cv_rect(&hud, 104, 0, 112, 16, PC_BLACK);
      if (h_bl != 1) { h_bl = 1; cv_text(&hud, "1UP", 8, 0, PC('p'), 0, 1, 0); cv_text(&hud, "BONUS", 312, 0, PC('p'), 2, 1, 0); }
      if (mid == 0) {
        char t[16]; u8 n = 0; const char *s = "STAGE "; while (*s) t[n++] = *s++;
        if (S.round > 1) { game_num(S.round, t + n, 1); while (t[n]) n++; t[n++] = '-'; }
        t[n++] = '1' + S.stage; t[n] = 0;
        cv_text(&hud, t, 160, 0, PC('m'), 1, 1, 0); cv_text(&hud, DEF->name, 160, 8, PC('7'), 1, 1, 0);
      } else { cv_text(&hud, "HI-SCORE", 160, 0, PC('x'), 1, 1, 0); game_num(hi, b, 6); cv_text(&hud, b, 160, 8, PC('7'), 1, 1, 0); }
    }
  }
  { u8 col = S.bonus <= 1000 && ((S.frame >> 4) & 1); if (S.bonus != h_bonus || col != h_bonusc) { h_bonus = S.bonus; h_bonusc = col; game_num(S.bonus < 0 ? 0 : S.bonus, b, 4); cv_rect(&hud, 272, 8, 48, 8, PC_BLACK); cv_text(&hud, b, 312, 8, col ? PC('p') : PC('7'), 2, 1, 0); } }
  { u16 k = S.pow > 0 ? (u16)((s32)S.pow * 256 / powT()) : 0; u8 on = S.pow > 120 || ((S.frame >> 2) & 1); u8 key = k ? ((u8)(k >> 3) + 1) | (on ? 0x80 : 0) : 0;
    if (key != h_fan) { h_fan = key; cv_rect(&hud, 74, 10, 28, 4, PC_BLACK); if (k) cv_rect(&hud, 74, 10, (s16)((28 * k + 255) >> 8), 4, k > 128 ? PC('x') : k > 51 ? PC('m') : PC('p')); } }
  cv_flush(&hud);
}
static void hud_sprites(void) {
  u8 i;
  if (S.tut) { if (S.pow > 0) spr_frame(F_FAN_ICO, 228, 4, SF_PRI); return; }
  for (i = 0; i + 1 < S.lives && i < 6; i++) spr_frame(F_LIFE, 36 + i * 9, 0, SF_PRI);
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
static void draw_intro(void) {
  s16 bh = S.ja ? 88 : 76, y0 = 84 - 16; s16 k = S.t >= 20 ? bh : bh * S.t / 20;
  if (ov_id != OV_INTRO) { ov_open(&ov, 0, y0, 320, bh, VT_TEXT, ov_ram, 1); ov_id = OV_INTRO; intro_h = 0; ov_key = 0; }
  if (k != intro_h) {
    if (intro_h) cv_rect(&ov, 0, y0 + intro_h - 1, 320, 1, PC_BLACK);
    cv_rect(&ov, 0, y0 + intro_h, 320, k - intro_h, PC_BLACK);
    cv_rect(&ov, 0, y0, 320, 1, PC('m')); if (k) cv_rect(&ov, 0, y0 + k - 1, 320, 1, PC('m'));
    intro_h = k;
  }
  if (S.t > 20 && !(ov_key & 1)) {
    char t[24]; u8 n = 0; const char *s;
    ov_key |= 1;
    if (S.round > 1) { s = "ROUND "; while (*s) t[n++] = *s++; game_num(S.round, t + n, 1); while (t[n]) n++; t[n++] = ' '; t[n++] = ' '; }
    s = "STAGE "; while (*s) t[n++] = *s++; t[n++] = '1' + S.stage; t[n] = 0;
    cv_text(&ov, t, 160, 92 - 16, PC('m'), 1, 2, 1); cv_text(&ov, DEF->name, 160, 114 - 16, PC('7'), 1, 1, 1);
  }
  if (S.t > 50 && !(ov_key & 2)) {
    ov_key |= 2;
    if (S.ja) {
      if (S.round > 1 && S.stage == 0) { u16 q[24]; u8 n = 0, k2 = 0; char d[4]; game_num(S.round, d, 1); while (d[k2]) q[n++] = TX_digits_ja[d[k2++] - '0']; k2 = 0; while (TX_round_ja[k2]) q[n++] = TX_round_ja[k2++]; q[n] = 0; cv_wtext(&ov, q, 160, 128 - 16, PC('p'), 1, -1); }
      else cv_wtext(&ov, ja_quote(S.stage), 160, 128 - 16, PC('p'), 1, -1);
      cv_wtext(&ov, TX_sig_ja, 312, 150 - 16, PC('8'), 2, -1);
    } else {
      if (S.round > 1 && S.stage == 0) { char t[40]; u8 n = 0; const char *s = "ROUND "; while (*s) t[n++] = *s++; game_num(S.round, t + n, 1); while (t[n]) n++; s = ": THE INTEREST HAS GROWN."; while (*s) t[n++] = *s++; t[n] = 0; cv_text(&ov, t, 160, 132 - 16, PC('p'), 1, 1, 1); }
      else { const u16 *q = en_quote(S.stage); cv_wtext(&ov, q, 160, 132 - 16 - 4, PC('p'), 1, -1); }
      cv_text(&ov, "- MOCHI KING", 312, 146 - 16, PC('8'), 2, 1, 1);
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
static void dot(s32 x, s32 y, u8 l, u8 shape) {
  u8 pc = spc[l]; spr_tile(VT_MISC + shape * 15 + (pc & 15) - 1, PX(x), PX(y), 1, 1, (u16)(pc >> 4) << 13);
}
static void draw_fx(void) {
  u8 i, n = 0;
  for (i = 0; i < MAX_FX && spr_count() < 76; i++) {
    Fx *f = &S.fx[i]; if (f->t <= 0) continue;
    if (f->k == FK_LEAF) { if (f->t < 6 && (f->t & 1)) continue; dot(f->x, f->y, LIDX[(u8)f->c], ((f->t >> 1) & 1) ? 1 : 2); }
    else dot(f->x, f->y, f->k == FK_DUST ? LIDX[f->t > 8 ? 'E' : '8'] : f->k == FK_SOUP ? LIDX[(f->t & 4) ? 'q' : 'r'] : LIDX[(f->t & 2) ? 'l' : '7'], 0);
    n++;
  }
}
static void draw_pops(void) {
  u8 i;
  for (i = 0; i < MAX_POPS; i++) { Pop *p = &S.pops[i]; if (p->t > 0) spr_text(p->s, PX(p->x), PX(p->y) - 8, p->col, 1); }
  if (S.chainT > 0 && S.chain >= 2) { char t[4] = "X"; game_num(S.chain, t + 1, 1); spr_text(t, PX(S.P.x), PX(S.P.y) - 30, S.chain >= 5 ? 1 : 0, 1); }
}
static void draw_player(s16 wx) {
  Player *P = &S.P; s16 x = PX(P->x) + wx, y = PX(P->y); u16 f = F_PY_STAND; u8 fl = P->face < 0 ? SF_H : 0;
  if (S.inv && (S.frame & 2)) return;
  if (S.mode == M_DYING) { spr_rot(F_PY_OUCH, x - 8, y - 16, S.t > 40 ? (s32)S.t * 64 : 0, 0); return; }
  /* the meter and the fan on her back first: they sit in front of her (earlier in the table) */
  if (S.pow > 0) {
    u16 k = (u16)((s32)S.pow * 256 / powT());
    if (k > 51 || ((S.frame >> 2) & 1)) {
      static u32 mt[16]; u8 c = k > 128 ? 'x' : k > 51 ? 'm' : 'p', pc = spc[LIDX[c]], pal = pc >> 4, ci = pc & 15, bi, r; s16 wfill = (s16)((12 * k + 255) >> 8);
      bi = 1; { u8 p2 = spc[LIDX['2']]; if ((p2 >> 4) == pal) bi = p2 & 15; }
      for (r = 0; r < 8; r++) { u8 xx; u32 a = 0, b = 0; for (xx = 0; xx < 16; xx++) { u8 v = 0; if (r < 4 && xx < 14) { v = 1; if (r >= 1 && r <= 2 && xx >= 1 && xx <= 12) v = xx - 1 < wfill ? ci : bi; } if (xx < 8) a |= (u32)v << ((7 - xx) * 4); else b |= (u32)v << ((15 - xx) * 4); } mt[r] = a; mt[8 + r] = b; }
      vdp_dma_vram(VT_METER * 32, mt, 32);
      spr_tile(VT_METER, x - 7, y - 21, 2, 1, (u16)pal << 13);
    }
    if (S.fanT == 0 && P->st != ST_LAD && P->st != ST_POLE && (S.pow > 120 || ((S.frame >> 2) & 1))) spr_frame(F_FAN_ICO, x - (P->face > 0 ? 11 : -3), y - 15, 0);
  }
  if (S.mode == M_CLEAR) f = ((S.t >> 4) & 1) ? F_PY_CHEER : F_PY_STAND;
  else if (P->st == ST_LAD || P->st == ST_POLE) f = F_PY_CLIMB0 + ((PX(P->y) / 6) & 1);
  else if (S.fanT > 0) f = F_PY_FAN;
  else if (P->st == ST_AIR) f = P->vy < 0 ? F_PY_JUMP : F_PY_FALL;
  else if (ABS(P->vx) > 51) f = F_PY_RUN0 + ((S.frame >> 3) & 3);
  else if ((S.frame % 200) > 192) f = F_PY_BLINK;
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
  if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1 ? (S.frame % 3 == 0) : 1) spr_frame(f, x, y, fl); return; }
  if (e->st == ES_KICKED) { spr_rot(kick_base(f), x, y, (s32)e->t * 102, fl); return; }
  if (e->st == ES_STUN) { spr_frame(F_STARS, x + 4, y - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, x, y, ((e->t >> 3) & 1) ? SF_H : 0); return; }
  if (e->type == EN_TANUKI && e->st == ES_ROLL) { spr_rot(F_TANUKI_BALL, x, y, (s32)e->t * 90 * e->dir, 0); return; }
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
  u16 f = F_WIND0_0 + w->seed * 30 + w->t;
  if (w->dir > 0) spr_frame(f, w->x + wx, w->y, 0);
  else spr_frame(f, w->x + wx - WIND_W - 2 * WIND_X0, w->y, SF_H);
}
static void draw_mallet(const Mallet *m) {
  u8 c = mallet_cycle(m), down = c >= 70 && c < 84; s16 h, hy;
  if (c < 40) h = 4 + c * 55 / 100; else if (c < 70) h = 26; else if (c < 74) h = 26 - (c - 70) * 13 / 2; else if (c < 84) h = 0; else h = (c - 84) * 35 / 100;
  hy = m->y - 22 - h;
  if (c >= 70 && c < 76) { u8 i; for (i = 0; i < 4; i++) dot(FX(m->x + 2 + i * 7), FX(m->y - 15 - (c - 70)), LIDX['7'], 0); }
  spr_frame(F_KINEFULL, m->x, hy, 0);
  spr_frame(down ? F_USU_MOCHI_FLAT : F_USU_MOCHI, m->x + 3, m->y - 16 + (down ? 1 : 0), 0);
  spr_frame(F_USU, m->x, m->y - 13, 0);
}
static void draw_actors(void) {
  s16 wxs[3] = { 0, -320, 320 }; u8 k, i;
  for (k = 0; k < 3; k++) {
    s16 wx = wxs[k];
    draw_player(wx);
    for (i = 0; i < MAX_WINDS; i++) if (S.winds[i].t >= 0 && S.winds[i].t < 30) draw_wind(&S.winds[i], wx);
    for (i = 0; i < MAX_DAR; i++) if (S.dar[i].used) draw_daruma(&S.dar[i], wx);
    for (i = 0; i < S.nen; i++) draw_enemy(&S.en[i], wx);
  }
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
    spr_frame(f, (BONUS_PADS[i][0] + BONUS_PADS[i][1]) / 2, BONUS_TOP, 0);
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
    vdp_vram_addr(VR_HSCROLL); VDP_DATA = ax; VDP_DATA = bx;
    vdp_vsram_addr(0); VDP_DATA = -ay; VDP_DATA = -by;
    { extern u8 st_disp_on; if (st_disp_on) { st_disp_on = 0; vdp_display(1); } }
  }
}
void draw_play(void) {
  u8 i;
  if (screen_kind != SK_PLAY) return;
  set_scroll();
  if (S.paused) shx = shy = spr_dx = spr_dy = 0;
  spr_begin();
  hud_sprites();
  if (S.bon) { draw_bonus_sprites(); draw_hud(); draw_overlays(); spr_end(); return; }
  update_dyn();
  /* dango on plane A */
  for (i = 0; i < L.ndango; i++) {
    u8 bob = ISIN((u8)((S.frame + i * 9) * 745 >> 8)) > 9830 ? 1 : 0, want = S.got[i] ? 2 : bob;
    if (dango_bob[i] != want) { dango_bob[i] = want; dango_cells(i, !S.got[i], bob); }
  }
  draw_pops();
  draw_fx();
  if (S.onibi_on && !(S.ob_stun > 0 && (S.frame & 1))) spr_frame(F_ONIBI0 + ((S.frame >> 3) & 1), PX(S.ob_x) - 8, PX(S.ob_y) - 8, 0);
  draw_actors();
  for (i = 0; i < L.ncloud; i++) spr_frame(F_CLOUD_BAMBOO + DEF->theme, PX(L.cloud[i].x), PX(L.cloud[i].y), 0);
  if (S.moon_on) { u16 k = S.moon_t; s16 dy = k < 30 ? -30 + k : (s16)((ISIN((u8)(k * 41 / 10)) * 2 + 8192) >> 14);
    spr_frame(F_MOON, S.moon_x, S.moon_y + dy, 0); if (ISIN((u8)(k * 68 / 10)) > -8000 && (S.frame & 1)) spr_frame(F_GLOW, S.moon_x, S.moon_y, 0); }
  if (!S.tut || DEF->goal == GOAL_MOON) draw_tengu();
  for (i = 0; i < L.nfan; i++) { s16 b; if (S.fanGot[i]) continue; b = (s16)((ISIN((u8)((S.frame + i * 40) * 34 / 10)) * 2 + 8192) >> 14); spr_frame(F_FAN, L.fan[i].x - 8, L.fan[i].y - 18 + b, 0); if (S.frame & 1) spr_frame(F_GLOW, L.fan[i].x - 8, L.fan[i].y - 20 + b, 0); }
  if (S.item_on && (S.item_t > 120 || ((S.item_t >> 3) & 1))) spr_frame(F_KAKI + S.item_kind, S.item_x - 8, S.item_y - 16, 0);
  for (i = 0; i < L.nmallet; i++) draw_mallet(&L.mallet[i]);
  for (i = 0; i < L.nspring; i++) { Spring *s = &L.spring[i]; spr_frame(s->hit ? F_SPRING1 : F_SPRING0, s->x, s->y, 0); if (s->hit) s->hit--; }
  draw_hud();
  draw_overlays();
  spr_end();
}
