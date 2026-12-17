/* GHOST TRAIN (PC Engine): the stage card (game.js drawIntro): the bulb sign STAGE n drops in on its chains as the ride
   waits at the platform, its letters light one by one, its bulbs chase round its edge, a ghost peeks round its corner;
   it is pulled up out of sight before the ride starts. The PC Engine's sign is STAGE CLEAR's size (bulbSign s 2:
   letters 16 px apart), a 16 × 32 sprite a strip (a letter each: its palette its state, as clear.c's), built here from
   the letters' pictures (tools/cardsign.py) and the board's shapes (bulbSign's boxes and bulbs, worked out a row at a
   time). Its VRAM: the three column slots the still camera does not show (bg.c: colL, colR and colR + 1), then what
   the sprite cache gives up (spr_reserve), all given back when it has gone (bg_redo makes the columns again).
   Overlay bank 34: card_begin from card2.c (bank 25: card_step, from play.c in M_INTRO), card_sprites in card3.c (bank 14). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank34" rodata=".rom_bank34.rodata"
#define TABSEC __attribute__((section(".rom_bank34.rodata")))
#define CARDSEC TABSEC
#include "../build/cardg.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
#define SEI() __asm__ volatile("sei")
#define CLI() __asm__ volatile("cli")
#define T (S.t)

/* ---- the board, a row of a strip at a time, as four planes of 16 bits ---- */
static const u16 LM[17] TABSEC = { 0xFFFF, 0x7FFF, 0x3FFF, 0x1FFF, 0x0FFF, 0x07FF, 0x03FF, 0x01FF, 0x00FF, 0x007F, 0x003F, 0x001F, 0x000F, 0x0007, 0x0003, 0x0001, 0 };
static void put(u16 m, u8 e) {           /* (unrolled: the planes of entry e) */
  u16 k = ~m;
  P[0] = (P[0] & k) | (e & 1 ? m : 0); P[1] = (P[1] & k) | (e & 2 ? m : 0);
  P[2] = (P[2] & k) | (e & 4 ? m : 0); P[3] = (P[3] & k) | (e & 8 ? m : 0);
}
static void span(u8 a, u8 b, u8 e) {     /* entry e over board x [a, b) */
  if (b <= X0 || a >= X0 + 16) return;
  a = a > X0 ? a - X0 : 0; b -= X0; if (b > 16) b = 16;
  put(LM[a] & ~LM[b], e);
}
/* the board's shapes, listed once (begin): its boxes (x0, x1, y0, rows, entry: bulbSign's, in its order) and its bulbs
   (x, y, phase: numbered as bulbSign's, along the top, down the right, back along the bottom, up the left) */
extern u8 om[];
#define BOX (o1 + 128)
#define NW (o1 + 196)                  /* (the rows where a box starts or ends: a bit each, 32 rows) */
#define BUL om
#define bx_p CD.bp
static void box(u8 x0, u8 x1, u8 y0, u8 h, u8 e) { u8 *q = bx_p; q[0] = x0; q[1] = x1; q[2] = y0; q[3] = h; q[4] = e; bx_p = q + 5; }
static void shapes(void) {
  bx_p = BOX;
  box(2, pw + 2, 2, ph + 2, 6);          /* the shadow */
  box(0, pw, 0, ph, 1);                  /* the red frame */
  box(1, pw - 1, 1, 1, 2);
  box(3, pw - 3, 3, ph - 6, 3);
  box(4, pw - 4, 4, ph - 8, 4);          /* the dark panel */
  box(0, pw, ph, 2, 5);
  NW[0] = NW[1] = NW[2] = NW[3] = 0;
  for (u8 *q = BOX; q < BOX + 30; q += 5) { u8 a = q[2], b = a + q[3]; NW[a >> 3] |= 1 << (a & 7); if (b < 32) NW[b >> 3] |= 1 << (b & 7); }
  bx_p = BUL; u8 k = 0;
  #define BLB(x, y) do { u8 *q = bx_p; q[0] = (x); q[1] = (y); q[2] = 10 + 2 * (k % 3); bx_p = q + 3; k++; } while (0)
  for (u8 x = 4; x < pw - 2; x += 6) BLB(x, 1);
  for (u8 y = 7; y < ph - 2; y += 6) BLB(pw - 2, y);
  for (u8 x = pw - 4; x > 2 && x < pw; x -= 6) BLB(x, ph - 2);   /* (x < pw: past 0 it wraps) */
  for (u8 y = ph - 7; y > 2 && y < ph; y -= 6) BLB(1, y);
  CD.nb = k;
}
static const u8 DB[16] TABSEC = { 0x00, 0x03, 0x0C, 0x0F, 0x30, 0x33, 0x3C, 0x3F, 0xC0, 0xC3, 0xCC, 0xCF, 0xF0, 0xF3, 0xFC, 0xFF };
static u16 dbl(u8 v) { return (u16)DB[v >> 4] << 8 | DB[v & 15]; }   /* (a font row, each dot 2 wide) */
/* a cell's lists (cell): the letter's body a row (LR[k]: its row k - 1, x 1 .. 14) and the bulbs near the strip */
#define LR ((u16 *)(o1 + 160))
#define FB (o1 + 200)
#define SIDE (o1[245])                 /* (an end strip: bulbs down its side) */
#define BP ((u16 *)(o1 + 248))         /* (the boxes' row last made) */
static void row(u8 y, u8 nf, u8 let) {
  u8 *q;
  if (!(y & 15) || NW[y >> 3] & (1 << (y & 7))) {   /* (the boxes' row: made again only where a box starts or ends) */
    P[0] = P[1] = P[2] = P[3] = 0;
    for (q = BOX; q < BOX + 30; q += 5) if ((u8)(y - q[2]) < q[3]) span(q[0], q[1], q[4]);
    BP[0] = P[0]; BP[1] = P[1]; BP[2] = P[2]; BP[3] = P[3];
  } else { P[0] = BP[0]; P[1] = BP[1]; P[2] = BP[2]; P[3] = BP[3]; }
  if (y > 2 && (u8)(y - ph + 3) > 2 && !SIDE) nf = 0;   /* (the bulbs: along the top and the bottom, and down the end strips' sides) */
  q = FB;
  for (; nf; nf--, q += 3) {             /* (a bulb: a cross of 3, its centre lit apart) */
    u8 x = q[0], dy = y - q[1] + 1, e = q[2];
    if (dy > 2) continue;
    if (dy != 1) span(x, x + 1, e); else { span(x - 1, x + 2, e); span(x, x + 1, e + 1); }
  }
  /* the letter: its body (fill, its top edge lit apart), an outline round it */
  u8 ly = y - 6;
  if (let && ly < 16) {
    u16 a = LR[ly], m = LR[ly + 1], b = LR[ly + 2], v = a | m | b, o = (v | v << 1 | v >> 1) & ~m;
    u16 k = ~(m | o), ma = m & a, p0 = ma | o;   /* (entries 7, 8, 9: 0111, 1000, 1001) */
    P[0] = (P[0] & k) | p0; P[1] = (P[1] & k) | ma; P[2] = (P[2] & k) | ma; P[3] = (P[3] & k) | (m ^ ma) | o;
  }
}
/* the cell (16 rows from row r0) of strip i to VRAM cell c (planes one after another) */
static void cell(u8 i, u8 r0, u16 c) {
  u16 *w = (u16 *)o1;
  u8 li = i - 1; u8 ch = li < CD.len ? (u8)TXT[li] : ' ', let = ch != ' ';
  X0 = i << 4; SIDE = i == 0 || i == CD.n - 1;
  if (let) {
    const char *cs = CG_CHARS; u8 j = 0; while (cs[j] != (char)ch) j++;
    const u8 *f = CARD_FONT + (j << 3);
    for (u8 k = 0; k < 18; k++) { u8 y = k - 2; LR[k] = y < 14 ? dbl(f[y >> 1]) >> 1 : 0; }
  }
  u8 nf = 0, *d = FB, *q = BUL;
  for (u8 n = CD.nb; n; n--, q += 3) if ((u8)(q[0] + 1 - X0) < 18 && (u8)(q[1] + 1 - r0) < 18 && nf < 15) { d[0] = q[0]; d[1] = q[1]; d[2] = q[2]; d += 3; nf++; }
  for (u8 r = 0; r < 16; r++) { row(r0 + r, nf, let); w[r] = P[0]; w[16 + r] = P[1]; w[32 + r] = P[2]; w[48 + r] = P[3]; }
  vaddr(c << 6); for (u8 q = 0; q < 64; q++) vw(w[q]);
}
/* strip i's cells: its 16 × 32 pair (c, c + 2) */
static u16 pair_c(u8 i) { return GRP[i >> 1] + (i & 1); }

/* ---- the VRAM ---- */
static void add_run(u16 a, u16 b) {      /* tiles [a, b): whole groups of 4 cells */
  for (u16 c = ((a + 15) >> 4) << 2; (c << 2) + 16 <= b && CD.ng < 11; c += 4) GRP[CD.ng++] = c;
}

/* ---- each frame of the intro ---- */
void card_begin(void) {   /* (card2.c card_step, at the intro's first frame) */
  /* the words: STAGE n (STAGE r-n past the first round), BONUS STAGE */
  char *t = TXT; u8 l = 0;
  const char *b = S.bonus ? "BONUS STAGE" : "STAGE "; while (*b) t[l++] = *b++;
  if (!S.bonus) {
    u8 r = S.round; if (r > 1) { if (r >= 10) t[l++] = '0' + r / 10; t[l++] = '0' + r % 10; t[l++] = '-'; }
    u8 s = S.stage + 1; if (s >= 10) t[l++] = '1', s -= 10; t[l++] = '0' + s;
  }
  CD.len = l; CD.n = l + 2; tk_rows = 0; tk_mcell = 0xFFFF; LN.ls = 0;   /* (the ticket and its line: card5.c; its masks, cardB.c) */
  pw = (CD.n << 4) - 2; ph = 28;
  /* the VRAM: the still world's three column slots out of sight, then the sprite cache's */
  bg_settle(); col_top = colR + 1;       /* (the slot ahead counts as made: bg_idle leaves it) */
  CD.ng = 0; CD.res = 0;
  u8 per = bg_rows - bg_rtop;
  u8 sR = slL >= 2 ? slL - 2 : slL + NCOL - 2, s1 = sR + 1 == NCOL ? 0 : sR + 1;
  u8 left = (u16)(camx >> 3) != (u16)colL;   /* (colL is on the screen when the camera is at the world's left) */
  CD.redo = 2 | left;
  add_run(colbase[sR], colbase[sR] + per); add_run(colbase[s1], colbase[s1] + per); if (left) add_run(colbase[slL], colbase[slL] + per);
  if (sR + 2 == slL) { CD.ng = 0; add_run(colbase[sR], colbase[slL] + (left ? per : 0)); }   /* (one run: more whole groups) */
  u8 need = (CD.n + 3) >> 1;             /* (and a group for the ticket's paper tiles: card5.c) */
  if (CD.ng < need) {
    u8 more = (need - CD.ng) * 4 + 3;
    u16 c = (spr_reserve(more) + 3) & ~3u; CD.res = more;
    while (CD.ng < need) { GRP[CD.ng++] = c; c += 4; }
  }
  /* the strips */
  shapes();
  for (u8 i = 0; i < CD.n; i++) {
    u16 c = pair_c(i); cell(i, 0, c); cell(i, 16, c + 2);
  }
  /* the palettes: lit, dim, hot (sprite palettes 8-10, STAGE CLEAR's) */
  SEI(); VCE_ALO = (u8)(SIGN_PAL << 4); VCE_AHI = 1;
  for (u8 i = 0; i < 48; i++) { u16 v = CARD_VCE[i]; VCE_DLO = (u8)v; VCE_DHI = (u8)(v >> 8); }
  CLI();
  CD.on = 1;
}
#pragma clang attribute pop
