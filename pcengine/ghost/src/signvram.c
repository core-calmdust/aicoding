/* GHOST TRAIN (PC Engine): STAGE CLEAR's VRAM for the sign's cells and the ticket's shared tiles (clear.c sign_alloc,
   called through far()). Overlay bank 11. */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank11" rodata=".rom_bank11.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u16 tk_pcell[5];
/* ---- the sign's VRAM (clear.c) ---- */
#include "../build/sign.h"
extern volatile u16 camx, camy;
u16 spr_reserve(u8 n);
#define NS SG_STAGECLEAR_N
u16 sg_pair[NS], sg_one[NS];
u16 tk_pcell[5];                         /* (the ticket's paper tiles: ticket.c) */
extern u8 o0[];
#define fcl ((u16 *)(o0 + 384))           /* (free cells: o0 is free with the world still; ticket.c keeps the rest as its pool) */
static u8 nf;
extern u8 sc_nt;
static void add_run(u16 a, u16 b) { for (u16 c = (a + 3) >> 2; (c << 2) + 4 <= b && nf < 64; c++) fcl[nf++] = c; }
/* VRAM for the sign's cells: what the still world leaves free, then the sprite cache's */
void sign_alloc(void) {
  nf = 0;
  u8 per = bg_rows - bg_rtop, br0 = (u8)(camy >> 3), br1 = (u8)((camy + PH - 1) >> 3);
  if (br0) br0--; br1++;                                 /* (a row of margin: the screen shows last frame's camera) */
  u8 vr0 = br0 < bg_rtop ? bg_rtop : br0, vr1 = br1;
  s16 c0 = (s16)(camx >> 3), c1 = (s16)((camx + 319) >> 3);
  u16 cur = SLOT0;
  for (u8 s = 0; s < NCOL; s++) {
    s16 wc = colL + (s16)(s >= slL ? s - slL : s + NCOL - slL);
    if (wc < c0 || wc > c1) continue;
    u16 a = colbase[s] + (vr0 - bg_rtop), b = colbase[s] + (vr1 - bg_rtop) + 1;
    if (a > cur) add_run(cur, a);
    cur = b;
  }
  add_run(cur, SLOT0 + (u16)NCOL * per);
  for (u8 r = 0; r < bg_rows && nf < 64; r++) if (r < br0 || r > br1) fcl[nf++] = r;   /* (BAT rows out of sight: a cell each; the blank rows above the
                                                                                   world's top are on screen too) */
  /* (sorted: a 16x32 sprite's cells are c and c+2 (c's bit 1 clear), so the pairs come two from four cells in a row) */
  for (u8 i = 1; i < nf; i++) { u16 v = fcl[i]; u8 j = i; while (j && fcl[j - 1] > v) { fcl[j] = fcl[j - 1]; j--; } fcl[j] = v; }
  u8 np = 0, no = 0;
  for (u8 i = 0; i + 3 < nf && np < NS; i++)
    if (!(fcl[i] & 3) && fcl[i + 3] == fcl[i] + 3) {
      sg_pair[np++] = fcl[i]; fcl[i] = fcl[i + 2] = 0xFFFF;
      if (np < NS) { sg_pair[np++] = fcl[i + 1]; fcl[i + 1] = fcl[i + 3] = 0xFFFF; }   /* (else c+1, c+3 stay free) */
      i += 3;
    }
  u8 npc = 0;
  for (u8 i = 0; i < nf; i++) if (fcl[i] != 0xFFFF) {
    if (no < NS) sg_one[no++] = fcl[i]; else if (npc < 5) tk_pcell[npc++] = fcl[i]; else continue;
    fcl[i] = 0xFFFF;
  }
  u8 need = (u8)((NS - np) * 2 + (NS - no) + (5 - npc));
  if (need) {
    u16 c = (spr_reserve(need + 4) + 3) & ~3u;
    while (np < NS) { sg_pair[np++] = c; if (np < NS) sg_pair[np++] = c + 1; c += 4; }
    while (no < NS) sg_one[no++] = c++;
    while (npc < 5) tk_pcell[npc++] = c++;
  }
  /* the ticket's pool (ticket.c): the cells left in fcl, then a run the sprite cache gives up, its first cells the
     staging of the ticket's BAT words */
  u8 k = 0; for (u8 i = 0; i < nf; i++) if (fcl[i] != 0xFFFF) fcl[k++] = fcl[i];
  tk_npool = k; tk_ipool = 0;
  u8 sn = (u8)(((u16)tk_rows * TCOLS + 63) >> 6), keep = 36;
  u8 rn = sc_nt > keep + sn ? sc_nt - keep : 0; if (rn > 100) rn = 100;
  if (rn) { tk_ra = spr_reserve(rn); tk_rn = rn - sn; tk_stg = tk_ra << 6; tk_ra += sn; }
  else { tk_rn = 0; tk_stg = 0xFFFF; }
  /* (8 cells of it as spares: the tally's rows drawn again in place come to the screen whole) */
  if (tk_rn > 16) { tk_rn -= 8; tk_sp0 = (tk_ra + tk_rn) << 2; tk_spn = 32; } else tk_spn = 0;
  /* (a cell of colour 1 all over: the masks of tk_clip) */
  if (tk_rn > 8) { tk_mcell = tk_ra + --tk_rn; vaddr(tk_mcell << 6); for (u8 i = 0; i < 64; i++) vw(i < 16 ? 0xFFFF : 0); }
  else tk_mcell = 0xFFFF;
}

/* ---- the world's sprites under the ticket (view.c: the ticket is BG, they would show over it) ----
   view_draw keeps TK_NM table entries after the ticket's own sprites (tk_m0); the world's come after. Those wholly on
   the printed ticket go; one across its edge is kept, and masks go in the kept entries: 16 × 16 cells of the
   solid tk_mcell behind the BG, inside the ticket and over the part of it on the ticket. A mask wins over the sprite
   behind it (the first sprite drawn at a pixel decides) and, being behind the BG, shows the ticket there. */
u16 tk_mcell; u8 tk_m0 = 0xFF;   /* (tk_cr: the ticket's right, its width and shadow: clear.c; the stage card's, card5.c; cells.s) */
extern u16 sat_base; extern u8 sat_n;
static u8 nm; static s16 mx[TK_NM], my[TK_NM];
static s16 clampv(s16 v, s16 lo, s16 hi) { return v < lo ? lo : v > hi ? hi : v; }
void tk_clip(void) {
  u8 m = tk_m0; if (m == 0xFF) return;
  tk_m0 = 0xFF; nm = 0;
  s16 L = tk_x, R = tk_x + tk_cr, T = tk_y, B = tk_y + (s16)tk_pr * 8;
  if (B > tk_y + (s16)tk_th + 2) B = tk_y + (s16)tk_th + 2;
  for (u8 i = m + TK_NM; i < sat_n; i++) {
    u16 e = sat_base + (u16)i * 4;
    vreg(1, e); vsel(2);
    u8 a = VDC_LO, b = VDC_HI; s16 y = (s16)((u16)b << 8 | a);
    a = VDC_LO; b = VDC_HI; s16 x = (s16)((u16)b << 8 | a);
    a = VDC_LO; b = VDC_HI; a = VDC_LO; b = VDC_HI;   /* (the cell; the attributes) */
    if (!y) continue;
    s16 w = b & 1 ? 32 : 16, h = (b & 0x30) == 0x30 ? 64 : b & 0x10 ? 32 : 16;
    x -= 32; y -= 64;
    if (x >= R || x + w <= L || y >= B || y + h <= T) continue;
    if (x >= L && x + w <= R && y >= T && y + h <= B) { vaddr(e); vw(0); continue; }
    if (B - T < 16 || tk_mcell == 0xFFFF) continue;
    s16 ix0 = x > L ? x : L, ix1 = x + w < R ? x + w : R, iy0 = y > T ? y : T, iy1 = y + h < B ? y + h : B;
    for (s16 yy = iy0; ; yy += 16) {
      s16 cy = clampv(yy, T, B - 16);
      for (s16 xx = ix0; ; xx += 16) {
        s16 cx = clampv(xx, L, R - 16);
        if (nm < TK_NM) { mx[nm] = cx; my[nm] = cy; nm++; }
        if (xx + 16 >= ix1) break;
      }
      if (yy + 16 >= iy1) break;
    }
  }
  vaddr(sat_base + (u16)m * 4);
  for (u8 k = 0; k < TK_NM; k++) {
    if (k < nm) { vw((u16)(my[k] + 64)); vw((u16)(mx[k] + 32)); vw(tk_mcell << 1); vw(0); }
    else { vw(0); vw(0); vw(0); vw(0); }
  }
}

#pragma clang attribute pop
