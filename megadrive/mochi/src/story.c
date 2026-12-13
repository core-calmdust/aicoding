/* PETTANTAN! (Mega Drive) — the story: the opening (four panels), the throne after stage 5 and its two endings.
   game.js stepStory / drawStory: the lines type out two frames a character; B skips ahead, START skips the opening. */
#include "game.h"
#include "gfx.h"
#include "texts.h"
#include "stdata.h"
#include "spr.h"

#define SDY (-14)
extern u32 big_ram[];
static Canvas tb;                 /* the text box (plane A) */
static u8 typed[3]; static u8 sc_shown = 0xFF; static u8 choice_key;
enum { SC_BITE, SC_KING, SC_DEAL, SC_SIGN, SC_THRONE, SC_SERVE, SC_TEAR };
static u8 scene(void) { return S.mode == M_OPENING ? S.sp : S.mode == M_ENDING ? SC_THRONE : S.mode == M_ESERVE ? SC_SERVE : SC_TEAR; }
static const u16 *line(u8 i) {
  u8 sc = scene(), ja = S.ja ? 3 : 0;
  if (sc <= SC_SIGN) return (S.ja ? TX_OPENING_JA : TX_OPENING_EN)[sc * 3 + i];
  if (sc == SC_THRONE) return TX_ENDING[ja + i];
  if (sc == SC_SERVE) return TX_SERVE[ja + i];
  return TX_TEAR[ja + i];
}
static u16 full_len(void) { return (u16)(cv_wlen(line(0)) + cv_wlen(line(1)) + cv_wlen(line(2))) * 2 + 20; }
static void story_scene_enter(void);
static void story_scene_load(u8 sc);
static void story_scene_draw(u8 sc, u16 t);
extern u8 st_disp_on;
static Canvas bn;                 /* BAD END, over the king (plane A, rows 3..7) */
void scr_story_enter(void) {
  story_scene_enter();
  cv_init(&tb, VR_PLANEA, 0, 15, 40, 13, 1, big_ram, 1);
  sc_shown = 0xFF;
}
static void to_first_stage(void) {
  S.sp = 0; S.stage = 0;
#ifdef STAGETEST
  S.stage = STAGETEST % 10;
#if STAGETEST % 10 == 9
  S.stage = 0; start_bonus(); return;   /* test builds: STAGETEST=r9 goes straight to the bonus stage */
#endif
#endif
  snd_stop(); load_stage(1);
}
void scr_story_step(void) {
  u16 full = full_len(); u8 a = !!(pad_p & (B_B | B_C));
  if (S.mode == M_OPENING) {
    if ((pad_p & B_ST) && S.t > 10) { to_first_stage(); return; }
    if ((a && S.t > full) || S.t > full + 200) { S.sp++; S.t = 0; if (S.sp == 3) snd_sfx(SFX_DOOR); if (S.sp >= 4) to_first_stage(); return; }
    if (a && S.t < full) S.t = full;
    if (S.sp == 3 && S.t == 120) { snd_sfx(SFX_STAMP); S.shake = 8; }   /* the paw stamped on the contract */
    if (S.shake) S.shake--;
    return;
  }
  if (S.mode == M_ENDING) {
    if (a && S.t < full) { S.t = full; return; }
    if (S.t <= full) return;
    if (pad_p & (B_LF | B_RT | B_UP | B_DN)) { S.ec ^= 1; snd_sfx(SFX_MOVE); }
    if (a || (pad_p & B_ST)) {
      snd_stop();
      if (S.ec == 0) { S.mode = M_ESERVE; S.t = 0; snd_play(MU_OVER); }
      else { S.mode = M_ETEAR; S.t = 0; S.shake = 20; snd_sfx(SFX_BONK); snd_sfx(SFX_KICK); }
    }
    return;
  }
  if (S.shake) S.shake--;
  if (a && S.t < full) { S.t = full; return; }
  if ((a && S.t > full + 30) || S.t > full + 260) {
    if (S.mode == M_ESERVE) { S.mode = M_GAMEOVER; S.t = 300; after_game(); }
    else start_bonus();
  }
}
void scr_story_draw(void) {
  u8 sc = scene(), i, jp = S.ja; u16 t = S.t, full = full_len(); s16 n;
  spr_begin();
  if (sc != sc_shown) {
    story_scene_load(sc);
    sc_shown = sc; typed[0] = typed[1] = typed[2] = 0; choice_key = 0xFF;
    cv_clear(&tb);
    cv_rect(&tb, 8, 170 + SDY, 304, 60, PC_BLACK); cv_frame(&tb, 8, 170 + SDY, 304, 60, sc == SC_BITE ? PC('5') : PC('q'));
    if (S.mode == M_OPENING) cv_text(&tb, "START = SKIP", 312, 230 + SDY, PC('9'), 2, 1, 0);
  }
  story_scene_draw(sc, t);
  /* type the lines out */
  n = t / 2;
  for (i = 0; i < 3; i++) {
    const u16 *l = line(i); s16 len = cv_wlen(l), want = n < 0 ? 0 : n > len ? len : n;
    n -= len;
    if (want > typed[i]) {
      u8 c = (i == 0 && (sc == SC_KING || sc == SC_THRONE)) ? PC('p') : PC('7');   /* the speaker's line */
      {
        /* draw just the new characters (each character's x is the width of the ones before it) */
        s16 x = 18, k;
        for (k = 0; k < typed[i]; k++) x += l[k] < 0x100 ? 8 : 16;
        for (k = typed[i]; k < want; k++) {
          u16 one[2]; one[0] = l[k]; one[1] = 0;
          if (jp) cv_wtext(&tb, one, x, 173 + i * 18 + SDY, c, 0, -1); else cv_wtext(&tb, one, x, 178 + i * 14 + SDY - 4, c, 0, -1);
          x += l[k] < 0x100 ? 8 : 16;
        }
      }
      typed[i] = (u8)want;
    }
  }
  if (S.mode == M_ENDING && t > full) {
    u8 key = S.ec | (((t >> 3) & 1) << 1);
    if (key != choice_key) {
      choice_key = key;
      cv_rect(&tb, 60, 138 + SDY, 200, 26, PC_BLACK); cv_frame(&tb, 60, 138 + SDY, 200, 26, PC('m'));
      for (i = 0; i < 2; i++) {
        u8 on = S.ec == i; s16 x = i ? 210 : 110, ww;
        if (jp) { const u16 *w = i ? TX_tear_ja : TX_serve_ja; ww = cv_wtw(w); cv_wtext(&tb, w, x, 143 + SDY, on ? PC('m') : PC('8'), 1, -1); }
        else { const char *w = i ? "TEAR IT UP" : "SERVE"; ww = cv_tw(w, 1); cv_text(&tb, w, x, 147 + SDY, on ? PC('m') : PC('8'), 1, 1, 1); }
        if (on && ((t >> 3) & 1)) cv_text(&tb, ">", x - ww / 2 - 10, 147 + SDY, PC('m'), 0, 1, 1);
      }
    }
  }
  if (S.mode == M_ESERVE && t > full && choice_key != 0xEE) {
    s16 w = cv_tw("BAD END", 2) + 24, y = 104 - 60 + SDY; choice_key = 0xEE;
    cv_rect(&bn, 160 - w / 2, y, w, 26, PC_BLACK); cv_frame(&bn, 160 - w / 2, y, w, 26, PC('q')); cv_text(&bn, "BAD END", 160, y + 6, PC('q'), 1, 2, 1);
    cv_flush(&bn);
  }
  cv_flush(&tb);
  spr_end();
  if (st_disp_on) vdp_flush();   /* a new scene: everything goes up now, while the display is still off */
}
/* ---- the scenes (tools/story.js): the backdrop baked into plane B, the king, the contract and the paw as sprites ---- */
#define VT_STBG 521                /* after the text box's 520 cells */
s16 st_shx, st_shy;                /* plane B shake (game_vblank) */
u8 st_disp_on;
static u8 st_pcl[64], st_pcl_ok;
static u8 st_sc = 0xFF;
static u16 st_look, st_vimg[8], st_vhalf, st_vbn;
static s8 st_half;
static u16 *st_map;                /* 40×ST_ROWS words in big_ram after the text box */
static u32 st_rows;                /* rows that differ from the base in the look on screen */
static void st_base_row(const StScene *s, u16 r);
/* the pictures each scene uses, in the order of st_vimg */
static const u8 SC_IMGS[7][4] = {
  { 0xFF }, { SI_K3_0, SI_K3_1, 0xFF }, { SI_K2_0, SI_K2_1, SI_CON, 0xFF }, { SI_CON, SI_PAW, 0xFF },
  { SI_K3_0, SI_K3_1, 0xFF }, { SI_K3_0, SI_K3_1, SI_PYR, 0xFF }, { SI_K2_0, SI_K2_1, SI_PYC, 0xFF } };
static void story_scene_enter(void) { full_screen(); screen_kind = SK_STORY; st_sc = 0xFF; st_shx = st_shy = 0; }
static void story_scene_load(u8 sc) {
  const StScene *s = &ST_SCENE[sc]; u16 v = VT_STBG + s->n, r, c; u8 i;
  st_map = (u16 *)(big_ram + 4500);
  wait_vblank(); vdp_display(0);
  memcpy(pal_buf, ST_PAL + sc * 64, 128); pal_dirty = 1;
  /* the text box: palette 0 only, whose text colours are the same in every scene: the table is made once */
  if (!st_pcl_ok) { cv_setup(0x01); memcpy(st_pcl, PCL, 64); st_pcl_ok = 1; } else memcpy(PCL, st_pcl, 64);
  vdp_dma_now(VT_STBG * 32, ST_BGT + (u32)s->t0 * 8, s->n * 16);
  for (i = 0; i < 4 && SC_IMGS[sc][i] != 0xFF; i++) {
    const StImg *I = &ST_IMG[SC_IMGS[sc][i]];
    st_vimg[i] = v; vdp_dma_now(v * 32, ST_SPRT + (u32)I->t * 8, I->n * 16); v += I->n;
  }
  st_vhalf = v; st_half = -1;
  if (sc == SC_TEAR) v += ST_MAXHALF * 4;
  st_vbn = v;
  if (sc == SC_SERVE) cv_init(&bn, VR_PLANEA, 11, 3, 18, 5, st_vbn, big_ram + 4950, 1);
  for (r = 0; r < ST_ROWS; r++) {
    st_base_row(s, r);
    vdp_reg(15, 2); vdp_vram_addr(VR_PLANEB + r * 128);
    for (c = 0; c < 40; c++) VDP_DATA = st_map[r * 40 + c];
  }
  st_rows = 0; st_look = 0xFFFF; st_sc = sc;
  st_disp_on = 1;   /* game_vblank turns the display on once this frame's sprite table is up */
}
static void st_base_row(const StScene *s, u16 r) {
  const u16 *m = ST_MAP + s->map + r * 40; u16 *d = st_map + r * 40, c;
  for (c = 0; c < 40; c++) { u16 w = m[c]; d[c] = w ? w + (VT_STBG - 1) : 0; }
}
/* the look for (t >> 4): stars and Kurobane's wings; the bite and the paw come at set times */
static void st_set_look(u8 sc, u16 t) {
  const StScene *s = &ST_SCENE[sc]; u8 e = (sc == SC_BITE && t > 60) || (sc == SC_SIGN && t >= 120);
  u16 off = s->idx[e * 14 + (t >> 4) % 14], n, k, r; u32 rows = 0;
  if (off == 0xFFFF) off = s->idx[(t >> 4) % 14];
  if (off == 0xFFFF || off == st_look) return;
  /* back to the base where the old look differed, then the new look's cells (st_map holds VRAM-ready words) */
  for (r = 0; r < ST_ROWS; r++) if ((st_rows >> r) & 1) st_base_row(s, r);
  rows = st_rows;
  n = ST_DIFF[off];
  st_rows = 0;
  for (k = 0; k < n; k++) { u16 ci = ST_DIFF[off + 1 + k * 2], w = ST_DIFF[off + 2 + k * 2]; st_map[ci] = w ? w + (VT_STBG - 1) : 0; st_rows |= 1UL << (ci / 40); }
  rows |= st_rows;
  for (r = 0; r < ST_ROWS; r++) if ((rows >> r) & 1) vdp_dma_vram(VR_PLANEB + r * 128, st_map + r * 40, 40);
  st_look = off;
}
static void st_img(u8 slot, u8 img, s16 x, s16 y, u8 pal) {
  const StImg *I = &ST_IMG[img]; u16 k, v = st_vimg[slot];
  for (k = 0; k < I->np; k++) { const StPart *p = &ST_PART[I->p0 + k]; spr_tile(v + p->t, x + I->ox + p->dx, y + I->oy + p->dy, p->w, p->h, (u16)pal << 13); }
}
static void st_half_spr(u16 v, u8 img, s16 x, s16 y) {
  const StImg *I = &ST_IMG[img]; u16 k;
  for (k = 0; k < I->np; k++) { const StPart *p = &ST_PART[I->p0 + k]; spr_tile(v + p->t, x + I->ox + p->dx, y + I->oy + p->dy, p->w, p->h, 2 << 13); }
}
static void story_scene_draw(u8 sc, u16 t) {
  u8 kf = (t >> 4) & 1; s16 Y = -14;
  if (S.shake) { st_shx = (s16)(rnd16() % 5) - 2; st_shy = (s16)(rnd16() % 5) - 2; } else st_shx = st_shy = 0;
  spr_dx = st_shx; spr_dy = st_shy;
  st_set_look(sc, t);
  /* the first sprite is in front */
  switch (sc) {
  case SC_KING: st_img(kf, kf ? SI_K3_1 : SI_K3_0, 112, 38 + (t < 30 ? 30 - t : 0) + Y, 3); break;
  case SC_DEAL: st_img(2, SI_CON, 124, 70 + Y, 2); st_img(kf, kf ? SI_K2_1 : SI_K2_0, 20, 62 + Y, 3); break;
  case SC_SIGN: if (t >= 120) st_img(1, SI_PAW, 188, 118 + Y, 2); st_img(0, SI_CON, 124, 70 + Y, 2); break;
  case SC_THRONE: st_img(kf, kf ? SI_K3_1 : SI_K3_0, 112, 30 + Y, 3); break;
  case SC_SERVE: st_img(2, SI_PYR, 136, 104 + Y, 3); st_img(kf, kf ? SI_K3_1 : SI_K3_0, 112, 34 + Y, 3); break;
  case SC_TEAR: {
    u16 tt = t > 40 ? 40 : t; s8 j = (s8)((tt + 2) / 4); u16 v;
    if (j > ST_NH) j = ST_NH;
    if (j != st_half) {   /* the next turn of the halves, into the other buffer */
      const StImg *L = &ST_IMG[SI_HALF + j * 2], *R = &ST_IMG[SI_HALF + j * 2 + 1];
      v = st_vhalf + (j & 1) * ST_MAXHALF * 2;
      vdp_dma_vram(v * 32, ST_SPRT + (u32)L->t * 8, L->n * 16);
      vdp_dma_vram((v + ST_MAXHALF) * 32, ST_SPRT + (u32)R->t * 8, R->n * 16);
      st_half = j;
    }
    v = st_vhalf + (st_half & 1) * ST_MAXHALF * 2;
    st_img(2, SI_PYC, 240, 112 + Y, 3);
    st_half_spr(v, SI_HALF + st_half * 2, -(s16)(tt * 22 / 40), (s16)(tt * 26 / 40) + Y);
    st_half_spr(v + ST_MAXHALF, SI_HALF + st_half * 2 + 1, (s16)(tt * 22 / 40), (s16)(tt * 34 / 40) + Y);
    st_img(kf, kf ? SI_K2_1 : SI_K2_0, 20, 50 + (S.shake ? (vframe & 2) : 0) + Y, 3);
    break; }
  }
}
