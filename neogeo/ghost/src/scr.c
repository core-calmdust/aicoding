/* GHOST TRAIN (NEOGEO) — the screens around the ride, as the browser version draws them (game.js drawIntro …), taken
   frame by frame by tools/ngscr.js: each frame is a list of pictures (put where the browser drew them), texts that change
   with the game (written here) and letters in a style (the round's digit). Lists are front first (spr.h). */
#include "gt.h"
#include "spr.h"
#include "gfx.h"
/* the set of tables in use: the screens over the ride (data/scrdat.c, the first P ROM) or the front screens (P ROM bank 1,
   data/bank1/scrfront.c: only while bank 1 is in, scr_front) */
static const s16 (*const PAIRS_SC[SC_NSTYLE])[3] = SC_PAIRS, (*const PAIRS_FB[SC_NSTYLE])[3] = FB_PAIRS;
static const ScFrame *T_FR = SC_FR; static const ScCol *T_COL = SC_COL; static const ScWord *T_WORD = SC_WORD; static u16 T_NWORD = SC_NWORD;
static const s16 (*const *PAIRS)[3] = PAIRS_SC;
static u8 tables_front;
static void tables(u8 front) {
  tables_front = front;
  if (front) { T_FR = FB_FR; T_COL = FB_COL; T_WORD = FB_WORD; T_NWORD = FB_NWORD; PAIRS = PAIRS_FB; }
  else { T_FR = SC_FR; T_COL = SC_COL; T_WORD = SC_WORD; T_NWORD = SC_NWORD; PAIRS = PAIRS_SC; }
}

/* a screen picture's columns into the sprite list (spra.s, which leaves each column's id in its pad2); over the ride,
   in front of the HUD (as in the browser), the fix cells they hide (scr_cov, which leaves those in pad2 for scr_cov2) */
void scr_pic_f(const ScFrame *F, const ScCol *cols, s16 x, s16 y);
void scr_cov(SprCol *o, u16 n, const ScCol *cols); void scr_cov2(const SprCol *o, u16 n);
void scr_pic(u16 id, s16 x, s16 y) {
  u16 n0 = spr_ncol;
  scr_pic_f(&T_FR[id], T_COL, x, y);
  if (!tables_front && spr_ncol > n0) scr_cov(spr_cols + n0, spr_ncol - n0, T_COL);
}

/* ---- texts: whole words (SC_WORD) and numbers two characters to a column (the pairs) ---- */
/* a character's place in SC_PAIRC (-1: none), by a table built once (the texts are plain ASCII) */
static s8 pc_t[96]; static u8 pc_ready;
static void pc_build(void) { if (!pc_ready) { const char *p = SC_PAIRC; u8 i; memset(pc_t, 0xFF, sizeof pc_t); for (i = 0; p[i]; i++) pc_t[p[i] - 32] = (s8)i; pc_ready = 1; } }
#define PCT(ch) pc_t[(u8)(ch) - 32]
#define PC_SP 10   /* (' ' in SC_PAIRC) */
_Static_assert(SC_NPC == 16, "the pairs: 16 a row");
static u8 slen(const char *s) { u8 n = 0; while (s[n]) n++; return n; }
static void word_at(u16 i, s16 x, s16 y) { const ScWord *w = &T_WORD[i]; if (w->pic != 0xFFFF) scr_pic(w->pic, x + w->dx, y + w->dy); }
/* the word s[0..n) in style st, its left at x */
/* the front screens' words found fast (the best 10 writes thirty names and numbers a frame): a letter by its slot, the
   few longer words in a short list. Built once, the first time the front tables are up */
static u16 fr_let[SC_NSTYLE][32]; static u8 fr_multi[24], fr_nmulti, fr_ready;
static s8 let_slot(char c) { return c >= 'A' && c <= 'Z' ? c - 'A' : c == '&' ? 26 : c == '*' ? 27 : c == '.' ? 28 : c == '-' ? 29 : -1; }
static void fr_build(void) {
  u16 i; memset(fr_let, 0xFF, sizeof fr_let); fr_nmulti = 0;
  for (i = 0; i < T_NWORD; i++) { const ScWord *w = &T_WORD[i];
    if (w->s[1]) { if (fr_nmulti < sizeof fr_multi) fr_multi[fr_nmulti++] = (u8)i; }
    else { s8 k = let_slot(w->s[0]); if (k >= 0 && w->st < SC_NSTYLE) fr_let[w->st][k] = i; } }
  fr_ready = 1;
}
static u8 sc_ix[SC_NWORD], sc_at[SC_NSTYLE + 1], sc_ready;   /* the words over the ride by style: sc_ix[sc_at[st] .. sc_at[st + 1]) */
static void sc_build(void) {
  u8 st, n = 0; u16 i;
  for (st = 0; st < SC_NSTYLE; st++) { sc_at[st] = n; for (i = 0; i < SC_NWORD; i++) if (SC_WORD[i].st == st) sc_ix[n++] = (u8)i; }
  sc_at[SC_NSTYLE] = n; sc_ready = 1;
}
static u8 word_n(const char *s, u8 n, u8 st, s16 x, s16 y) {
  u16 i;
  if (tables_front) {
    if (!fr_ready) fr_build();
    if (n == 1) { s8 k = let_slot(s[0]); if (k < 0 || fr_let[st][k] == 0xFFFF) return 0; word_at(fr_let[st][k], x, y); return 1; }
    for (i = 0; i < fr_nmulti; i++) { const ScWord *w = &T_WORD[fr_multi[i]]; u8 k;
      if (w->st != st) continue;
      for (k = 0; k < n && w->s[k] == s[k]; k++) { }
      if (k == n && !w->s[n]) { word_at(fr_multi[i], x, y); return 1; } }
    return 0;
  }
  /* the screens over the ride: only the words of the style (sc_ix, built once: the STAGE CLEAR tally looked a dozen
     words a frame up among all of them, a third of a frame; こあ 2026-12-16「時々パフォーマンスが落ちる」) */
  if (!n || st >= SC_NSTYLE) return 0;
  if (!sc_ready) sc_build();
  { const u8 *p = sc_ix + sc_at[st], *pe = sc_ix + sc_at[st + 1]; char c0 = s[0];
    for (; p < pe; p++) { const ScWord *w = &SC_WORD[*p]; u8 k;
      if (w->s[0] != c0) continue;
      for (k = 1; k < n && w->s[k] == s[k]; k++) { }
      if (k >= n && !w->s[n]) { word_at(*p, x, y); return 1; } } }
  return 0;
}
/* a text as D.text puts it (al: 0 its left at x, 1 its centre, 2 its right): words, and numbers by the pair */
void scr_str(const char *s, s16 x, s16 y, u8 st, u8 al) {
  u8 n = slen(s), i = 0; s16 w = (s16)n * 8 - 1; const s16 (*P)[3] = PAIRS[st]; s8 c[40];
  if (n > sizeof c) n = sizeof c;
  pc_build(); for (i = 0; i < n; i++) c[i] = P ? PCT(s[i]) : -1;   /* (each character's place among the pairs, once) */
  x = al == 1 ? x - ((w - 1) >> 1) : al == 2 ? x - w : x;
  if (c[0] < 0 && word_n(s, n, st, x, y)) return;   /* (a whole word: none starts with a number's character) */
  i = 0;
  while (i < n) {
    u8 j = i;
    if (c[i] >= 0) {
      while (j < n && c[j] >= 0) j++;
      for (; i < j; i += 2) { s8 a = c[i], b = i + 1 < j ? c[i + 1] : PC_SP; const s16 *e = P[(a << 4) + b]; if (e[0] >= 0) scr_pic(e[0], x + (i << 3) + e[1], y + e[2]); }
      i = j;   /* (an odd run: its last one went with a space) */
    } else {
      while (j < n && c[j] < 0) j++;
      if (!word_n(s + i, j - i, st, x + (i << 3), y)) { u8 k; for (k = i; k < j; k++) word_n(s + k, 1, st, x + (k << 3), y); }   /* (a name: letter by letter) */
      i = j;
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
/* D.num: six digits at least */
static char *num6(char *o, u32 v) { char d[12]; u8 n = (u8)(num(v, d) - d), k; for (k = n; k < 6; k++) *o++ = '0'; return cat(o, d); }
static char *clock(char *o, u16 sec) { u16 m = udiv16(sec, 60), r = sec - m * 60; o = num(m, o); *o++ = ':'; *o++ = '0' + udiv16(r, 10); *o++ = '0' + umod32_16(r, 10); *o = 0; return o; }

/* the tally's rows (game.c tally): their words */
static const char *const ROW_S[] = {"TICKETS", "GHOSTS", "BATTERY", "TIME BONUS", "GHOST BONUS", "NO MISS", "PERFECT!", "ALL TICKETS", "TIME OVER"};

/* the texts the screens leave to the NEOGEO (tag: SCT_*), at the browser's place: x the left, centre or right (al 0/1/2);
   st: the style the browser wrote it in (63: none of the word styles) */
static void scr_text(u8 tag, s16 x, s16 y, u8 st, u8 al) {
  char b[24]; Tally *T = &S.tally;
  if (tag >= SCT_LBL0 && tag < SCT_LBL0 + 24) {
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
  case SCT_HILINE: {   /* the title: NORMAL nnnnnn  ARCADE nnnnnn */
    char *o = cat(b, "NORMAL "); o = num6(o, sav_scores(GM_NORMAL)[0].s); o = cat(o, "  ARCADE "); num6(o, sav_scores(GM_ARCADE)[0].s);
    scr_str(b, x, y, SCS_x_0, al); break; }
  case SCT_HSR: case SCT_HSN: case SCT_HSS: {   /* a row of the best 10: its rank, name, score (7 digits); the top three in gold,
       silver, bronze, the new one blinking */
    u8 r = (u8)udiv16(y - 36, 17), c; ScoreRow *R = &sav_scores(FS.board)[r];
    static const u8 TOP[3] = { SCS_m_0, SCS_E__0, SCS_n_0 };
    c = FS.hl == r ? ((S.t >> 3) & 1 ? SCS_m_0 : SCS_7_0) : r < 3 ? TOP[r] : SCS_6_0;
    if (tag == SCT_HSR) { b[0] = r == 9 ? '1' : ' '; b[1] = r == 9 ? '0' : '1' + r; b[2] = '.'; b[3] = 0; }
    else if (tag == SCT_HSN) { b[0] = R->n[0]; b[1] = R->n[1]; b[2] = R->n[2]; b[3] = 0; }
    else { char d[12]; u8 n = (u8)(num(R->s, d) - d), k; char *o = b; for (k = n; k < 7; k++) *o++ = '0'; cat(o, d); }
    scr_str(b, x, y, c, al); break; }
  case SCT_BEST: {   /* the select's plate: the mode's best */
    char *o = cat(b, "BEST "); num6(o, sav_scores(FS.sel == 0 ? GM_EASY : FS.sel == 2 ? GM_ARCADE : GM_NORMAL)[0].s);
    scr_str(b, x, y, SCS_m_1, al); break; }
  case SCT_MROUND: { char *o = cat(b, "ROUND "); num(S.round, o); scr_str(b, x, y, SCS_x_0, al); break; }   /* the map's round */
  case SCT_ESCORE: num6(cat(b, "SCORE "), S.score); scr_str(b, x, y, st, al); break;   /* the name entry's, THE END's */
  case SCT_ELTR: {   /* the name entry's letters (twice the size): the one being written blinks */
    u8 i = (u8)udiv16(x - 136, 20); b[0] = S.name[i]; b[1] = 0;
    scr_str(b, x, y, i == S.ni && (S.t >> 3) & 1 ? SCS_m_0_2 : SCS_7_0_2, al); break; }
  case SCT_CREDIT:   /* (coin play: the credits in the cabinet, blinking quickly while YES waits for one; core.js contN) */
    if (svc_coinop() && svc_flash() && (S.t >> 2) & 1) break;
    num(svc_coinop() ? svc_credits() : S.cont, cat(b, "CREDIT ")); scr_str(b, x, y, st, al); break;
  case SCT_START:   /* the title's PUSH START or INSERT COIN (core.js startTxt): every other 32 frames, every other 4 while asked for */
    if ((svc_flash() ? (S.t >> 2) : (S.t >> 5)) & 1) break;
    scr_str(svc_coinop() && !svc_credits() ? "INSERT COIN" : "PUSH START", x, y, st, al); break;
  case SCT_COIN: {   /* FREE PLAY or CREDIT nn, and over it the rank when the DIFFICULTY is not LEVEL-4 (core.js coinTxt, rankTxt) */
    static const char *const RK[8] = { "RANK 1 EASIEST", "RANK 2 EASIER", "RANK 3 EASY", "", "RANK 5 HARD", "RANK 6 HARDER", "RANK 7 VERY HARD", "RANK 8 HARDEST" };
    if (svc_diff() != 3) scr_str(RK[svc_diff() & 7], x, y - 10, st, al);
    if (svc_coinop()) { char *o = cat(b, "CREDIT "); u8 k = svc_credits(); *o++ = '0' + k / 10; *o++ = '0' + k % 10; *o = 0; scr_str(b, x, y, st, al); }
    else scr_str("FREE PLAY", x, y, st, al);
    break; }
  case SCT_SCORE: {   /* D.num: six digits at least */
    char d[12], *o = cat(b, "SCORE "); u8 n = (u8)(num(S.score, d) - d), k;
    if (!S.score) return;
    for (k = n; k < 6; k++) *o++ = '0';
    cat(o, d); scr_str(b, x, y - 8, st, al); break; }   /* (just over the bottom bar, as in the browser: the bar is 8 px higher here) */
  }
}

/* frame t of a screen variant; gl: its letters (SCG_*), dg the digit they show.
   Returns the frame's dim (0..16) */
static s16 sx_, sy_;   /* where a part goes (scr_part): added to all it holds */
static u8 put_hold;
/* the run of texts of a frame's list kept as they were (tx_key: what they show, 0 none): the sprite list is built in
   two buffers in turn, so when the buffer's texts of two frames ago stand at the same place and show the same, they are
   still there and the list just steps over them (the best 10: thirty texts a frame, more than a frame's work) */
typedef struct { const SprCol *buf; u16 key, at, n, fr; } TxMemo;   /* (fr: the list it went in, spr_frames) */
static TxMemo txm[2]; static u16 tx_key;
/* The cards over the ride (the stage card, STAGE CLEAR, CONTINUE?, GAME OVER) are the first thing in the frame's list
   (draw_play), and from one frame to the next they mostly show the same: their columns, worked out two frames ago in
   the same buffer, are still there. ov_key: what the card shows this frame (its frame of the list and the numbers it
   writes; 0: not a card); a frame that shows the same as the buffer's last steps over them (and hides the same HUD
   cells), so that the tally's texts are not worked out again every frame (こあ 2026-12-16「時々パフォーマンスが落ちる」:
   STAGE CLEAR ran at half speed) */
typedef struct { const SprCol *buf; const s16 *tri; u32 key; u16 n, fr; u8 cov[20]; } OvMemo;
static OvMemo ovm[2]; static u32 ov_key; extern u16 spr_frames;
static u32 ov_hash(const void *p, u16 n, u32 h) { const u8 *b = (const u8 *)p; for (; n; n--) h = ((h << 5) | (h >> 27)) ^ *b++; return h; }
/* And when the card's frame of the list is not the same (a ghost floats by, a stamp flies in, a number counts up), most
   of it still is. So a card is laid out from its texts: the pictures behind all of them (card_kb: the board, the
   title's glow, the ghosts of the card) go from column card_h on, and the texts and what is in front of them from
   card_h down (its last one ends at card_h, the one before it where that one starts, and so on; blank columns below
   the screen before its front). A stamp flying in over STAGE CLEAR (three columns one frame and two the next) or a ghost
   behind it coming and going no longer moves the hundred columns of the tally to other sprites every frame, which the
   V-blank rewrote (こあ 2026-12-16「可能な限り最適化を」). And an entry that stands where it stood two lists ago in this
   buffer, showing the same, is kept as it is (only the HUD cells it hides set again): a picture's is marked in t0
   (unused for a picture's column) with its entry + 1 (on its last column in front of the texts, its first behind them),
   the rest of its columns 0xFFFF; a text's with what it shows (text_key, 0x8000 up), so that a count going up writes
   that one number again, not all thirty; any other column of the card 0. What changes in front of the texts goes into
   the columns past the end first (scr_pic writes forward), then down into its place. A card whose texts and front
   need more than card_h this time is laid out the plain way, front first */
static u16 card_h, card_fr;
static void cols_down(u16 to, u16 from, u16 c) {   /* (to < from: ascending) */
  u32 *d = (u32 *)(spr_cols + to); const u32 *f = (const u32 *)(spr_cols + from);
  for (; c; c--) { *d++ = *f++; *d++ = *f++; *d++ = *f++; *d++ = *f++; }
}
/* what a card's text shows, for keeping its columns (0: not kept, worked out every time): its entry of the card (where,
   which, how) and what it reads of the game, each times its own odd number and summed (no hash: a value that steps by
   less than 32768 between two lists never gives the same key, so a counting number is never kept stale) */
#define TK(v, k) (u16)mulu16((u16)(v), k)
static u16 text_key(u16 li, u8 tag) {
  u16 h = TK(li, 0x4E35);
  if (tag >= SCT_LBL0 && tag < SCT_LBL0 + 24) {
    const Tally *T = &S.tally; u8 i = (tag - SCT_LBL0) & 7;
    h += TK(T->row[i] + (i < T->n ? 0x100 : 0), 0x2F1B) + TK(T->cnt[i], 0x13A7) + TK(T->pts[i], 0x0E5D) + TK(T->pts[i] >> 16, 0x3B09)
       + TK(T->stars, 0x1D73) + TK(S.tickets, 0x2A95);
  } else switch (tag) {
    case SCT_ROUND: h += TK(S.round, 0x2F1B); break;
    case SCT_NO: case SCT_NAME: case SCT_PAR: h += TK(S.stage + (S.bonusRun ? 0x100 : 0), 0x2F1B); break;
    case SCT_TIME: h += TK(S.tPlay, 0x2F1B); break;
    case SCT_SCORE: h += TK(S.score, 0x2F1B) + TK(S.score >> 16, 0x13A7); break;
    default: return 0;   /* (the credits blink, and the rest are not on a card) */
  }
  h |= 0x8000; return h == 0xFFFF ? 0 : h;
}
/* the card's entries from kb on are pictures only, behind all its texts (the board, the title's glow, the ghosts) */
static u16 card_kb(const ScVar *v, const u16 *l, u16 n) {
  while (n && !(v->tri[mulu16(l[n - 1], 3)] & 0xC000)) n--;
  return n;
}
static void card_one(const s16 *e, u16 w, const u16 (*gl)[10][3], u8 dg) {
  if (w & 0x8000) scr_text(w & 127, e[1], e[2], (w >> 7) & 63, (w >> 13) & 3);
  else if (w & 0x4000) { const u16 *g = gl[w & 255][dg]; scr_pic(g[0], e[1] + (s16)g[1], e[2] + (s16)g[2]); }
  else scr_pic(w, e[1], e[2]);
}
static u8 card_put(const ScVar *v, const u16 *l, u16 n, const u16 (*gl)[10][3], u8 dg, u16 em_n) {
  u16 H = card_h, cur = H, kb = card_kb(v, l, n), k, E;
  if (!H || H > MAX_COLS - 64) return 0;
  /* the pictures behind the texts, from H on: a picture that starts where it started two lists ago, the same entry, is kept */
  spr_ncol = H;
  for (k = kb; k < n; k++) {
    const s16 *e = v->tri + mulu16(l[k], 3); u16 w = (u16)e[0], mk = l[k] + 1, p = spr_ncol, j;
    if (p < em_n && spr_cols[p].e && spr_cols[p].t0 == mk) {
      j = p + 1; while (j < em_n && spr_cols[j].t0 == 0xFFFF) j++;
      scr_cov2(spr_cols + p, j - p); spr_ncol = j; continue;
    }
    if (p > MAX_COLS - 64) return 0;
    card_one(e, w, gl, dg);
    if (spr_ncol > p) { spr_cols[p].t0 = mk; for (j = p + 1; j < spr_ncol; j++) spr_cols[j].t0 = 0xFFFF; }
  }
  E = spr_ncol;
  /* the texts and what is in front of them, from H down: its last (backmost) one ends at H, the one before it where that one starts, ... */
  for (k = kb; k--; ) {
    const s16 *e = v->tri + mulu16(l[k], 3); u16 w = (u16)e[0], mk = l[k] + 1, c, j;
    if (w & 0x8000) mk = text_key(l[k], w & 127);   /* (a text: kept when it shows the same) */
    else if (w & 0x4000) mk = 0;   /* (a glyph: the digit it shows is not in its entry) */
    if (mk && cur && cur <= em_n && spr_cols[cur - 1].e && spr_cols[cur - 1].t0 == mk) {   /* (kept) */
      j = cur - 1; while (j && spr_cols[j - 1].t0 == 0xFFFF) j--;
      scr_cov2(spr_cols + j, cur - j); cur = j; continue;
    }
    spr_ncol = E;   /* (worked out past the end, then moved down into its place) */
    if (w & 0xC000) { for (j = E; j < E + 32; j++) spr_cols[j].pad2 = 0x8000; }   /* (a text's columns that are not a screen picture's hide no HUD cell) */
    card_one(e, w, gl, dg);
    c = spr_ncol - E;
    if (c > cur || spr_ncol >= MAX_COLS) {   /* (more than H this time: more next time) */
      card_h = H + 16 > MAX_COLS - 64 ? MAX_COLS - 64 : H + 16; return 0; }
    if (!c) continue;
    cur -= c; cols_down(cur, E, c);
    for (j = cur; j < cur + c - 1; j++) spr_cols[j].t0 = 0xFFFF;
    spr_cols[j].t0 = mk;   /* (a glyph's, or a text's not kept: 0) */
  }
  { u32 *o = (u32 *)spr_cols; for (k = cur; k; k--) { *o++ = 0; *o++ = 0; *o++ = 0x00F00100UL; *o++ = 0; } }   /* (blank, below the screen) */
  spr_ncol = E;
  return 1;
}
static u8 scr_put(const ScVar *v, s16 t, const u16 (*gl)[10][3], u8 dg) {
  const u16 *l; s16 i = t - v->t0; u16 n; TxMemo *m = 0; u8 skip = 0, tx_done = 0; OvMemo *om = 0;
  if (i < 0) return 0;
  if (i >= (s16)v->nt) return 0;
  l = v->dl + v->at[i]; n = *l++;
  if (ov_key && !spr_ncol && !spr_dx && !spr_dy && !sx_ && !sy_) {
    u32 key = ov_hash(&l, sizeof l, ov_key) | 1; u8 same, k;
    om = ovm[0].buf == spr_cols ? &ovm[0] : ovm[1].buf == spr_cols ? &ovm[1] : ovm[0].buf ? &ovm[1] : &ovm[0];
    same = om->buf == spr_cols && om->fr == (u16)(spr_frames - 2) && om->tri == v->tri;   /* (this buffer's columns: the card's two lists ago) */
    if ((u16)(spr_frames - card_fr) > 2) card_h = 0;   /* (a card again after none: its size found anew) */
    card_fr = spr_frames;
    if (same && om->key == key) { spr_ncol = om->n; om->fr = spr_frames; for (k = 0; k < 20; k++) ((u8 *)hud_cov)[k] |= om->cov[k]; return v->dim ? v->dim[i] : 0; }
    om->buf = spr_cols; om->tri = v->tri; om->key = 0;
    for (k = 0; k < 20; k++) om->cov[k] = ((u8 *)hud_cov)[k];
    ov_key = key;
    if (card_put(v, l, n, gl, dg, same ? om->n : 0)) goto done;
    spr_ncol = 0; for (k = 0; k < 20; k++) ((u8 *)hud_cov)[k] = om->cov[k];   /* (the plain way) */
  }
  { u16 kb = om ? card_kb(v, l, n) : 0, fa = 0xFFFF, ix = 0;
  for (; n; n--) {
    if (om && ix++ == kb) fa = spr_ncol;   /* (the columns the texts and what is in front of them took) */
    if (put_hold && n <= 3) spr_hold(4 + n, 0);   /* (the screen's backmost layers keep their sprite numbers while what is in front comes and goes) */
    const s16 *e = v->tri + mulu16(*l++, 3); u16 w = (u16)e[0];
    if (tx_key) {
      if ((w & 0x8000) && !m && !tx_done) {
        u16 key = tx_key; const u16 *q = l - 1, *qe = l + n - 1;   /* (and where they are: the run's entries) */
        for (; q < qe && (v->tri[mulu16(*q, 3)] & 0x8000); q++) key = (u16)((key << 3) | (key >> 13)) ^ *q;
        key |= 0x8000;
        m = txm[0].buf == spr_cols ? &txm[0] : txm[1].buf == spr_cols ? &txm[1] : txm[0].buf ? &txm[1] : &txm[0];
        if (!om && m->buf == spr_cols && m->fr == (u16)(spr_frames - 2) && m->key == key && m->at == spr_ncol) { spr_ncol += m->n; skip = 1; m->fr = spr_frames; }
        else { m->buf = spr_cols; m->key = om ? 0 : key; m->at = spr_ncol; m->fr = spr_frames; }
      } else if (!(w & 0x8000) && m) { if (!skip) m->n = spr_ncol - m->at; m = 0; skip = 0; tx_done = 1; }   /* (the texts' run is over) */
      if (skip && (w & 0x8000)) continue;
    }
    if (w & 0x8000) scr_text(w & 127, e[1] + sx_, e[2] + sy_, (w >> 7) & 63, (w >> 13) & 3);
    else if (w & 0x4000) { const u16 *g = gl[w & 255][dg]; scr_pic(g[0], e[1] + (s16)g[1] + sx_, e[2] + (s16)g[2] + sy_); }
    else scr_pic(w, e[1] + sx_, e[2] + sy_);
  }
  if (m && !skip) m->n = spr_ncol - m->at;
  if (om) {   /* (laid out the plain way: next time from H, the columns the texts and what is in front of them took and some; none of them taken as a kept picture) */
    u16 j; for (j = 0; j < spr_ncol; j++) if (spr_cols[j].e) spr_cols[j].t0 = 0;
    if (fa == 0xFFFF) fa = spr_ncol;   /* (all of them texts or in front of one) */
    if (fa + 8 > card_h) card_h = fa + 8;
  } }
done:
  if (om) { u8 k; om->key = ov_key; om->n = spr_ncol; om->fr = spr_frames; for (k = 0; k < 20; k++) om->cov[k] = ((u8 *)hud_cov)[k] & ~om->cov[k]; }
  return v->dim ? v->dim[i] : 0;
}
/* what a card over the ride writes (its numbers): the memo's key */
static u32 ov_state(void) {
  u32 h = ov_hash(&S.tally, sizeof S.tally, 0x9E37u);
  h = ov_hash(&S.tickets, 1, h); h = ov_hash(&S.tPlay, sizeof S.tPlay, h); h = ov_hash(&S.cont, sizeof S.cont, h);
  h = ov_hash(&S.cs, sizeof S.cs, h); h = ov_hash(&S.round, sizeof S.round, h); h = ov_hash(&S.stage, sizeof S.stage, h);
  h = ov_hash(&S.bonusRun, 1, h); h = ov_hash(&S.miss, 1, h); h = ov_hash(&S.score, sizeof S.score, h);
  return h | 1;
}
/* a card over the ride: its key for the whole card (ov_key) and for its run of texts (tx_key: the texts come after the
   card's lights and glows, which change every frame) */
static void ov_on(void) {
#ifdef NOMEMO
  return;
#endif
  { u32 h = ov_state(); ov_key = h; tx_key = (u16)(h ^ (h >> 16)) | 0x8000; } }
/* frame i (from 0, held at its last) of a part, moved by (dx, dy) */
static void scr_part(const ScVar *v, s16 i, s16 dx, s16 dy) {
  if (i >= (s16)v->nt) i = v->nt - 1;
  sx_ = dx; sy_ = dy; scr_put(v, v->t0 + i, 0, 0); sx_ = sy_ = 0;
}

/* STAGE CLEAR (game.js drawClear) over the ride rolling on, the ride dimmed */
void scr_clear(void) {
  Tally *T = &S.tally; u8 n = T->n, stamp = n && (T->row[n - 1] == TR_NOMISS || T->row[n - 1] == TR_PERFECT), v;
  if (S.tut) return;
  if (S.bonusRun) v = stamp ? SCV_CLEAR_B2S : SCV_CLEAR_B1;
  else v = stamp ? SCV_CLEAR_N4S + (n < 4 ? 0 : n > 7 ? 3 : n - 4) : SCV_CLEAR_N3 + (n < 3 ? 0 : n > 7 ? 4 : n - 3);
  ov_on(); pal_dim = scr_put(&SCV_CLEAR[v], S.t, 0, 0); ov_key = 0; tx_key = 0;
}
/* CONTINUE? over the ride, dimmed (game.js drawContinue): YES or NO picked */
void scr_continue(void) { ov_on(); pal_dim = scr_put(&SCV_CONTINUE[S.cs ? SCV_CONTINUE_CS1 : SCV_CONTINUE_CS0], S.t, 0, 0); ov_key = 0; tx_key = 0; }
/* GAME OVER over the ride (game.js drawOver; not the ending's THE END) */
void scr_over(void) { if (!S.fin) { ov_on(); pal_dim = scr_put(&SCV_OVER[0], S.t, 0, 0); ov_key = 0; tx_key = 0; } }
/* the stage card over the ride (game.js drawIntro): the stage's take, fresh or after a miss, round 1 or later */
void scr_intro(void) {
  const ScVar *v; u8 again;
  if (S.tut) return;
  if (S.bonusRun) v = &SCV_INTRO[lang_ja ? SCV_INTRO_BONUSJ : SCV_INTRO_BONUS];
  else { again = S.miss != 0; v = &SCV_INTRO[(lang_ja ? SCV_INTRO_S0J : 0) + S.stage * 4 + (again ? 2 : 0) + (S.round > 1)]; }   /* (the Japanese takes after the English, in the same order) */
  ov_on(); scr_put(v, S.t, SCG_INTRO, S.round > 9 ? 9 : S.round); ov_key = 0; tx_key = 0;
}

/* ---------------- the front screens (their own palettes: main.c) ---------------- */
/* the attract (game.js drawAttract) */
static void scr_attract(void) {
  if (S.mode == M_TITLE) { put_hold = 0; scr_part(&SCV_TITLE[lang_ja ? SCV_TITLE_LJA : SCV_TITLE_LEN], 0, 0, 0); put_hold = 1; scr_put(&SCV_TITLE[SCV_TITLE_TITLE], S.t, 0, 0); }   /* (the language, left/right: in front) */
  else if (S.mode == M_CAST) scr_put(&SCV_CAST[lang_ja ? SCV_CAST_CASTJ : SCV_CAST_CAST], S.t, 0, 0);
  else {
    tx_key = 0x100 | (FS.board << 6) | (FS.hl < 10 ? ((FS.hl << 1 | ((S.t >> 3) & 1)) + 2) : 0);
    sy_ = 12;   /* (the list 12 px lower than the browser's 8 px cut: as much room above BEST 10 as below 10th, こあ 2026-12-16) */
    scr_put(&SCV_SCORES[FS.board == GM_ARCADE ? SCV_SCORES_ARCADE : FS.board == GM_EASY ? SCV_SCORES_EASY : SCV_SCORES_NORMAL], S.t, 0, 0);
    sy_ = 0; tx_key = 0;
  }
}
/* the mode select (select.js draw), front to back: the clock, the hint, the ride's plate and the peep-show window, the
   confirm's scene (or Stella and the tickets), the booth, the sign, the midway. Each part at its place once in; the
   sliding in, the cursor, the chosen ticket's lift here. The sign and the clock 4 px lower, the hint 4 px higher than
   the browser's (the NEOGEO shows 224 of its 240 rows) */
static const s8 HOP[8] = { 0, 3, 6, 7, 8, 7, 6, 3 };   /* round(sin(since / 8 × π) × 8) */
static void scr_select(void) {
  const ScVar *V = SCV_SEL; s16 t = S.t, since = FS.selT < 0 ? 999 : t - FS.selT;
  s16 dy = (s16)(((s32)(256 - ez_out(ez_k(t, 2, 16))) * 200) >> 8);
  s16 sdy = -(s16)(((s32)(256 - ez_out(ez_k(t, 0, 18))) * 50 + 128) >> 8);
  s16 ek = ez_out(ez_k(t, 8, 26)), vy = (s16)(((s32)(256 - ek) * 200) >> 8);
  u8 sel = FS.sel, show = since < 9 ? FS.old : sel;
  { u16 lim = svc_sel_frames();   /* (the DIP's SELECT TIME: the browser's 20 s clock from where 10 s are left; 30 s holds it full for the first 10; none, no clock) */
    if (lim && !(FS.go && !FS.forced)) scr_part(&V[SCV_SEL_CLOCK], lim <= 1200 ? 1200 - lim + FS.clk : FS.clk < 600 ? 0 : FS.clk - 600, 0, 4); }
  if (!FS.go) scr_part(&V[SCV_SEL_HINT], t & 31, 0, -4);
  if (ek >= 256) {
    if (sel < 3) scr_part(&V[SCV_SEL_PLATE0 + sel], 0, 0, 0);
    else if (sav_tut()) scr_part(&V[SCV_SEL_PLATE3D], 0, 0, 0);
    else scr_part(&V[SCV_SEL_PLATE3], t & 31, 0, 0);
  }
  scr_part(&V[SCV_SEL_CURT], since > 18 ? 18 : since, 0, vy);
  scr_part(&V[SCV_SEL_RIDE0 + show], t, 0, vy);
  scr_part(&V[SCV_SEL_VFRAME], umod32_16(t, 12), 0, vy);
  if (FS.go) { scr_part(&V[SCV_SEL_GO0 + sel], FS.go, 0, dy); pal_dim = (u8)((16 * ez_k(FS.go, 30, 50)) >> 8); }
  else {
    s8 i;
    if (ez_out(ez_k(t, 4, 20)) > 128) {   /* Stella, the cursor: on the chosen row, hopping when it changed */
      s16 cy = (s16)((muls16(sel_cur(), 38) + 128) >> 8), moving = since < 8;
      scr_part(&V[moving ? SCV_SEL_LUMIJ : SCV_SEL_LUMI], 0, 0, dy + cy - (moving ? HOP[since] : 0));
    }
    for (i = 3; i >= 0; i--) {   /* the tickets, the last in front; the chosen one lifted, a sheen across it */
      u8 on = i == sel; s16 x = (s16)(((s32)(256 - ez_out(ez_k(t, 4 + i * 5, 20 + i * 5))) * 240) >> 8);
      if (x > 320) continue;
      if (on) x += (s16)((ez_back(since > 14 ? 256 : ez_k(since, 0, 14)) * 4 + 128) >> 8) - 4;
      scr_part(&V[(on ? SCV_SEL_TKON0 : SCV_SEL_TKOFF0) + i], on ? umod32_16(t, 110) : 0, x, dy);
    }
  }
  spr_hold(5, 0); scr_part(&V[SCV_SEL_BOOTH], 0, 0, dy);
  spr_hold(6, 0); scr_part(&V[SCV_SEL_SIGN], t <= 295 ? t : 43 + umod32_16(t - 43, 252), 0, sdy + 4);
  spr_hold(7, 0); scr_part(&V[SCV_SEL_BG], t, 0, 0);
}
/* the story's panel (game.js drawStory): the opening's three, the ending's two; full: when its text is all out */
s16 scr_story_full(void) { return STORY_FULL[(S.mode == M_ENDING ? 3 : 0) + S.sp]; }
static void scr_story(void) { scr_put(&SCV_STORY[(lang_ja ? SCV_STORY_O0J : 0) + (S.mode == M_ENDING ? 3 : 0) + S.sp], S.t, 0, 0); }
/* the manor map (game.js drawMap) for the stage about to be ridden (done = S.stage: the window done - 1 lights now),
   front to back: the stage's line at the foot (8 px higher than the browser's: the NEOGEO shows 224 rows), the title (6 px
   lower), the cart riding on, the flash of the window lighting, the ghosts flying home, the windows, the bats, the manor */
static const u8 SINPI30[30] = { 0, 3, 6, 9, 12, 15, 18, 20, 22, 24, 26, 27, 28, 29, 30, 30, 30, 29, 28, 27, 26, 24, 22, 20, 18, 15, 12, 9, 6, 3 };   /* round(sin(n / 30 × π) × 30) */
static void scr_map(void) {
  const ScVar *V = SCV_MAP; s16 t = S.t; s8 done = (s8)S.stage, just = done - 1, i; s16 wx = 0, wy = 0;
  if (t >= (done ? 150 : 10)) scr_part(&V[SCV_MAP_NAME0 + done], t & 31, 0, -8);
  scr_part(&V[S.round > 1 ? SCV_MAP_TITLER : SCV_MAP_TITLE], 0, 0, 6);
  scr_part(&V[SCV_MAP_CART0 + done], t <= 182 ? t : 151 + ((t - 151) & 31), 0, 0);
  if (just >= 0) { u8 fl = just >> 2, k = just & 3, col = fl & 1 ? 3 - k : k; wx = 82 + col * 52; wy = 186 - fl * 34; }
  if (just >= 0 && t < 50) {
    u8 k;
    if (t >= 40) scr_part(&V[SCV_MAP_FLASH], t - 40, wx, wy - 2);
    for (k = 0; k < 6; k++) { s16 n = t - k * 4, sx = 100 + k * 24, px, py; if (n <= 0 || n >= 30) continue;   /* (sx = 160 + (k - 2.5) × 24) */
      px = sx + sdiv16(muls16(wx - sx, n), 30); py = 250 + sdiv16(muls16(wy - 250, n), 30) - SINPI30[n];
      scr_part(&V[(t >> 3) & 1 ? SCV_MAP_GH1 : SCV_MAP_GH0], 0, px - 4, py - 4); }
  }
  for (i = 15; i >= 0; i--) {
    u8 st = i < just || (i == just && t >= 40) ? 2 : (i == done && (t >= 150 || done == 0)) ? 1 : 0;
    if (st == 2) scr_part(&V[SCV_MAP_W2_0 + i * 3], t & 31, 0, 0);
    else if (st == 1) scr_part(&V[SCV_MAP_W1_0 + i * 3], umod32_16(t, 48), 0, 0);
    else scr_part(&V[SCV_MAP_W0_0 + i * 3], 0, 0, 0);
  }
  spr_hold(5, 0);
  for (i = 0; i < 4; i++) {   /* the bats wheel round the tower */
    u16 a = (u16)(mulu16(t, PER(40)) + mulu16(i, ANG(1.6)));
    s16 bx = 160 + (s16)(muls16(fcos(a), 40 + i * 9) >> 14), by = 20 + (s16)(muls16(fsin((u16)(((u32)a * 13) / 10)), 10) >> 14) + i * 3;
    scr_part(&V[((t >> 2) + i) & 1 ? SCV_MAP_BAT1 : SCV_MAP_BAT0], 0, bx, by);
  }
  spr_hold(6, 0); scr_part(&V[SCV_MAP_BG], 0, 0, 0);
}
/* the name entry (game.js drawEntry): the place being written a variant */
static void scr_entry(void) { scr_put(&SCV_ENTRY[S.ni > 2 ? 2 : S.ni], S.t > 1200 ? 1200 : S.t, 0, 0); }
/* THE END (game.js drawTheEnd) */
static void scr_theend(void) { scr_put(&SCV_THEEND[0], S.t > 900 ? 900 : S.t, 0, 0); }
void scr_front(void) {
  static u8 last = 255;
  if (S.mode != last) { last = S.mode; spr_hold_reset(5); txm[0].key = txm[1].key = 0; }
  spr_dx = spr_dy = 0; tables(1); put_hold = S.mode != M_SELECT && S.mode != M_MAP;
  switch (S.mode) {
  case M_TITLE: case M_CAST: case M_SCORES: scr_attract(); break;
  case M_SELECT: scr_select(); break;
  case M_OPENING: case M_ENDING: scr_story(); break;
  case M_MAP: scr_map(); break;
  case M_ENTRY: scr_entry(); break;
  case M_GAMEOVER: scr_theend(); break;
  }
  put_hold = 0; tables(0);
}
/* the lesson's caption over the tutorial (game.js drawTutCap): as it is, or done (its green edge); see-through while the
   cart is up behind it */
void scr_tutcap(s16 cy) {
  u8 i = S.tut_i, under = cy < 46 + (lang_ja ? TUT_CAPH_JA : TUT_CAPH)[i];   /* (4 px lower than the browser's: clear of the HUD's top bar) */
  if (S.mode == M_CLEAR) { scr_part(&SCV_TUTCAP[SCV_TUTCAP_TCLR], S.t, 0, 0); return; }
  if (S.mode == M_INTRO && S.t > 74) scr_put(&SCV_TUTCAP[SCV_TUTCAP_LES0_0 + i * 2 + ((S.t >> 3) & 1)], 0, 0, 0);
  scr_part(&SCV_TUTCAP[(lang_ja ? SCV_TUTCAP_L0_00J : 0) + i * 4 + (S.tut_ok ? 2 : 0) + under], 0, 0, 4);
}
