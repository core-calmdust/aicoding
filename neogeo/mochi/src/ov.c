/* PETTANTAN! (NEOGEO) — the play screen's banners and boxes as sprites (pictures made ahead of time by tools/ngart2.js
   with the browser's primitives, at the Mega Drive version's places), with the few changing words drawn on them. They
   go first in the frame's sprite list: in front of everything. */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"
void game_num(u32 v, char *o, u8 pad);

void ov_reset(void) { }

/* ---- the stage card: game.js drawIntro, layer by layer (front first): the rollers, what is written on the scroll
   (kept to the unrolled part a 16 px column at a time: the rollers hide the edge), the washi's fibres, the paper at
   its width, the dither over the screen ---- */
static void card_quote(u16 t, s16 by) {
  s16 n, x; u8 ja = S.ja, k;
  if (t <= 52) return;
  n = ja ? (t - 52) / 2 : (s16)((u16)(t - 52) * 4 / 5);
  if (S.round > 1 && S.stage == 0) {   /* "n周目：…" / "ROUND n: …": the number from single glyphs */
    char d[6]; u8 nd; game_num(S.round, d, 1); nd = 0; while (d[nd]) nd++;
    if (ja) {
      x = 160 - (nd * 16 + CD_ROUNDJA_W) / 2;
      for (k = 0; k < nd && k < n; k++) spr_frame(F_CD_DJA0 + (d[k] - '0') * 2, x + k * 16, by - 30, 0);
      spr_reveal(CD_RV_ROUND_JA, n > nd ? n - nd : 0, x + nd * 16, by - 30);
    } else {
      x = 160 - (CD_ROUND_W + 1 + nd * 8 + CD_ROUND_W2) / 2;
      spr_reveal(CD_RV_ROUND_EN, n, x, by - 30); n -= 6;
      for (k = 0; k < nd && k < n; k++) spr_frame(F_CD_DEN0 + (d[k] - '0') * 2, x + CD_ROUND_W + 1 + k * 8, by - 30, 0);
      n -= nd; if (n > 0) spr_reveal(CD_RV_ROUND_EN2, n, x + CD_ROUND_W + 1 + nd * 8, by - 30);
    }
  } else { u16 rv = CD_QRV[S.stage * 2 + ja]; x = 160 - CD_QW[S.stage * 2 + ja] / 2; spr_reveal(rv, n, x, by - 30); }
  if (ja ? t > 90 : t > 96) spr_frame(ja ? F_CD_SIG_JA : F_CD_SIG_EN, 0, by - 30, 0);
}
static void draw_card(void) {
  u16 t = S.t > 150 ? 150 : S.t; s16 hw = CD_HW[t], x0, x1, by_b = 58 + (S.round > 1 ? 28 : 24), by = by_b - 16; u8 ja = S.ja, i;
  if (hw >= 2) {
    static const char ST[] = "STAGE ";
    x0 = 160 - hw; x1 = 160 + hw;
    spr_frame(ja ? F_CD_ROLLER_JA : F_CD_ROLLER_EN, x0 - 5, 0, 0); spr_frame(ja ? F_CD_ROLLER_JA : F_CD_ROLLER_EN, x1 - 5, 0, 0);
    if (t > 26) spr_frame_clip(t > 50 && t < 120 && ((t >> 3) & 1) ? F_CD_KING1 : F_CD_KING0, 22, by - 6, x0, x1);
    if (t > 44) spr_frame_clip(t < 50 ? F_CD_SEAL45 + (t - 45) : F_CD_SEAL_S0 + S.stage, 0, by - 30, x0, x1);
    if (t > 34) spr_frame_clip(F_CD_RIB0_35 + S.stage * 12 + (t > 46 ? 11 : t - 35), 0, by - 30, x0, x1);
    if (hw == 148) card_quote(t, by);
    for (i = 0; i < 7; i++) {   /* the letters drop in one after another */
      s16 j = (s16)t - (16 + i * 3); u16 f; char ch = i < 6 ? ST[i] : (char)('1' + S.stage);
      if (ch == ' ' || j <= 0) continue;
      if (j > 14) j = 14;
      f = ch == 'S' ? F_CD_G_S : ch == 'T' ? F_CD_G_T : ch == 'A' ? F_CD_G_A : ch == 'G' ? F_CD_G_G : ch == 'E' ? F_CD_G_E : F_CD_G_1 + (ch - '1');
      spr_frame_clip(f, CD_X0 + i * 24, by + CD_DROP[j], x0, x1);
    }
    if (S.round > 1 && hw == 148) { char b[12] = "ROUND "; game_num(S.round, b + 6, 1); spr_text(b, 160, 58 + 18 - 16, TP_e_, 1, 1, 0); }
    spr_frame(CD_PAPER[ja][S.stage][hw], 0, 0, 0);
  } else x0 = x1 = 160;
  if (CD_DIM[t]) { u8 c, lv = CD_DIM[t]; u16 cut = F_CD_DIMCUT1_EN + (lv - 1) * 3 + ja, whole = F_CD_DIM1 + (lv - 1) * 3;
    for (c = 0; c < 20; c++) spr_frame(c * 16 >= x0 && c * 16 + 16 <= x1 ? cut : whole, c * 16, 0, 0); }
  /* the play's sprites wholly behind the paper are left out (the lines of the card are full of sprites already) */
  if (hw >= 2) spr_cull(x0, CD_BAND_TOP, x1, ja ? CD_BAND_BOT_JA : CD_BAND_BOT_EN);
}
/* ---- the tutorial's box: behind Pyon while she is under it ---- */
static u8 tut_under(void) {
  const s16 *r = TUT_RECT[S.ja][S.tut_i]; Player *P = &S.P;
  return P->y > FX(r[1] - 4) && P->y - FX(18) < FX(r[1] + r[3]) && P->x > FX(r[0] - 8) && P->x < FX(r[0] + r[2] + 8);
}
static void tut_box(void) { spr_frame(TUT_BOX[S.ja][S.tut_i][S.tut_ok], 0, 0, 0); }
static void cont_box(void) {
  s16 n = 9 - S.t / 60; char b[12]; u8 i;
  static const char *const W[2] = { "YES", "NO" }; static const s16 X[2] = { 124, 196 };
  if (n < 0) n = 0;
  b[0] = '0' + n; b[1] = 0;
  spr_text3(b[0], 150, 90, (S.t % 60) < 40 ? TP_C7 : TP_p_);
  { char t[12] = "CREDIT "; game_num(S.cont, t + 7, 1); spr_text(t, 160, 116, TP_x_, 1, 1, 1); }
  for (i = 0; i < 2; i++) {
    u8 on = (S.cs & 1) == i; s16 w = spr_text(W[i], X[i], 130, on ? TP_m_ : TP_C8, 1, 1, 1);
    if (on && ((S.t >> 3) & 1)) spr_text(">", X[i] - w / 2 - 10, 130, TP_m_, 0, 1, 1);
  }
  spr_frame(F_BOX_CONT, 0, 0, 0);
}
u8 ov_draw_front(void) {
  char t[40];
  if (S.paused) spr_frame(F_BN_PAUSE, 0, 0, 0);
  if (S.tut && S.mode != M_CLEAR) { if (tut_under()) return 1; tut_box(); }
  switch (S.mode) {
    case M_INTRO: draw_card(); break;
    case M_READY: if (!S.tut && ((S.t >> 3) % 4) != 3) spr_frame(F_BN_READY, 0, 0, 0); break;
    case M_CLEAR:
      if (S.t <= 30) break;
      if (S.tut) { if (S.t > 90) spr_frame(F_TX_PICK, 0, 0, 0); spr_frame(F_BN_TCLEAR, 0, 0, 0); return 0; }
      if (S.t > 150) { memcpy(t, "BONUS ", 6); game_num(S.bonus < 0 ? 0 : S.bonus, t + 6, 4); spr_text(t, 160, 120, TP_C7, 1, 1, 1); }
      spr_frame(F_BN_CLEAR, 0, 0, 0); break;
    case M_GAMEOVER: spr_frame(F_BN_GAMEOVER, 0, 0, 0); break;
    case M_CONTINUE: cont_box(); break;
    case M_BINTRO:
      if (S.t > 60) spr_frame(F_BINTRO_T2, 0, 0, 0);
      if (S.t > 20) spr_frame(F_BINTRO_T1, 0, 0, 0);
      if (S.t > 0) spr_frame(F_BINTRO1 - 1 + MIN(20, S.t), 0, 0, 0);
      break;
    case M_BEND:
      if (S.t <= 20) break;
      if (S.t > 90 && S.b_res == 1) spr_frame(F_TX_PERFBONUS, 0, 0, 0);
      if (S.t > 60) { u8 n = 0; const char *s; game_num(S.b_n, t, 1); while (t[n]) n++; s = " DANGO X 100 = "; while (*s) t[n++] = *s++; game_num((u32)S.b_n * 100, t + n, 1); spr_text(t, 160, 120, TP_C7, 1, 1, 1); }
      spr_frame(S.b_res == 1 ? F_BN_PERFECT : S.b_res == 2 ? F_BN_SPLASH : F_BN_TIMEUP, 0, 0, 0);
      break;
  }
  return 0;
}
void ov_draw_back(void) { tut_box(); }
