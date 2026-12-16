/* GHOST TRAIN (NEOGEO) — the screens around the ride, as the browser version draws them (game.js drawIntro …), taken
   frame by frame by tools/ngscr.js: each frame is a list of pictures (put where the browser drew them), texts that change
   with the game (written here) and letters in a style (the round's digit). Lists are front first (spr.h). */
#include "gt.h"
#include "spr.h"
#include "gfx.h"

/* a screen picture's columns into the sprite list */
void scr_pic(u16 id, s16 x, s16 y) {
  const ScFrame *F = &SC_FR[id]; const u16 *ci = F->c; u16 k;
  x += F->dx + spr_dx; y += spr_dy;
  for (k = F->nc; k; k--, ci++, x += 16) {
    u16 i = *ci; const ScCol *c; s16 sy; SprCol *o;
    if (!i || x <= -16 || x >= 320) continue;
    c = &SC_COL[i]; sy = y + c->dy;
    if (sy >= 224 || sy + (s16)(c->n << 4) <= 0) continue;
    if (spr_ncol >= MAX_COLS) return;
    o = &spr_cols[spr_ncol++]; o->e = c->e; o->x = x; o->y = sy; o->n = (u8)c->n; o->fl = 0; o->pal = 0;
    if (sy < 16 || sy + (s16)(c->n << 4) > 216) {   /* in front of the HUD (as in the browser): the fix cells it hides. The top bar: where it
       lies on it; the bottom bar (8 px higher over the ride than the browser's, which is under the ride): only what the
       browser draws over its own bar (a picture's rows 8 px further down) */
      u8 h;
      for (h = 0; h < 2; h++) { s16 cx = x + (h << 3), t, b; u8 r;
        if (c->hv[h << 1] == 255 || cx <= -8 || cx >= 320) continue;
        t = sy + c->hv[h << 1]; b = sy + c->hv[(h << 1) + 1];
        for (r = 0; r < 4; r++) { s16 y0 = r < 2 ? r << 3 : 200 + (r << 3); if (t <= y0 + 7 && b >= y0) {   /* (the half meets one or two cells) */
          s16 k0 = cx < 0 ? 0 : cx >> 3, k1 = (cx + 7) >> 3; if (k1 > 39) k1 = 39;
          for (; k0 <= k1; k0++) hud_cov[r][k0 >> 3] |= (u8)(1 << (k0 & 7)); } } }
    }
  }
}

/* ---- texts: whole words (SC_WORD) and numbers two characters to a column (the pairs) ---- */
static const s16 (*const PAIRS[10])[3] = SC_PAIRS;
static s8 pc(char c) { const char *p = SC_PAIRC; s8 i; for (i = 0; p[i]; i++) if (p[i] == c) return i; return -1; }
static u8 slen(const char *s) { u8 n = 0; while (s[n]) n++; return n; }
static void word_at(u16 i, s16 x, s16 y) { const ScWord *w = &SC_WORD[i]; if (w->pic != 0xFFFF) scr_pic(w->pic, x + w->dx, y + w->dy); }
/* the word s[0..n) in style st, its left at x */
static u8 word_n(const char *s, u8 n, u8 st, s16 x, s16 y) {
  u16 i;
  for (i = 0; i < SC_NWORD; i++) { const ScWord *w = &SC_WORD[i]; u8 k;
    if (w->st != st) continue;
    for (k = 0; k < n && w->s[k] == s[k]; k++) { }
    if (k == n && !w->s[n]) { word_at(i, x, y); return 1; } }
  return 0;
}
/* a text as D.text puts it (al: 0 its left at x, 1 its centre, 2 its right): words, and numbers by the pair */
void scr_str(const char *s, s16 x, s16 y, u8 st, u8 al) {
  u8 n = slen(s), i = 0; s16 w = (s16)n * 8 - 1; const s16 (*P)[3] = PAIRS[st];
  x = al == 1 ? x - ((w - 1) >> 1) : al == 2 ? x - w : x;
  if (word_n(s, n, st, x, y)) return;
  while (i < n) {
    u8 j = i;
    if (P && pc(s[i]) >= 0) {
      while (j < n && pc(s[j]) >= 0) j++;
      for (; i < j; i += 2) { s8 a = pc(s[i]), b = i + 1 < j ? pc(s[i + 1]) : pc(' '); const s16 *e = P[a * 15 + b]; if (e[0] >= 0) scr_pic(e[0], x + i * 8 + e[1], y + e[2]); }
    } else {
      while (j < n && !(P && pc(s[j]) >= 0)) j++;
      word_n(s + i, j - i, st, x + i * 8, y); i = j;
    }
  }
}
/* a number into o (no 32-bit division) */
static char *num(u32 v, char *o) {
  static const u32 P10[] = {1000000000UL, 100000000UL, 10000000UL, 1000000UL, 100000UL, 10000UL, 1000UL, 100UL, 10UL, 1UL};
  u8 k, any = 0;
  for (k = 0; k < 10; k++) { char d = '0'; while (v >= P10[k]) { v -= P10[k]; d++; } if (d != '0' || any || k == 9) { *o++ = d; any = 1; } }
  *o = 0; return o;
}
static char *cat(char *o, const char *s) { while (*s) *o++ = *s++; *o = 0; return o; }
static char *clock(char *o, u16 sec) { u16 m = udiv16(sec, 60), r = sec - m * 60; o = num(m, o); *o++ = ':'; *o++ = '0' + udiv16(r, 10); *o++ = '0' + umod32_16(r, 10); *o = 0; return o; }

/* the tally's rows (game.c tally): their words */
static const char *const ROW_S[] = {"TICKETS", "GHOSTS", "BATTERY", "TIME BONUS", "GHOST BONUS", "NO MISS", "PERFECT!", "ALL TICKETS", "TIME OVER"};

/* the texts the screens leave to the NEOGEO (tag: SCT_*), at the browser's place: x the left, centre or right (al 0/1/2);
   st: the style the browser wrote it in (63: none of the word styles) */
static void scr_text(u8 tag, s16 x, s16 y, u8 st, u8 al) {
  char b[24]; Tally *T = &S.tally;
  if (tag >= SCT_LBL0) {
    u8 k = tag - SCT_LBL0, i = k & 7, r; if (i >= T->n) return; r = T->row[i];
    if (k < 8) {   /* the row's word: done (f, or u for the bonus lines) or still to come (E); the stars of the GHOST BONUS */
      u8 done = st != SCS_E_;
      word_n(ROW_S[r], slen(ROW_S[r]), done && (r == TR_GHOSTBONUS || r == TR_ALLTK) ? SCS_u : st, x, y);
      if (r == TR_GHOSTBONUS && done) { u8 j; for (j = 0; j < 5; j++) word_n("*", 1, j < T->stars ? SCS_n : SCS_E_, x + 96 + j * 8, y); }
    } else if (k < 16) {   /* how many × how much (the tickets of ALL TICKETS); none for the stamp lines and the stars */
      if (r == TR_GHOSTBONUS || r == TR_NOMISS || r == TR_PERFECT) return;
      if (r == TR_ALLTK) { char *o = num(S.tickets, b); *o++ = '/'; num(L->tkMax, o); }
      else { char *o = num(T->cnt[i], b); o = cat(o, " X "); num(r == TR_TIMEOVER ? TIME_OVER : T->pts[i], o); }
      scr_str(b, x, y, SCS_F_, al);
    } else {   /* what it is worth (TIME OVER: what it takes back) */
      if (r == TR_TIMEOVER) { b[0] = '-'; num(T->pts[i], b + 1); scr_str(b, x, y, SCS_A_, al); }
      else { num(T->cnt[i] * T->pts[i], b); scr_str(b, x, y, SCS_q, al); }
    }
    return;
  }
  switch (tag) {
  case SCT_ROUND: { u8 r = S.round < 2 ? 2 : S.round > 9 ? 9 : S.round; spr_frame_pal(F_ROUND + r - 2, x, y, 0, TXPAL0 + 2); break; }
  case SCT_NO: { char *o = cat(b, "No."); num(S.bonusRun ? 7 : S.stage + 1, o); scr_str(b, x, y, SCS_F_, al); break; }
  case SCT_NAME: { s16 w; u16 i = S.bonusRun ? N_STAGES : S.stage; (void)w; word_at(i, x, y); break; }
  case SCT_TIME: clock(cat(b, "TIME "), udiv16(S.tPlay >= 60000U ? 59999U : S.tPlay, 60)); scr_str(b, x, y, SCS_F_, al); break;
  case SCT_PAR: clock(cat(b, "PAR "), par_sec()); scr_str(b, x, y, SCS_F_, al); break;
  case SCT_CREDIT: num(S.cont, cat(b, "CREDIT ")); scr_str(b, x, y, st, al); break;
  case SCT_SCORE: {   /* D.num: six digits at least */
    char d[12], *o = cat(b, "SCORE "); u8 n = (u8)(num(S.score, d) - d), k;
    if (!S.score) return;
    for (k = n; k < 6; k++) *o++ = '0';
    cat(o, d); scr_str(b, x, y - 8, st, al); break; }   /* (just over the bottom bar, as in the browser: the bar is 8 px higher here) */
  }
}

/* frame t of a screen variant; gl: its letters (SCG_*), dg the digit they show.
   Returns the frame's dim (0..16) */
static u8 scr_put(const ScVar *v, s16 t, const u16 (*gl)[10][3], u8 dg) {
  const u16 *l; s16 i = t - v->t0; u16 n;
  if (i < 0) return 0;
  if (i >= (s16)v->nt) return 0;
  l = v->dl + v->at[i]; n = *l++;
  for (; n; n--) {
    const s16 *e = v->tri + mulu16(*l++, 3); u16 w = (u16)e[0];
    if (w & 0x8000) scr_text(w & 127, e[1], e[2], (w >> 7) & 63, (w >> 13) & 3);
    else if (w & 0x4000) { const u16 *g = gl[w & 255][dg]; scr_pic(g[0], e[1] + (s16)g[1], e[2] + (s16)g[2]); }
    else scr_pic(w, e[1], e[2]);
  }
  return v->dim ? v->dim[i] : 0;
}

/* STAGE CLEAR (game.js drawClear) over the ride rolling on, the ride dimmed */
void scr_clear(void) {
  Tally *T = &S.tally; u8 n = T->n, stamp = n && (T->row[n - 1] == TR_NOMISS || T->row[n - 1] == TR_PERFECT), v;
  if (S.tut) return;
  if (S.bonusRun) v = stamp ? SCV_CLEAR_B2S : SCV_CLEAR_B1;
  else v = stamp ? SCV_CLEAR_N4S + (n < 4 ? 0 : n > 7 ? 3 : n - 4) : SCV_CLEAR_N3 + (n < 3 ? 0 : n > 7 ? 4 : n - 3);
  pal_dim = scr_put(&SCV_CLEAR[v], S.t, 0, 0);
}
/* CONTINUE? over the ride, dimmed (game.js drawContinue): YES or NO picked */
void scr_continue(void) { pal_dim = scr_put(&SCV_CONTINUE[S.cs ? SCV_CONTINUE_CS1 : SCV_CONTINUE_CS0], S.t, 0, 0); }
/* GAME OVER over the ride (game.js drawOver; not the ending's THE END) */
void scr_over(void) { if (!S.fin) pal_dim = scr_put(&SCV_OVER[0], S.t, 0, 0); }
/* the stage card over the ride (game.js drawIntro): the stage's take, fresh or after a miss, round 1 or later */
void scr_intro(void) {
  const ScVar *v; u8 again;
  if (S.tut) return;
  if (S.bonusRun) v = &SCV_INTRO[SCV_INTRO_BONUS];
  else { again = S.miss != 0; v = &SCV_INTRO[S.stage * 4 + (again ? 2 : 0) + (S.round > 1)]; }
  scr_put(v, S.t, SCG_INTRO, S.round > 9 ? 9 : S.round);
}
