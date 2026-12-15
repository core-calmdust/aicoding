/* PETTANTAN! (NEOGEO) — the screens between stages: STAGE CLEAR, CONTINUE?, GAME OVER and THE END, as the arcade version
   tells them since PR #6214 (bitbox/games/mochi/screens.js): the soroban counting the bonus off and the PAID seal; the
   bailiff flicking bills while the incense burns down, then the avalanche of bills (or the coin into the censer); the
   Mochi King rising behind the clouds and his seal; fireworks and the cast's parade. The pictures are the browser's
   own drawing cut into layers by tools/ngart4.js; here they are put together at the times and places the browser draws
   them. Within a screen the first frame drawn is in front (spr.h). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"
void game_num(u32 v, char *o, u8 pad);

/* n / d rounded as Math.round does (halves up, also below zero) */
/* round(n / d) as Math.round does (floor(n / d + 1/2)): a shift for powers of two, else one divs.w (no 32-bit division:
   gcc's __divsi3 is hundreds of cycles, and THE END's petals alone took 70 of them a frame) */
static inline s16 rdiv_(s32 n, s16 d) { s32 q = n * 2 + d; s16 dd = (s16)(d * 2), k = sdiv16(q, dd); if ((s32)k * dd > q) k--; return k; }
#define rdiv(n, d) (__builtin_constant_p(d) && ((d) & ((d) - 1)) == 0 ? (s16)(((s32)(n) + ((d) >> 1)) >> __builtin_ctz(d)) : rdiv_((n), (d)))
#define SIN(i) BT_SIN[(i) & 1023]
static void dim_cols(u8 lv) { u8 c; u16 f = F_CD_DIM1 + (lv - 1) * 3;   /* (the stage card's dims) */ for (c = 0; c < 20; c++) spr_frame(f, c * 16, 0, 0); }
/* a line of text centred at x, only the characters wholly inside x0..x1 (the scroll as it unrolls) */
static void text_clip(const char *s, s16 x, s16 y, u8 pal, s16 x0, s16 x1) {
  s16 n = 0; while (s[n]) n++;
  x -= (n * 8 - 1) / 2;
  for (; *s; s++, x += 8) if (*s != ' ' && x >= x0 && x + 8 <= x1) spr_tile(GL_G1[FONT_IDX[(u8)*s & 127]], x, y, pal);
}
/* the screens' layers: their front parts are padded to a fixed count (spr_pad) from where the screen starts, so the big
   pictures behind keep their sprite numbers (and their tiles need not be written again) */
static u16 pad0;
#ifdef PERF
u16 bt_fmax[5];   /* (tests) the most columns each screen's front parts took: the pads must hold them */
#define FMAX(k) do { u16 _n = spr_count() - pad0; if (_n > bt_fmax[k]) bt_fmax[k] = _n; } while (0)
#else
#define FMAX(k)
#endif
static char *put(char *o, const char *s) { while (*s) *o++ = *s++; *o = 0; return o; }
/* placements made ahead (frame, x, y) */
static void place(const s16 *p, u16 n) { for (; n; n--, p += 3) spr_frame((u16)p[0], p[1], p[2], 0); }
/* round(sin(t / d) × a) for the bobs: idx is t × 1024 / (2π d) in Q8 */
static s16 bob(u16 t, u16 q8, s16 a) { return rdiv((s32)SIN((u16)(((u32)t * q8) >> 8)) * a, 16384); }

/* ---- the avalanche: the bills of BT_CR for its frame u, after BT_CRN the pile standing still with the ears twitching and
   the white flag waving ---- */
static void crush(u16 u) {
  if (u < BT_CRN) { u16 a = BT_CRX[u]; place(BT_CR + a * 3, BT_CRX[u + 1] - a); return; }
  { const s16 *e = BT_CR_END; u8 tw = ((u >> 4) & 3) == 0 ? 2 : 0; u16 q = (u16)((((u32)u * 326 + 128) >> 8) & (BT_CLOTHN - 1));
    place(e, 2);                                                    /* the flag's bill and the paw */
    spr_frame(BT_CLOTH0 + q, BT_CLOTH_X, BT_CLOTH_Y, 0);            /* the flag (u × 0.25 of its wave) */
    place(e + 6, 3);                                                /* the pole, the bills by the ears */
    spr_frame(F_BT_EAR_R, BT_EAR_RX, BT_EAR_Y, 0); spr_frame(F_BT_EAR_L, BT_EAR_LX, BT_EAR_Y + tw, 0);
    place(e + 15, 2); }                                             /* the notice, the pile */
}
/* Kurobane while the bills come down: PAY UP!, then laughing (x: where he hovers) */
static void bailiff(u16 u, s16 x) {
  if (u >= 6 && u < 76) spr_frame(F_BT_BUB_PAYUP, BT_BUB_X_PAYUP, BT_BUB_Y, 0);
  else if (u >= 80 && u < BT_CRT) spr_frame(F_BT_BUB_HAW, BT_BUB_X_HAW, BT_BUB_Y, 0);
  spr_frame(u < 60 ? F_BT_TG_THROW_2F : ((u >> 3) & 1) ? F_BT_TG_ANGRY_2F : F_BT_TG_IDLE0_2F, x, BT_KY + bob(u, 4636, 2), 0);
}
/* a bill tumbling with its middle at (x4, y4) (Q2), its face turned by ph16 (65536 a turn) */
static void flutter(s16 x4, s16 y4, u16 ph16, u8 v) {
  u8 e = BT_FLUT[ph16 >> 10], h = e & 15;
  spr_frame(BT_FL0 + (e & 16 ? 4 : v) * 15 + h - 1, rdiv(x4, 4) - 6, rdiv(y4 - 2 * h, 4), 0);
}
static void shadow(u16 u) { if (u > 24) spr_frame(F_BT_SHAD25 + (u > 44 ? 44 : u) - 25, 0, 0, 0); }

/* ---- STAGE CLEAR: the IOU scroll unrolls, CLEAR! bounces on, Tsukimi hops with the skewer, the soroban counts the
   bonus off while the souls of the dango fly into it, the debts of the round, and the King's PAID seal ---- */
void bt_clear(void) {
  u16 t = S.t, ct = S.clearT; u8 st = S.stage, i; s16 hw, x0, x1; char b[28], *p;
  pad0 = spr_count();
  if (t < 25) { u8 lv = BT_CL_DIM[t]; if (lv) dim_cols(lv); return; }
  hw = t <= 44 ? BT_CL_HW[t] : 140; x0 = 160 - hw; x1 = 160 + hw;
  spr_frame(F_BT_CL_ROLLER, x0 - 5, BT_CL_ROLLER_Y, 0); spr_frame(F_BT_CL_ROLLER, x1 - 5, BT_CL_ROLLER_Y, 0);
  if (ct) {   /* the seal and the gold flecks flying off it */
    u16 j = t - ct;
    if (j >= 6 && j < 30) { const s16 *q = BT_CL_BURST + ((u16)st * 24 + j - 6) * 20; for (i = 0; i < 10; i++, q += 2) spr_frame(((i + (t >> 2)) & 1) ? F_BT_PX2M : F_BT_PX2L, q[0], q[1], 0); }
    spr_frame(F_BT_CL_SEAL0 + (j > 6 ? 6 : j), x1 - 300, 0, 0);
  }
  if (t > 230) {   /* the souls of the dango, one every 4 frames while the bonus counts, each 22 frames into the soroban */
    u16 end = ct ? ct : t; s16 jn = (s16)((end < t ? end : t) - 230) / 4, j;
    for (j = jn; j >= 0; j--) {
      s16 s = (s16)(t - 230 - j * 4), q; const s16 *xy = BT_SOUL_XY + (j & 63) * 44;
      if (s >= 22) break;
      for (q = 0; q <= 4; q++) {   /* the soul, then its trail (q 1..4: where it was q frames ago) */
        const s16 *p2 = xy + (s - q < 0 ? 0 : s - q) * 2;
        spr_frame(q == 0 ? F_BT_SOUL0 + (u8)umod32_16((u16)j, 3) : q > 2 ? BT_SOUL_TR1 : BT_SOUL_TR2, p2[0], p2[1], 0);
      }
    }
  }
  if (t > 70) {   /* the five debts: the paid ones carry the seal, this one gets it now */
    u8 paid = ct && t >= ct + 6;
    u8 np = st + paid;
    if (ct && t < ct + 6) spr_frame(F_BT_CL_SQ0 + (t - ct), BT_CL_BOXX + st * 18 + 7, BT_CL_BOXY + 7, 0);
    if (t > 92) spr_frame(F_BT_CL_DALL0 + (np > 5 ? 5 : np), 0, 0, 0);
    else for (i = 0; i < 5; i++) {
      if (t <= 70 + i * 4) continue;
      spr_frame(F_BT_CL_BOX0_0 + i * 2 + (i < st || (i == st && paid)), 0, 0, 0);
    }
  }
  if (t > 90) {   /* the ledger: SCORE, the soroban (its rods showing the bonus), BONUS n, the name struck through */
    s16 bon = S.bonus > 0 ? S.bonus : 0, w = t < 104 ? BT_CL_SBW[t - 91] : 98;
    if (ct) { p = put(b, "SCORE "); game_num(S.score, p, 7); spr_text(b, 246, BT_CL_SCOREY, BT_TP_f, 2, 1, 0); }
    game_num(bon, b, 5);
    for (i = 0; i < 5; i++) { s16 rx = BT_CL_SBX + 11 + i * 19; if (rx + 3 < BT_CL_SBX + w) spr_frame(BT_CL_ROD0 + (b[i] - '0'), rx, BT_CL_SBY, 0); }
    spr_frame(BT_CL_SB[t < 104 ? t - 91 : 13], 0, 0, 0);
    spr_text(b, 246, BT_CL_LEDY + 11, bon > 0 ? TP_q_ : TP_E, 2, 1, 0);
    if (ct && t > ct + 10) { u16 j = t - ct - 10; spr_frame(F_BT_CL_STROKE0_1 + st * 9 + (j > 8 ? 8 : j) - 1, 0, 0, 0); }
    spr_frame(F_BT_CL_LED0 + st * 9, 0, 0, 0);
  }
  if (t > 40) {   /* the King nodding (and grinning once it is paid), the skewer, Tsukimi hopping */
    u8 nod = (t > 60 && t < 140) || (ct && t >= ct + 6 && t < ct + 60);
    spr_frame(nod && ((t >> 3) & 1) ? F_CD_KING1 : F_CD_KING0, x1 - 46, BT_CL_KINGY, 0);
    spr_frame(F_BT_CL_SK0 + (t < 56 ? 0 : t - 56 > 24 ? 24 : t - 56), x0 - 20, 0, 0);
    { static const s8 HOP[32] = {0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-1,-2,-2,-2,-3,-3,-3,-3,-3,-2,-2,-2,-1,-1,0,0,0,0};   /* (screens.js drawClear: -round(max(0, sin(((t % 32) - 12) / 16 pi)) * 3)) */
      spr_frame(F_PY_BANZAI0_X2 + ((t >> 3) & 3), x0 + 12, BT_CL_PYY + HOP[t & 31], 0); }   /* banzai: the paws pump over 4 frames */
  }
  for (i = 0; i < 6; i++) { s16 j = (s16)t - (36 + i * 3); if (j <= 0) continue; if (j > 14) j = 14;
    if (hw >= 140) spr_frame(F_BT_CL_G0 + i, BT_CL_X0 + i * 24, BT_CL_LY + CD_DROP[j], 0);   /* (open: nothing to cut) */
    else spr_frame_clip(F_BT_CL_G0 + i, BT_CL_X0 + i * 24, BT_CL_LY + CD_DROP[j], x0, x1); }
  p = b; if (S.round > 1) { p = put(p, "ROUND "); game_num(S.round, p, 1); while (*p) p++; p = put(p, "  "); }
  p = put(p, "STAGE "); p[0] = (char)('1' + st); p[1] = 0;
  text_clip(b, 160, BT_CL_TEXTY, TP_e_, x0, x1);
  FMAX(0); spr_pad(pad0 + 124);
  { u16 f = BT_CL_PD[st * 20 + (t > 44 ? 44 : t) - 25]; if (f != 0xFFFF) spr_frame(f, 0, 0, 0); else if (BT_CL_DIM[t]) dim_cols(BT_CL_DIM[t]); }
  spr_cull(x0, BT_CL_ROLLER_Y + 8, x1, BT_CL_ROLLER_Y + 8 + 148);   /* the play's sprites wholly behind the paper are left out */
}

/* ---- CONTINUE?: the plaque with the seconds, the incense burning down in the censer, YES / NO on votive tablets, and
   Kurobane flicking a bill at Tsukimi every second. When the count runs out (or NO) the bills come down on her; YES: she
   pays a coin into the censer, the bills burn and he flies off ---- */
void bt_continue(void) {
  u16 t = S.t, te = S.cend != 0xFFFF ? S.cend : t; u8 u = S.crush, yes = S.cyes, cr = u != 0xFF, pay = yes != 0xFF;
  s16 n = 9 - (s16)(te / 60), yo = BT_CO_YO[t > 18 ? 18 : t], cy = BT_CO_CY - yo, shk = 0, len; u8 cs = S.cs & 1, i; char b[16];
  if (n < 0) n = 0;
  pad0 = spr_count();
  if (cr && u >= 110 && u < 122) shk = BT_SHK1[u - 110];
  spr_dy += shk;
  if (!cr && !pay) {   /* coin play: the credits in the cabinet, INSERT COIN without one (svc.c) */
    extern u8 svc_coinop(void), svc_credits(void), svc_flash(void);
    if (svc_coinop() && !svc_credits()) { if (((t >> (svc_flash() ? 2 : 4)) & 1) == 0) spr_text("INSERT COIN", 160, 214 - 16, BT_TP_MF, 1, 1, 1); }
    else { game_num(svc_coinop() ? svc_credits() : S.cont, put(b, "CREDIT "), 1); spr_text(b, 160, 214 - 16, BT_TP_MF, 1, 1, 1); }
  }
  /* Kurobane */
  if (pay) { u8 y = yes > 50 ? 50 : yes;
    if (yes < 26) spr_frame(F_BT_BUB_TCH, BT_BUB_X_TCH, BT_BUB_Y, 0);
    spr_frame(yes < 20 ? F_BT_TG_ANGRY_2F : ((yes >> 2) & 1) ? F_BT_TG_FLY0_2F : F_BT_TG_FLY1_2F, BT_KX + BT_CO_KOFF[y * 2], BT_KY - BT_CO_KOFF[y * 2 + 1], 0); }
  else if (!cr) { u8 thr = te >= 60 && te % 60 < 10;
    spr_frame(thr ? F_BT_TG_THROW_2F : ((t >> 3) & 1) ? F_BT_TG_FLY0_2F : F_BT_TG_FLY1_2F, BT_KX, BT_KY + bob(t, 4636, 2) - (t < 18 ? BT_CO_KDROP[t] : 0), 0); }
  else bailiff(u, BT_KX);
  if (cr) crush(u);
  /* the coin, its sparks, her sweat, Tsukimi and her shadow */
  if (pay && yes >= 16 && yes < 30) spr_frame(BT_CO_YSP[yes - 16], 0, 0, 0);
  if (pay && yes < 18) spr_frame(BT_CO_COIN[yes], 0, 0, 0);
  if (n <= 3 && !cr && !pay) spr_frame(BT_CO_SWEAT[t % 24], 0, 0, 0);
  spr_frame(pay ? (yes < 16 ? F_BT_PY_FAN_2F : F_PY_CHEER_X2) : cr && u >= 22 ? F_BT_PY_OUCH_2 : (t >> 5) % 3 == 2 ? F_BT_CO_PYBLINK : F_PY_STAND_X2, BT_TX - 16, BT_GY - 32 + yo, 0);
  if (cr) shadow(u);
  /* the bills he flicked at her, one a second (YES burns them) */
  for (i = 9; i--; ) {
    u16 t0 = (i + 1) * 60, s;
    if (t0 > te) continue;
    if (pay && yes > 18 + i * 2) { u8 f = yes - 18 - i * 2; if (f < 30) spr_frame(BT_CO_BURN[f], BT_CO_BURNX[i], 0, 0); continue; }
    s = t - t0;
    if (s < 34) { const s16 *q = BT_PRE_FLY + (i * 34 + s) * 2; flutter(q[0], q[1], (u16)(t * 3651 + i * 10430), i & 3); }
    else place(BT_PRE_LY + i * 3, 1);
  }
  /* the tablets on their rope (gone once the bills come) */
  if (!cr || u < 40) {
    s16 q = rdiv((s32)SIN(((u32)t * 23842 >> 10)) * 16, 16384);   /* the chosen tablet's sway: sin(t / 7) */
    for (i = 0; i < 2; i++) { u8 on = cs == i && !pay;
      if (on && ((t >> 3) & 1)) spr_text(">", (i ? 166 : 104) - 32, BT_CO_ARROWY - yo, BT_TP_MF, 0, 1, 1);
      spr_frame(BT_CO_TAB[i * 34 + (on ? 1 + q + 16 : 0)], 0, -yo, 0); }
  }
  /* the incense: it burns down with the count (YES lights a fresh stick); its smoke dies away when the bills come */
  if (pay) { s16 k = (s16)yes - 18; len = k <= 0 ? 0 : k >= 16 ? 52 : rdiv(52L * k, 16); }
  else len = te < 600 ? rdiv(52L * (600 - te), 600) : 0;
  { s16 tip = cy - 4 - len; u8 ns = cr ? (u > 60 ? 0 : BT_CO_SMOKEN[u]) : 14;
    for (i = 0; i < ns; i++) {   /* the smoke: puffs rising 70 px and swaying wider as they go */
      u16 ph = (u16)(((u32)t * 6 + i * 50) % 700); s16 sy, dx; u16 a;
      if ((s32)(tip - 2) * 10 - ph <= 0) continue;   /* (above the play's top) */
      sy = tip - 2 + rdiv(-(s32)ph, 10);
      a = (u16)(((u32)(ph + 2 * t) * 118674) >> 16) & 1023;   /* sin((ph + t / 5) / 9) */
      dx = rdiv(((s32)BT_SIN[a] * (180 + ph)) >> 8, 90 * 64);
      spr_frame(ph < 240 ? F_BT_CO_SM0 : ph < 480 ? F_BT_CO_SM1 : F_BT_CO_SM2, BT_CO_CX + dx, sy, 0);
    }
    if (len > 0) { if (!cr || u < 14) spr_frame(F_BT_CO_TIP0 + ((t >> 2) & 1), BT_CO_CX, tip, 0); spr_frame(F_BT_CO_STK1 + len - 1, BT_CO_CX, cy - 3, 0); } }
  /* the number, or PAID! */
  if (pay) { for (i = 0; i < 5; i++) { s16 j = (s16)yes - (4 + i * 2); if (j <= 0) continue; if (j > 8) j = 8;
      spr_frame(F_BT_CO_PD0 + i, BT_CO_PDX + i * 32, BT_CO_PDY - yo + BT_CO_PDDROP[j], 0); } }
  else { u16 f = te % 60; s16 pop = !cr && f < 6 ? BT_CO_POP[f] : 0, sh = n <= 3 && !cr && ((t >> 1) & 1);
    spr_frame(F_BT_CO_D0 + n, sh, -yo - pop, 0); }
  FMAX(1); spr_pad(pad0 + 128);
  spr_frame(t < 18 ? BT_CO_BG[t] : cr && u >= 40 ? F_BT_CO_BGN : BT_CO_BG[18], 0, 0, 0);
  spr_dy -= shk;
}

/* ---- GAME OVER: beside the pile of bills the Mochi King rises laughing behind the clouds, Kurobane perches by it, and the
   King's square seal slams GAME OVER down. Without a continue the avalanche plays first ---- */
void bt_gameover(void) {
  u16 t = S.t; u8 crd = S.crushed, i; u16 u = (crd ? BT_CRT : 0) + t; s16 v = (s16)u - BT_CRT, shk = 0, lv;
  pad0 = spr_count();
  /* the seal and the lines under it (not shaken) */
  if (v > 70) {
    if (S.score > 0) { char b[16]; game_num(S.score, put(b, "SCORE "), 6); spr_text(b, 160, BT_GO_SCOREY, BT_TP_71, 1, 1, 1); }
    spr_frame((v >> 5) & 1 ? F_BT_GO_DEBT1 : F_BT_GO_DEBT0, 0, 0, 0);
  }
  if (v >= 40) {
    if (v < 46) spr_frame(F_BT_GO_GHOST0 + (v - 40), 0, 0, 0);
    else { spr_frame(BT_GO_INK[v - 46 > 10 ? 10 : v - 46], 0, 0, 0); spr_frame(F_BT_GO_STONE, 0, v < 52 ? ((v & 1) ? 1 : -1) : 0, 0); }
  }
  if (u >= 110 && u < 122) shk += BT_SHK1[u - 110];
  if (v >= 46 && v < 56) shk += BT_SHK2[v - 46];
  spr_dy += shk;
  /* Kurobane: comes for the debt, then lands beside the pile and taps his foot */
  if (v < 20) bailiff(u, !crd && u < 24 ? BT_GO_KIN[u] : BT_KX);
  else { u8 j = v > 50 ? 30 : v - 20; const s16 *k = BT_GO_KL + j * 2;
    spr_frame(v < 50 ? (((v >> 2) & 1) ? F_BT_TG_FLY0_2F : F_BT_TG_FLY1_2F) : (((v >> 4) & 1) ? F_BT_TG_IDLE1_2F : F_BT_TG_IDLE0_2F), k[0], k[1], 0); }
  crush(u);
  if (crd) { for (i = S.thrown > 9 ? 9 : S.thrown; i--; ) place(BT_PRE_LY + i * 3, 1); spr_frame(F_BT_GO_CENSER, 0, 0, 0); }
  else { if (u < 128) spr_frame(u >= 22 ? F_BT_PY_OUCH_2 : F_PY_STAND_X2, BT_TX - 16, BT_GY - 32, 0); shadow(u); }
  spr_frame(F_BT_FLOOR, 0, BT_FLOOR_Y, 0);
  /* the clouds rolling in from both sides; the King rises behind the right bank, laughing */
  if (v >= 0) {
    u8 w = v > 70 ? 70 : (u8)v; s16 xr = rdiv(BT_GO_XR[w], 16), xl = rdiv(BT_GO_XL[w], 16);
    u16 tw = t % 900;   /* (the banks' rows waver over 900 frames) */
    spr_frame_clip(BT_GO_BANKR0 + BT_GO_BANKT[tw], xr, BT_GO_YR, -16, 336);
    if (v > 12) {
      s16 ky = BT_GO_KY[v > 44 ? 44 : v];
      for (i = 0; i < 3; i++) { s16 t0 = 30 + i * 22, f; if (v < t0) continue; f = (v - t0) % 66;
        if (f < 40) spr_frame(f < 30 ? F_BT_GO_HA_M : F_BT_GO_HA_N, 184 - i * 14 - rdiv(f * 2, 5), ky + 58 - rdiv(f * 7, 10) - i * 4, 0); }
      spr_frame(v > 20 && ((v >> 3) & 1) ? F_ST_K3_1 : F_ST_K3_0, 196, ky, 0);
    }
    spr_frame_clip(BT_GO_BANKL0 + BT_GO_BANKTL[tw], xl, BT_GO_YL, -16, 336);
  }
  spr_dy -= shk;
  FMAX(2); spr_pad(pad0 + 150);
  /* the dim */
  lv = crd ? (t < 15 ? 12 : 13) : (t >= 26 ? 13 : (t + 1) >> 1);
  if (lv) spr_frame(BT_GO_BGD[lv], 0, 0, 0);
}

/* ---- THE END (EASY, after one round): fireworks over the full moon, Pyon pounds mochi and the King eats it, the cast walks
   by on the golden clouds under falling petals, and the scroll says THE END ---- */
static const u16 EN_G[7] = { F_BT_EN_G0, F_BT_EN_G1, F_BT_EN_G2, 0, F_BT_EN_G4, F_BT_EN_G5, F_BT_EN_G6 };
static const u16 CAST[6][2] = { { F_TANUKI0, F_TANUKI1 }, { F_WISP0, F_WISP1 }, { F_DARUMA0, F_DARUMA_SIDE }, { F_KASA0, F_KASA1 }, { F_CROW0, F_CROW1 }, { F_ONI0, F_ONI1 } };
static const u16 PET_PH[18] = { 0,162,325,488,651,814,977,116,279,442,605,768,931,70,233,396,559,722 };   /* (i × 166886 >> 10) & 1023 */
static void firework(u8 j, u16 f) {
  const s16 *e = BT_FW + (j & 63) * 4;
  if (f < 16) {   /* the spark going up: from 150 to its height, easing out */
    u16 k = 16 - f; s32 o = 4096 - (s32)k * k * k;   /* out(f / 16) × 4096 */
    spr_frame(F_BT_FW_RISE, e[0], (150 - 16) - (s16)(((s32)(150 - 16 - e[1]) * o) >> 12), 0);
  } else if (f < 80) {   /* the burst: its left half, then the same mirrored for the right (every other frame) */
    u16 fr = (e[2] ? BT_FW1 : BT_FW0) + ((f - 16) >> 1); u8 pal = BT_FW_PAL[e[3]];
    spr_frame_pal(fr, e[0], e[1], 0, pal); spr_frame_pal(fr, e[0] + 63, e[1], SF_H, pal);
  }
}
void scr_gameover_draw(void) {
  static u8 shown = 0xFF; static u16 last_t;
  u16 t = S.t; u8 ph = (u8)((t >> 4) % 7), hit = (t >> 4) & 1, i; s16 hw, base;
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
  for (i = 0; i < 18; i++) {   /* the petals (x in 1/5 px across 330, y in 1/10 px down 250: 16-bit divides only) */
    u16 a = (u16)((((u32)t * 8344) >> 10) + PET_PH[i]) & 1023;   /* sin(t / 20 + i) */
    u16 px = (u16)((u16)(i * 265 + 1650 * 2) + t * 2 + (s16)(((s32)BT_SIN[a] * 100) >> 15)), py = (u16)(i * 37 * 10 + t * (5 + (i % 3) * 2));
    px = (u16)umod32_16(px, 1650); py = (u16)umod32_16(py, 2500);
    spr_frame(F_BT_EN_PET0 + (i & 1), (s16)udiv16((u32)px + 2, 5) - 5, (s16)udiv16((u32)py + 5, 10) - 5 - 16, 0);
  }
  /* the cast on the clouds, the yokai who paid with Kurobane flying over them, his ledger closed */
  base = (s16)(((t % 1120) + 1) >> 1) - 210;
  { s16 x = base + 6 * 30 + 10; if (x > -30 && x < 330) spr_frame(((t >> 3) & 1) ? F_TG_FLY0 : F_TG_FLY1, x, 30 - 16 + bob(t, 3863, 3), 0); }
  for (i = 6; i--; ) {
    s16 x = base + (5 - i) * 30; u8 big = i == 5, step = ((t >> 3) + i) & 1, h = big ? 32 : 16;
    if (x < -30 || x > 330) continue;
    if (!big && (i & 1)) spr_frame(F_BT_EN_LANTERN, x + 7, 146 - 16 - h, 0);
    spr_frame(CAST[i][step], x, 146 - 16 - h - (step && !big ? 1 : 0), 0);
  }
  for (i = 0; i < 4; i++) { u16 v = (u16)umod32_16((u32)i * 388 + t, 1600); spr_frame(F_BT_EN_CLOUD, (s16)((v + 2) >> 2) - 40, 130 + (i & 1) * 12 - 16, 0); }
  /* the King chewing the first of the mochi */
  if (t % 96 < 40) spr_frame(BT_EN_BITE[t % 96], 0, 0, 0);
  spr_frame(((t >> 3) & 1) ? F_CD_KING1 : F_CD_KING0, BT_EN_KINGX, BT_EN_KINGY + ((t >> 4) & 1), 0);
  if (hit && (t & 15) < 5) spr_frame(F_BT_EN_SPARK, 0, 0, 0);
  spr_frame(hit ? F_PY_CHEER_X2 : F_PY_STAND_X2, BT_EN_PYX, BT_EN_PYY, 0);
  spr_frame(F_BT_EN_KINE0 + hit, 0, 0, 0); spr_frame(F_BT_EN_MOCHI0 + hit, 0, 0, 0); spr_frame(F_BT_EN_USU, 0, 0, 0);
  spr_frame(F_BT_EN_MOON, 0, 0, 0);
  /* the fireworks behind the moon: one every 22 frames from 24, each lasting 80 */
  if (t > 24) { s16 j = (s16)((t - 24) / 22), j0 = j - 4 < 0 ? 0 : j - 4;
    for (; j >= j0; j--) firework((u8)j, t - 24 - j * 22); }
  pad0 = 0; FMAX(4);
  spr_end();
}
