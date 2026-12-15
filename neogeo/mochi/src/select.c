/* PETTANTAN! (NEOGEO) — the mode select, as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js with
   bitbox/js/modesel.js): a moon-viewing night on the veranda; the modes are lacquer plaques, the chosen one washi with
   the King's seal and a sheen running across it; Tsukimi hops from plaque to plaque; the round moon window shows a
   little scene of each mode behind shoji that close and open when the choice changes, Kurobane perched on top; choosing
   slams the GO seal down, the other plaques fly off, Kurobane leaves and the night fades into the stage card.
   The pictures are the browser's own drawing cut into layers by tools/ngart6.js; here they are put together at the
   browser's times and places (its 240 lines: AY moves them 8 up). The first frame drawn is in front (spr.h). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"

void game_num(u32 v, char *o, u8 pad);
#define AY(y) ((y) - 8)
#define P(f, x, y) spr_frame((f), (x), AY(y), 0)
#define PF(f, x, y) spr_frame((f), (x), AY(y), SF_H)

static u8 ms_go, ms_moved, ms_old, ms_bgk;
static u16 ms_selT;
/* the test mode's GAME MODE and SELECT TIME (svc.c, こあ2 2026-12-15): one mode only goes straight to its confirm; the
   clock runs down from 20 s, ticking over the last 5, and at 0 the mode the cursor is on is taken (as the arcade's
   bitbox/js/modesel.js) */
u8 svc_fixed_mode(void); u16 svc_sel_frames(void); extern u8 svc_skip;
static u8 ms_fixed, ms_forced; static u16 ms_lim, ms_clk;

/* round(sin(idx) × a) for the bobs and sways (BT_SIN: Q14, 1024 a turn) */
static s16 sn(u16 idx, s16 a) { return (s16)(((s32)BT_SIN[idx & 1023] * a + 8192) >> 14); }

/* the clock in the top right: f frames left of lim, TIME and the seconds, red and shaking over the last 5, the bar under
   them running down. The name entry's 20 s (screens.c) are on the same clock */
void ms_clock(u16 f, u16 lim) {
  u16 sec = udiv16(f + 59, 60); u8 last = sec <= 5, sh = last && f && umod32_16(f, 60) > 50;
  u16 d0 = (last ? F_MS_CLKD_P0 : F_MS_CLKD_M0);
  P(d0 + udiv16(sec, 10), MS_CKD + sh, MS_CKY + 12); P(d0 + umod32_16(sec, 10), MS_CKD + 16 + sh, MS_CKY + 12);
  if (f) { u16 w = udiv16((u32)(MS_CKBW * 2) * f + lim, lim * 2); if (w) P((last ? F_MS_CLKB_Q1 : F_MS_CLKB_N1) + w - 1, 0, 0); }
  P(last ? F_MS_CLK_R : F_MS_CLK, 0, 0);
}
void scr_select_enter(void) {
  u8 g = sav_lastgm(), fresh = !sav_plays() && !sav_tut(), fx = svc_fixed_mode();
  /* GAME MODE fixed (ARCADE ONLY …): the select is not shown at all, START goes straight into that mode's run
     (こあ2 2026-12-15「アーケードオンリーとかにした場合は難易度選択画面をスキップしてよい」) */
  if (fx) { S.sel = fx - 1; svc_skip = 1; new_game(fx == 1 ? GM_EASY : fx == 3 ? GM_ARCADE : GM_NORMAL); return; }
  if (screen_kind != SK_FULL) full_screen();
  S.mode = M_SELECT; S.t = 0; S.sel = fresh ? 3 : g == GM_EASY ? 0 : g == GM_ARCADE ? 2 : 1;
  ms_go = 0; ms_moved = 0; ms_bgk = 0;
  ms_lim = svc_sel_frames(); ms_clk = 0; ms_forced = 0; ms_fixed = 0;
  ms_old = S.sel;
  if (!snd_playing()) snd_play(MU_TITLE);   /* (DEMO SOUND OFF left the title silent: the music starts here) */
  bg_show(NG_PIC[MS_BG0], 1);
}
void scr_select_step(void) {
  u8 old = S.sel;
  if (ms_go) {   /* the confirm plays for MS_GOLEN frames (A / START again skips it), then the game starts */
    ms_go++;
    if (ms_go > MS_GOLEN || ((pad_p & (B_B | B_C | B_ST)) && ms_go > 10)) {
      ms_go = 0;
      if (S.sel == 3) { start_tutorial(); return; }
      new_game(S.sel == 0 ? GM_EASY : S.sel == 2 ? GM_ARCADE : GM_NORMAL);
    }
    return;
  }
  if (ms_lim) {
    u16 left = ++ms_clk < ms_lim ? ms_lim - ms_clk : 0;
    if (left && left <= 300 && umod32_16(left, 60) == 0) snd_sfx(SFX_TICK);
    if (!left) { ms_go = 1; ms_forced = 1; snd_sfx(SFX_SELECT); return; }
  }
  if (pad_p & (B_UP | B_LF)) S.sel = (S.sel + 3) & 3;
  if (pad_p & (B_DN | B_RT)) S.sel = (S.sel + 1) & 3;
  if (old != S.sel) { ms_old = old; ms_selT = S.t; ms_moved = 1; snd_sfx(SFX_MOVE); }
  if ((pad_p & (B_B | B_C | B_ST)) && S.t > 6) { ms_go = 1; snd_sfx(SFX_SELECT); }
}

/* select.js scene(i, t): one mode's little scene in the moon window. The runners come out from behind the ring: the
   mask (ms_ringm, in front of them) hides them left of the circle as the browser's clip does, so a runner is drawn only
   from MS_XMIN on (wholly under the mask until it reaches the circle). Front first: the browser's order reversed. */
static void scene(u8 i, u16 t) {
  const s16 gy = MS_GY;
  if (i == 0) {   /* EASY: Tsukimi strolls, a sleepy wisp drifts after her, dango hang in the air */
    s16 x = (s16)MS_RUN0[umod32_16(t, 420)], wx = x - 34, wy = gy - 22 + sn((u16)(mulu16(t, 1738) >> 8), 3); u8 k;
    if (wx >= MS_XMIN) { u16 m = umod32_16(t, 90); if (m < 60) P(F_MS_Z, wx + 14, wy - 6 - (m >> 4)); P((t >> 5) & 1 ? F_WISP0 : F_WISP1, wx, wy); }
    if (x >= MS_XMIN) P((t >> 4) & 1 ? F_PY_RUN1 : F_PY_RUN3, x, gy - 16);
    for (k = 0; k < 3; k++) { s16 dx = MS_CX - 30 + k * 30, dy = gy - 30 + sn((u16)((mulu16(t, 1391) >> 8) + k * 163), 2); if (x < dx) P(F_DANGO_P, dx - 4, dy); }
  } else if (i == 1) {   /* NORMAL: a dash across the hill with a tanuki on her heels, grabbing dango as she goes */
    s16 x = (s16)MS_RUN1[umod32_16(t, 200)]; u16 m = umod32_16(t, 50); u8 jump = m < 18, k; s16 jy = jump ? MS_JUMP1[m] : 0;
    static const u16 RUN[4] = { F_PY_RUN0, F_PY_RUN1, F_PY_RUN2, F_PY_RUN3 };
    if (x - 28 >= MS_XMIN) P((t >> 3) & 1 ? F_TANUKI0 : F_TANUKI1, x - 28, gy - 16);
    if (x >= MS_XMIN) P(jump ? F_PY_JUMP : RUN[(t >> 2) & 3], x, gy - 16 - jy);
    for (k = 0; k < 4; k++) { s16 dx = MS_CX - 36 + k * 22, dy = gy - 14 - (k & 1) * 10;
      if (x + 8 < dx) P(F_DANGO_P, dx - 4, dy); else if (x + 8 - dx < 10) P(F_MS_SPARK, dx, dy + 4); }
  } else if (i == 2) {   /* ARCADE: the hopping umbrella ghost and the oni close in */
    s16 x = (s16)MS_RUN2[umod32_16(t, 240)], s = BT_SIN[(mulu16(t, 4636) >> 8) & 1023], hop;
    static const u16 RUN[4] = { F_PY_RUN0, F_PY_RUN1, F_PY_RUN2, F_PY_RUN3 };
    if (s < 0) s = -s; hop = (s16)(((s32)s * 14 + 8192) >> 14);
    if (((t >> 3) & 1) && x + 5 >= MS_XMIN) P(F_MS_EX, x + 5, gy - 30);
    if (x - 58 >= MS_XMIN) P((t >> 4) & 1 ? F_ONI0 : F_ONI1, x - 58, gy - 32);
    if (x - 26 >= MS_XMIN) P((t >> 3) & 1 ? F_KASA0 : F_KASA1, x - 26, gy - 16 - hop);
    if (x >= MS_XMIN) P(RUN[(t >> 2) & 3], x, gy - 16);
  } else {   /* TUTORIAL: Kurobane points at a lesson; Tsukimi practises a jump over a dango, the A button lights up */
    u16 ph = umod32_16(t, 60); s16 jy = ph < 24 ? MS_JUMP3[ph] : 0;
    P(F_MS_STICK, MS_CX, MS_CY + (ph < 30 ? 0 : 1));
    P(ph < 8 ? F_MS_ABTN1 : F_MS_ABTN0, MS_CX, MS_CY);
    P(jy ? F_PY_JUMP : F_PY_STAND, MS_CX - 64 + MS_TUTX[ph], gy - 16 - jy);
    P(F_DANGO_P, MS_CX - 12, gy - 9);
    PF((t >> 4) & 1 ? F_TG_IDLE0 : F_TG_IDLE1, MS_CX + 14, gy - 24);
  }
}

void scr_select_draw(void) {
  const u16 t = S.t, since = ms_moved ? S.t - ms_selT : 999;
  const u8 go = ms_go, sel = S.sel, settled = t >= 26 || !MS_WY[t];
  const s16 cy = MS_CY + (t < 26 ? MS_WY[t] : 0);
  s16 px[4]; u8 i;
  /* the stars' twinkle and the veranda's grass: the backdrop picture of (t >> 3) mod 23 */
  if (t && !(t & 7)) { if (++ms_bgk >= MS_NK) ms_bgk = 0; bg_show(NG_PIC[MS_BG0 + ms_bgk], 1); }
  spr_begin();
  /* the clock, in front of it all (it stays at 0 while the confirm plays after the time ran out) */
  if (ms_lim && !ms_fixed && (!go || ms_forced)) ms_clock(ms_clk < ms_lim ? ms_lim - ms_clk : 0, ms_lim);
  /* the fade into the stage card, the hint, the title */
  if (go && MS_DIM[go]) { u16 f = F_MS_DIM1 + MS_DIM[go] - 1; u8 c; for (c = 0; c < 20; c++) spr_frame(f, c * 16, 0, 0); }
  if (!go) P(F_MS_HINT0 + ((t >> 4) & 1), 0, 0);
  P(F_MS_TITLE, 0, t < 16 ? MS_TTY[t] : 0);
  /* where the plaques are: coming in one by one, the chosen one popped out, the others flying off on GO */
  for (i = 0; i < 4; i++) {
    s16 s = (s16)t - 5 * i, x = MS_X0 - MS_ENTX[s < 0 ? 0 : s > 20 ? 20 : s];
    if (i == sel) x += MS_POP[since > 14 ? 14 : since];
    else if (go) x -= MS_GOX[go > 24 ? 24 : go];
    px[i] = x;
  }
  /* Tsukimi, the cursor (once the first plaque is half in) */
  if (MS_ENTX[t > 20 ? 20 : t] < 110) {
    s16 fy = MS_Y0 + sel * (MS_CH + MS_GAP) + 14, hop = since < 8 ? MS_HOP[since] : 0; u16 f;
    if (go) { f = (go >> 3) & 1 ? F_PY_CHEER : F_PY_JUMP; fy -= MS_GJ[go]; }
    else f = since < 8 ? F_PY_JUMP : ((t >> 5) & 1) ? F_PY_STAND : ((t & 63) < 4 ? F_PY_BLINK : F_PY_STAND);
    P(f, 3, fy - hop);
  }
  /* the GO seal on the chosen plaque, its sparks */
  if (go) {
    s16 x = px[sel], y = MS_Y0 + sel * (MS_CH + MS_GAP);
    P(go < 7 ? F_MS_SEAL0 + go : F_MS_SEAL7, x, y);
    if (go >= 7 && go < 16) { const s16 *r = MS_RAY + (go - 7) * 12; u8 k; for (k = 0; k < 6; k++, r += 2) P(F_DOT0_L_, x + r[0], y + r[1]); }
  }
  /* Kurobane on the window, or flying off; the ring's left part (over the chosen plaque's edge) */
  if (go) PF((go >> 2) & 1 ? F_TG_FLY0 : F_TG_FLY1, MS_CX + MS_KB[go * 2], cy + MS_KB[go * 2 + 1]);
  else PF((t >> 4) & 1 ? F_TG_IDLE0 : F_TG_IDLE1, MS_CX - 8, cy - MS_R - 22);
  P(F_MS_RINGL, MS_CX, cy);
  /* under the window: the mode's name on a ribbon, the best score (or the tutorial's NEW! / CLEARED!) */
  if (t >= 26) {
    P(F_MS_RIB0 + sel, MS_CX, MS_CY);
    if (sel < 3) { char b[8]; game_num(sav_scores(sel == 0 ? GM_EASY : sel == 2 ? GM_ARCADE : GM_NORMAL)[0].s, b, 6);
      spr_text(b, MS_CX + MS_BEST_DX, AY(MS_CY + MS_BEST_DY), MS_TP_BEST, 0, 1, 1); P(F_MS_BEST, MS_CX, MS_CY);
      /* the mode's continues (EASY 2; NORMAL and ARCADE grow to 2, こあ2 2026-12-15) */
      spr_text(sel == 0 || sav_plays() >= 3 ? "2" : "1", MS_CX + MS_CONT_DX, AY(MS_CY + MS_CONT_DY), MS_TP_BEST, 0, 1, 1); P(F_MS_CONT, MS_CX, MS_CY); }
    else P(sav_tut() ? F_MS_CLR : (t >> 4) & 1 ? F_MS_NEW_L : F_MS_NEW_M, MS_CX, MS_CY);
  }
  /* the plaques: washi (its words, the sheen, the paper) or lacquer */
  for (i = 0; i < 4; i++) {
    s16 x = px[i], y = MS_Y0 + i * (MS_CH + MS_GAP);
    if (x < -MS_CW) continue;
    if (i == sel) {
      u16 bf = MS_BANDF[umod32_16(t, 100)];
      P(i == 0 ? F_MS_ON0_0 : i == 1 ? F_MS_ON1_0 : i == 2 ? F_MS_ON2_0 : sav_tut() ? F_MS_ON3_1 : F_MS_ON3_0, x, y);
      if (bf != 0xFFFF) P(bf, x + MS_BANDX[umod32_16(t, 100)], y);
      P(F_MS_ON, x, y);
    } else P(i == 0 ? F_MS_OFF0 : i == 1 ? F_MS_OFF1 : i == 2 ? F_MS_OFF2 : F_MS_OFF3, x, y);
  }
  /* the rest of the ring (with the mask of night around it once the window is up) */
  P(settled ? F_MS_RINGM : F_MS_RINGR, MS_CX, cy);
  if (settled) {
    /* the shoji slide shut and open again when the choice changes (the old scene behind them until they meet) */
    if (since >= 1 && since < 18 && MS_SHO[since - 1] != 0xFFFF) P(MS_SHO[since - 1], MS_CX, MS_CY);
    scene(since < 9 ? ms_old : sel, t);
    for (i = 0; i < 9; i++) P(MS_GWF[i] + 2 + sn((u16)((mulu16(t, 1043) >> 8) + i * 277), 2), MS_CX - MS_R + 6 + i * 11, MS_GY + 1);
    P(F_MS_WINH, MS_CX, MS_CY);
  } else P(F_MS_WIN, MS_CX, cy);
  /* the clouds drifting behind it all */
  for (i = 0; i < 2; i++) { s16 x = (s16)umod32_16((mulu16(t, i ? 205 : 123) >> 10) + i * 170, 420) - 60; P(F_MS_CLOUD, x, i ? MS_CLOUD_Y1 : 54); }
  spr_end();
}
