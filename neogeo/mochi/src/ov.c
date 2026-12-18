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
static void card_quote(u16 t, s16 by) {   /* (t: the card's own clock, T) */
  s16 n, x; u8 ja = S.ja, k;
  if (t <= 52) return;
  n = ja ? (t - 52) / 2 : (s16)((u16)(t - 52) * 4 / 5);
  if (S.round > 1 && S.stage == 0) {   /* "n周目：…" / "ROUND n: …": the number from single glyphs */
    char d[6]; u8 nd; game_num(S.round, d, 1); nd = 0; while (d[nd]) nd++;
    if (ja) {
      u8 r3 = S.round > 2;   /* (round 3 on: game.js JA.round3 / ROUND_Q) */
      x = 160 - (nd * 16 + (r3 ? CD_ROUND3JA_W : CD_ROUNDJA_W)) / 2;
      for (k = 0; k < nd && k < n; k++) spr_frame(F_CD_DJA0 + (d[k] - '0') * 2, x + k * 16, by - 30, 0);
      spr_reveal(r3 ? CD_RV_ROUND3_JA : CD_RV_ROUND_JA, n > nd ? n - nd : 0, x + nd * 16, by - 30);
    } else {
      u8 r3 = S.round > 2;
      x = 160 - (CD_ROUND_W + 1 + nd * 8 + (r3 ? CD_ROUND3_W2 : CD_ROUND_W2)) / 2;
      spr_reveal(CD_RV_ROUND_EN, n, x, by - 30); n -= 6;
      for (k = 0; k < nd && k < n; k++) spr_frame(F_CD_DEN0 + (d[k] - '0') * 2, x + CD_ROUND_W + 1 + k * 8, by - 30, 0);
      n -= nd; if (n > 0) spr_reveal(r3 ? CD_RV_ROUND3_EN2 : CD_RV_ROUND_EN2, n, x + CD_ROUND_W + 1 + nd * 8, by - 30);
    }
  } else { u16 rv = CD_QRV[S.stage * 2 + ja]; x = 160 - CD_QW[S.stage * 2 + ja] / 2; spr_reveal(rv, n, x, by - 30); }
  if (ja ? t > 90 : t > 96) spr_frame(ja ? F_CD_SIG_JA : F_CD_SIG_EN, 0, by - 30, 0);
}
/* the kinds of yokai on this stage, for their mugshots (game.js debtors): the ones placed on the map, the extra yokai of
   later rounds, the kasa-obake in ARCADE, then the daruma Kurobane throws */
static u8 debtors(u16 *out) {
  static const u8 ORD[5] = { EN_TANUKI, EN_WISP, EN_CROW, EN_KASA, EN_ONI };
  static const u16 MUG[5] = { F_CD_MUG_TANUKI0, F_CD_MUG_WISP0, F_CD_MUG_CROW0, F_CD_MUG_KASA0, F_CD_MUG_ONI0 };
  static const u8 EXTRA_T[5] = { EN_TANUKI, EN_ONI, EN_WISP, EN_CROW, EN_TANUKI };   /* (game.c EXTRA) */
  u8 seen = 0, i, n = 0;
  for (i = 0; i < L.nspawn; i++) seen |= 1 << L.spawn[i].type;
  for (i = 0; i + 1 < S.round && i < 5; i++) seen |= 1 << EXTRA_T[i];
  if (S.gm == GM_ARCADE) seen |= 1 << EN_KASA;
  for (i = 0; i < 5; i++) if (seen & (1 << ORD[i])) out[n++] = MUG[i];
  out[n++] = F_CD_MUG_DARUMA0;
  return n;
}
/* Kurobane the bailiff: swoops in, rides the right roller out and sits on its cap, flies off when it closes (1x, facing left) */
static void card_tengu(u16 t, s16 hw) {
  s16 x, y; u8 fly = 1;
  if (t < 18) { x = CD_TG_IN[t * 2]; y = CD_TG_IN[t * 2 + 1]; }
  else if (t < 140) { x = 160 + hw - 20; y = CD_Y0 - 26 - 16 + (t > 40 ? (BT_SIN[((u32)t * 4172 >> 8) & 1023] + 8192) >> 14 : 0); fly = t < 40 || t > 132; }
  else { const s16 *o = CD_TG_OUT + (t - 140) * 2; x = 160 + hw + o[0]; y = o[1]; }
  spr_frame(fly ? (((t >> 2) & 1) ? F_TG_FLY0 : F_TG_FLY1) : (((t >> 4) & 1) ? F_TG_IDLE1 : F_TG_IDLE0), x, y, SF_H);
}
static void draw_card(void) {
  u16 t = S.t > 150 ? 150 : S.t; s16 hw = CD_HW[t], x0, x1, by_b = CD_Y0 + (S.round > 1 ? 28 : 24), by = by_b - 16, T = (s16)t - 16; u8 ja = S.ja, i;
  if (hw < 2) { if (t < 20 || t > 140) card_tengu(t, hw); x0 = x1 = 160; }
  else {
    static const char ST[] = "STAGE ";
    x0 = 160 - hw; x1 = 160 + hw;
    card_tengu(t, hw);
    spr_frame(ja ? F_CD_ROLLER_JA : F_CD_ROLLER_EN, x0 - 5, 0, 0); spr_frame(ja ? F_CD_ROLLER_JA : F_CD_ROLLER_EN, x1 - 5, 0, 0);
    if (T > 60) {   /* what is owed: the dango to bring back, and the debtors' mugshots dropping in one by one */
      u16 mug[7]; u8 nm = debtors(mug), nd = L.ndango, cw; char b[6]; s16 ry = by + 48 + (ja ? 40 : 28), w, rx;
      b[0] = 'X'; game_num(nd, b + 1, 1); cw = 0; while (b[cw]) cw++;
      w = 8 + 4 + cw * 8 - 1 + 14 + nm * 21 - 3; rx = 160 - (w >> 1);
      for (i = 0; i < nm; i++) { s16 j = T - (66 + i * 5); if (j <= 0) continue; if (j > 8) j = 8;
        spr_frame_clip(mug[i], rx + 8 + 4 + cw * 8 - 1 + 14 + i * 21 - 100, ry + CD_MUG_DROP[j] - 1, x0, x1); }
      if (hw == 148) { spr_text(b, rx + 12, ry + 6, BT_TP_QE, 0, 1, 1); spr_frame(F_DANGO_P, rx, ry + 1, 0); }
    }
    if (T > 26) spr_frame_clip(T > 50 && T < 120 && ((T >> 3) & 1) ? F_CD_KING1 : F_CD_KING0, 22, by - 6, x0, x1);
    if (T > 44) spr_frame_clip(T < 50 ? F_CD_SEAL45 + (T - 45) : F_CD_SEAL_S0 + S.stage, 0, by - 30, x0, x1);
    if (T > 34) spr_frame_clip(F_CD_RIB0_35 + S.stage * 12 + (T > 46 ? 11 : T - 35), 0, by - 30, x0, x1);
    if (hw == 148) card_quote(T, by);
    for (i = 0; i < 7; i++) {   /* the letters drop in one after another */
      s16 j = T - (16 + i * 3); u16 f; char ch = i < 6 ? ST[i] : (char)('1' + S.stage);
      if (ch == ' ' || j <= 0) continue;
      if (j > 14) j = 14;
      f = ch == 'S' ? F_CD_G_S : ch == 'T' ? F_CD_G_T : ch == 'A' ? F_CD_G_A : ch == 'G' ? F_CD_G_G : ch == 'E' ? F_CD_G_E : F_CD_G_1 + (ch - '1');
      spr_frame_clip(f, CD_LX[S.stage][i < 5 ? i : 5], by + CD_DROP[j], x0, x1);   /* (set as the arcade's, kerned: tools/ngart3.js) */
    }
    if (S.round > 1 && hw == 148) { char b[12] = "ROUND "; game_num(S.round, b + 6, 1); spr_text(b, 160, CD_Y0 + 18 - 16, TP_e_, 1, 1, 0); }
    spr_frame(CD_PAPER[ja][S.stage][hw], 0, 0, 0);
  }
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
u8 ov_draw_front(void) {
  char t[40];
  if (S.paused) spr_frame(F_BN_PAUSE, 0, 0, 0);
  if (S.tut && S.mode != M_CLEAR) { if (tut_under()) return 1; tut_box(); }
  switch (S.mode) {
    case M_INTRO: draw_card(); break;
    case M_READY: if (!S.tut && S.t <= 70) spr_frame(F_READY0 + S.t, 0, 0, 0); break;
    case M_CLEAR:
      if (S.tut) { if (S.t <= 30) break; if (S.t > 90) spr_frame(F_TX_PICK, 0, 0, 0); spr_frame(F_BN_TCLEAR, 0, 0, 0); return 0; }
      bt_clear(); break;
    case M_GAMEOVER: bt_gameover(); break;
    case M_CONTINUE: bt_continue(); break;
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
