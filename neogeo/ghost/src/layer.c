/* GHOST TRAIN (NEOGEO) — the stage's layers (tools/ngbg.js): the sky with the far strip (0.15), the moon (still), the
   near strip (0.35) and the course's rails (1.0). Each is a row of 21 hardware sprites of its own at the back (sprites
   1..84, behind every actor: spr.h SPR_DYN0), outside the actors' list. The column at world column k always sits in
   sprite slot k mod 21, so as a layer scrolls only the column that comes round on the right gets new tiles.
   The frame (layers_draw) only works out where each layer is and which slots changed; the V-blank (layers_upload)
   writes the x and y of the 84 sprites and the tiles of the changed slots. (No division a column: the 68000 does a
   32-bit one in software, some 600 cycles; nor a call a column: some 500.)
   A layer may move (tools/ngamb.js: the rides, lights and pendulums of the backdrops): on its clock (LAnim) a column's
   band of rows (LBand) shows another picture each phase. A slot whose column has a band gets the band's tiles of the
   phase after the column's own (which are those of phase 0), and again whenever the phase turns. */
#include "md.h"
#include "ng.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"

#define NL 5   /* the far strip (with the sky), the moon, the near strip, the rails, the set pieces (in P[] order: rails last) */
#define NS 21
typedef struct {
  const LCol *cols; u16 nc; u8 wrap, spr0;
  s32 c0; u8 m, ok;            /* the column at the left, the slot it is in; ok: the slots hold c0's columns */
  s16 sub, y0;                 /* the left column's x is -sub; y0 = the screen y of row 0 */
  const LCol *slot[NS];        /* what each slot shows (NULL: nothing) */
  u16 cs[NS];                  /* its SCB3 word less the layer's y: n - (r0 << 11) (0: size 0, hidden) */
  u8 dirty[NS];                /* its tiles still to go up */
  u8 bd[NS];                   /* its band's tiles (this phase) still to go up */
  const LBand *band[NS];       /* its column's band (NULL: none) */
  const LAnim *A; u8 ph;       /* the clock (NULL: still), the phase on the screen */
  u8 any;
} Lay;
static Lay LY[NL];
static u8 PO[NL] = { 0, 1, 2, 4, 3 };   /* each layer's place in what the V-blank writes (P[]: sprites from 1 in that order, the rails last) */
static u8 cur_th = 0xFF, cur_ci = 0xFF;
static volatile u8 ly_ready;

static u16 posmod(s32 v, u16 m) { if (v >= 0) return umod32_16((u32)v, m); { u16 r = umod32_16((u32)-v, m); return r ? m - r : 0; } }

static void lay_set(Lay *L, const LCol *cols, u16 nc, u8 wrap, const LAnim *A) {
  u8 s;
  L->cols = cols; L->nc = nc; L->wrap = wrap; L->ok = 0; L->A = A; L->ph = 0;
#ifdef NOANIM
  L->A = 0;
#endif
  for (s = 0; s < NS; s++) { L->slot[s] = 0; L->cs[s] = 0; L->dirty[s] = 1; L->bd[s] = 0; L->band[s] = 0; }
  L->any = 1;
}
/* the layer's left edge at ox px of its strip, its row 0 at screen y0 */
static void lay_at(Lay *L, s32 ox, s16 y0) {
  s32 c0 = ox >> 4;
  L->sub = (s16)(ox & 15); L->y0 = y0;
  if (L->ok && c0 == L->c0) return;
  {
    u8 m = (u8)posmod(c0, NS), s, d; u16 kk = 0;
    L->c0 = c0; L->m = m; L->ok = 1;
    if (L->wrap) kk = posmod(c0, L->nc);
    /* slot s shows column c0 + d, d = (s - m) mod 21: go round from slot m (d = 0) */
    for (d = 0, s = m; d < NS; d++) {
      const LCol *C; u16 k;
      if (L->wrap) { k = kk; C = &L->cols[kk]; if (++kk == L->nc) kk = 0; if (!C->n) C = 0; }
      else { s32 kl = c0 + d; k = (u16)kl; C = (kl < 0 || kl >= L->nc) ? 0 : &L->cols[k]; if (C && !C->n) C = 0; }
      if (C != L->slot[s]) {
        L->slot[s] = C; L->cs[s] = C ? (u16)(C->n - (C->r0 << 11)) : 0; L->dirty[s] = 1; L->any = 1;
        if (C && L->A && L->A->ix[k] != 255) { L->band[s] = &L->A->b[L->A->ix[k]]; L->bd[s] = L->ph != 0; } else { L->band[s] = 0; L->bd[s] = 0; }
      }
      if (++s == NS) s = 0;
    }
  }
}
/* the layer's clock at game frame f */
static void lay_phase(Lay *L, u32 f) {
  const LAnim *A = L->A; u8 ph, s;
  if (!A) return;
  ph = (u8)udiv16(umod32_16(f, (u16)(A->nph * A->step)), A->step);
  if (ph == L->ph) return;
  L->ph = ph;
  for (s = 0; s < NS; s++) if (L->band[s]) { L->bd[s] = 1; L->any = 1; }
}
void layers_init(void) {
  u8 i;
  for (i = 0; i < NL; i++) LY[i].spr0 = (u8)(PO[i] < 4 ? SPR_BG0 + PO[i] * NS : SPR_RAIL0);
  cur_th = cur_ci = 0xFF; ly_ready = 0;
  /* their SCB2 (full size) once */
  REG_VRAMMOD = 1; REG_VRAMADDR = 0x8000 + SPR_BG0;
  for (i = 0; i < NL * NS + SPR_NAMB; i++) REG_VRAMRW = 0x0FFF;
}
/* what the V-blank writes (layers_upload, spra.s lay_put): for each layer its slots' cs, the SCB3 word of its row 0
   ((496 - y) << 7: the words wrap as the 9 bits do), the SCB4 word of slot 0 and how many columns from the left slot
   0 is; then the tiles of the slots that changed */
typedef struct { const u16 *cs; u16 y7, xw, d, pad; } LyP;
typedef struct { const u16 *e; u16 a; u16 n; } LyQ;
#define QN 48
static LyP P[NL];
static LyQ q[QN]; static u16 qn;
static void lay_words(Lay *L, LyP *p) {
  u8 s, d;
  if (L->any) {
    for (s = 0; s < NS; s++) {
      if (L->dirty[s]) {
        const LCol *C = L->slot[s];
        if (qn >= QN) break;   /* (a full queue: the rest next frame) */
        if (C) { LyQ *o = &q[qn++]; o->e = C->e; o->a = (u16)((L->spr0 + s) << 6); o->n = C->n - 1; }
        L->dirty[s] = 0;
      }
      if (L->bd[s]) {
        const LBand *b = L->band[s];
        if (qn >= QN) break;
        { LyQ *o = &q[qn++]; o->e = b->e + mulu16(L->ph, (u16)(b->bn << 1)); o->a = (u16)(((L->spr0 + s) << 6) + (b->b0 << 1)); o->n = b->bn - 1; }
        L->bd[s] = 0;
      }
    }
    L->any = s < NS;
  }
  d = L->m ? (u8)(NS - L->m) : 0;
  p->cs = L->cs; p->y7 = (u16)(496 - L->y0 - spr_dy) << 7; p->d = d;
  p->xw = (u16)((s16)(d << 4) - L->sub + spr_dx) << 7;
}
void layers_draw(u8 th, u8 course, s32 cx, s32 bx, s32 cy, u32 f) {   /* bx: the scenery's camera (game.js bgX) */
  s16 x = (s16)bx, y = (s16)cy;   /* (a course is at most ~13000 px: a word) */
  s16 y35 = sdiv16(muls16(y, 35) + 50, 100), y15 = sdiv16(muls16(y, 15) + 50, 100), y5 = sdiv16(muls16(y, 5) + 50, 100);
  u8 i;
  while (ly_ready) { }
  if (th != cur_th) {
    const ThemeArt *T = &TH_ART[th]; cur_th = th;
    const PieceArt *pc = T->pc;
    /* the set pieces behind the near strip, or in front of it ('mid'): the two swap their sprites */
    PO[2] = pc && !pc->mid ? 3 : 2; PO[4] = pc && !pc->mid ? 2 : 3;
    PO[0] = T->skyb ? 1 : 0; PO[1] = T->skyb ? 0 : 1;   /* (the still sky with its moon behind the farsky: tools/ngbg.js skyb) */
    for (i = 0; i < NL; i++) if (i != 3) LY[i].spr0 = (u8)(SPR_BG0 + PO[i] * NS);
    lay_set(&LY[0], T->farsky, 40, 1, T->fa); lay_set(&LY[1], T->moon, 20, 0, T->oa); lay_set(&LY[2], T->mid, 40, 1, T->ma);
    if (pc) lay_set(&LY[4], pc->c, pc->nc, 0, pc->a); else lay_set(&LY[4], 0, 0, 0, 0);
  }
  if (course != cur_ci) { const RailArt *R = &RAIL_ART[course]; cur_ci = course; lay_set(&LY[3], R->c, R->nc, 0, 0); }
  for (i = 0; i < 3; i++) lay_phase(&LY[i], f);
  lay_phase(&LY[4], f);
  lay_at(&LY[0], sdiv16(muls16(x, 15), 100), (s16)(VY0 - 14 - y15));
  lay_at(&LY[1], 0, (s16)(VY0 - y5 + TH_ART[th].so));
  lay_at(&LY[2], sdiv16(muls16(x, 35), 100), (s16)(VY0 - 12 - y35));
  lay_at(&LY[3], cx - RAIL_ART[course].x0, (s16)(VY0 - y));
  { const PieceArt *pc = TH_ART[th].pc;   /* scenery.js place(): at pp/100 of the scroll; stopped at omax */
    if (pc) { s16 ox = sdiv16(muls16(x, pc->pp) + 50, 100) + pc->ox; if (ox > pc->omax) ox = pc->omax; lay_at(&LY[4], ox, (s16)(VY0 + pc->oy - sdiv16(muls16(y, pc->pp) + 50, 100))); }
    else lay_at(&LY[4], 0, 0); }
  qn = 0;
#ifdef NOLAY
  LY[NOLAY - 1].any = 0; { u8 s; for (s = 0; s < NS; s++) LY[NOLAY - 1].cs[s] = 0; }
#endif
  for (i = 0; i < NL; i++) lay_words(&LY[i], &P[PO[i]]);
  ly_ready = 1;
}
/* no layers (a screen without the stage): every slot empty */
void layers_off(void) {
  u8 i, s;
  while (ly_ready) { }
  for (i = 0; i < NL; i++) { Lay *L = &LY[i]; L->ok = 0; for (s = 0; s < NS; s++) { L->slot[s] = 0; L->cs[s] = 0; L->dirty[s] = 0; L->bd[s] = 0; L->band[s] = 0; } L->any = 0; P[PO[i]].cs = L->cs; }
  qn = 0; cur_th = cur_ci = 0xFF; ly_ready = 1;
}

/* the V-blank's half */
extern void lay_put(const LyP *p, const LyQ *q, u16 qn);
void layers_upload(void) {
  if (!ly_ready) return;
  lay_put(P, q, qn);
  ly_ready = 0;
}
