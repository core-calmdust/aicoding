/* GHOST TRAIN (NEOGEO) — the HUD on the fix layer (game.js drawHud). Its words and pictures are the browser's own, cut
   into fix cells by tools/ngart.js: each cell holds a word for every combination of the states of the elements that
   touch it. The numbers go straight in from the font, on the 8 px grid. Only the cells that change go to the V-blank. */
#include "gt.h"
#include "gfx.h"
void fix_put(u8 col, u8 row, u16 w);
/* rows 0, 1 (the top bar), 26, 27 (the bottom bar), 40 cells each, flat (want[r * 40 + c]: no multiply a cell) */
static u16 want[160], cur[160], base[160];
static u16 bst[2][8]; static u8 bvalid[2], bwhich;   /* each bar's states when its cells in base were made */
static u8 valid;
u8 hud_cov[4][5]; static u8 cov0[4][5];   /* the cells the screens hide (this frame, as shown) */
static void hide(u8 r, u16 *w) {   /* (a byte of cover bits a step: most rows have none) */
  const u8 *m = hud_cov[r]; u8 j;
  for (j = 0; j < 5; j++, w += 8) { u8 b = m[j], c; if (!b) continue; for (c = 0; b; c++, b >>= 1) if (b & 1) w[c] = 0; }
}
/* a bar's cells into base, when its states changed since (b 0 / 1 share rows 0-1: bwhich says which is there) */
static void bar(u8 b, const u16 *st, u8 r0) {
  const HudCell *c = HUD_BAR[b]; u16 n = b == 0 ? HUD_TOP_N : b == 1 ? HUD_TUT_N : HUD_BOT_N, i; u8 k = b == 2, j, ch[8], any = 0;
  u16 *row = base + (r0 << 5) + (r0 << 3), *o = bst[k];
  if (!bvalid[k] || (!k && bwhich != b)) {   /* all of it */
    bvalid[k] = 1; if (!k) bwhich = b;
    for (i = 0; i < 80; i++) row[i] = 0;
    for (j = 0; j < 8; j++) { o[j] = st[j]; ch[j] = 1; }
    any = 1;
  } else for (j = 0; j < 8; j++) { ch[j] = st[j] != o[j]; if (ch[j]) { o[j] = st[j]; any = 1; } }
  if (!any) return;
  for (i = 0; i < n; i++, c++) {   /* the cells that an element whose state changed touches */
    u16 w, r; const u8 *el = c->el;
    if (!(ch[el[0]] || (el[1] != 255 && (ch[el[1]] || (el[2] != 255 && ch[el[2]]))))) continue;
    w = c->w0; r = c->ci >> 6;
    for (j = 0; j < 3 && el[j] != 255; j++) w += (u16)mulu16(st[el[j]], c->st[j]);
    row[(r << 5) + (r << 3) + (c->ci & 63)] = HUD_W[w];
  }
}
static u8 fk(char ch) { return ch >= '0' && ch <= '9' ? ch - '0' : ch == ':' ? 10 : ch == '/' ? 11 : 12; }   /* "0123456789:/ " */
static void digits(u8 row, u8 col, const char *s, u8 pal) {   /* top-bar text from the font */
  u16 *w = want + (row ? 40 : 0) + col, p = pal << 12;
  for (; *s; s++) *w++ = p | FONT_TOP[fk(*s)];
}
static void digits_bot(u8 col, const char *s, u8 pal) {
  u16 *w = want + 80 + col, p = pal << 12;
  for (; *s; s++, w++) { u8 k = fk(*s); w[0] = p | FONT_BOTU[k]; w[40] = p | FONT_BOTL[k]; }
}
static char *num(char *b, u32 n, u8 w) { s8 i; for (i = w - 1; i >= 0; i--) { b[i] = '0' + (u8)umod32_16(n, 10); n = udiv32_16(n, 10); } b[w] = 0; return b; }
static u8 utoa(char *b, u16 n) { char t[6]; u8 k = 0, i; do { t[k++] = '0' + umod32_16(n, 10); n = udiv16(n, 10); } while (n); for (i = 0; i < k; i++) b[i] = t[k - 1 - i]; b[k] = 0; return k; }
void hud_reset(void) { valid = 0; bvalid[0] = bvalid[1] = 0; }
extern u32 hi_score(void);
/* the cells of rows r0.. (n longs = 2n cells) that differ from what the screen has, to the V-blank */
static void scan(u8 r0, u16 n) {
  u16 base0 = (r0 << 5) + (r0 << 3);
  const u32 *w = (const u32 *)(want + base0), *we = w + n; u32 *o = (u32 *)(cur + base0);
  if (!valid) { u16 i; for (i = 0; i < n; i++) o[i] = ~w[i]; }
  for (;;) {   /* (the scan for a difference is the hot part: two cells a step, nothing else in it) */
    while (w != we && *w == *o) { w++; o++; }
    if (w == we) break;
    { u16 i = (u16)((const u16 *)w - want), r = 0; const u16 *a = (const u16 *)w; u16 *z = (u16 *)o;
      while (i >= 40) { i -= 40; r++; }
      if (a[0] != z[0]) fix_put((u8)i, r < 2 ? r : 24 + r, a[0]);
      if (a[1] != z[1]) fix_put((u8)i + 1, r < 2 ? r : 24 + r, a[1]);
      *o++ = *w++; }
  }
}
/* a front screen: no HUD (every cell blank); it is all drawn again when the ride comes back */
void hud_off(void) { memset(want, 0, sizeof want); scan(0, 80); hud_reset(); }
/* Each half is worked out again only when what it shows changed (its key): most frames neither does. */
static u16 kt[12], kb[6]; static u8 bcch;
static u8 key(u16 *k, const u16 *n, u8 c) { u8 i, d = !valid; for (i = 0; i < c; i++) if (k[i] != n[i]) { k[i] = n[i]; d = 1; } return d; }
void hud_draw(void) {
  u16 st[8] = { 0 }, nk[12]; char b[16]; u8 dt, cch = 0;
  { u8 i; for (i = 0; i < 20; i++) if (((u8 *)hud_cov)[i] != ((u8 *)cov0)[i]) { ((u8 *)cov0)[i] = ((u8 *)hud_cov)[i]; cch = 1; } }
  if (S.tut) {
    nk[0] = 1; nk[1] = S.tut_i; nk[2] = S.tut_ok; nk[3] = nk[4] = nk[5] = nk[6] = nk[7] = nk[8] = nk[9] = nk[10] = nk[11] = 0;
    dt = key(kt, nk, 12) | cch;
    if (dt) {
      st[HE_TUT_TUTW] = 0; st[HE_TUT_LESSON] = S.tut_i; st[HE_TUT_DOTS] = S.tut_i * 2 + (S.tut_ok ? 1 : 0);
      bar(1, st, 0);
      memcpy(want, base, 160); hide(0, want); hide(1, want + 40);
    }
  } else {
    u16 tf = S.frame - S.tierF, h = 0;
    nk[0] = 0; nk[1] = udiv16((u16)(S.frame - S.stageF), 180) & 1; nk[2] = S.lives; nk[3] = S.bonusRun; nk[4] = S.round; nk[5] = S.stage;
    nk[6] = (u16)(S.score >> 16); nk[7] = (u16)S.score; nk[8] = udiv16(S.tPlay, 60);
    nk[9] = S.bonusRun ? S.caught - S.caught0 : S.uniq; nk[10] = L->total; nk[11] = S.tierP && tf < 120 && ((tf >> 2) & 1);
    dt = key(kt, nk, 12) | cch;
    if (dt) {
      u8 alt = (u8)nk[1];
      st[HE_TOP_ONEUP] = 0; st[HE_TOP_LIVES] = S.lives > 1 ? (S.lives - 1 > 5 ? 5 : S.lives - 1) : 0;
      if (!alt) { st[HE_TOP_MID0] = S.bonusRun ? 1 : 2 + (S.round > 9 ? 8 : S.round - 1) * N_STAGES + S.stage; st[HE_TOP_MID1] = S.bonusRun ? 1 : 2 + S.stage; }
      else { st[HE_TOP_MID0] = 0; st[HE_TOP_MID1] = 0; }
      st[HE_TOP_TIME] = S.bonusRun ? 1 : 0; st[HE_TOP_GHOSTS] = 0;
      bar(0, st, 0);
      memcpy(want, base, 160);
      digits(1, 1, num(b, S.score, 6), 0);
      if (alt) { u32 hs = hi_score(); digits(1, 17, num(b, S.score > hs ? S.score : hs, 6), 0); }
      if (!S.bonusRun) {
        u16 sec = nk[8]; u8 over = sec >= par_sec();
        { u16 mn = udiv16(sec, 60), sc = sec - (u16)mulu16(mn, 60); b[0] = '0' + umod32_16(udiv16(mn, 10), 10); b[1] = '0' + umod32_16(mn, 10); b[2] = ':'; b[3] = '0' + udiv16(sc, 10); b[4] = '0' + umod32_16(sc, 10); } b[5] = 0;
        digits(1, 28, sec >= 600 ? b : b + 1, over ? FIXP_8 : 0);
      }
      { u8 k = utoa(b, nk[9]); b[k++] = '/'; k += utoa(b + k, L->total); digits(1, 39 - k, b, nk[11] ? FIXP_M : 0); }
      hide(0, want); hide(1, want + 40);
    }
    (void)h;
  }
#ifdef DEBUG
  { extern u16 lag; static u16 dbg[40]; u8 i;   /* (worked out every 16th frame: the numbers cost lines of their own) */
    if (!(S.frame & 15)) { memset(want, 0, 80); digits(0, 0, num(b, lag, 4), FIXP_8);
#ifdef PERF
      { extern u32 tm_acc[24]; extern u16 vb_max, fr_max, fr_last; for (i = 0; i < 4; i++) digits(0, 5 + i * 5, num(b, udiv32_16(tm_acc[i], S.frame ? S.frame : 1), 4), FIXP_8);
        digits(0, 25, num(b, fr_max, 4), FIXP_M); digits(0, 30, num(b, vb_max, 4), FIXP_M); digits(0, 35, num(b, fr_last, 4), FIXP_M); fr_max = 0; vb_max = 0; }
#endif
      memcpy(dbg, want, 80); dt = 1; }
    else if (dt) memcpy(want, dbg, 80);
    (void)i;
  }
#endif
  if (dt) scan(0, 40);
  /* the bottom bar */
  { s16 sp; fx pr; u16 nb[6];
    nb[0] = S.bat < FXI(20) && ((S.frame >> 3) & 1);
    nb[1] = (u16)((u32)FRND(fmul(S.bat, FX(0.6))) + (S.bat > FXI(50) ? 0 : S.bat > FXI(20) ? 61 : 122));
    sp = FRND(FMULI(S.C.vx - FX(0.6), 2)); if (sp < 1) sp = 1; if (sp > 5) sp = 5; nb[2] = sp - 1;
    { static s16 lq = -32768; static u16 lg, ln; s16 q = FINT(S.C.x) >> 3;   /* (fdiv only when the cart is 8 px on: 22 steps a course) */
      if (q != lq || L->goal != lg) { lq = q; lg = L->goal;
        pr = L->goal ? fdiv(S.C.x, FXI(L->goal)) : 0; if (pr < 0) pr = 0; if (pr > FXI(1)) pr = FXI(1); ln = FRND(FMULI(pr, 22)); }
      nb[3] = ln; }
    { u16 kf = S.tkFx && (s16)(S.frame - S.tkF) >= 0 ? S.frame - S.tkF : 999; nb[4] = S.tickets; nb[5] = all_tk() ? (kf < 60 && ((kf >> 2) & 1) ? 2 : 1) : 0; }
    bcch |= cch;
    if (!(dt && valid) && (key(kb, nb, 6) | bcch)) {   /* (not in the frame the top bar was worked out: the two never pile up) */
      bcch = 0;
      st[HE_BOT_BAR] = 0; st[HE_BOT_BATW] = nb[0]; st[HE_BOT_GAUGE] = nb[1]; st[HE_BOT_TICKET] = 0; st[HE_BOT_SPEEDW] = 0;
      st[HE_BOT_SPEED] = nb[2]; st[HE_BOT_PROG] = nb[3];
      bar(2, st, 2);
      memcpy(want + 80, base + 80, 160);
      { u8 mx = !S.tut && !S.bonusRun ? L->tkMax : 0;   /* the count out of how many one ride can take (gold, glinting, once all are in) */
        if (mx) { num(b, S.tickets, 2); b[2] = '/'; num(b + 3, mx, 2); } else num(b, S.tickets, 3);
        digits_bot(mx ? 19 : 20, b, nb[5] == 2 ? 0 : nb[5] ? FIXP_M : FIXP_S); }
      hide(2, want + 80); hide(3, want + 120);
      scan(2, 40);
    }
  }
  valid = 1;
}
void hud_draw_dbg(void) {
#ifdef HUDOFF
  { extern u16 lag; extern u32 tm_acc[24]; u8 i, r, c; char b[8]; memset(want, 0, sizeof want); digits(0, 0, num(b, lag, 4), FIXP_8);
    for (i = 0; i < 6; i++) digits(0, 5 + i * 5, num(b, udiv32_16(tm_acc[i], S.frame ? S.frame : 1), 4), FIXP_8);
    { extern u16 vb_lines, vb_max; digits(0, 35, num(b, vb_lines, 4), FIXP_M); }
    for (r = 0; r < 1; r++) for (c = 0; c < 40; c++) if (!valid || want[c] != cur[c]) { cur[c] = want[c]; fix_put(c, r, want[c]); } valid = 1; }
#else
  hud_draw();
#endif
}
