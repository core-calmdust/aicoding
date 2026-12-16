/* GHOST TRAIN (PC Engine): the ADMIT ONE ticket of STAGE CLEAR (game.js drawClear, ticketCard) drawn into the world's
   tiles under it, a tile at a time, from tkitems.c's list of its things (boxes, words in the arcade font, BBCard's discs
   and rings, the stub's dotted tear line). Overlay bank 16 (clear.c calls tk_draw through far()). */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank16" rodata=".rom_bank16.rodata"
#define TABSEC __attribute__((section(".rom_bank16.rodata")))
#define CLRSEC TABSEC
#include "../build/clear.h"
static const u16 *const MKS[6] TABSEC = { MK_DISC2, MK_DISC3, MK_RING2, MK_RING3, MK_RING4, MK_RING5 };
static const u8 FONT[] __attribute__((section(".rom_bank16.rodata"))) = {
#include "../build/font.inc"
};
extern u8 scratch[];
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
/* ---- the ticket's tiles ----
   A slice of a row (up to SL tiles) is drawn thing by thing into o0..o2 (the still world's column drawing leaves them
   free), then each tile goes to the world's tile under it; a tile of one colour all over shares one tile of that
   colour instead (tk_pcell: VRAM outside the world). */
#define SL 8
#define IL (o0 + 128)                           /* (each item's tile columns, for the row) */
#define IR (o0 + 160)
extern u8 o0[];
#define BA o0                            /* planes 0, 1 of tile t's row r at t*16 + r*2 (+1) */
#define BB (o0 + 256)                    /* planes 2, 3 */
extern u16 tk_pcell[5];
static u16 solid_t[16];                  /* (each colour's shared tile, 0xFFFF: none yet) */
static u8 nsol;
/* the pool: a tile out of sight (0xFFFF: none left) */
u8 tk_hid, tk_full, tk_npool, tk_ipool, tk_rn; u16 tk_ra, tk_stg;
static u8 hq;                            /* (tiles used of the cell being used) */
#define POOL ((u16 *)(o0 + 384))
/* tiles drawn ahead, by a hash of their pixels (16, in o0's free 64 bytes): one the same is used again */
u16 tk_hash(u8 i); u8 tk_find(u8 lo, u8 hi); extern u8 tk_dh0;   /* (tkasm.s) */
#define DHL (o0 + 192)
#define DHH (o0 + 208)
#define DTL (o0 + 224)
#define DTH (o0 + 240)
static u8 dh_n; static u16 dh_h;
static u16 same_tile(u8 i) {
  u16 h = tk_hash(i); dh_h = h;
  const u8 *a = BA + (i << 4), *b = BB + (i << 4);
  for (tk_dh0 = 0; ; tk_dh0++) {
    u8 j = tk_find((u8)h, (u8)(h >> 8)); if (j == 255) return 0xFFFF;
    tk_dh0 = j;
    /* (the same hash: its pixels read back to make sure) */
    u16 t = (u16)DTH[j] << 8 | DTL[j];
    vreg(1, t << 4); vsel(2); u8 ok = 1;
    for (u8 k = 0; k < 16; k += 2) { u8 lo = VDC_LO, hi = VDC_HI; if (lo != a[k] || hi != a[k + 1]) ok = 0; }
    for (u8 k = 0; k < 16; k += 2) { u8 lo = VDC_LO, hi = VDC_HI; if (lo != b[k] || hi != b[k + 1]) ok = 0; }
    if (ok) return t;
  }
}
static u16 hid_tile(void) {
  u16 c;
  if (tk_ipool < tk_npool) c = POOL[tk_ipool];
  else if (tk_rn) c = tk_ra;
  else return 0xFFFF;
  u16 t = (c << 2) + hq;
  if (++hq == 4) { hq = 0; if (tk_ipool < tk_npool) tk_ipool++; else { tk_ra++; tk_rn--; } }
  return t;
}
extern u8 tk_col;                        /* (tkasm.s) */
void tk_paint(u8 m, u8 x); void tk_fill(u8 c, u8 t); void tk_glyph(u8 xa, u8 sh, const u8 *g, u8 n, u8 f);
#define colour(c) (tk_col = (c))
#define fill(t, c) tk_fill((c), (t))
#define paint(x, m) tk_paint((m), (x))
static u8 SOL[SL];                       /* (not scratch: the HUD uses it between steps) */
static void touch(u8 t) {                /* tile t about to be drawn on: its fill (or nothing) written first */
  u8 c = SOL[t]; if (c & 0x80) return;
  fill(t, c & 0x40 ? 0 : c); SOL[t] = 0x80;
}
static const u8 LM[9] TABSEC = { 0xFF, 0x7F, 0x3F, 0x1F, 0x0F, 0x07, 0x03, 0x01, 0x00 };
/* per tile of the slice (SOL): 0x80 drawn on (in BA, BB), else the colour of a fill over all of it, not written yet
   (0x40: nothing yet) */
/* the slice being drawn: a thing a step, then a tile a step */
static u8 sl_on, sl_c0, sl_n, sl_r, sl_k, sl_i, sl_j;   /* (sl_j: the next glyph of item sl_k) */
static void sl_item(void) {
  u8 c0 = sl_c0, n = sl_n, tr = sl_r;
  s16 X0 = (s16)c0 * 8, X1 = X0 + (s16)n * 8, Y = (s16)tr * 8;
  u8 n8 = n * 8;
  u8 cl = c0 + n - 1;
  for (u8 k = sl_k; k < nit; k++) {
    if (IL[k] > cl || IR[k] < c0) continue;
    sl_k = k;
    Item *e = &IT[k];
    switch (e->k) {
    case K_BOX: {
      s16 x0 = e->x, x1 = x0 + (s16)e->a; if (x0 < X0) x0 = X0; if (x1 > X1) x1 = X1; if (x1 <= x0) break;
      s16 r0 = e->y - Y, r1 = r0 + e->b; if (r0 < 0) r0 = 0; if (r1 > 8) r1 = 8; if (r1 <= r0) break;
      colour(e->c);
      u8 a = (u8)(x0 - X0), b = (u8)(x1 - X0), ra = (u8)r0 * 2, rb = (u8)r1 * 2;    /* (in the slice) */
      u8 tl = (u8)((b - 1) >> 3);
      for (u8 t = a >> 3; t <= tl; t++) {
        u8 l = (u8)(t << 3), la = a > l ? a - l : 0, lb = b < l + 8 ? b - l : 8;
        u8 m = LM[la] & ~LM[lb], x = t << 4;
        if (m == 0xFF && ra == 0 && rb == 16) SOL[t] = e->c;
        else {
          touch(t);
          u8 xe = x + rb; for (x += ra; x != xe; x += 2) paint(x, m);
        }
      }
      break; }
    case K_TXT: {
      s16 r0 = e->y - Y; if (r0 >= 8 || r0 <= -7) break;
      s16 gx = e->x - X0; if (gx >= (s16)n8 || gx + (s16)e->b * 8 <= 0) break;
      u8 g0 = r0 < 0 ? (u8)-r0 : 0, g1 = r0 > 1 ? (u8)(8 - r0) : 7;
      const char *s = (const char *)e->a; colour(e->c);
      u8 nd = 0; gx += (s16)sl_j * 8;    /* (two glyphs a step) */
      for (u8 j = sl_j; j < e->b; j++, gx += 8) {
        if (nd == 2) { sl_j = j; return; }
        if (gx <= -8) continue;
        if (gx >= (s16)n8) break;
        u8 ch = (u8)s[j]; if (ch == ' ') continue;
        const u8 *g = FONT + ((u16)(ch - 32) << 3);
        u8 sh = (u8)gx & 7; s8 t = (s8)(gx >> 3);
        u8 ha = t >= 0, hb = sh && t + 1 < (s8)n;
        u8 xa = (u8)((u8)t << 4) + (u8)((u8)r0 * 2);
        if (ha) touch((u8)t); if (hb) touch((u8)t + 1);
        if (g1 > g0) tk_glyph(xa + g0 * 2, sh, g + g0, g1 - g0, ha | hb << 1);
        nd++;
      }
      sl_j = 0;
      break; }
    case K_MASK: {
      const u16 *m = MKS[e->a]; colour(e->c);
      for (s16 tx = (e->x - 6 - X0) >> 3; tx <= (e->x + 6 - X0) >> 3; tx++) {
        if (tx < 0 || tx >= (s16)n) continue;
        s16 s = 1 + e->x - (X0 + tx * 8); u8 x = (u8)tx << 4;
        for (u8 r = 0; r < 8; r++) {
          s16 yy = Y + r - e->y; if (yy < -5 || yy > 5) continue;
          u16 bits = m[yy + 5]; u8 m8 = (u8)(s >= 0 ? bits >> s : bits << -s);
          if (m8) { touch((u8)tx); paint(x + r * 2, m8); }
        }
      }
      break; }
    default: {   /* K_DOTS: x, from y to a, every 3 */
      s16 a = e->x - X0; if (a < 0 || a >= (s16)n8) break;
      u8 t = (u8)a >> 3, m = 0x80 >> ((u8)a & 7), x = t << 4; colour(e->c);
      for (u8 r = 0; r < 8; r++) { s16 yy = Y + r; if (yy < e->y || yy >= (s16)e->a) continue; if ((u16)(yy - e->y) % 3 == 0) { touch(t); paint(x + r * 2, m); } }
      break; }
    }
    sl_k = k + 1; return;
  }
  sl_k = nit;
}
static u16 wtile(u8 wr, s16 wc); extern u16 tk_sp0; extern u8 tk_spn; static u8 sp_n;
static void sl_tile(void) {               /* tile sl_i of the slice to VRAM */
  u8 c0 = sl_c0, tr = sl_r, i = sl_i;
  u8 wr = tk_wr0 + tr;
  {
    s16 wc = tk_wc0 + c0 + i; u16 t; u8 sc = SOL[i];
    if (sc == 0x40) { fill(i, 0); sc = 0x80; }
    if (sc < 16) {
      t = solid_t[sc];
      if (t == 0xFFFF) {
        t = (tk_pcell[nsol >> 2] << 2) + (nsol & 3); if (nsol < 19) nsol++;
        solid_t[sc] = t; fill(i, sc); goto send;
      }
    } else if (tk_hid) {
      t = same_tile(i); if (t != 0xFFFF) goto bat;   /* (a tile drawn before: the borders, the tear line) */
      t = hid_tile(); if (t == 0xFFFF) { tk_full = 1; sl_on = 0; return; }
      DHL[dh_n] = (u8)dh_h; DHH[dh_n] = (u8)(dh_h >> 8); DTL[dh_n] = (u8)t; DTH[dh_n] = (u8)(t >> 8); dh_n = (dh_n + 1) & 15;
      goto send;
    } else {
      t = wtile(wr, wc);
      /* (a tile on show drawn again: into a spare, so that the rectangle comes to the BAT whole; tk_back copies it home) */
      if (sp_n < tk_spn) { vreg(1, ((u16)wr << 6) + ((u16)wc & 63)); vsel(2); u8 lo = VDC_LO, hi = VDC_HI; if ((((u16)hi << 8 | lo) & 0x7FF) == t) t = tk_sp0 + sp_n++; }
    send:
      vaddr(t << 4); blk_len = 16;
      blk_src = BA + (i << 4); vdc_copy(); blk_src = BB + (i << 4); vdc_copy();
    }
  bat:
    if (tk_stg != 0xFFFF) vaddr(tk_stg + (u16)tr * TCOLS + c0 + i);   /* (the BAT gets a whole row at once: tk_reveal) */
    else vaddr(((u16)wr << 6) + ((u16)wc & 63));
    vw(0xB000 | t);
  }
}
/* the world's tile under the ticket at row wr, column wc (drawn on in place once the ticket has printed) */
static u16 wtile(u8 wr, s16 wc) {
  u8 s = (u8)(wc - colL) + slL; if (s >= NCOL) s -= NCOL;
  return colbase[s] + (wr - bg_rtop);
}
/* spare tiles (tk_sp0.., tk_spn of them; sp_n used): a rectangle drawn again where the world's tile is on show is
   drawn into spares; once its BAT words are in, tk_back copies each spare to its world tile (out of sight now) and
   points the BAT back at it (the same pixels): the spares are free again */
u16 tk_sp0; u8 tk_spn;
u8 tk_bc0, tk_bc1, tk_br0, tk_br1;
void tk_back(void) {                   /* (rows tk_br0..tk_br1, columns tk_bc0..tk_bc1; tk_br1 = 255: the spares are free) */
  if (tk_br1 == 255) { sp_n = 0; return; }
  if (!sp_n) return;
  for (u8 r = tk_br0; r <= tk_br1; r++) {
    u8 wr = tk_wr0 + r;
    for (u8 c = tk_bc0; c <= tk_bc1; c++) {
      s16 wc = tk_wc0 + c; u16 ba = ((u16)wr << 6) + ((u16)wc & 63);
      vreg(1, ba); vsel(2); u8 lo = VDC_LO, hi = VDC_HI; u16 t = ((u16)hi << 8 | lo) & 0x7FF;
      if (t < tk_sp0 || t >= tk_sp0 + sp_n) continue;
      u16 w = wtile(wr, wc);
      vreg(1, t << 4); vaddr(w << 4);
      for (u8 k = 0; k < 16; k++) { u8 a = VDC_LO, b = VDC_HI; VDC_LO = a; VDC_HI = b; }
      vaddr(ba); vw(0xB000 | w);
    }
  }
}
/* a row of the ticket shown: its BAT words from the staging to the BAT (the world's columns wrap at 64) */
u8 tk_vr, tk_vc0, tk_vc1;
void tk_reveal(void) {                  /* (row tk_vr, columns tk_vc0..tk_vc1; VRAM to VRAM: reads go by MARR, writes by MAWR) */
  u8 r = tk_vr, c = tk_vc0;
  if (tk_stg == 0xFFFF) return;
  vreg(1, tk_stg + (u16)r * TCOLS + c);
  u16 row = (u16)(tk_wr0 + r) << 6;
  while (c <= tk_vc1) {
    u8 bc = (u8)(tk_wc0 + c) & 63; vaddr(row + bc);
    do { u8 lo = VDC_LO, hi = VDC_HI; VDC_LO = lo; VDC_HI = hi; c++; } while (c <= tk_vc1 && ++bc < 64);
  }
}
/* tile columns tk_c0..tk_c1 (at most SL) of row tk_r0 drawn (once it has printed); its things listed again for a new
   row or when tk_new is set (a new request: the tally has moved on; 2: a new ticket) */
u8 tk_new; static u8 it_row = 255;
/* a step of drawing tile columns tk_c0..tk_c1 (at most SL) of row tk_r0 (in place, once it has printed): a thing or a
   tile (the first step of a row lists its things); returns 1 when the columns are done */
u8 tk_fin, tk_defer, tk_lim;
static u8 step(void);
void tk_step(void) { tk_fin = step(); }
static u8 step(void) {
  if (!sl_on) {
    u8 r = tk_r0, c1 = tk_c1;
    if (!tk_hid && r >= tk_pr) return 1;
    if (c1 >= TCOLS) c1 = TCOLS - 1;
    if (tk_new & 2) { for (u8 i = 0; i < 16; i++) { solid_t[i] = 0xFFFF; DTH[i] = 0xFF; } nsol = 0; it_row = 255; hq = 0; dh_n = 0; }
    if (r != it_row || tk_new) {
      if (spent() > tk_lim) { tk_defer = 1; return 0; }   /* (listing a row's things takes long: next frame) */
      tk_new = 0; it_row = r; by0 = (s16)r * 8; by1 = by0 + 8; far(17, items);
      for (u8 k = 0; k < nit; k++) {
        Item *e = &IT[k]; s16 l, h;
        switch (e->k) {
        case K_BOX: l = e->x; h = e->x + (s16)e->a - 1; break;
        case K_TXT: l = e->x; h = e->x + (s16)e->b * 8 - 1; break;
        case K_MASK: l = e->x - 6; h = e->x + 6; break;
        default: l = h = e->x;
        }
        if (h < 0) { IL[k] = 255; IR[k] = 0; } else { IL[k] = l < 0 ? 0 : (u8)(l >> 3); IR[k] = (u8)(h >> 3); }
      }
      return 0;
    }
    sl_c0 = tk_c0; sl_n = c1 - tk_c0 + 1; sl_r = r; sl_k = 0; sl_i = 0; sl_j = 0; sl_on = 1;
    for (u8 i = 0; i < sl_n; i++) SOL[i] = 0x40;
    return 0;
  }
  if (sl_k < nit) { sl_item(); return 0; }
  if (sl_i < sl_n) { sl_tile(); if (!sl_on) return 1; sl_i++; return 0; }
  sl_on = 0; return 1;
}
