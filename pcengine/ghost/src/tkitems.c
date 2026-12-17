/* GHOST TRAIN (PC Engine): STAGE CLEAR's tally (game.js tally, tallyBonus) and the things on its ticket (drawClear), as
   a list for ticket.c to draw. Overlay bank 17. */
#include "play.h"
#include "station.h"
#pragma clang section text=".rom_bank17" rodata=".rom_bank17.rodata"
#define TABSEC __attribute__((section(".rom_bank17.rodata")))
#define CLRSEC TABSEC
#include "../build/clear.h"
/* (no minsize: items() lists a row's things in idle time, and is in a hurry) */
#define T (S.t)
#define NTIER 5
static u8 tier_n(u8 i) { u16 n = ((u16)LV(LH_TOTAL) * (i + 1) + 4) / 5; return n ? (u8)n : 1; }
void tally(void) {
  u8 n = 0;
  if (S.bonus) {
    u16 k = S.caught - S.caught0; tally_k[n] = TR_BGHOSTS; tally_c[n] = k; tally_v[n++] = 500;
    if (k >= LV(LH_TOTAL)) { tally_k[n] = TR_PERFECT; tally_c[n] = 1; tally_v[n++] = 20000; }
  } else {
    tally_k[n] = TR_TICKETS; tally_c[n] = S.tickets; tally_v[n++] = 100;
    tally_k[n] = TR_GHOSTS; tally_c[n] = S.caught; tally_v[n++] = 50;
    tally_k[n] = TR_BATTERY; tally_c[n] = (S.bat + 128) >> 8; tally_v[n++] = 10;
    u16 par = S.par;
    u16 sec = S.tplay / 60; if (sec < par) { tally_k[n] = TR_TIME; tally_c[n] = par - sec; tally_v[n++] = 200; }
    u16 tb = 0; u8 nt = 0; for (u8 i = 0; i < NTIER; i++) if (S.uniq >= tier_n(i)) { tb += (i + 1) * 1000; nt++; }
    if (nt) { tally_k[n] = TR_TIER; tally_c[n] = nt; tally_v[n++] = tb; }
    if (LV(LH_TKMAX) && S.tickets >= LV(LH_TKMAX)) { tally_k[n] = TR_ALLTK; tally_c[n] = 1; tally_v[n++] = 5000; }
    if (!S.miss) { tally_k[n] = TR_NOMISS; tally_c[n] = 1; tally_v[n++] = 5000; }
    /* over par: 100 back for every second past it, never more than the rows add; the row goes in fourth */
    if (sec > par && !S.tut) {
      u32 pos = 0; for (u8 i = 0; i < n; i++) pos += (u32)tally_c[i] * tally_v[i];
      u32 pen = (u32)(sec - par) * 100; if (pen > pos) pen = pos; if (pen > 65535) pen = 65535;
      if (pen) {
        for (u8 i = n; i > 3; i--) { tally_k[i] = tally_k[i - 1]; tally_c[i] = tally_c[i - 1]; tally_v[i] = tally_v[i - 1]; }
        tally_k[3] = TR_TOVER; tally_c[3] = sec - par; tally_v[3] = (u16)pen; n++;
      }
    }
  }
  tally_n = n; tally_i = 0;
}


u8 nit; static char *sp;                 /* the strings: in o1 */
s16 by0, by1;                            /* the band being drawn (items outside it are left out) */
static void box(s16 x, s16 y, u16 w, u8 h, u8 c) { if (y >= by1 || y + h <= by0 || nit >= MAXIT) return; Item *i = &IT[nit++]; i->k = K_BOX; i->x = x; i->y = y; i->a = w; i->b = h; i->c = c; }
static void frame1(s16 x, s16 y, u16 w, u8 h, u8 c) { box(x, y, w, 1, c); box(x, y + h - 1, w, 1, c); box(x, y, 1, h, c); box(x + w - 1, y, 1, h, c); }
static u8 slen(const char *s) { u8 n = 0; while (s[n]) n++; return n; }
static void txt(s16 x, s16 y, u8 c, const char *s, u8 al) {   /* al: 0 left, 1 centre, 2 right */
  if (y >= by1 || y + 7 <= by0 || nit >= MAXIT) return;
  u8 n = slen(s); s16 w = (s16)n * 8 - 1; if (al == 1) x -= w >> 1; else if (al == 2) x -= w;
  char *d = sp; for (u8 i = 0; i <= n; i++) *sp++ = s[i];
  Item *i = &IT[nit++]; i->k = K_TXT; i->x = x; i->y = y; i->c = c; i->a = (u16)d; i->b = n;
}
static u8 inb(s16 y) { return y < by1 && y + 7 > by0; }   /* (a line of words at y in the band: worth making its string) */
static void mask(s16 x, s16 y, u8 m, u8 c) { if (y - 5 >= by1 || y + 6 <= by0 || nit >= MAXIT) return; Item *i = &IT[nit++]; i->k = K_MASK; i->x = x; i->y = y; i->a = (u16)m; i->c = c; }
static const u16 P10[4] TABSEC = { 10000, 1000, 100, 10 };
static char *u16s(char *b, u16 v) {      /* (by subtraction: the divisions of the runtime are slow) */
  u8 z = 0;
  for (u8 k = 0; k < 4; k++) { u16 p = P10[k]; u8 d = 0; while (v >= p) { v -= p; d++; } if (d || z) { *b++ = '0' + d; z = 1; } }
  *b++ = '0' + (u8)v; *b = 0; return b;
}
static char *clk(char *b, u16 s) { b = u16s(b, s / 60); *b++ = ':'; s %= 60; *b++ = '0' + s / 10; *b++ = '0' + s % 10; *b = 0; return b; }
static char *cpy(char *b, const char *s) { while (*s) *b++ = *s++; *b = 0; return b; }
/* (the words as arrays of this bank: LTO would merge equal string literals into one bank) */
#define W(n, s) static const char n[] TABSEC = s;
W(W_TICKETS, "TICKETS") W(W_GHOSTS, "GHOSTS") W(W_BATTERY, "BATTERY") W(W_TIMEB, "TIME BONUS") W(W_GBONUS, "GHOST BONUS")
W(W_ALLTK, "ALL TICKETS") W(W_NOMISS, "NO MISS") W(W_PERFECT, "PERFECT!") W(W_TOVER, "TIME OVER") W(W_ADMIT, "ADMIT")
W(W_ONE, "ONE") W(W_NO, "NO.") W(W_TIME, "TIME ") W(W_PAR, "PAR ") W(W_PARADE, "GHOST PARADE") W(W_X, " X ") W(W_NEXT, "A  NEXT RIDE")
static const char *const ROWNM[] TABSEC = { W_TICKETS, W_GHOSTS, W_BATTERY, W_TIMEB, W_GBONUS, W_ALLTK, W_NOMISS, W_GHOSTS, W_PERFECT, W_TOVER };

void tk_name(void) {                     /* (the stage card's ticket, card5.c) the stage's name to o1 + 16, its length to o1[15] */
  const char *n = S.bonus ? W_PARADE : (const char *)CL_NAMES + CL_NAME_O[S.stage]; u8 i = 0;
  while (n[i]) { o1[16 + i] = n[i]; i++; } o1[15] = i;
}
void items(void) {
  if (S.mode == M_INTRO) return;        /* (the stage card's ticket: its things listed once, card7.c) */
  nit = 0; sp = (char *)o1;
  u16 th = tk_th; char b[24];
  box(0, 0, TW, (u8)th, TK_DU); box(TW, 2, 2, (u8)th, TK_K); box(2, th, TW - 2, 2, TK_K);   /* (the paper, its shadow) */
  frame1(2, 2, TW - 4, (u8)(th - 4), TK_Q); frame1(3, 3, TW - 6, (u8)(th - 6), TK_S);
  mask(0, 0, MKI_DISC3, TK_K); mask(TW - 1, 0, MKI_DISC3, TK_K); mask(0, th - 1, MKI_DISC3, TK_K); mask(TW - 1, th - 1, MKI_DISC3, TK_K);
  if (nit < MAXIT && by0 < (s16)th - 3) { Item *i = &IT[nit++]; i->k = K_DOTS; i->x = 50; i->y = 3; i->a = th - 3; i->c = TK_FU; }
  mask(50, -1, MKI_DISC3, TK_K); mask(50, th, MKI_DISC3, TK_K);
  txt(25, 9, TK_Q, W_ADMIT, 1); txt(25, 18, TK_Q, W_ONE, 1);
  if (inb((s16)th - 14)) { char *e = cpy(b, W_NO); if (S.bonus) { e[0] = '7'; e[1] = 0; } else u16s(e, S.stage + 1); txt(25, th - 14, TK_FU, b, 1); }
  if (S.bonus) txt(LX, 8, TK_R, W_PARADE, 0);
  else if (inb(8)) { const u8 *n = CL_NAMES + CL_NAME_O[S.stage]; u8 i = 0; while (n[i]) { b[i] = (char)n[i]; i++; } b[i] = 0; txt(LX, 8, TK_R, b, 0); }
  s16 y = 20;
  if (!S.bonus) {
    if (inb(y)) { char *e = cpy(b, W_TIME); clk(e, S.tplay / 60); txt(LX, y, TK_FU, b, 0); e = cpy(b, W_PAR); clk(e, S.par); txt(RX, y, TK_FU, b, 2); }
    y += 10;
  }
  box(LX, y, RX - LX, 1, TK_EU); y += 5;
  s16 yy = y - 12;
  for (u8 i = 0; i < tally_n; i++) {
    yy += 12; if (yy - 6 >= by1 || yy + 9 <= by0) continue;
    u8 k = tally_k[i], done = i < tk_ishow;
    if (done) mask(LX - 6, yy + 3, MKI_DISC2, TK_K);   /* (the torn ring round it a few frames: a sprite, clear.c) */
    else mask(LX - 6, yy + 3, MKI_RING2, TK_EU);
    txt(LX, yy, done ? (k == TR_TIER || k == TR_ALLTK ? TK_U : TK_F) : TK_EU, ROWNM[k], 0);
    if (!done) continue;
    u16 c = tally_c[i], v = tally_v[i];
    if (k == TR_TIER) {
      char *e = b; for (u8 j = 0; j < 5; j++) *e++ = j < c ? '\x80' : ' '; *e = 0; txt(LX + 96, yy, TK_N, b, 0);
      e = b; for (u8 j = 0; j < 5; j++) *e++ = j < c ? ' ' : '\x80'; *e = 0; txt(LX + 96, yy, TK_EU, b, 0);
    } else if (k == TR_ALLTK) { char *e = u16s(b, S.tickets); *e++ = '/'; u16s(e, LV(LH_TKMAX)); txt(RX - 48, yy, TK_FU, b, 2); }
    else if (k != TR_NOMISS && k != TR_PERFECT) { char *e = u16s(b, c); e = cpy(e, W_X); u16s(e, k == TR_TOVER ? 100 : v); txt(RX - 48, yy, TK_FU, b, 2); }
    if (k == TR_TOVER) { b[0] = '-'; u16s(b + 1, v); txt(RX, yy, TK_AU, b, 2); }
    else { u32 p = k == TR_TIER ? v : (u32)c * v; char *e = b; if (p >= 65536) { e = u16s(e, (u16)(p / 1000)); p %= 1000; *e++ = '0' + (u8)(p / 100); p %= 100; *e++ = '0' + (u8)(p / 10); *e++ = '0' + (u8)(p % 10); *e = 0; } else u16s(e, (u16)p); txt(RX, yy, TK_Q, b, 2); }
  }
  if (tk_ishow >= tally_n && tk_tcs > t_end() + 20 && (tk_tcs >> 4) & 1) txt(LX, th - 12, TK_FU, W_NEXT, 0);
}


