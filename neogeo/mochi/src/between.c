/* PETTANTAN! (NEOGEO) — the screens between stages: STAGE CLEAR, CONTINUE?, GAME OVER and THE END, after the arcade
   version's design (game.js drawClear / drawContinue / drawOver / drawTheEnd). The pictures are the browser's own
   drawing cut into layers by tools/ngart4.js; here they are put together at the times and places the browser draws
   them. Within a screen the first frame drawn is in front (spr.h). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"
void game_num(u32 v, char *o, u8 pad);

/* n / d rounded as Math.round does (halves up, also below zero) */
static s16 rdiv(s32 n, s32 d) { s32 q = n * 2 + d, dd = d * 2; return (s16)(q >= 0 ? q / dd : -((-q + dd - 1) / dd)); }
static void dim_cols(u8 lv) { u8 c; u16 f = F_CD_DIM1 + (lv - 1) * 3;   /* (the stage card's dims) */ for (c = 0; c < 20; c++) spr_frame(f, c * 16, 0, 0); }
/* a line of text centred at x, only the characters wholly inside x0..x1 (the scroll as it unrolls) */
static void text_clip(const char *s, s16 x, s16 y, u8 pal, s16 x0, s16 x1) {
  s16 n = 0; while (s[n]) n++;
  x -= (n * 8 - 1) / 2;
  for (; *s; s++, x += 8) if (*s != ' ' && x >= x0 && x + 8 <= x1) spr_tile(GL_G1[FONT_IDX[(u8)*s & 127]], x, y, pal);
}
/* the screens' layers: their front parts are padded to a fixed count (spr_pad) from where the screen starts */
#define PAD0 pad0
static u16 pad0;
#ifdef PERF
u16 bt_fmax[5];   /* (tests) the most columns each screen's front parts took: the pads must hold them */
#define FMAX(k, n) do { u16 _n = spr_count() - pad0; if (_n > bt_fmax[k]) bt_fmax[k] = _n; } while (0)
#else
#define FMAX(k, n)
#endif
static char *put(char *o, const char *s) { while (*s) *o++ = *s++; *o = 0; return o; }

/* ---- STAGE CLEAR: the IOU scroll unrolls, CLEAR! bounces on, Pyon cheers with the skewer, the bonus is entered in the
   ledger and counted into the score, and the king slams PAID on it ---- */
void bt_clear(void) {
  pad0 = spr_count();
  u16 t = S.t; u8 st = S.stage, i; s16 hw, x0, x1; char b[28], *p;
  if (t < 25) { u8 lv = BT_CL_DIM[t]; if (lv) dim_cols(lv); return; }
  hw = t <= 44 ? BT_CL_HW[t] : 140; x0 = 160 - hw; x1 = 160 + hw;
  spr_frame(F_BT_CL_ROLLER, x0 - 5, BT_CL_ROLLER_Y, 0); spr_frame(F_BT_CL_ROLLER, x1 - 5, BT_CL_ROLLER_Y, 0);
  if (S.clearT) { u16 j = t - S.clearT; spr_frame(F_BT_CL_SEAL0 + (j > 6 ? 6 : j), x1 - 300, 0, 0); }
  if (t > 90) {
    game_num(S.bonus > 0 ? (u32)S.bonus : 0, b, 5); spr_text(b, 246, BT_CL_LEDY + 11, S.bonus > 0 ? TP_q_ : TP_E, 2, 1, 0);
    if (S.clearT) { p = put(b, "SCORE "); game_num(S.score, p, 7); spr_text(b, 246, BT_CL_LEDY + 23, BT_TP_f, 2, 1, 0); }
    spr_frame(F_BT_CL_LED0 + st, 0, 0, 0);
  }
  if (t > 40) {
    spr_frame(t > 60 && t < 140 && ((t >> 3) & 1) ? F_CD_KING1 : F_CD_KING0, x1 - 46, BT_CL_KINGY, 0);
    spr_frame(F_BT_CL_SK0 + (t < 56 ? 0 : t - 56 > 24 ? 24 : t - 56), x0 - 20, 0, 0);
    spr_frame((t >> 4) & 1 ? F_PY_CHEER_X2 : F_PY_STAND_X2, x0 + 12, BT_CL_PYY, 0);
  }
  for (i = 0; i < 6; i++) { s16 j = (s16)t - (36 + i * 3); if (j <= 0) continue; if (j > 14) j = 14;
    spr_frame_clip(F_BT_CL_G0 + i, BT_CL_X0 + i * 24, BT_CL_LY + CD_DROP[j], x0, x1); }
  p = b; if (S.round > 1) { p = put(p, "ROUND "); game_num(S.round, p, 1); while (*p) p++; p = put(p, "  "); }
  p = put(p, "STAGE "); p[0] = (char)('1' + st); p[1] = 0;
  text_clip(b, 160, BT_CL_TEXTY, TP_e_, x0, x1);
  FMAX(0, 64); spr_pad(PAD0 + 64);
  spr_frame(BT_CL_PD[st * 20 + (t > 44 ? 44 : t) - 25], 0, 0, 0);
  spr_cull(x0, BT_CL_CULL_Y0, x1, BT_CL_CULL_Y1);   /* the play's sprites wholly behind the paper are left out */
}

/* ---- CONTINUE?: the plaque with the seconds, the incense burning down in the censer, YES / NO on votive tablets ---- */
void bt_continue(void) {
  pad0 = spr_count();
  u16 t = S.t; s16 n = 9 - (s16)(t / 60), yo = BT_CO_YO[t > 18 ? 18 : t], len, cy = BT_CO_CY - yo; u8 cs = S.cs & 1, i; char b[16];
  if (n < 0) n = 0;
  game_num(S.cont, put(b, "CREDIT "), 1); spr_text(b, 160, 214 - 16, BT_TP_MF, 1, 1, 1);
  { s16 q = rdiv((s32)BT_SIN[((u32)t * 23842 >> 10) & 1023] * 16, 16384);   /* the chosen tablet's sway: sin(t / 7) */
    for (i = 0; i < 2; i++) { u8 on = cs == i;
      if (on && ((t >> 3) & 1)) spr_text(">", (i ? 172 : 108) - 32, BT_CO_ARROWY - yo, BT_TP_MF, 0, 1, 1);
      spr_frame(BT_CO_TAB[i * 34 + (on ? 1 + q + 16 : 0)], 0, -yo, 0); } }
  spr_frame((t >> 5) % 3 == 2 ? F_BT_CO_PYBLINK : F_PY_STAND_X2, BT_CO_PYX, BT_CO_PYY - yo, 0);
  len = t < 600 ? rdiv(52L * (600 - t), 600) : 0;
  if (len > 0) {
    s16 tip = cy - 4 - len;
    for (i = 0; i < 14; i++) {   /* the smoke: 14 puffs rising 70 px and swaying wider as they go */
      u16 ph = (u16)(((u32)t * 6 + i * 50) % 700); s16 sy, dx; u16 a;
      if ((s32)(tip - 2) * 10 - ph <= 0) continue;   /* (above the play's top) */
      sy = tip - 2 + rdiv(-(s32)ph, 10);
      a = (u16)(((u32)(ph + 2 * t) * 118674) >> 16) & 1023;   /* sin((ph + t / 5) / 9) */
      dx = rdiv((s32)BT_SIN[a] * (180 + ph), 90L * 16384);
      spr_frame(ph < 240 ? F_BT_CO_SM0 : ph < 480 ? F_BT_CO_SM1 : F_BT_CO_SM2, BT_CO_CX + dx, sy, 0);
    }
    spr_frame(F_BT_CO_TIP0 + ((t >> 2) & 1), BT_CO_CX, tip, 0);
    spr_frame(F_BT_CO_STK1 + len - 1, BT_CO_CX, cy - 3, 0);
  }
  { u16 f = t % 60; spr_frame(F_BT_CO_D0 + n, 0, -yo - (f < 6 ? BT_CO_POP[f] : 0), 0); }
  FMAX(1, 50); spr_pad(PAD0 + 50);
  spr_frame(BT_CO_BG[t > 18 ? 18 : t], 0, 0, 0);
}

/* ---- GAME OVER: clouds roll in over the dimming night and the king's square seal slams GAME OVER down ---- */
/* a bank's puffs, each swaying on its own (its band is in the full-screen frame BT_GO_BG) */
static void go_bank(u8 b, u16 t) {
  static const s16 Y[3] = { BT_GO_Y0, BT_GO_Y1, BT_GO_Y2 };
  s32 x = b == 1 ? BT_GO_XR[t > 90 ? 90 : t] : BT_GO_XL[t > 90 ? 90 : t]; s16 bx = rdiv(x, 256); s8 i;
  u16 p0 = b ? F_BT_GO_PUFF2_1 - 1 : F_BT_GO_PUFF3_1 - 1, w0 = b ? F_BT_GO_PUFF2_0W0 : F_BT_GO_PUFF3_0W0;
  for (i = 5; i >= 0; i--) {   /* (drawn left to right: the later puff in front) */
    u16 a = (u16)(((u32)t * 5563 + (u32)i * 166886) >> 10) & 1023;   /* sin(t / 30 + i) */
    s16 cx = rdiv(x + i * 34 * 256 + (BT_SIN[a] >> 5), 256);
    if (i) spr_frame(p0 + i, cx, Y[b], 0);
    else { s16 w = cx - bx; if (w < -BT_GO_W0) w = -BT_GO_W0; if (w > BT_GO_W0) w = BT_GO_W0; spr_frame(w0 + w + BT_GO_W0, cx, Y[b], 0); }
  }
}
void bt_gameover(void) {
  u16 t = S.t;
  pad0 = spr_count();
  if (t > 60) {
    if (S.score > 0) { char b[16]; game_num(S.score, put(b, "SCORE "), 6); spr_text(b, 160, BT_GO_SCOREY, BT_TP_71, 1, 1, 1); }
    spr_frame((t >> 5) & 1 ? F_BT_GO_DEBT1 : F_BT_GO_DEBT0, 0, 0, 0);
  }
  if (t >= 20) {
    if (t < 27) spr_frame(F_BT_GO_GHOST0 + (t - 20), 0, 0, 0);
    else { u8 i; for (i = 0; i < BT_GO_NCHIP; i++) spr_frame(F_BT_GO_CHIP0 + i, BT_GO_CHIP[i * 2], BT_GO_CHIP[i * 2 + 1], 0); spr_frame(F_BT_GO_STONE, 0, t < 34 ? ((t & 1) ? 1 : -1) : 0, 0); }
  }
  FMAX(2, 40); spr_pad(pad0 + 40);
  go_bank(2, t); go_bank(1, t); go_bank(0, t);
  FMAX(3, 88); spr_pad(pad0 + 40 + 48);
  spr_frame(BT_GO_BG[t > 90 ? 90 : t], 0, 0, 0);
}

/* ---- THE END (EASY, after one round): Pyon pounds mochi on the full moon under falling petals, the scroll says THE END ---- */
static const u16 EN_G[7] = { F_BT_EN_G0, F_BT_EN_G1, F_BT_EN_G2, 0, F_BT_EN_G4, F_BT_EN_G5, F_BT_EN_G6 };
void scr_gameover_draw(void) {
  static u8 shown = 0xFF; static u16 last_t;
  u16 t = S.t; u8 ph = (u8)((t >> 4) % 7), hit = (t >> 4) & 1, i; s16 hw;
  if (screen_kind != SK_FULL) { full_screen(); shown = 0xFF; }
  if (t < last_t || t == 0) shown = 0xFF;
  last_t = t;
  if (ph != shown) { bg_show(NG_PIC[BT_NIGHT0 + ph], 1); shown = ph; }   /* the stars' twinkle: the backdrop layer */
  spr_begin();
  hw = t <= 34 ? BT_EN_HW[t] : 112;
  if (hw > 2) {
    s16 x0 = 160 - hw, x1 = 160 + hw;
    spr_frame(F_BT_EN_ROLLER, x0 - 5, BT_EN_ROLLER_Y, 0); spr_frame(F_BT_EN_ROLLER, x1 - 5, BT_EN_ROLLER_Y, 0);
    if (t > 80) spr_frame(F_BT_EN_SEAL0 + (t - 80 > 6 ? 6 : t - 80), x1 - 272, 0, 0);
    if (t > 60) { char b[16]; game_num(S.score, put(b, "SCORE "), 6); spr_text(b, 160, BT_EN_SCOREY, BT_TP_F, 1, 1, 0); spr_frame(F_BT_EN_THANKS, 0, 0, 0); }
    for (i = 0; i < 7; i++) { s16 j = (s16)t - (30 + i * 3); if (i == 3 || j <= 0) continue; if (j > 12) j = 12;
      spr_frame_clip(EN_G[i], BT_EN_X0 + i * 16, BT_EN_LY + BT_EN_DROP[j], x0, x1); }
    spr_frame(BT_EN_P[t > 34 ? 34 : t], 0, 0, 0);
  }
  pad0 = 0; FMAX(4, 60); spr_pad(60);
  for (i = 0; i < 18; i++) {   /* the petals */
    u16 a = (u16)(((u32)t * 8344 + (u32)i * 166886) >> 10) & 1023;   /* sin(t / 20 + i) */
    s32 v = ((s32)i * 67840 + (s32)t * 512 + (((s32)BT_SIN[a] * 25) >> 5)) % 422400;   /* (1/1280 px) */
    s32 w = ((s32)i * 370 + (s32)t * (5 + (i % 3) * 2)) % 2500;                         /* (1/10 px) */
    spr_frame(F_BT_EN_PET0 + (i & 1), rdiv(v - 5 * 1280, 1280), rdiv(w - 50, 10) - 16, 0);
  }
  for (i = 0; i < 4; i++) { u16 v = (u16)(((u32)i * 388 + t) % 1600); spr_frame(F_BT_EN_CLOUD, (s16)((v + 2) >> 2) - 40, 130 + (i & 1) * 12 - 16, 0); }
  if (hit && (t & 15) < 5) spr_frame(F_BT_EN_SPARK, 0, 0, 0);
  spr_frame(hit ? F_PY_CHEER_X2 : F_PY_STAND_X2, BT_EN_PYX, BT_EN_PYY, 0);
  spr_frame(F_BT_EN_KINE0 + hit, 0, 0, 0); spr_frame(F_BT_EN_MOCHI0 + hit, 0, 0, 0); spr_frame(F_BT_EN_USU, 0, 0, 0);
  spr_end();
}
