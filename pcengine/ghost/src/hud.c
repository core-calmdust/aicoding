/* GHOST TRAIN (PC Engine): the HUD (game.js drawHud) — BG tiles made at run time from the arcade font, in BG palette
   15: the top band (BAT rows 60-61, lines 0-15) and the bottom one (row 62, shown from line 230 under a separator line
   that the raster interrupt draws with the backdrop colour on line 228). Each tile position has its own tile; a part
   of the HUD is drawn again only when what it shows changes. Runs from overlay bank 5 (far()). */
#include "play.h"
#include "spr.h"
#include "boss.h"
/* (a boss is drawn after the HUD: the time he takes, kept back) */
#define HUD_RES (BS.von ? 12 : 0)
#include "../build/defs.h"
#pragma clang section text=".rom_bank5" rodata=".rom_bank5.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

static const u8 FONT[] __attribute__((section(".rom_bank5.rodata"))) = {   /* its own section: LTO would merge it with view.c's copy */
#include "../build/font.inc"
};
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
u16 hud_t0;                     /* the HUD's first tile (3 rows × 40) */

/* ---- the parts' contents for the tile being made ---- */
typedef struct { s16 x; s8 y; u8 c, n; const char *s; u8 w, h; } Item;   /* text (s) or a box (w × h) */
extern u8 scratch[];
#define it ((Item *)(scratch + 32))
static u8 nit;
static void txt(s16 x, s8 y, u8 c, const char *s) { Item *i = &it[nit++]; i->x = x; i->y = y; i->c = c; i->s = s; u8 n = 0; while (s[n]) n++; i->n = n; }
static void txtc(s16 x, s8 y, u8 c, const char *s) { u8 n = 0; while (s[n]) n++; txt(x - ((n * 8 - 1) >> 1), y, c, s); }
static void txtr(s16 x, s8 y, u8 c, const char *s) { u8 n = 0; while (s[n]) n++; txt(x - (n * 8 - 1), y, c, s); }
static void box(s16 x, s8 y, u8 w, u8 h, u8 c) { if (!w || !h) return; Item *i = &it[nit++]; i->x = x; i->y = y; i->c = c; i->s = 0; i->w = w; i->h = h; }

/* the tile being made, in the VDC's byte order: row r's planes 0 and 1 at 2r, 2r + 1; planes 2 and 3 at 16 + 2r, 17 + 2r */
#define tb ((u8 *)scratch)
extern u8 hp0, hp1, hp2, hp3, hg_sh; extern s8 hg_y0; extern const u8 *hg_a, *hg_b; void hglyph(void);   /* hudg.s */
#define pc0 hp0
#define pc1 hp1
#define pc2 hp2
#define pc3 hp3
static void colour(u8 c) { pc0 = c & 1 ? 0xFF : 0; pc1 = c & 2 ? 0xFF : 0; pc2 = c & 4 ? 0xFF : 0; pc3 = c & 8 ? 0xFF : 0; }
static void paint(u8 r, u8 m) {
  u8 *t = tb + r * 2, n = ~m;
  t[0] = (t[0] & n) | (pc0 & m); t[1] = (t[1] & n) | (pc1 & m); t[16] = (t[16] & n) | (pc2 & m); t[17] = (t[17] & n) | (pc3 & m);
}
static const u8 LMASK[9] = { 0xFF, 0x7F, 0x3F, 0x1F, 0x0F, 0x07, 0x03, 0x01, 0x00 };   /* pixels from x on */
/* draw the items into the tiles of a row's columns [c0, c1) and send them (items' y: lines of the band, the top
   band's row 1 from 8); keep: the items stay for another row */
static void put_rowk(u8 row, u8 c0, u8 c1, u8 keep) {
  s8 yb = row == 1 ? 8 : 0;
  for (u8 c = c0; c < c1; c++) {
    for (u8 i = 0; i < 32; i++) tb[i] = 0;
    s16 tx = (s16)c * 8;
    for (u8 k = 0; k < nit; k++) {
      Item *e = &it[k];
      s8 y0 = e->y - yb;
      if (e->s) {
        s16 d = tx - e->x; if (d + 8 <= 0 || d >= (s16)e->n * 8) continue;
        if (y0 <= -7 || y0 >= 8) continue;
        colour(e->c);
        /* the glyph whose left edge is at or before the tile's (shifted left) and the next (shifted right) */
        u8 sh = (u8)d & 7; s16 j = d >> 3;   /* d = 8j + sh */
        const u8 *ga = j >= 0 && j < e->n ? &FONT[(u16)((u8)e->s[j] - 32) << 3] : 0;
        const u8 *gb = sh && j + 1 < e->n && j + 1 >= 0 ? &FONT[(u16)((u8)e->s[j + 1] - 32) << 3] : 0;
        hg_a = ga; hg_b = gb; hg_sh = sh; hg_y0 = y0; hglyph();
      } else {
        s16 a = e->x - tx, b = a + e->w; if (b <= 0 || a >= 8) continue;
        u8 m = LMASK[a < 0 ? 0 : a] & ~LMASK[b > 8 ? 8 : b];
        colour(e->c);
        for (s8 r = y0; r < y0 + (s8)e->h; r++) if ((u8)r < 8) paint((u8)r, m);
      }
    }
    vaddr((hud_t0 + row * 40 + c) << 4); blk_src = tb; blk_len = 32; vdc_copy();
  }
  if (!keep) nit = 0;
}
static void put_row(u8 row, u8 c0, u8 c1) { put_rowk(row, c0, c1, 0); }

static const u32 P10[7] = { 1000000, 100000, 10000, 1000, 100, 10, 1 };
static void num(char *b, u32 v, u8 d) {   /* d digits (≤ 6); repeated subtraction, no division */
  while (v >= 1000000) v -= 1000000;
  for (u8 i = 0; i < d; i++) { u32 p = P10[7 - d + i]; char ch = '0'; while (v >= p) { v -= p; ch++; } b[i] = ch; }
  b[d] = 0;
}
static void clock(char *b, u16 f) { u16 s = f / 60; u8 m = (u8)(s / 60); s %= 60; u8 i = 0; if (m >= 10) b[i++] = '0' + m / 10; b[i++] = '0' + m % 10; b[i++] = ':'; b[i++] = '0' + s / 10; b[i++] = '0' + s % 10; b[i] = 0; }
static char *u8s(char *b, u16 v) { char t[6]; u8 n = 0; do { t[n++] = '0' + v % 10; v /= 10; } while (v); for (u8 i = 0; i < n; i++) b[i] = t[n - 1 - i]; b[n] = 0; return b + n; }

/* what each part last showed (a part being drawn draws these, not the live values) */
static u32 o_score; static u16 o_ghost, o_sec, o_bat, o_prog; static u8 o_center, o_over, o_tk, o_speed, o_low, o_tut, o_tkall, o_batc, o_tkmx;
extern u32 hiscore;

/* the parts of the HUD: each is made a few tiles a frame (a job: its part, its rows and columns, the next tile) */
enum { P_NONE, P_SCORE, P_CENTER, P_CLOCK, P_GHOSTS, P_BATLBL, P_BAR, P_TK, P_SPEED, P_PROG, P_TUTL, P_TUTB, P_TUTN };
static const u8 P_R0[] = { 0, 1, 0, 1, 1, 2, 2, 2, 2, 2, 0, 0, 0 }, P_R1[] = { 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1 };
static const u8 P_C0[] = { 0, 0, 12, 28, 34, 0, 8, 18, 31, 36, 0, 14, 30 }, P_C1[] = { 0, 10, 28, 34, 40, 8, 17, 25, 36, 40, 14, 30, 40 };
/* (the tutorial's: TUTORIAL, the lessons' boxes, n / 10; what they showed in parts the tutorial has not) */
#define o_tl o_center
#define o_tn o_over
static u8 jp, jr, jc, jc0, jc1;   /* (jc0, jc1: the job's columns, the part's own or fewer) */
#define TILES_A_FRAME 3

static void items_for(u8 p) {
  char b[20];
  switch (p) {
  case P_SCORE: num(b, o_score, 6); txt(8, 8, HC_7, b); break;
  case P_CENTER:
    if (!o_center) {
      if (S.bonus) txtc(160, 0, HC_M, "BONUS STAGE");
      else { char *e = b; for (const char *s = "STAGE "; *s; ) *e++ = *s++; if (S.round > 1) { e = u8s(e, S.round); *e++ = '-'; } u8s(e, S.stage + 1); txtc(160, 0, HC_M, b); }
      txtc(160, 8, HC_7, S.bonus ? "GHOST PARADE" : ST_NAME[S.stage]);
    } else { txtc(160, 0, HC_X, "HI-SCORE"); num(b, S.score > hiscore ? S.score : hiscore, 6); txtc(160, 8, HC_7, b); }
    break;
  case P_CLOCK: clock(b, o_sec * 60); txt(226, 8, o_over ? HC_8 : HC_7, b); break;
  case P_GHOSTS: { char *e = u8s(b, o_ghost & 0x7FFF); *e++ = '/'; u8s(e, LV(LH_TOTAL)); txtr(312, 8, o_ghost & 0x8000 ? HC_M : HC_7, b); } break;
  case P_BATLBL: txt(4, 1, o_low ? HC_P : HC_L, "BATTERY"); break;
  case P_BAR:
    box(64, 1, 62, 7, HC_1); box(65, 2, 60, 5, HC_2); box(65, 2, (u8)o_bat, 5, o_batc); box(126, 3, 2, 3, HC_1);
    for (u8 i = 0; i < 6; i++) box(65 + i * 10 + 9, 2, 1, 5, HC_1);
    break;
  case P_TK: { char *e = b;
    if (o_tkmx) { *e++ = '0' + o_tk / 10 % 10; *e++ = '0' + o_tk % 10; *e++ = '/'; u8s(e, o_tkmx); }
    else { *e++ = 'X'; *e++ = '0' + o_tk / 100; *e++ = '0' + o_tk / 10 % 10; *e++ = '0' + o_tk % 10; *e = 0; }
    txt(150, 1, o_tkall == 2 ? HC_7 : o_tkall ? HC_M : HC_S, b); } break;
  case P_SPEED: { static char gt[2] = ">";
    for (u8 i = 0; i < 5; i++) { Item *e = &it[nit++]; e->x = 250 + i * 7; e->y = 1; e->c = i < o_speed ? (o_speed >= 4 ? HC_P : HC_X) : HC_2; e->s = gt; e->n = 1; } } break;
  case P_PROG: box(292, 4, 24, 1, HC_3); box(292 + o_prog, 2, 3, 5, HC_M); break;
  case P_TUTL: txt(8, 4, HC_M, "TUTORIAL"); break;
  case P_TUTB: for (u8 i = 0; i < NTUT; i++) { u8 k = i * 2; box(112 + i * 10, 6, 7, 4, k < o_tut ? HC_M : k == o_tut ? HC_7 : HC_2); } break;
  case P_TUTN: { char *e = u8s(b, o_tn + 1); e[0] = ' '; e[1] = '/'; e[2] = ' '; u8s(e + 3, NTUT); txtr(312, 4, HC_7, b); } break;
  }
}
/* the job's next tiles */
/* the centre (the stage's name, the high score by turns) changes all over: its tiles are out of sight (the BAT on a
   blank tile) while they are made, a few frames, and come back whole */
static void centre_bat(u8 show) {
  for (u8 r = 0; r < 2; r++) { vaddr((u16)(60 + r) * 64 + 12); for (u8 c = 12; c < 28; c++) vw(show ? 0xF000 | (hud_t0 + r * 40 + c) : 0xF0FF); }
}
static void job_step(void) {
  nit = 0; items_for(jp);
  u8 n = jp == P_CENTER ? 16 : jp >= P_TUTL ? 8 : TILES_A_FRAME;
  for (u8 k = 0; k < n; k++) {
    if (k && spent() > 96 - HUD_RES) break;   /* (out of time: the rest next frame) */
    put_rowk(jr, jc, jc + 1, 1); jc++;
    if (jc >= jc1) { jc = jc0; if (++jr > P_R1[jp]) { if (jp == P_CENTER) centre_bat(1); jp = P_NONE; break; } }
  }
  nit = 0;
}
static void jobc(u8 p, u8 c0, u8 c1) { jp = p; jr = P_R0[p]; jc = jc0 = c0; jc1 = c1; if (p == P_CENTER) centre_bat(0); job_step(); }
static void job(u8 p) { jobc(p, P_C0[p], P_C1[p]); }

/* the HUD's BAT rows and palette, everything to be drawn */
void hud_init(void) {
  for (u8 r = 0; r < 3; r++) { vaddr((u16)(60 + r) * 64); for (u8 c = 0; c < 64; c++) vw(c < 40 ? (0xF000 | (hud_t0 + r * 40 + c)) : 0xF0FF); }
  vaddr(63 * 64); for (u8 c = 0; c < 48; c++) vw(0x00FF);
  __asm__ volatile("sei");
  VCE_ALO = 0xF0; VCE_AHI = 0; for (u8 i = 0; i < 16; i++) { VCE_DLO = (u8)HUD_PAL[i]; VCE_DHI = (u8)(HUD_PAL[i] >> 8); }
  VCE_ALO = 0xF0; VCE_AHI = 1; for (u8 i = 0; i < 16; i++) { VCE_DLO = (u8)HUD_PAL[i]; VCE_DHI = (u8)(HUD_PAL[i] >> 8); }
  __asm__ volatile("cli");
  o_score = 0xFFFFFFFF; o_ghost = o_sec = o_bat = o_prog = 0xFFFF; jp = P_NONE;
  o_center = o_over = o_tk = o_speed = o_low = o_tut = o_tkall = o_batc = o_tkmx = 0xFF;
  nit = 0; put_row(0, 0, 40); put_row(1, 0, 40); put_row(2, 0, 40);
  if (!S.tut) { txt(8, 0, HC_P, "1UP"); put_row(0, 0, 5); txt(226, 0, HC_L, "TIME"); if (!S.bonus) put_row(0, 28, 33); txtr(312, 0, HC_CC, "GHOSTS"); put_row(0, 33, 40); }
  txt(206, 1, HC_8, "SPEED"); put_row(2, 25, 32);
}

/* this frame's HUD: a few tiles of the part being drawn, or of the first part whose value changed; and its sprites
   (lives, the ticket) */
void hud_step(void) {
  if (!S.tut) for (u8 i = 0; i < 5 && i + 1 < S.lives; i++) spr_put(SP_LIFE, 36 + i * 9, 0, SA_FRONT);   /* lives after 1UP */
  spr_put(SP_TICKET, 140, 232, SA_FRONT);
  if (spent() > 84 - HUD_RES) return;   /* (the HUD's tiles wait for a frame with time to spare) */
  if (jp) { job_step(); return; }
  if (S.tut) {
    if (o_tl) { o_tl = 0; job(P_TUTL); return; }   /* (a part a few tiles a frame, as the stage's: the lesson's first frames) */
    if (o_tn != S.tut_i) { o_tn = S.tut_i; job(P_TUTN); return; }
    u8 k = S.tut_i * 2 + (S.tut_ok == 1);   /* (o_tut: the boxes up to k − 1 gold, box k / 2 white unless k is odd) */
    if (o_tut != k) {   /* (the goal met: only that box's columns) */
      u8 c0 = P_C0[P_TUTB], c1 = P_C1[P_TUTB];
      if (o_tut + 1 == k) { u8 x = 112 + S.tut_i * 10; c0 = x >> 3; c1 = ((x + 6) >> 3) + 1; }
      o_tut = k; jobc(P_TUTB, c0, c1); return;
    }
  } else {
    if (o_score != S.score) { o_score = S.score; if (o_center == 1 && S.score > hiscore) o_center = 2; job(P_SCORE); return; }   /* (o_center 2: the HI-SCORE shown is the score, redraw it) */
    u8 cen = ((u16)(frame - S.stage_f) / 180) & 1;
    if (o_center != cen) { o_center = cen; job(P_CENTER); return; }
    if (!S.bonus) {
      u16 sec = S.tplay / 60;
      u16 par = S.par;
      u8 over = sec >= par;
      if (o_sec != sec || o_over != over) { o_sec = sec; o_over = over; job(P_CLOCK); return; }
    }
    u16 gv = S.bonus ? S.caught - S.caught0 : S.uniq;
    u8 tf = S.tier_on && frame >= S.tier_f && (u16)(frame - S.tier_f) < 120 ? (u8)(frame - S.tier_f) : 255;
    u16 gkey = gv | (tf != 255 && ((tf >> 2) & 1) ? 0x8000 : 0);
    if (o_ghost != gkey) { o_ghost = gkey; job(P_GHOSTS); return; }
  }
  /* the bottom band */
  u8 low = S.bat < (20 << 8) && ((frame >> 3) & 1);
  if (o_low != low) { o_low = low; job(P_BATLBL); return; }
  u16 bw = (mulu8((u8)(S.bat >> 7), 154) + 256) >> 9;   /* bat (8.8) × 0.6 px */
  u8 bc = S.bat > (50 << 8) ? HC_H : S.bat > (20 << 8) ? HC_M : HC_P;
  if (o_bat != bw || o_batc != bc) {   /* (only the tiles between the old and the new end, when only the length moved) */
    u8 c0 = P_C0[P_BAR], c1 = P_C1[P_BAR];
    if (o_batc == bc && o_bat != 0xFFFF) { u8 x0 = (u8)(65 + (o_bat < bw ? o_bat : bw)) >> 3, x1 = (u8)((65 + (o_bat > bw ? o_bat : bw)) >> 3) + 1; if (x0 > c0) c0 = x0; if (x1 < c1) c1 = x1; }
    o_bat = bw; o_batc = bc; jobc(P_BAR, c0, c1); return; }
  { u8 mx = !S.tut && !S.bonus ? (u8)LV(LH_TKMAX) : 0, all = mx && S.tickets >= mx;
    u16 tkf = S.tk_on && frame >= S.tk_f ? frame - S.tk_f : 999;
    u8 st = all ? (tkf < 60 && ((tkf >> 2) & 1) ? 2 : 1) : 0;
    if (o_tk != S.tickets || o_tkall != st || o_tkmx != mx) { o_tk = S.tickets; o_tkall = st; o_tkmx = mx; job(P_TK); return; } }
  { s16 n = (s16)((((C.vx >> 8) - 154) * 2 + 128) >> 8); if (n < 1) n = 1; if (n > 5) n = 5;   /* round((vx - 0.6) · 2) */
    if (o_speed != n) { o_speed = (u8)n; job(P_SPEED); return; } }
  { u16 goal = LV(LH_GOAL); s16 x = PX(C.x); u16 pr = goal && x > 0 ? (x >= (s16)goal ? 22 : (u16)(((u32)x * 22 + goal / 2) / goal)) : 0;
    if (o_prog != pr) { o_prog = pr; job(P_PROG); } }
}

#pragma clang attribute pop
