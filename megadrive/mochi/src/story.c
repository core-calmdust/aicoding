/* PETTANTAN! (Mega Drive) — the story: the opening (four panels), the throne after stage 5 and its two endings.
   game.js stepStory / drawStory: the lines type out two frames a character; B skips ahead, START skips the opening. */
#include "game.h"
#include "gfx.h"
#include "texts.h"
#include "stdata.h"
#include "spr.h"
#include "opdata.h"

#define SDY (-14)
static inline u16 op_line(void) { u16 v = VDP_HV >> 8; return v >= 0xE0 ? v - 0xE0 : v + 38; }   /* lines since the V-blank began */
extern u32 big_ram[];
static Canvas tb;                 /* the text box (plane A) */
static u8 typed[3]; static u8 sc_shown = 0xFF; static u8 choice_key;
enum { SC_BITE, SC_KING, SC_DEAL, SC_SIGN, SC_THRONE, SC_SERVE, SC_TEAR };
static u8 scene(void) { return S.mode == M_OPENING ? S.sp : S.mode == M_ENDING ? SC_THRONE : S.mode == M_ESERVE ? SC_SERVE : SC_TEAR; }
static const u16 *line(u8 i) {
  u8 sc = scene(), ja = S.ja ? 3 : 0;
  if (sc <= SC_SIGN) return (S.ja ? TX_OPENING_JA : TX_OPENING_EN)[sc * 3 + i];
  if (sc == SC_THRONE) return (S.round > 2 ? TX_ENDING3 : S.round > 1 ? TX_ENDING2 : TX_ENDING)[ja + i];   /* round 2: the King rattled, 3 on: his bluster gone (game.js ENDING2 / 3) */
  if (sc == SC_SERVE) return TX_SERVE[ja + i];
  return (S.round > 2 ? TX_TEAR3 : S.round > 1 ? TX_TEAR2 : TX_TEAR)[ja + i];
}
/* the lines' lengths, once a scene (three scans of the lines each frame, in the step and the draw, cost ~15 lines); in
   big_ram (the bss has no room), past the full-screen canvas's tables (screens.c fc, to 9520) and the opening's state */
typedef struct { u8 key, pad; u16 full; s16 len[3]; } StLens;
#define SL (*(StLens *)(big_ram + 9540))
static void lens(void) {
  u8 k = (u8)(scene() | (S.ja << 3) | (S.round > 2 ? 0x20 : S.round > 1 ? 0x10 : 0) | 0x80), i;
  if (SL.key == k) return;
  SL.key = k; SL.full = 20;
  for (i = 0; i < 3; i++) { SL.len[i] = cv_wlen(line(i)); SL.full += SL.len[i] * 2; }
}
static u16 full_len(void) { lens(); return SL.full; }
static void story_scene_enter(void);
static void story_scene_load(u8 sc);
static void story_scene_draw(u8 sc, u16 t);
extern u8 st_disp_on;
static Canvas bn;                 /* BAD END, over the king (plane A, rows 3..7) */
/* the throne's choice has 10 s (こあ 2026-12-16「10秒の時限制に」), on the arcade's clock (js/modesel.js clock: TIME and
   the seconds in a bevelled box in the top right, red and shaking over the last 5, the bar under them running down);
   at 0 the one the cursor is on is taken (TEAR IT UP unless moved). Its own small canvas, in the cells and VRAM the
   BAD END's takes in the next scene */
#define EC_T (10 * 60)
static Canvas ck; static u16 ck_key;
static void st_clock(u16 f) {
  u16 sec = udiv16(f + 59, 60), fw = f ? udiv16((u32)62 * f + EC_T, EC_T * 2) : 0; u8 last = sec <= 5, sh = last && f && umod32_16(f, 60) > 50;
  u16 key = sec | (sh << 7) | (fw << 8);
  const s16 bw = 37, bh = 30, x = 320 - bw - 4, y = 4, cx = x + bw / 2 + 1;
  char b[3];
  if (key == ck_key) return;
  ck_key = key;
  cv_rect(&ck, x - 1, y, bw + 2, bh, PC('1')); cv_rect(&ck, x, y - 1, bw, bh + 2, PC('1'));
  cv_rect(&ck, x, y, bw, bh, PC_BLACK);
  cv_rect(&ck, x, y, bw, 1, PC('3')); cv_rect(&ck, x, y, 1, bh, PC('3'));
  cv_rect(&ck, x, y + bh - 1, bw, 1, PC('1')); cv_rect(&ck, x + bw - 1, y, 1, bh, PC('1'));
  cv_text(&ck, "TIME", cx, y + 3, last ? PC('p') : PC('6'), 1, 1, 0);
  b[0] = '0' + udiv16(sec, 10); b[1] = '0' + umod32_16(sec, 10); b[2] = 0;
  cv_text(&ck, b, cx + sh, y + 12, last ? PC('p') : PC('m'), 1, 2, 1);
  if (fw) cv_rect(&ck, x + 3, y + bh - 3, fw, 1, last ? PC('q') : PC('n'));
  cv_flush(&ck);
}
static u8 op_typed;   /* the opening: B showed this panel's lines whole (game.js S.typed) */
void scr_story_enter(void) {
  story_scene_enter();
  SL.key = 0;
  /* (the opening's box starts at row 19, where its pictures end: the rows above are theirs; see op_load) */
  if (S.mode == M_OPENING) cv_init(&tb, VR_PLANEA, 0, 19, 40, 9, 1, big_ram, 1);
  else cv_init(&tb, VR_PLANEA, 0, 15, 40, 13, 1, big_ram, 1);
  sc_shown = 0xFF; op_typed = 0;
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
    /* each panel plays its own 4-bar phrase of the opening's song (MU_OP1 + panel, tools/opslice.js) and turns as the
       phrase ends, so the song closes with the last panel (game.js OP_T); B turns it early, into the next phrase */
    if ((a && (S.t > full || op_typed)) || (S.t > 8 && !snd_playing()) || S.t > 500) { S.sp++; S.t = 0; op_typed = 0; if (S.sp == 3) snd_sfx(SFX_DOOR); if (S.sp >= 4) { to_first_stage(); return; } snd_play(MU_OP1 + S.sp); return; }
    if (a && S.t < full) op_typed = 1;   /* B while the lines type out shows them whole; the pictures run on with the song */
    if (S.sp == 3 && S.t == 120) { snd_sfx(SFX_STAMP); S.shake = 8; }   /* the paw stamped on the contract */
    if (S.shake) S.shake--;
    return;
  }
  if (S.mode == M_ENDING) {
    if (a && S.t < full) { S.t = full; return; }
    if (S.t <= full) return;
    if (pad_p & (B_LF | B_RT | B_UP | B_DN)) { S.ec ^= 1; snd_sfx(SFX_MOVE); }
    { u16 used = S.t - full; if (used < EC_T) { u16 left = EC_T - used; if (left <= 300 && umod32_16(left, 60) == 0) snd_sfx(SFX_TICK); } else a = 1; }
    if (a || (pad_p & B_ST)) {
      snd_stop(); cv_hide(&ck);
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
  n = S.mode == M_OPENING && op_typed ? 0x7FFF : t / 2;
  for (i = 0; i < 3; i++) {
    const u16 *l = line(i); s16 len = SL.len[i], want = n < 0 ? 0 : n > len ? len : n;
    n -= len;
    if (want > typed[i]) {
      u8 c = (i == 0 && (sc == SC_KING || sc == SC_THRONE)) ? PC('p') : PC('7');   /* the speaker's line */
      {
        /* draw just the new characters, in one call (each character's x is the width of the ones before it; a call a
           character cost ~50 lines each, ~18 frames for the lines at once when B skips ahead) */
        s16 x = 18, k;
        for (k = 0; k < typed[i]; k++) x += l[k] < 0x100 ? 8 : 16;
        if (jp) cv_wtext(&tb, l + typed[i], x, 173 + i * 18 + SDY, c, 0, want - typed[i]); else cv_wtext(&tb, l + typed[i], x, 178 + i * 14 + SDY - 4, c, 0, want - typed[i]);
      }
      typed[i] = (u8)want;
    }
  }
  if (S.mode == M_ENDING && t > full) {
    st_clock(t - full < EC_T ? EC_T - (t - full) : 0);   /* the 10 s to choose */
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
static void op_load(u8 sc);
static void op_draw(u8 sc, u16 t);
static void story_scene_load(u8 sc) {
  if (sc <= SC_SIGN) { op_load(sc); return; }
  {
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
  if (sc == SC_THRONE) { cv_init(&ck, VR_PLANEA, 34, 0, 6, 5, st_vbn, big_ram + 4950, 1); ck_key = 0xFFFF; }
  if (sc == SC_SERVE) cv_init(&bn, VR_PLANEA, 11, 3, 18, 5, st_vbn, big_ram + 4950, 1);
  for (r = 0; r < ST_ROWS; r++) {
    st_base_row(s, r);
    vdp_reg(15, 2); vdp_vram_addr(VR_PLANEB + r * 128);
    for (c = 0; c < 40; c++) VDP_DATA = st_map[r * 40 + c];
  }
  st_rows = 0; st_look = 0xFFFF; st_sc = sc;
  st_disp_on = 1;   /* game_vblank turns the display on once this frame's sprite table is up */
  }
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
  if (sc <= SC_SIGN) { op_draw(sc, t); return; }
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

/* ---- the opening's four scenes (tools/mdopen.js: game.js openArt recorded frame by frame) ----
   The backdrop's cells go up when the scene starts, and plane B takes the cells that change each frame. What moves is a
   list (frame, x, y) a frame, front first; a frame's tiles go up to a VRAM pool the first time it is wanted (the pool
   starts over when full). The tables are two packed streams a scene, unpacked as the scene plays through a ring of
   OP_WIN words each: the map's at the frame, the movers' OP_LA frames ahead, so that the pictures soon wanted go up
   early on frames with time to spare (a word popping in is a new picture each frame). A skip (B: the lines at once)
   catches up as many frames a frame as there is time for. The king's zoom (scene 2) is a few pictures, each sent up ahead into the slot not
   on screen (two V-blanks a picture). The state is in big_ram (the bss has no room), after the text box's canvas: */
#define OPB 361                     /* the backdrop's tiles: after the text box's 360 */
#define OP_TB_END 3060              /* (big_ram u32: the canvas of 40×9 tiles, cv_init) */
#define OP_MAP ((u16 *)(big_ram + 3072))    /* plane B rows 0..19, 64 cells a row (one DMA for any run of rows) */
#define OP_RINGA ((u16 *)(big_ram + 3712))  /* OP_WIN words: the movers' stream */
#define OP_RINGB ((u16 *)(big_ram + 4736))  /* the map's */
#define OV (*(OpVars *)(big_ram + 5760))
#define OP_STG ((u16 *)(big_ram + 6048))    /* what goes up this V-blank (and the backdrop as the scene starts) */
#define OP_STGW 2560                /* words of it */
#define OP_UP 120                   /* tiles sent up a V-blank at most (with the map rows, the sprite table and the text) */
#define OP_PRE 120                  /* the movers wanted soon go up while the frame's work is before this line (op_line) */
#define OP_LA 8                     /* frames of the movers read ahead (a power of 2) */
#define OP_POOLEND 1536
typedef struct { const u16 *s; u16 fl, nb, mo, ml, p; } OpLz;   /* (sel68k.s op_get: mo and p in bytes) */
typedef struct {
  OpLz a, b;                             /* the streams */
  u16 t, ta, pf;                         /* frames of the map applied (the one on screen is t - 1), of the movers read; the next to look ahead at */
  u16 up, stg, pool0, pool; u32 rows;    /* tiles sent up and staging used this frame; the pool's start and next free tile; map rows to send */
  u16 kv, kdone; s16 kin[2], kx[2], ky[2], kpic; u8 kshow, kload;   /* the king's two slots; the picture on its way, its tiles up so far */
  u8 N[OP_LA]; s16 E[OP_LA][OP_MAXE * 3];   /* the movers of frames ta - OP_LA .. ta - 1 (frame, x, y) */
  u16 v[OP_NFR];                         /* each frame's tile in the pool, 0 = not up */
} OpVars;
typedef char op_fits[(5760 + (sizeof(OpVars) + 3) / 4 <= 6048 && 6048 + OP_STGW / 2 <= 9520 && OP_STGW >= OP_MAXFR * 16 && OP_STGW >= OP_UP * 16 && OP_TB_END <= 3072) ? 1 : -1];
extern void lz_dec(const u16 *s, u16 *d, u16 n);
extern void op_sprs(const s16 *e, u16 n, const u16 *v, const OpFrame *F0, const OpPart *P);   /* spr68k.s */
/* n words of a stream (tools/lz.js with a window of OP_WIN words), through its ring (sel68k.s) */
extern void op_get(OpLz *z, u16 *R, u16 *d, u16 n);
typedef char op_win[OP_WIN == 2048 ? 1 : -1];
static void op_reada(void) {   /* the movers of the next frame */
  OpVars *o = &OV; u16 n, i, pn = o->ta ? o->N[(o->ta - 1) & (OP_LA - 1)] * 3 : 0;
  s16 *e = o->E[o->ta & (OP_LA - 1)]; const s16 *q = o->E[(o->ta - 1) & (OP_LA - 1)];
  op_get(&o->a, OP_RINGA, &n, 1);
  op_get(&o->a, OP_RINGA, (u16 *)e, n * 3);
  for (i = 0; i < n * 3 && i < pn; i++) e[i] += q[i];
  o->N[o->ta & (OP_LA - 1)] = (u8)n; o->ta++;
}
static void op_readb(void) {   /* the map's changes of the next frame */
  OpVars *o = &OV; u16 m, c = 0, buf[64];
  op_get(&o->b, OP_RINGB, &m, 1);
  while (m) {
    u16 k = m > 32 ? 32 : m, j;
    op_get(&o->b, OP_RINGB, buf, k * 2);
    for (j = 0; j < k; j++) { u16 r, w = buf[j * 2 + 1]; c += buf[j * 2]; r = c / 40; OP_MAP[r * 64 + c - r * 40] = w ? w + (OPB - 1) : 0; o->rows |= 1UL << r; }
    m -= k;
  }
  o->t++;
}
static void op_load(u8 sc) {
  const OpScene *s = &OP_SCENE[sc]; u16 r, c;
  wait_vblank(); vdp_display(0);
  memcpy(pal_buf, s->pal, 128); pal_dirty = 1;
  /* the text box: palette 0's text colours are the same in every scene (and the story's): the table is made once */
  if (!st_pcl_ok) { cv_setup(0x01); memcpy(st_pcl, PCL, 64); st_pcl_ok = 1; } else memcpy(PCL, st_pcl, 64);
  lz_dec(OP_Z + s->bgz, OP_STG, s->nbg * 16); vdp_dma_now(OPB * 32, OP_STG, s->nbg * 16);
  lz_dec(OP_Z + s->mapz, OP_STG, 800);
  for (r = 0; r < 20; r++) for (c = 0; c < 64; c++) { u16 w = c < 40 ? OP_STG[r * 40 + c] : 0; OP_MAP[r * 64 + c] = w ? w + (OPB - 1) : 0; }
  vdp_dma_now(VR_PLANEB, OP_MAP, 20 * 64);
  vdp_fill(VR_PLANEA, 19 * 128, 0);   /* plane A above the box: nothing */
  memset(&OV, 0, sizeof OV);
  OV.a.s = OP_Z + s->sz; OV.b.s = OP_Z + s->mz; OV.pool0 = OPB + s->nbg;
  OV.kin[0] = OV.kin[1] = -1; OV.kshow = OV.kload = 0xFF; OV.kpic = -1;
  if (s->kz) { OV.kv = OV.pool0; OV.pool0 += 2 * OP_MAXKING; }
  OV.pool = OV.pool0;
  st_sc = sc;
  st_disp_on = 1;   /* game_vblank turns the display on once this frame's sprite table is up */
}
/* a frame's tiles up to the pool (0: no room this V-blank) */
static u8 op_up(u16 f, const OpFrame *F) {
  OpVars *o = &OV; u16 n = F->n;
  if (o->up + n > OP_UP || o->stg + n * 16 > OP_STGW || o->pool + n > OP_POOLEND) return 0;
  lz_dec(OP_Z + F->z, OP_STG + o->stg, n * 16);
  vdp_dma_vram(o->pool * 32, OP_STG + o->stg, n * 16);
  o->v[f] = o->pool; o->pool += n; o->stg += n * 16; o->up += n;
  return 1;
}
/* the king: the picture wanted now, or else the next he will need, sent up into the slot not on screen, OP_KCH tiles
   a piece, a piece or more a frame (a whole picture unpacked at once cost ~150 lines) */
static void op_king_up(const s16 *kz, u16 t, u16 nt) {
  OpVars *o = &OV; s16 want = kz[t * 3]; s8 ws = want < 0 ? -1 : o->kin[0] == want ? 0 : o->kin[1] == want ? 1 : -1;
  if (o->kload != 0xFF && want >= 0 && ws < 0 && o->kpic != want) o->kload = 0xFF;   /* wanted now and not up: that first */
  if (o->kload == 0xFF) {
    s16 next = -1; u16 k;
    if (want >= 0 && ws < 0) next = want;
    else for (k = t + 1; k < nt && k < t + 48; k++) { s16 p = kz[k * 3]; if (p >= 0 && p != want) { if (o->kin[0] != p && o->kin[1] != p) next = p; break; } }
    if (next < 0) return;
    /* not the slot of the picture wanted now, nor (while that is on its way) the one on screen */
    o->kload = ws >= 0 ? 1 - ws : o->kshow == 0 ? 1 : 0;
    o->kin[o->kload] = -1; o->kpic = next; o->kdone = 0;
  }
  {
    const OpFrame *F = &OP_FR[OP_SCENE[st_sc].f0 + o->kpic];
    do {
      u16 k = o->kdone, n = F->n - k > OP_KCH ? OP_KCH : F->n - k;
      if (o->stg + n * 16 > OP_STGW || o->up + n > OP_UP) break;
      lz_dec(OP_Z + OP_KC[F->z + k / OP_KCH], OP_STG + o->stg, n * 16);
      vdp_dma_vram((o->kv + o->kload * OP_MAXKING + k) * 32, OP_STG + o->stg, n * 16);
      o->stg += n * 16; o->up += n; o->kdone += n;
      if (o->kdone >= F->n) { o->kin[o->kload] = o->kpic; o->kload = 0xFF; break; }
    } while (op_line() < OP_PRE);
  }
}
static void op_king(const s16 *kz, u16 t) {
  OpVars *o = &OV; s16 want = kz[t * 3]; u8 sl;
  if (want < 0) { o->kshow = 0xFF; return; }
  for (sl = 0; sl < 2; sl++) if (o->kin[sl] == want) { o->kshow = sl; o->kx[sl] = kz[t * 3 + 1]; o->ky[sl] = kz[t * 3 + 2]; break; }
  /* (still on its way: the one on screen stays where it was for a V-blank or two) */
  if (o->kshow != 0xFF && o->kin[o->kshow] >= 0) {
    const OpFrame *F = &OP_FR[OP_SCENE[st_sc].f0 + o->kin[o->kshow]];
    spr_parts((const u8 *)(OP_PART + F->p0), F->np, o->kv + o->kshow * OP_MAXKING, o->kx[o->kshow], o->ky[o->kshow]);
  }
}
static void op_draw(u8 sc, u16 t) {
  OpVars *o = &OV; const OpScene *s = &OP_SCENE[sc]; const OpFrame *F0 = OP_FR + s->f0;
  u16 i, k, goal = t < s->nt ? t : s->nt - 1, cur, la; const s16 *e; u8 n;
  o->stg = 0; o->up = 0;
  /* the tables to this frame: one frame on, or more after a skip while there is time (then the movers read ahead) */
  for (k = 0; o->t <= goal && (!k || op_line() < OP_PRE); k++) { op_readb(); while (o->ta < o->t) op_reada(); }
  cur = o->t - 1; la = cur + OP_LA <= s->nt ? cur + OP_LA : s->nt;
  while (o->ta < la && (o->ta <= cur + 1 || op_line() < OP_PRE)) op_reada();
  if (o->rows) {
    u8 lo = 0, hi = 19;
    while (!((o->rows >> lo) & 1)) lo++;
    while (!((o->rows >> hi) & 1)) hi--;
    vdp_dma_vram(VR_PLANEB + lo * 128, OP_MAP + lo * 64, (hi - lo + 1) * 64);
    o->rows = 0;
  }
  e = o->E[cur & (OP_LA - 1)]; n = o->N[cur & (OP_LA - 1)];
  /* the movers' tiles: the pool starts over when one does not fit (then everything on screen goes up again) */
  for (k = 0; k < 2; k++) {
    u8 full = 0;
    for (i = 0; i < n; i++) { u16 f = e[i * 3]; if (!o->v[f] && o->pool + F0[f].n > OP_POOLEND) { full = 1; break; } }
    if (!full) break;
    for (i = 0; i < s->nfr; i++) o->v[i] = 0;
    o->pool = o->pool0;
  }
  for (i = 0; i < n; i++) { u16 f = e[i * 3]; if (!o->v[f]) op_up(f, F0 + f); }
  if (s->kz) op_king_up(s->kz, cur, s->nt);
  op_sprs(e, n, o->v, F0, OP_PART);   /* (spr68k.s: those not up are left out) */
  if (s->kz) op_king(s->kz, cur);
  /* the ones wanted in the next few frames, while there is time (each frame looked at once: pf is the next) */
  if (o->pf <= cur) o->pf = cur + 1;
  for (; o->pf < o->ta; o->pf++) {
    const s16 *q = o->E[o->pf & (OP_LA - 1)]; u8 m = o->N[o->pf & (OP_LA - 1)];
    for (i = 0; i < m; i++, q += 3) {
      u16 f = q[0]; const OpFrame *F = F0 + f;
      if (o->v[f]) continue;
      if (op_line() > OP_PRE || o->pool + F->n > OP_POOLEND || !op_up(f, F)) return;
    }
  }
}
