/* GHOST TRAIN (PC Engine): the opening's panels (game.js drawStory / openArt: the park, the train, Stella), played
   from tools/story.js (build/story.bin: the card's page 0 from OP_BANK; story.h): each a movie (its BAT, tiles and
   cells unpacked; per frame the BAT words that change, the sprites, the light's spans by row, the wheel's step) with
   the ROM's own text typed into the box (a canvas of its tiles), the light laid into the background by palette (as
   beam.c) and the ferris wheel drawn by wheel.c (bank 64). Page code bank 68; RAM: the game's o0 / om (nothing of the
   game runs meanwhile). claude/pce-ghost-spec.md §6.9. */
#pragma clang section text=".rom_bank68" rodata=".rom_bank68.rodata"
#define TABSEC __attribute__((section(".rom_bank68.rodata")))
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/story.h"
#include "play.h"
#include "wheel.h"
extern u8 o0[], om[], cur_page;
extern u8 pad, pad_new; void pad_poll(void);
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
void far(u8 bank, void (*f)(void));
void st_lzv(const u8 *src, u8 *dst);   /* storya.s */

#define PROF (*(volatile u8 *)0x1800)
#define SATB0 0x7E00
#define SATB1 0x7F00
#define OB(b) (OP_BANK + (b))
static const u8 *at3(u8 b, u16 o) { map3(OB(b)); return (const u8 *)(0x6000 + o); }
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))
static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }
#define FONTX_BANK 25
extern const u8 FONTX[];   /* (entry3.c: in a shared bank, read through MPR3 (0x6000): FONT_AT) */
#define FONT ((const u8 *)FONTX - 0x2000)

typedef struct {
  u16 t, T, full;
  u8 pc, pn; u16 po;       /* the stream: its piece, how many, the place in it (from 0x6000) */
  u8 bb; u16 bo;           /* this frame's BAT changes (bank, offset) */
  u8 lkb; u16 lko;         /* the looks */
  u16 tc;                  /* the canvas's first tile */
  u8 np, wheel;            /* the light's base palettes (0: none); the wheel */
  u16 typed, total;        /* the letters typed; all */
  u8 len[3];               /* the lines' lengths */
  u16 sat; u8 nspr, ns;    /* the sprite table being filled, its entries; the stream's sprites last frame */
  u8 br0, bn, sr0, sn;     /* the light's rows: the stream's, those in the BAT */
  u8 end;                  /* the ending's panels (no START to skip them) */
} Story;
#define Z (*(Story *)o0)
_Static_assert(sizeof(Story) <= 64, "Story over o0's first part");
#define DESC (o0 + 64)          /* the pieces' references (3 each) */
#define PREV (o0 + 128)         /* the last frame's sprites: x (2), y, look (32 of them) */
#define BCUR (o0 + 256)         /* the light's spans (a1, b1, a2, b2) per row, the stream's (21 rows) */
#define BSHO (o0 + 340)         /* those in the BAT */
#define BTMP (o0 + 424)         /* (the last frame's spans, while decoding) */
#define TXT om                  /* the lines' letters: 3 × 40 */
#define DCP (om + 128)          /* (the descriptor, while loading) */

/* ---- loading a panel ---- */
static u16 ref_o(const u8 *p) { return p[1] | ((p[2] & 0x1F) << 8); }
static void pal_load(const u8 *r, u16 at) {
  const u8 *p = at3(r[0], ref_o(r));
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < 256; i++) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}
static const u8 ROWOFF[5] TABSEC = { 0, CVW, 2 * CVW, 3 * CVW, 4 * CVW };
static void canvas_tile(u8 c, u8 r);
static void load(u8 b, u16 o) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  *(volatile u8 *)(0xFFF0 + OP_PAGE) = 0; cur_page = OP_PAGE;
  u8 *d = DCP; { const u8 *s = at3(b, o); for (u8 i = 0; i < 128; i++) d[i] = s[i]; }
  Z.T = R16(d); Z.full = R16(d + 2);
  u8 nch = d[4], *q = d + 5;
  for (u8 i = 0; i < nch; i++, q += 5) st_lzv(at3(q[2], ref_o(q + 2)), (u8 *)R16(q));
  pal_load(q, 0); pal_load(q + 3, 256);
  Z.lkb = q[6]; Z.lko = ref_o(q + 6);
  { const u8 *t = at3(q[9], ref_o(q + 9)); u8 *w = TXT; Z.total = 0;
    for (u8 l = 0; l < 3; l++) { u8 n = *t++; Z.len[l] = n; Z.total += n; for (u8 i = 0; i < n; i++) w[i] = t[i]; t += n; w += 40; } }
  q += 12;
  Z.tc = R16(q); Z.np = q[2];
  WH.mask = R16(q + 3); WH.b0 = R16(q + 5); WH.b1 = R16(q + 7); WH.pal = q[9]; Z.wheel = WH.mask != 0;
  WH_LPH = q[10] ? 0 : 255; WH_LPAT = R16(q + 11); WH_LPAL = q[13];   /* (the ending's lit cars: wheel.c wh_lit) */
  q += 14;
  /* the backdrop's bands */
  u8 nb = *q++;
  for (u8 i = 0; i < nb; i++, q += 3) { u8 y = q[0]; spl_line[i] = y; spl_bx[i] = 0; spl_by[i] = y ? y - 1 : 0; spl_col[i] = R16(q + 1); }
  spl_n = nb; spl_ready = 1;
  /* the stream's pieces */
  Z.pn = *q++; for (u8 i = 0; i < Z.pn * 3; i++) DESC[i] = q[i];
  Z.pc = 0; Z.po = ref_o(DESC);
  /* the canvas: black */
  vaddr(Z.tc << 4);
  for (u8 i = 0; i < CVW * CVH; i++) { for (u8 k = 0; k < 8; k++) vw(0x00FF); for (u8 k = 0; k < 8; k++) vw(0); }
  Z.typed = 0;
  vaddr(SATB0); for (u16 i = 0; i < 512; i++) vw(0);
  Z.sat = SATB0; Z.ns = 0; Z.br0 = Z.bn = Z.sr0 = Z.sn = 0;
  if (Z.wheel) { WH.hx = 160; WH.hy = 100; far(WH_BANK, wh_setup); WH.until = 92; }   /* (the next frame's sprites after it) */
}

/* ---- the text: the canvas's tile (c, r): the letters of its line (178, 192, 206: 14 apart) typed so far, at x 18 + 8 i
   (two dots into a tile: the letter i is in the tiles 2 + i and 3 + i) ---- */
static void canvas_tile(u8 c, u8 r) {
  u8 l = r < CVR0 + 2 ? 0 : r == CVR0 + 2 ? 1 : 2;
  u8 y0 = l == 0 ? 178 : l == 1 ? 192 : 206;
  u16 done = Z.typed; u8 n = 0;
  for (u8 k = 0; k < l; k++) done = done > Z.len[k] ? done - Z.len[k] : 0;
  n = done > Z.len[l] ? Z.len[l] : (u8)done;
  const u8 *s = TXT + (l == 0 ? 0 : l == 1 ? 40 : 80);
  const u8 *g1 = 0, *g0 = 0;
  u8 i1 = c - CVC0, i0 = i1 - 1;
  if (i1 < n) g1 = FONT + ((u16)(u8)(s[i1] - 32) << 3);
  if (c > CVC0 && i0 < n) g0 = FONT + ((u16)(u8)(s[i0] - 32) << 3);
  vaddr((Z.tc + ROWOFF[r - CVR0] + c - CVC0) << 4);
  u8 Y = r << 3, m3 = get3(); map3(FONTX_BANK);
  for (u8 yy = 0; yy < 8; yy++) {
    u8 g = Y + yy - y0, m = 0;
    if (g < 8) { if (g1) m |= g1[g] >> 2; if (g0) m |= g0[g] << 6; }
    if (l == 0) { VDC_LO = ~m; VDC_HI = m; } else { VDC_LO = 0xFF; VDC_HI = m; }
  }
  map3(m3);
  for (u8 k = 0; k < 8; k++) vw(0);
}
/* the letters typed up to n */
static void type_to(u16 n) {
  if (n > Z.total) n = Z.total;
  while (Z.typed < n) {
    u16 k = Z.typed++; u8 l = 0;
    while (k >= Z.len[l]) { k -= Z.len[l]; l++; }
    u8 c = CVC0 + (u8)k, r0 = l == 0 ? CVR0 : l == 1 ? CVR0 + 2 : CVR0 + 3, r1 = l == 1 ? r0 + 1 : r0 + 2;
    for (u8 r = r0; r < r1; r++) { canvas_tile(c, r); canvas_tile(c + 1, r); }
  }
}

/* ---- the stream ---- */
static const u8 *cur(void) { const u8 *q = DESC + Z.pc * 3; map3(OB(q[0])); return (const u8 *)(0x6000 + Z.po); }
static void sprite(s16 x, u8 y, u8 l) {
  map2(OB(Z.lkb)); const u8 *lk = (const u8 *)(0x4000 + Z.lko);
  const u8 *e = lk + R16(lk + l * 2); u8 k = *e++;
  for (u8 j = 0; j < k && Z.nspr < 64; j++, e += 5, Z.nspr++) { vw((u16)(y + e[1] + 64)); vw((u16)(x + e[0] + 32)); vw(e[2] | (e[3] << 8)); vw(0x80 | e[4]); }
}
/* the light's row moves: code (d0 + 1) · 27 + (d1 + 1) · 9 + (d2 + 1) · 3 + d3 + 1 → the four + 1, 2 bits each */
static const u8 D81[81] TABSEC = { 0,1,2,4,5,6,8,9,10,16,17,18,20,21,22,24,25,26,32,33,34,36,37,38,40,41,42,64,65,66,68,69,70,72,73,74,80,81,82,84,85,86,88,89,90,96,97,98,100,101,102,104,105,106,128,129,130,132,133,134,136,137,138,144,145,146,148,149,150,152,153,154,160,161,162,164,165,166,168,169,170 };
/* frame t: its sprites (into the table not shown, if show), the light's spans, the wheel's step; the BAT's changes
   left for bat_apply (after the blank) */
static void decode(u8 show) {
  const u8 *p = cur();
  if (*p == 0xFF) { Z.pc++; Z.po = ref_o(DESC + Z.pc * 3); p = cur(); }
  Z.bb = DESC[Z.pc * 3]; Z.bo = Z.po;
  u8 nb = *p++; p += nb * 4;
  /* the sprites */
  u8 m = *p++; Z.ns = m;
  for (u8 i = 0; i < m; i++) {
    u8 *v = PREV + (i << 2), c = *p++;
    if (c == 0xFF) { v[0] = p[0]; v[1] = p[1]; v[2] = p[2]; v[3] = p[3]; p += 4; }
    else { s16 x = (s16)R16(v) + (s8)((c >> 4) - 8); v[0] = (u8)x; v[1] = (u8)(x >> 8); v[2] += (u8)((c & 15) - 8); }
  }
  /* the light: 0 as it was; 1 the same rows; 2 new rows (r0, n): a byte a row (3⁴ moves) or 0xFF and the 4 */
  if (Z.np) {
    u8 f = *p++;
    if (f) {
      u8 r0 = Z.br0, n = Z.bn;
      if (f == 2) { r0 = *p++; n = *p++; }
      u8 *tmp = BTMP; for (u8 i = 0; i < 84; i++) tmp[i] = BCUR[i];
      for (u8 i = 0; i < n; i++) {
        u8 r = r0 + i, *w = BCUR + (r << 2), c = *p++;
        if (c == 0xFF) { w[0] = p[0]; w[1] = p[1]; w[2] = p[2]; w[3] = p[3]; p += 4; continue; }
        const u8 *o = tmp + (r << 2); u8 d = D81[c];
        w[0] = o[0] + (d >> 6) - 1; w[1] = o[1] + ((d >> 4) & 3) - 1; w[2] = o[2] + ((d >> 2) & 3) - 1; w[3] = o[3] + (d & 3) - 1;
      }
      Z.br0 = r0; Z.bn = n;
    }
  }
  /* the wheel */
  if (Z.wheel) { u8 w = *p++; WH.want = w & 31; if (w & 0x40) WH.hx--; }
  if (WH_LPH != 255 && !((u8)(Z.t + 1) & 31)) { if (++WH_LPH == 3) WH_LPH = 0; }   /* (game.js drawFerris: S.frame >> 5, S.frame = t + 1) */
  Z.po = (u16)(p - (const u8 *)0x6000);
  if (show) {
    if (Z.wheel) far(WH_BANK, wh_pick);   /* (it may make a step now: before the table's address is set) */
    vaddr(Z.sat); Z.nspr = 0;
    for (u8 i = 0; i < Z.ns; i++) { const u8 *v = PREV + (i << 2); sprite((s16)R16(v), v[2], v[3]); }
    if (WH_LPH != 255) { WH_LN = 64 - WH.n - Z.nspr; far(WH_BANK, wh_lit); Z.nspr += WH_LN; }   /* (the lit cars' windows: over the wheel) */
    if (Z.wheel && Z.nspr + WH.n <= 64) { far(WH_BANK, wh_sat); Z.nspr += WH.n; }
    for (; Z.nspr < 64; Z.nspr++) { vw(0); vw(0); vw(0); vw(0); }
  }
}
static void bat_apply(void) {
  const u8 *p = at3(Z.bb, Z.bo); u8 nb = *p++;
  for (u8 i = 0; i < nb; i++, p += 4) { vaddr(R16(p)); vw(R16(p + 2)); }
}
/* the light into the BAT: each cell whose level (0 none, 1 the rim, 2 the core) changed, its palette's copy */
static const u8 ZERO4[4] TABSEC = { 0, 0, 0, 0 };
static u8 lit_lv(const u8 *s, u8 c) { return c >= s[2] && c < s[3] ? 2 : c >= s[0] && c < s[1] ? 1 : 0; }
static void light_apply(void) {
  u8 s1 = Z.sr0 + Z.sn, n1 = Z.br0 + Z.bn, r0 = 255, r1 = 0;
  if (Z.bn) { r0 = Z.br0; r1 = n1; }
  if (Z.sn) { if (Z.sr0 < r0) r0 = Z.sr0; if (s1 > r1) r1 = s1; }
  u8 P = Z.np, P2 = P << 1;
  for (u8 r = r0; r < r1; r++) {
    const u8 *n = r >= Z.br0 && r < n1 ? BCUR + (r << 2) : ZERO4, *o = r >= Z.sr0 && r < s1 ? BSHO + (r << 2) : ZERO4;
    if (n[0] == o[0] && n[1] == o[1] && n[2] == o[2] && n[3] == o[3]) continue;
    u8 ca = 255, cb = 0;
    if (n[1] > n[0]) { ca = n[0]; cb = n[1]; }
    if (o[1] > o[0]) { if (o[0] < ca) ca = o[0]; if (o[1] > cb) cb = o[1]; }
    u16 a = ((u16)r << 6) + ca;
    for (u8 c = ca; c < cb; c++, a++) {
      u8 ln = lit_lv(n, c), lo = lit_lv(o, c); if (ln == lo) continue;
      vreg(1, a); vsel(2); u8 wl = VDC_LO, wh = VDC_HI;
      u8 pl = wh >> 4; if (pl >= P + P2) continue;
      if (pl >= P2) pl -= P2; else if (pl >= P) pl -= P;
      pl += ln == 2 ? P2 : ln ? P : 0;
      vaddr(a); VDC_LO = wl; VDC_HI = (wh & 15) | (pl << 4);
    }
  }
  for (u8 i = 0; i < 84; i++) BSHO[i] = BCUR[i];
  Z.sr0 = Z.br0; Z.sn = Z.bn;
}

/* a panel: 0 its end (or A after the text), 1 START (the opening skipped) */
static u8 panel(u8 b, u16 o) {
  load(b, o);
  Z.t = 0; decode(1); vreg(0x13, Z.sat); Z.sat ^= SATB0 ^ SATB1;
  bat_apply(); if (Z.np) light_apply();
  vdc_cr = 0x00CC; vreg(5, vdc_cr);   /* (the blank's interrupt: on with the screen) */
  fwait();
  for (;;) {
    pad_poll();
    if ((pad_new & P_RUN) && Z.t > 10 && !Z.end) return 1;
    if (pad_new & P_I) {
      if (Z.t > Z.full) return 0;
      if (Z.t < Z.full) {   /* the text whole at once, and the art at its frame */
        while (++Z.t < Z.full) { decode(0); bat_apply(); }
        type_to(Z.total); Z.t--;
      }
    }
    if (++Z.t >= Z.T) return 0;
    PROF = 1;
    decode(1);
    vreg(0x13, Z.sat); Z.sat ^= SATB0 ^ SATB1;
    PROF = 2;
    fwait(); tmr_vbl();
    PROF = 3;
    bat_apply();
    if (Z.np) light_apply();
    type_to(Z.t >> 1);
    if (Z.wheel) { WH_FLIP = 0; far(WH_BANK, wh_work); }   /* (a blank since the pick) */
  }
}

/* the opening: the three panels (START skips the rest); then the game's first stage */
static void leave(void) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0050);                              /* BAT 64 × 64 */
  spl_n = 0;
}
void story_run(void) {
  music(MUS_STORY); Z.end = 0;
  if (panel(OP0_B, OP0_O)) goto out;
  if (panel(OP1_B, OP1_O)) goto out;
  panel(OP2_B, OP2_O);
out:
  leave();
}
/* the ending (game.js ENDING, after the last stage: the lights come back on, the party; A on once the text is out) */
void ending_run(void) {
  music(MUS_ENDING); Z.end = 1;
  panel(OP3_B, OP3_O); panel(OP4_B, OP4_O);
  leave();
}
