/* GHOST TRAIN (NEOGEO) — drawing the play (game.js drawWorld, drawCart, drawGhost, drawShot, drawBeam): every
   picture is a frame the art tools cut from the browser version's own drawing (tools/ngact.js). Sprites drawn first
   are in front, so this goes from the front back: the pops, the beam, the sparks, the cart, the shots, the ghosts,
   the boss, the items, the flags and lamps; the stage's layers come last (layer.c). */
#include "gt.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"
#include "dkdata.h"

#define SX(x) ((s16)FINT((x) - S.camx))
#define SY(y) ((s16)(FINT((y) - S.camy) + VY0))
static const u16 GHF[N_GK] = { F_G_SHEET, F_G_POP, F_G_IMP, F_G_PEEK, F_G_BAL, F_G_SPLASH, F_G_COMET, F_G_FRAME, F_G_SPIDER, F_G_SHEET };
static const u16 GHL[N_GK] = { F_G_SHEET_LIT, F_G_POP_LIT, F_G_IMP_LIT, F_G_PEEK_LIT, F_G_BAL_LIT, F_G_SPLASH_LIT, F_G_COMET_LIT, F_G_FRAME_LIT, F_G_SPIDER_LIT, F_G_SHEET_LIT };
static const u8 GHW[N_GK] = { 8, 4, 6, 8, 6, 6, 5, 8, 6, 4 };   /* (drawGhost's w) */

static u8 txpal(u8 c) { u8 i; for (i = 0; TXC[i]; i++) if (TXC[i] == c) return TXPAL0 + i; return TXPAL0; }
u16 dotf(u8 c) {   /* a one-pixel frame in colour c (a table: the search cost ~400 cycles a dot) */
  static u8 lut[128], ready; u8 i;
  if (!ready) { for (i = 0; DOTC[i]; i++) lut[(u8)DOTC[i] & 127] = i; ready = 1; }
  return F_DOT + lut[c & 127];
}
/* a number centred on x (sprite text, two digits a tile) */
void num_pop(u32 n, s16 x, s16 y, u8 pal) {
  char b[10]; s8 k = 0, i; s16 w, x0;
  do { b[k++] = '0' + (u8)umod32_16(n, 10); n = udiv32_16(n, 10); } while (n && k < 9);
  w = k * 8 - 1; x0 = x - ((w + 1) >> 1);
  for (i = k - 1; i >= 0; i -= 2, x0 += 16) {
    if (i >= 1) spr_frame_pal(F_DPAIR + (b[i] - '0') * 10 + (b[i - 1] - '0'), x0, y, 0, pal);
    else spr_frame_pal(F_DSING + (b[i] - '0'), x0, y, 0, pal);
  }
}
static s8 sin_step(u16 a, u8 n) {   /* round(sin a · n) */
  return (s8)FRND(FMULI(fsinx(a), n));
}

static void draw_pops(void) {
  u8 i;
  for (i = 0; i < S.npop; i++) {
    Pop *p = &S.pops[i]; s16 x = SX(p->x), y = SY(p->y) - 8; u8 pal = txpal(p->c);
    if (x < -60 || x > 380) continue;
    if (p->msg == POP_NUM) num_pop(p->n, x, y, pal); else spr_frame_pal(F_POPW + p->msg - 1, x, y, 0, pal);
  }
  if (S.tchainT > 0 && S.tchain >= 3) spr_frame_pal(F_CHAINX + S.tchain - 1, SX(S.C.x), SY(S.C.y) - 44, 0, txpal('m'));
}
static void draw_beam(void) {
  fx ox, oy; s16 q, b;
  if (!S.lit || S.mode != M_PLAY || (S.bat < FXI(15) && S.frame % 7 < 2)) return;
  lamp(&ox, &oy);
  q = sdiv16((s32)S.aim - AIM_U + 209, 417); if (q < 0) q = 0; if (q > 26) q = 26;   /* (0.04 rad steps) */
  b = sdiv16(FINT(S.bat), 10); if (b < 0) b = 0; if (b > 9) b = 9;
  spr_frame(F_BEAM + b * 27 + q, SX(ox), SY(oy), 0);
}
/* the sparks and the confetti: one-tile sprites straight into the list (spr_frame's call costs ~1000 cycles a dot; 40 dots
   of confetti were ~55 lines a frame). Their frames: one tile each, the entries looked up once */
typedef struct { const u16 *e; s16 dx, dy; } DotCol;
static DotCol dot_cols[3][24];
static void dot_init(void) {
  u8 k, i;
  for (k = 0; k < 3; k++) for (i = 0; DOTC[i]; i++) {
    const NgFrame *F = &NG_FRAME[(k == 0 ? F_DOT : k == 1 ? F_CONF : F_CONFV) + i]; const NgCol *c = &NG_COL[F->c0];
    dot_cols[k][i].e = c->e; dot_cols[k][i].dx = F->ox + c->dx; dot_cols[k][i].dy = F->oy + c->dy;
  }
}
static void draw_fx(void) {
  static u8 ready;
  SprCol *o = spr_cols + spr_ncol, *const oe = spr_cols + MAX_COLS;
  const Fx *f = S.fxs, *const fe = S.fxs + S.nfx; u8 white = dotf('7') - F_DOT;
  if (!ready) { dot_init(); ready = 1; }
  for (; f < fe && o < oe; f++) {
    s16 x = SX(f->x), y = SY(f->y); const DotCol *d;
    if (x < -2 || x > 322 || y < 0 || y > 224) continue;
    if (f->k) d = &dot_cols[(f->t >> 2) & 1 ? 1 : 2][dotf(f->c) - F_DOT];
    else d = &dot_cols[0][f->t > 8 ? dotf(f->c) - F_DOT : white];
    x += d->dx + spr_dx; y += d->dy + spr_dy;
    if (y >= 224) continue;
    o->e = d->e; o->t0 = 0; o->x = x; o->y = y; o->n = 1; o->fl = 0; o->pal = 0; o++;
  }
  spr_ncol = (u16)(o - spr_cols);
}
/* the cart and Stella (drawCart) */
/* sparks off the wheels when she races or brakes hard (game.js drawCart, PR 6634): a few hot dots kicked back along the
   rail from each wheel, born every few frames (hsh), and a soft glow at each wheel */
static u32 hsh(s32 a, s32 b) { u32 h = (u32)a * 374761393UL + (u32)b * 668265263UL; h = (h ^ (h >> 13)) * 1274126177UL; return h ^ (h >> 16); }
static void wheel_sparks(s16 x, s16 y) {
  static const s8 WX[2] = { -12, 8 }; static u16 cb[2][5]; static u8 chh[2][5], cv; u8 w, i;
  SprCol *o = spr_cols + spr_ncol, *const oe = spr_cols + MAX_COLS;
  static const u16 SQ23[10] = { 0, 23, 92, 207, 368, 575, 828, 1127, 1472, 1863 };   /* age² × 23 */
  u16 a0 = umod32_16(S.frame, 10);   /* (once a frame: spark i is 2i frames on, mod 10) */
  for (w = 0; w < 2; w++) for (i = 0; i < 5; i++) {
    u16 age = a0 + i * 2; u16 born, h8; s16 sx, sy; u8 c, k; const DotCol *d;
    if (age >= 10) age -= 10;
    born = S.frame - age;
    if (cb[w][i] != born || !cv) { cb[w][i] = born; chh[w][i] = (u8)(hsh((s32)born + i * 31, WX[w] + 50) >> 24); }   /* (a spark's hash holds for its 10 frames) */
    h8 = chh[w][i];
    if (h8 > 204) continue;   /* (h > 0.8) */
    sx = x + WX[w] - 1 - (s16)((mulu16(age, 307 + (u16)(mulu16(h8, 461) >> 8)) + 128) >> 8);
    sy = y - 1 + (s16)((-(s32)mulu16(age, 102 + (u16)(mulu16(h8, 230) >> 8)) + (s32)SQ23[age] + 128) >> 8);
    c = age < 2 ? '7' : age < 5 ? 'l' : age < 8 ? 'm' : 'n'; d = &dot_cols[0][dotf(c) - F_DOT];
    for (k = 0; k < (age < 3 ? 2 : 1) && o < oe; k++) {
      s16 px = sx + k + d->dx + spr_dx, py = sy + d->dy + spr_dy;
      if (px < -16 || px >= 320 || py < -16 || py >= 224) continue;
      o->e = d->e; o->t0 = 0; o->x = px; o->y = py; o->n = 1; o->fl = 0; o->pal = 0; o++;
    }
  }
  spr_ncol = (u16)(o - spr_cols); cv = 1;
  spr_frame(F_SGLOW, x - 12, y, 0); spr_frame(F_SGLOW, x + 8, y, 0);
}
static void draw_cart(void) {
  Cart *C = &S.C; s16 x = SX(C->x), y = SY(C->y), k; u8 air = C->rail < 0, blink, cheer;
  s16 ang;   /* binary */
  if (S.mode == M_DYING && S.why == WHY_FALL && y - VY0 > PH + 30) return;
  if (S.mode == M_CONTINUE || S.mode == M_GAMEOVER) return;
  if (C->inv > 0 && S.mode == M_PLAY && ((C->inv >> 2) & 1)) return;
  if (S.mode == M_DYING && S.why != WHY_FALL) {
    k = (s16)umod32_16((u32)((u16)C->rot + 469) / 938, 70);   /* (0.09 rad steps of a full turn) */
    spr_frame(F_CTO + k, x, y - 7, 0); spr_frame(F_STO + k, x, y - 7, 0);
    return;
  }
  if (!air) { RailAt a = rail_at(&L->rails[C->rail], C->x); ang = (s16)atan2b(a.s, FXI(1)); }
  else { s16 t = (s16)atan2b(C->vy, C->vx); t = sdiv16(muls16(t, 6), 10); if (t > ANG(0.5)) t = ANG(0.5); if (t < -ANG(0.5)) t = -ANG(0.5); ang = t; }
  k = sdiv16((s32)ang + (ang >= 0 ? 469 : -469), 938); if (k < -12) k = -12; if (k > 12) k = 12;   /* round(ang / 0.09) */
  ang = k * 938;
  blink = blink_at(S.frame); cheer = S.mode == M_CLEAR && !S.tut && S.t > 16;
  /* front to back: the sparks, the headlamp's glow, the cart, the arm, Stella */
  if (!air && S.mode == M_PLAY && (C->vx > FX(2.25) || (JOY_L && C->vx > FX(1.3)))   /* (Ph.K.FAST - 0.15, K.SLOW + 0.3: the unscaled ones) */) wheel_sparks(x, y);
  if (!air && S.mode == M_PLAY) { s8 s = sin_step((u16)(S.frame * 3130U), 1); spr_frame(F_HEAD + 1 + s, x + 14, y - 9, 0); }
  spr_frame(((S.frame >> 2) & 1) && !air ? F_CART1 + k + 12 : F_CART0 + k + 12, x, y - 7, 0);
  if (S.mode != M_DYING && !cheer) {
    s16 c = fcos((u16)ang), s = fsin((u16)ang), q;
    s16 sx = x + (s16)((2 * c + 8 * s + 8192) >> 14), sy = y - 7 + (s16)((2 * s - 8 * c + 8192) >> 14);
    q = sdiv16((s32)S.aim - AIM_U + 209, 417); if (q < 0) q = 0; if (q > 26) q = 26;
    spr_frame((S.lit ? F_ARM1 : F_ARM0) + q, sx, sy, 0);
  }
  if (cheer) spr_frame(((S.t >> 4) & 1 ? F_ST_LUMI_CHEER : F_ST_LUMI_FULL) + k + 12, x, y - 7, 0);
  else {
    u16 f = S.mode == M_DYING ? F_ST_LUMI_OUCH : air ? (blink ? F_ST_LUMI_JUMP_BLINK : F_ST_LUMI_JUMP) : blink ? F_ST_LUMI_BLINK : F_ST_LUMI;
    spr_frame(f + k + 12, x, y - 7 + (((S.frame >> 3) & 1) && !air && C->vx > FXI(2) ? 1 : 0), 0);
  }
}
u8 blink_at(u16 f) { u16 k = umod32_16(f, 420); return (k >= 70 && k < 78) || (k >= 200 && k < 208) || (k >= 214 && k < 222) || (k >= 330 && k < 338); }

static void draw_ghost(Ghost *g) {
  s16 x = SX(g->x), y = SY(g->y), w = GHW[g->k], iy = g->k == GK_IMP ? -6 : 0; u8 f = (g->t >> 3) & 1;
  if (x < -24 || x > 344) return;
  if (g->st == GS_CAUGHT) { spr_frame(GHL[g->k] + 6 + (g->ct > 14 ? 14 : g->ct), x, y, 0); return; }
  if (g->k == GK_PEEK && !g->lit) {
    if ((g->t % 24) >= 4) { if ((g->t >> 2) & 1) spr_frame(F_PEEK_EYES, x, y, 0); return; }
    spr_frame(F_PEEK_SH, x, y, 0); return;
  }
  if (g->k == GK_SPLASH && g->st == GS_WAIT) {
    s16 wy = y - 34, k = g->t;
    if (k > 10 && ((k >> 2) & 1)) spr_frame_pal(F_EXCL, x - 3, wy - 16, 0, txpal('x'));
    if (k % 9 < 3) spr_frame(dotf('x'), x + (k * 7) % 9 - 4, wy - k % 9, 0);
    if ((k >> 2) & 1) spr_frame(F_SPL_EYES, x, wy, 0);
    spr_frame(F_SPL_R + umod32_16((u32)k, 45), x, wy, 0);
    return;
  }
  if (g->cap > 0) {   /* the capture ring */
    fx full = FMULI(cap_mul(), GH[g->k].cap); s16 n = (s16)((FMULI(g->cap, 24) + full - 1) / full); u16 rf = w == 4 ? F_RING4 : w == 5 ? F_RING5 : w == 6 ? F_RING6 : F_RING8;
    if (n > 24) n = 24; if (n >= 1) spr_frame(rf + n - 1, x, y + iy, 0);
  }
  if (g->k == GK_FRAME) {
    s16 px = SX(g->fx_), py = SY(g->fy);
    if (g->st == GS_FRAME && !g->lit) {
      if (g->t > 34 && ((g->t >> 2) & 1)) spr_frame_pal(F_EXCL, px - 3, py - 26, 0, txpal('p'));
      if (((g->t >> 3) & 1) || g->t > 34) spr_frame(F_SITTER_EYES, px, py, 0);
      spr_frame(F_SITTER, px, py, 0); return;
    }
  }
  /* the ghost, then what is behind it */
  spr_frame(g->lit ? GHL[g->k] : (f && GHL[g->k] - GHF[g->k] == 2) ? GHF[g->k] + 1 : GHF[g->k], x + (g->lit ? ((S.frame & 2) ? 1 : -1) : 0), y, 0);
  if (g->k == GK_BAL) { s8 s = sin_step((u16)(g->t * 695U), 2); spr_frame((g->lit ? F_BLN1 : F_BLN0) + s + 2, x, y, 0); }
  if (g->k == GK_COMET) { s16 r = g->vx ? (s16)((fdiv(g->vy, -g->vx) - FX(0.05)) / FX(0.1)) : 0; if (r < 0) r = 0; if (r > 7) r = 7; spr_frame(F_COMET_T + r, x, y, 0); }
  if (g->k == GK_SPIDER) {   /* the thread: dots every 2 px from its top down to the spider */
    s16 ty = SY(g->ty), y1 = y - 5, n; if (ty < VY0 - 4) ty = VY0 - 4;
    for (n = 0; y1 - 16 * (n + 1) >= ty - 15 && n < 14; n++) spr_frame(F_THREAD, x, y1 - 16 * (n + 1), 0);
  }
  if (g->k == GK_FRAME) spr_frame(F_SITTER, SX(g->fx_), SY(g->fy), 0);
  { u16 gb = GHL[g->k] + 1;   /* aura ×4, the light's glow, then the caught frames */
    if (g->lit) spr_frame(gb + 4, x, y, 0);
    else { s16 a = FRND(fmul(fsinx((u16)(g->t * 948U) + (u16)(FINT(g->x) * 104)), FX(1.5)) + FX(1.5)); if (a < 0) a = 0; if (a > 3) a = 3; spr_frame(gb + a, x, y, 0); }
  }
}
static u8 sh_ci(u8 c) { return c == 'm' ? 1 : c == 'x' ? 2 : c == 'C' ? 3 : 0; }   /* "pmxC" */
static void draw_shot(Shot *b) {
  s16 x = SX(b->x), y = SY(b->y);
  if (x < -60 || x > 380) return;
  if (b->t < 0 && b->k != SK_BALL) return;
  switch (b->k) {
  case SK_CELL: spr_frame(F_CELL + ((S.frame >> 3) & 1), x, y, 0); return;
  case SK_HAND: {   /* the cracks and the glow, then the hand clawing up (game.js drawShot) */
    s16 t = b->t, hh, wv; u8 hot = b->cap > 0 && (S.frame & 2);
    if (t < 0) return;
    if (t < 52) { spr_frame(F_HANDG + t, x, y, 0); return; }
    hh = (t - 50) * 3; if (hh > 16) hh = 16; { s16 d = 126 - t; d = d > 0 ? d * 2 : 0; if (d < hh) hh = d; }
    if (hh <= 0) return;
    wv = FRND(fsinx((u16)(S.frame * 2086U + (u16)b->ph * 10430U))); if (wv < -1) wv = -1; if (wv > 1) wv = 1;
    spr_frame(F_HAND + (hh - 1) * 6 + (wv + 1) * 2 + hot, x, y, 0); return; }
  case SK_SHELL: {
    s16 t = b->t; u8 ci = sh_ci(b->c);
    if (t < 140) spr_frame(F_SHW + ((S.frame >> 2) & 1), x, SY(b->ry), 0);
    if (t <= 40) spr_frame(F_SHR, x, y, 0);
    else if (t < 52) spr_frame(F_SHRING + ci * 11 + (t - 41), x, SY(b->by), 0);
    return; }
  case SK_EMBER: {
    u8 k = (u8)(S.frame + FINT(FMULI(b->vx, 100))) & 3, sp = k < 2, ci = sh_ci(b->c); s16 tv = FRND(FMULI(b->vx, 4));
    if (tv < -2) tv = -2; if (tv > 2) tv = 2;
    spr_frame(F_EMB + ((ci * 2 + sp) * 2 + (b->cap ? 1 : 0)) * 5 + tv + 2, x, y, 0); return; }
  case SK_FURN: {
    u8 robe = b->kind, hot = b->cap > 0 && (S.frame & 2), on = (S.frame >> 2) & 1; s16 h = robe ? 26 : 22;
    if (!b->land) {
      u16 r = (u16)(FRND(fmul(b->rot, FX(16 / 6.2831853))) & 15);
      spr_frame(F_FURNW + robe * 2 + on, SX(b->tx), SY(b->ty), 0);
      spr_frame(F_FURN + (robe * 2 + hot) * 16 + r, x, y - h / 2, 0);
    } else {
      s16 dy = b->bump ? -FRND(fmul(fsinx((u16)(b->bump * 5461U)), FXI(3))) : 0;   /* sin(bump / 6 · π) */
      spr_frame(F_FURNL + robe * 2 + hot, x, y + dy, 0);
    }
    if (b->cap > 0) { s16 need = robe ? (easy() ? 10 : 18) : (easy() ? 5 : 10), n = (s16)((b->cap * 14 + need / 2) / need); if (n > 14) n = 14; spr_frame(F_BAR14 + n, x, y - h - 6, 0); }
    return; }
  case SK_COG: {
    s16 i = (s16)(-fmul(b->rot, FX(16 / 3.14159265)) >> 16);   /* floor(-rot · 8 / (π / 2)) */
    spr_frame(F_COG + (i & 7), x, y, 0);
    if (b->cap) { s16 need = easy() ? 3 : 6, n = (s16)((b->cap * 10 + need / 2) / need); if (n > 10) n = 10; spr_frame(F_BAR10 + n, x, y - 20, 0); }
    return; }
  case SK_BALL:
    if (b->lx != NOPOS) spr_frame(F_BALT + ((S.frame >> 2) & 1) + ((S.frame >> 2) & 2), SX(b->lx), SY(b->ty), 0);
    if (b->t >= 0) spr_frame(F_BALL + sh_ci(b->c), x, y, 0);
    return;
  case SK_ORB: spr_frame(F_ORB + ((S.frame >> 2) & 1), x, y, 0); return;
  default: break;
  }
}
static void draw_items(void) {
  u8 i;
  for (i = 0; i < L->nitem; i++) {
    const Item *it = &L->items[i]; s16 x, y, bob;
    if (S.got[i >> 3] & (1 << (i & 7))) continue;
    x = it->x - FINT(S.camx); if (x < -16 || x > 336) continue;
    y = it->y - FINT(S.camy) + VY0;
    bob = FRND(fmul(fsinx((u16)((S.frame + i * 7) * 1043U)), FX(1.5)));
    if (it->k == IT_TK) spr_frame((((S.frame >> 4) + i) & 1) ? F_IT_TICKET : F_IT_TICKET + 1, x, y + bob, 0);
    else if (it->k == IT_BAT) { s16 v = fsin((u16)(S.frame * 1738U)); spr_frame(F_IT_BATTERY, x, y + bob, 0); spr_frame(F_IT_BATGLOW + (v > 8192 ? 1 : v < -8192 ? 3 : 0), x, y + bob, 0); }
    else spr_frame(it->k == IT_CANDY ? F_IT_CANDY : F_IT_APPLE, x, y + bob, 0);
  }
}
static s16 top_rail(s16 x) { fx ry; return rail_below(L, FXI(x), -FXI(999), &ry) >= 0 ? FINT(ry) : 0x7FFF; }
/* the rails under the station, the checkpoints and the gaps' lamps do not move: each found once a course (rail_below
   walks the rails' points, dear a few times a frame) */
#define RC_UNSET 0x7FFE
static const void *rc_L; static s16 rc_goal, rc_cp[4], rc_gap[24];
static void rc_check(void) { u8 i; if (rc_L == L) return; rc_L = L; rc_goal = RC_UNSET; for (i = 0; i < 4; i++) rc_cp[i] = RC_UNSET; for (i = 0; i < 24; i++) rc_gap[i] = RC_UNSET; }
static s16 rail_goal(void) { rc_check(); if (rc_goal == RC_UNSET) rc_goal = top_rail(L->goal); return rc_goal; }
static s16 rail_cp(u8 i) { rc_check(); if (i >= 4) return top_rail(L->cps[i]); if (rc_cp[i] == RC_UNSET) rc_cp[i] = top_rail(L->cps[i]); return rc_cp[i]; }
static s16 rail_gap(u8 i) { rc_check(); if (i >= 24) return top_rail(L->gaps[i].x - 6); if (rc_gap[i] == RC_UNSET) rc_gap[i] = top_rail(L->gaps[i].x - 6); return rc_gap[i]; }
static void draw_track_things(void) {
  u8 i; s16 cx = FINT(S.camx);
  if (L->goal) { s16 x = L->goal - cx; if (x > -170 && x < 490) { s16 ry = rail_goal(); spr_frame(F_STN + udiv16(umod32_16(S.frame, 192), 6), x, (ry == 0x7FFF ? 150 : ry) - FINT(S.camy) + VY0, 0); } }
  for (i = 0; i < L->ncp; i++) {
    s16 x0 = L->cps[i], x = x0 - cx, ry; u8 done = S.cpi > i;
    if (x < -20 || x > 340) continue;
    if ((ry = rail_cp(i)) == 0x7FFF) continue;
    ry = ry - FINT(S.camy) + VY0;
    spr_frame(done ? F_CPP_D : ((S.frame >> 4) & 1) ? F_CPP_L : F_CPP_M, x, ry, 0);
    spr_frame((done ? F_CP1 : F_CP0) + (u16)umod32_16(S.frame, 44), x, ry, 0);
    if (done) spr_frame(F_CPG_D, x, ry - 54, 0);
    else { s16 v = fsin((u16)(S.frame * 1304U)); spr_frame(F_CPG + (v > 5461 ? 2 : v < -5461 ? 0 : 1), x, ry - 54, 0); }
  }
  for (i = 0; i < L->nsign; i++) { s16 x = L->signs[i].x - cx; if (x < -30 || x > 350) continue; spr_frame(F_SIGN, x, L->signs[i].y - FINT(S.camy) + VY0, 0); }
  for (i = 0; i < L->ndash; i++) { s16 x = L->dashes[i].x - cx; if (x < -50 || x > 370) continue; spr_frame(F_DASH + (u16)umod32_16(S.frame, 120), x, L->dashes[i].y - FINT(S.camy) + VY0, 0); }   /* the BIG JUMP sign (L.dashes) */
  for (i = 0; i < L->ngap; i++) {
    s16 gx = L->gaps[i].x - 6, x = gx - cx, ry;
    if (x < -10 || x > 330) continue;
    if ((ry = rail_gap(i)) == 0x7FFF) continue;
    spr_frame(F_GAPLAMP + ((S.frame & 31) >> 1), x, ry - FINT(S.camy) + VY0, 0);
  }
}
/* the dark stages: the lights that cut the dark (game.js drawDark; dark.c) */
void dark_stamp(u16 id, s16 ax, s16 ay); void dark_static(u8 n, const u16 *id, const s16 *x, const s16 *y); void dark_begin(u8 strength); void dark_mid(void); void dark_end(void); void dark_off(void);
u8 attic_flash(void) { u16 t = umod32_16(S.frame, 420); return t < 4 ? 3 : t < 8 ? 1 : t > 14 && t < 18 ? 2 : t >= 18 && t < 26 ? 1 : 0; }
/* The dark goes round three frames (dark.c): its lights stamped, the cells they light, the cells left dark. So that it
   does not trail what it lights, each light is stamped where it will be two frames on (the camera's and the cart's last
   step twice again). */
static s16 dk_pcx, dk_pcy, dk_pkx, dk_pky; static u8 dk_ph;
static s16 clamp16(s16 v) { v <<= 1; return v > 16 ? 16 : v < -16 ? -16 : v; }
static void draw_dark(void) {
  u8 i; s16 cx = FINT(S.camx), cy = FINT(S.camy), kx = SX(S.C.x), ky = SY(S.C.y);
  s16 wx = clamp16(dk_pcx - cx), wy = clamp16(dk_pcy - cy), ex = clamp16(kx - dk_pkx), ey = clamp16(ky - dk_pky);
  dk_pcx = cx; dk_pcy = cy; dk_pkx = kx; dk_pky = ky;
  if (++dk_ph >= 3) dk_ph = 0;
  if (dk_ph == 1) { dark_mid(); return; }
  if (dk_ph == 2) { TM(21, dark_end()); return; }
  TM(22, dark_begin(L->attic ? attic_flash() : 0));
  if (L->attic) {   /* the round windows (with the far strip: 0.15) */
    s16 fo = -(s16)umod32_16((u32)(cx > 0 ? cx : 0) * 15 / 100, 640), fy = -14 - (s16)((cy * 15 + (cy >= 0 ? 50 : -50)) / 100), b, k;
    u16 id[4]; s16 xs[4], ys[4]; u8 n = 0;
    for (b = 0; b < 2; b++) for (k = 0; k < 2; k++) { s16 x = fo + b * 640 + (k ? 440 : 120), y = 80 + fy; if (x < -90 || x > 380) continue; id[n] = DK_WIN; xs[n] = x; ys[n] = y + VY0; n++; }
    TM(19, dark_static(n, id, xs, ys));
  } else dark_static(0, 0, 0, 0);
  TM(20, dark_stamp(DK_CART, kx + ex, ky + ey));
  if (S.lit && !(S.bat < FXI(15) && S.frame % 7 < 2)) {
    fx ox, oy; s16 q, b; lamp(&ox, &oy);
    q = sdiv16((s32)S.aim - AIM_U + 209, 417); if (q < 0) q = 0; if (q > 26) q = 26;
    b = sdiv16(FINT(S.bat), 10); if (b > 9) b = 9;
    TM(23, dark_stamp(DK_BEAM + (b * 27 + q) * 4, SX(ox) + ex, SY(oy) + ey));
  }
  for (i = 0; i < L->ngap; i++) {
    s16 gx = L->gaps[i].x - 6, x = gx - cx, ry;
    if (x < -40 || x > 360 || (S.frame & 31) >= 16) continue;
    if ((ry = rail_gap(i)) == 0x7FFF) continue;
    dark_stamp(DK_GAP, x + wx, ry - cy + VY0 + wy);
  }
  for (i = 0; i < L->ncp; i++) {
    s16 x0 = L->cps[i], x = x0 - cx, ry;
    if (x < -40 || x > 360) continue;
    if ((ry = rail_cp(i)) == 0x7FFF) continue;
    dark_stamp(DK_CP, x + wx, ry - cy + VY0 + wy);
  }
  /* a ghost's glow by its distance from the cart's light (game.js drawDark DARK.far; こあ 2026-12-19「遠くの敵は見えない
     くらい暗く、そこそこ近くなるにつれて今くらい見えるように」): the whole hole nearer than 104 px, a small one (the cells
     round its middle) to 124, none beyond (lit or caught: whole); the peeker's eye glint at any distance */
  for (i = 0; i < S.ngh; i++) { Ghost *g = &S.gh[i]; s16 x = SX(g->x), y = SY(g->y), dx, dy; s32 d2; u8 f;
    if (g->gone || x < -40 || x > 360) continue;
    dx = x - kx; dy = y - (ky - 14); d2 = muls16(dx, dx) + muls16(dy, dy);
    f = (g->lit || g->st == GS_CAUGHT || d2 < 104L * 104) ? 0 : d2 < 124L * 124 ? 1 : 2;
    x += wx; y += wy;
    if (g->k != GK_PEEK) { if (f < 2) dark_stamp(f ? DK_GHOSTM : DK_GHOST, x, y); }
    else if (umod32_16((u16)g->t, 24) < 4) { if (f < 2) dark_stamp(f ? DK_PEEKM : DK_PEEK, x, y); }
    else if ((g->t >> 2) & 1) dark_stamp(DK_PEEKE, x, y); }
  for (i = 0; i < S.nsh; i++) { Shot *b = &S.sh[i]; s16 x = SX(b->x); if (b->gone || x < -40 || x > 360) continue; dark_stamp(DK_SHOT, x + wx, SY(b->y) + wy); }
  for (i = 0; i < L->nitem; i++) { const Item *it = &L->items[i]; s16 x;
    if (it->k != IT_BAT || (S.got[i >> 3] & (1 << (i & 7)))) continue;
    x = it->x - cx; if (x < -40 || x > 360) continue;
    dark_stamp(DK_BAT, x + wx, it->y - cy + VY0 + wy); }
}
extern u8 pal_flash;
void draw_play(void) {
  u8 i;
  spr_dx = 0; spr_dy = 0;
  if (S.tut) scr_tutcap(SY(S.C.y));   /* the lesson's caption, LESSON n, TUTORIAL CLEAR!, in front of all (scr.c) */
  if (S.mode == M_INTRO) { scr_intro(); spr_hold(1, 0); }   /* the stage card in front (scr.c) */
  else if (S.mode == M_CLEAR) { scr_clear(); spr_hold(1, 0); }
  else if (S.mode == M_CONTINUE) { scr_continue(); spr_hold(1, 0); }
  else if (S.mode == M_GAMEOVER) { scr_over(); spr_hold(1, 0); }
  spr_dx = S.shake ? ((S.frame & 2) ? 1 : -1) : 0;
  { u16 b = spr_count(); amb_draw(); spr_amb(b); }   /* the backdrop's movers, behind the rails (amb.c) */
  pal_flash = S.flash >= 2 || amb_flash;   /* the white over the play: the lifted palette bank (ngsys.c) */
  if (S.paused) spr_frame_pal(F_POPW + POP_PAUSE - 1, 160, 104, 0, txpal('m'));   /* (START in free play: game.c) */
  TM(7, draw_pops());
  TM(8, draw_beam());
  TM(9, draw_fx());
  TM(10, draw_cart());
  for (i = 0; i < S.nsh; i++) draw_shot(&S.sh[i]);
  TM(15, for (i = 0; i < S.ngh; i++) draw_ghost(&S.gh[i]));
  /* the boss at steady sprite numbers: a change in how many columns go in front would shift (and rewrite in the V-blank) all behind */
  if (S.hasBoss) { spr_hold(0, 0); boss_draw(); }
  TM(11, draw_items());
  TM(12, draw_track_things());
  spr_dx = 0;
  TM(13, layers_draw(L->theme, L_ci, FINT(S.camx), FINT(S.camx - S.wrapx), FINT(S.camy), S.frame));
  TM(14, if (L->dark) draw_dark(); else dark_off());
}
