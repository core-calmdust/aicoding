/* GHOST TRAIN (PC Engine): the ride's sprites — the items, the ghosts, the shots, the cart, the sparks and the words
   (game.js drawWorld, drawGhost, drawCart). Runs from overlay bank 4 (far()). */
#include "play.h"
#include "spr.h"
#include "station.h"
#pragma clang section text=".rom_bank4" rodata=".rom_bank4.rodata"
#define TABSEC __attribute__((section(".rom_bank4.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern s16 lamp_x, lamp_y;
const u8 FONT4[] __attribute__((section(".rom_bank4.rodata"))) = {   /* (tut.c reads it too, through 0x6000) */
#include "../build/font.inc"
};
static s16 cx, cy;          /* the camera, whole px */
s16 vw_cx, vw_cy; void shots_draw(void); void marks_draw(void); extern s16 wsk_x, wsk_y; void wheel_sparks(void);   /* view2.c (bank 13) */
#define SX(x) (PX((x) + FX_HALF) - cx)
#define SY(y) (PX((y) + FX_HALF) - cy + PY)

static u8 blink_at(u16 f) { u16 k = f % 420; return (k >= 70 && k < 78) || (k >= 200 && k < 208) || (k >= 214 && k < 222) || (k >= 330 && k < 338); }

/* ---------------- cells the game draws: words (pops), sparks ---------------- */
extern u8 scratch[];
#define cellbuf ((u16 *)scratch)
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
static void cell_up(u16 c) { vaddr(c << 6); blk_src = (const u8 *)cellbuf; blk_len = 128; vdc_copy(); }
static void cell_clear(void) { for (u8 i = 0; i < 64; i++) cellbuf[i] = 0; }
/* one 16×16 cell of a line of words: characters 2k and 2k+1 of s, colour c (palette SPAL_TEXT), shadow below right */
static const u8 *glyph(const char *s, u8 n, u8 i) {
  if (i >= n) return 0;
  u8 ch = (u8)s[i]; if (ch < 32 || ch > 127) ch = 32;
  return &FONT4[(u16)(ch - 32) << 3];
}
static void text_cell(const char *s, u8 n, u8 k, u8 c) {
  const u8 *ga = glyph(s, n, k * 2), *gb = glyph(s, n, k * 2 + 1);
  /* each plane: the letters' bits (colour c) and the shadow's (HC_0), no shifts by a variable */
  u8 c0 = c & 1, c1 = c & 2, c2 = c & 4, c3 = c & 8;
  u8 s0 = HC_0 & 1, s1 = HC_0 & 2, s2 = HC_0 & 4, s3 = HC_0 & 8;
  u16 prev = 0;
  for (u8 r = 0; r < 9; r++) {
    u16 g = 0;
    if (r < 7) { if (ga) g = (u16)ga[r] << 8; if (gb) g |= gb[r]; }
    u16 sh = (prev >> 1) & ~g; prev = g;
    if (r == 8) g = 0;
    u16 *e = &cellbuf[r];
    e[0] = (c0 ? g : 0) | (s0 ? sh : 0); e[16] = (c1 ? g : 0) | (s1 ? sh : 0);
    e[32] = (c2 ? g : 0) | (s2 ? sh : 0); e[48] = (c3 ? g : 0) | (s3 ? sh : 0);
  }
  for (u8 r = 9; r < 16; r++) cellbuf[r] = cellbuf[16 + r] = cellbuf[32 + r] = cellbuf[48 + r] = 0;
}
/* words centred on (x, y) (screen px, their top) */
static u8 made;   /* a text cell drawn this frame (0x80): one a frame (a word's cells show a frame apart); the frames one
                     was put off for a heavy frame (the low bits): after 6, one is drawn all the same */
static const char LONGW[6][18] TABSEC = { "MR. MIDNIGHT!", "KING CUCKOO!", "THUNDERHEAD!", "THE MANOR AWAKES!", "CLEAR SKIES!", "THE MANOR FALLS!" };
/* (fxa.s wd_cells: the cells found in the cache there, their entries; one not there: wd_new) */
extern s16 wd_x, wd_y; extern u8 wd_n, wd_slot; void wd_cells(void);
static const char *wd_s; static u8 wd_sn, wd_c;
__attribute__((used, noinline)) u16 wd_new(u8 k) {
  u16 key = 0x8000 | ((u16)wd_slot << 4) | k;
  u16 cl = spr_dyn(key); if (cl == 0xFFFF) return cl;
  if (spr_fresh) { if ((made & 0x80) || ((made & 0x7F) < 6 && spent() > 72)) { spr_forget(key); if (!(made & 0x80)) made++; return 0xFFFF; } made = 0x80; text_cell(wd_s, wd_sn, k, wd_c); cell_up(cl); }
  return cl;
}
static void words(u8 slot, const char *s, u8 n, u8 c, s16 x, s16 y) {
  if ((u8)s[0] < 32) { s = LONGW[(u8)s[0] - 1]; for (n = 0; s[n]; n++) ; }   /* (play.h LW_*) */
  wd_s = s; wd_sn = n; wd_c = c; wd_slot = slot; wd_n = (u8)(n + 1) >> 1;
  wd_x = x - ((s16)(n * 8 - 1) >> 1); wd_y = y; wd_cells();
}

/* a spark's dot of colour c: its cell (0xFFFF: none), drawn when it is new (fxa.s fx_draw) */
__attribute__((used, noinline)) u16 fx_cell(u8 c) {
  u16 cl = spr_dyn(0x8100 | c); if (cl == 0xFFFF) return cl;
  if (spr_fresh) { cell_clear(); for (u8 p = 0; p < 4; p++) cellbuf[p * 16] = (c >> p) & 1 ? 0x8000 : 0; cell_up(cl); }
  return cl;
}
void fx_draw(void);   /* fxa.s */
/* two glinting eyes (the peekaboo in the dark): 1×2 dots 5 px apart */
static void eyes(s16 x, s16 y) {
  u16 cl = spr_dyn(0x8180); if (cl == 0xFFFF) return;
  if (spr_fresh) { cell_clear(); for (u8 p = 0; p < 4; p++) if ((HC_X >> p) & 1) cellbuf[p * 16] = cellbuf[p * 16 + 1] = 0x8000 | 0x0400; cell_up(cl); }
  spr_raw(cl, x, y, SPAL_TEXT, SA_FRONT);
}

/* ---------------- the ghosts ---------------- */
static const u8 GSPR[G_COUNT][3] = {   /* frame 0, frame 1, lit */
  { SP_SHEET0, SP_SHEET1, SP_SHEET_LIT }, { SP_POP0, SP_POP1, SP_POP_LIT }, { SP_IMP0, SP_IMP1, SP_IMP_LIT },
  { SP_PEEK0, SP_PEEK1, SP_PEEK_LIT }, { SP_BAL0, SP_BAL0, SP_BAL_LIT }, { SP_SPLASH0, SP_SPLASH1, SP_SPLASH_LIT },
  { SP_COMET0, SP_COMET0, SP_COMET_LIT }, { SP_FRAME0, SP_FRAME1, SP_FRAME_LIT }, { SP_SPIDER0, SP_SPIDER1, SP_SPIDER_LIT },
  { SP_POP0, SP_POP1, SP_POP_LIT } };
static const u8 GW[G_COUNT] = { 8, 4, 6, 8, 6, 6, 5, 8, 6, 4 };
static void draw_ghost(Ghost *g) {
  s16 x = SX(g->x), y = SY(g->y);
  if (x < -24 || x > 344) return;
  u8 w = GW[g->k];
  if (g->st == GS_CAUGHT) {   /* shrinking into the lamp */
    if (g->ct < 10 || (frame & 1)) spr_put(GSPR[g->k][2], x - w, y - w, SA_FRONT);
    return;
  }
  if (g->k == G_PEEK && !g->lit) {
    u8 shimmer = (u16)g->t % 24 < 4;
    if (!shimmer) { if ((g->t >> 2) & 1) eyes(x - 3, y - 2); return; }
    if (frame & 1) spr_put(SP_PEEK0, x - 8, y - 8, SA_FRONT);   /* (half seen: every other frame) */
    return;
  }
  if (g->k == G_SPLASH && g->st == GS_WAIT) {   /* under the water: its eyes glint up */
    if ((g->t >> 2) & 1) eyes(x - 3, y - 34 + 3);
    return;
  }
  if (g->k == G_FRAME && g->st == GS_FRAME && !g->lit) {
    if (((g->t >> 3) & 1) || g->t > 34) eyes(x - 3, y - 3);
    return;
  }
  if (g->k == G_SPIDER) {   /* its thread */
    s16 ty = SY((s32)g->a << FX); if (ty < PY - 4) ty = PY - 4;
    for (s16 yy = ty; yy < y - 8; yy += 16) {
      u16 cl = spr_dyn(0x8181); if (cl == 0xFFFF) break;
      if (spr_fresh) { cell_clear(); for (u8 p = 0; p < 4; p++) if ((HC_8 >> p) & 1) for (u8 r = 0; r < 16; r += 2) cellbuf[p * 16 + r] = 0x8000; cell_up(cl); }
      spr_raw(cl, x, yy, SPAL_TEXT, SA_FRONT);
    }
  }
  s8 shake = g->lit ? ((frame & 2) ? 1 : -1) : 0;
  u8 f = (g->t >> 3) & 1;
  spr_put(GSPR[g->k][g->lit ? 2 : f], x - w + shake, y - w - (g->k == G_IMP ? 6 : 0), SA_FRONT);
}

/* ---------------- the cart ---------------- */
#ifndef WSK_MAX
#define WSK_MAX 72
#endif
static void draw_cart(void) {
  s16 x = SX(C.x), y = SY(C.y);
  if (S.mode == M_DYING && !S.why && y > PY + PH + 30) return;
  if (C.inv && S.mode == M_PLAY && (C.inv >> 2) & 1) return;
  u8 air = C.rail < 0, bl = blink_at(frame);
  u16 id = S.mode == M_DYING ? SP_LUMI_OUCH : air ? (bl ? SP_LUMI_JUMP_BLINK : SP_LUMI_JUMP) : bl ? SP_LUMI_BLINK : SP_LUMI;
  s16 bob = ((frame >> 3) & 1) && !air && C.vx > V(2) ? 1 : 0;
  if (!air && S.mode == M_PLAY && (C.vx > V(2.25) || ((pad & P_L) && C.vx > V(1.3)))) { if (spent() < WSK_MAX) { wsk_x = x; wsk_y = y; far(13, wheel_sparks); } }   /* (racing or braking hard; in front: view2.c.
                                                                                                    Left out of a frame already late: they flicker anyway) */
  y -= 7;
  spr_put(id, x - 15, y - 21 - air + bob, SA_FRONT);
  spr_put(((frame >> 2) & 1) && !air ? SP_CART1 : SP_CART0, x - 16, y - 7, SA_FRONT);
}

/* the frame's sprites, front to back */
void clear_sprites(void), card_sprites(void), card_chains(void), card_peek(void), card_cond(void), card_clips(void); extern u8 sat_n, sat_max;
void view_draw(void) {
  cx = PX(cam_x + FX_HALF); cy = PX(cam_y + FX_HALF); made &= 0x7F;
  u8 ca = S.mode == M_INTRO && !S.tut;
  if (S.mode == M_CLEAR) far(14, clear_sprites);   /* (the station's sign, ticket things: in front of everything) */
#ifndef NOCARD
  if (ca) { far(32, card_cond); far(11, card_peek); far(14, card_sprites); far(11, card_chains); }   /* (the stage card: card3.c, card4.c) */
#endif
  { u8 nm = ca ? 2 * TK_NM : TK_NM; if ((S.mode == M_CLEAR || ca) && tk_pr && tk_mcell != 0xFFFF && sat_n + nm <= sat_max) { tk_m0 = sat_n; sat_n += nm; } }   /* (the masks' entries: tk_clip; the stage card's ticket's and its line's, cardB.c) */
  /* words and sparks first (in front) */
  for (u8 i = 0; i < MAXPOP; i++) { Pop *p = &pops[i]; if (p->t) words(i, p->s, p->n, p->c, SX(p->x), SY(p->y) - 8); }
  if (S.tchain_t && S.tchain >= 3) {   /* a run of tickets: ×4 … ×12 over the cart */
    static u8 shown;
    u8 v = S.tchain + 1; char b[4] = { 'X', (char)(v >= 10 ? '1' : '0' + v), (char)(v >= 10 ? '0' + v - 10 : 0), 0 };
    if (shown != v) { for (u8 k = 0; k < 2; k++) spr_forget(0x8000 | (8 << 4) | k); shown = v; }
    words(8, b, v >= 10 ? 3 : 2, HC_M, SX(C.x), SY(C.y) - 44);
  }
  vw_cx = cx; vw_cy = cy;
  fx_draw();   /* (the sparks, rounded: fxa.s) */
  far(13, shots_draw);
  draw_cart();
  for (Ghost *g = gh; g < gh + MAXGH; g++) if (g->st) draw_ghost(g);
  /* items */
  { u8 n = (u8)LV(LH_NITEMS), i = it_lo; const LItem *it = ITEMS + i;
    for (; i < n; i++, it++) {
      s16 x = (s16)it->x - cx; if (x > 336) break;
      if (x < -16 || (S.got[i >> 3] & BIT[i & 7])) continue;
      s16 y = it->y - cy + PY;
      u16 ph = frame + (u16)(i << 3) - i; s16 sn = sin8((u8)((ph << 2) + (ph >> 4) + (ph >> 7) + (ph >> 8)));   /* sin((f + 7i) / 10): × 4.074 to 256 a turn */
      s16 bob = (sn + (sn << 1) + 256) >> 9;   /* round(sin · 1.5) */
      switch (it->k) {
      case I_TK: spr_put(((frame >> 4) + i) & 1 ? SP_TICKET : SP_TICKET1, x - 4, y - 3 + bob, SA_FRONT); break;
      case I_BAT: spr_put(SP_BATTERY, x - 4, y - 6 + bob, SA_FRONT); break;
      case I_CANDY: spr_put(SP_CANDY, x - 6, y - 6 + bob, SA_FRONT); break;
      default: spr_put(SP_APPLE, x - 5, y - 6 + bob, SA_FRONT); break;
      }
    } }
  /* the track's marks last (behind the rest) */
  far(13, marks_draw);
  if (tk_m0 != 0xFF) { if (ca) far(26, card_clips); else far(11, tk_clip); }   /* (the world's sprites off the ticket) */
}

#pragma clang attribute pop
