/* PETTANTAN! (NEOGEO) — the story: the opening (four panels), the throne after stage 5 and its two endings.
   game.js stepStory / drawStory: the lines type out two frames a character; A skips ahead, START skips the opening.
   The opening's scenes are recorded frame by frame (tools/ngopen.js, op_draw). The ending's: the backdrop is a picture
   on the backdrop layer (its looks change a few tiles), the king, the contract and the torn halves are frames; the text
   box and its lines are frames too (tools/ngart3.js). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"

enum { SC_BITE, SC_KING, SC_DEAL, SC_SIGN, SC_THRONE, SC_SERVE, SC_TEAR };
static u8 scene(void) { return S.mode == M_OPENING ? S.sp : S.mode == M_ENDING ? SC_THRONE : S.mode == M_ESERVE ? SC_SERVE : SC_TEAR; }
static u8 rv_scene(void) { u8 sc = scene(), r3 = S.round > 2 ? 2 : 0; if (S.round > 1) { if (sc == SC_THRONE) return 7 + r3; if (sc == SC_TEAR) return 8 + r3; } return sc; }   /* round 2: the King rattled, 3 on: his bluster gone (game.js ENDING2 / 3, TEAR2 / 3) */
static u16 line_rv(u8 i) { return ST_RV[rv_scene() * 6 + (S.ja ? 3 : 0) + i]; }
static u16 full_len(void) { return (u16)(NG_RV[line_rv(0)].n + NG_RV[line_rv(1)].n + NG_RV[line_rv(2)].n) * 2 + 20; }
#define EC_T (10 * 60)   /* the contract: 10 s to serve or tear it up */
void ms_clock(u16 f, u16 lim);
static u8 st_sc = 0xFF; static u16 st_look;
static u8 op_typed;   /* the opening: B showed this panel's lines whole (game.js S.typed) */
void scr_story_enter(void) { full_screen(); screen_kind = SK_STORY; st_sc = 0xFF; op_typed = 0; }
static void to_first_stage(void) {
  S.sp = 0; S.stage = 0;
#ifdef STAGETEST
  S.stage = STAGETEST % 10;
#if STAGETEST % 10 == 9
  S.stage = 0; start_bonus(); return;   /* test builds: STAGETEST=r9 goes straight to the bonus stage */
#endif
#endif
  snd_stop(); load_stage(1);
}
#define OP_NG_T 379
void scr_story_step(void) {
  u16 full = full_len(); u8 a = !!(pad_p & (B_B | B_C));
  if (S.mode == M_OPENING) {
    if ((pad_p & B_ST) && S.t > 10) { to_first_stage(); return; }
    /* each panel plays its own 4-bar phrase of the opening's song (MU_OP1 + panel, megadrive/mochi/tools/opslice.js) and
       turns as it ends, so the song closes with the last panel (game.js OP_T). The phrase is 384 ticks of the Z80's 60 Hz
       timer: 379 of these 59.19 Hz frames. B turns a panel early, into the next phrase */
    if ((a && (S.t > full || op_typed)) || S.t >= OP_NG_T) { S.sp++; S.t = 0; op_typed = 0; if (S.sp == 3) snd_sfx(SFX_DOOR); if (S.sp >= 4) { to_first_stage(); return; } snd_play(MU_OP1 + S.sp); return; }
    if (a && S.t < full) op_typed = 1;   /* B while the lines type out shows them whole; the pictures run on with the song */
    if (S.sp == 3 && S.t == 120) { snd_sfx(SFX_STAMP); S.shake = 8; }   /* the paw stamped on the contract */
    if (S.shake) S.shake--;
    return;
  }
  if (S.mode == M_ENDING) {
    if (a && S.t < full) { S.t = full; return; }
    if (S.t <= full) return;
    if (pad_p & (B_LF | B_RT | B_UP | B_DN)) { S.ec ^= 1; snd_sfx(SFX_MOVE); }
    /* 10 s to choose on the mode select's clock, ticking over the last 5; at 0 the one the cursor is on is taken (TEAR IT
       UP unless moved: game.js EC_LIM, こあ 2026-12-16) */
    { u16 used = S.t - full; if (used < EC_T) { u16 left = EC_T - used; if (left <= 300 && umod32_16(left, 60) == 0) snd_sfx(SFX_TICK); } else a = 1; }
    if (a || (pad_p & B_ST)) {
      snd_stop();
      if (S.ec == 0) { S.mode = M_ESERVE; S.t = 0; snd_play(MU_OVER); }
      else { S.mode = M_ETEAR; S.t = 0; S.shake = 20; snd_sfx(SFX_BONK); snd_sfx(SFX_KICK); }
    }
    return;
  }
  if (S.shake) S.shake--;
  if (a && S.t < full) { S.t = full; return; }
  if ((a && S.t > full + 30) || S.t > full + 260) {
    if (S.mode == M_ESERVE) { S.mode = M_GAMEOVER; S.t = 300; after_game(); }
    else start_bonus();
  }
}
/* the look for (t >> 4): stars and Kurobane's wings; the bite and the paw come at set times. Tiles of the last look go
   back to the picture's, then the new look's go in */
static void st_set_look(u8 sc, u16 t) {
  const NgScene *s = &NG_SCENE[sc]; u8 e = (sc == SC_BITE && t > 60) || (sc == SC_SIGN && t >= 120);
  u16 off = s->idx[e * 14 + (t >> 4) % 14], n, k;
  if (off == 0xFFFF) off = s->idx[(t >> 4) % 14];
  if (off == 0xFFFF || off == st_look) return;
  if (st_look != 0xFFFF) { const u16 *d = s->diff + st_look, *p = NG_PIC[s->pic]; n = d[0];
    for (k = 0; k < n; k++) { u16 ti = d[1 + k * 3]; u8 r = (u8)udiv16(ti, 20); bg_cell((u8)(ti - r * 20), r, p[ti * 2], p[ti * 2 + 1]); } }
  { const u16 *d = s->diff + off; n = d[0];
    for (k = 0; k < n; k++) { u16 ti = d[1 + k * 3]; u8 r = (u8)udiv16(ti, 20); bg_cell((u8)(ti - r * 20), r, d[2 + k * 3], d[3 + k * 3]); } }
  st_look = off;
}
/* the opening's four scenes move on every frame (game.js openArt), played back from what tools/ngopen.js recorded: the
   backdrop's changed tiles for each frame since the last one shown (a press that jumps t ahead puts them all in), and
   the frame's list of movers */
static u16 op_t;
static void op_draw(u8 sc, u16 t) {
  const NgOpen *o = &NG_OPEN[sc]; const s16 *p, *e;
  if (t > o->tmax) t = o->tmax;
  for (; op_t < t; op_t++) {
    const u16 *d = o->dt + o->dto[op_t + 1], *de = o->dt + o->dto[op_t + 2];
    for (; d < de; d += 3) { u16 c = o->dc[d[0]]; bg_cell((u8)(c >> 8), (u8)c, d[1], d[2]); }
  }
  for (p = o->st + o->sto[t], e = o->st + o->sto[t + 1]; p < e; ) {
    u16 w0 = (u16)p[0], w1 = (u16)p[1];
    if (w1 & 0x8000) { spr_frame_zoom(o->loc[w0], p[2], p[3], (u8)p[4]); p += 5; }
    else { spr_frame(o->loc[w0 & 511], (s16)(w1 & 511), (s16)((w0 >> 9) | ((w1 >> 2) & 0x80)) - 14, 0); p += 2; }
  }
}
#define Y (-14)
static void story_sprites(u8 sc, u16 t) {
  u8 kf = (t >> 4) & 1;
  switch (sc) {
  case SC_THRONE: spr_frame(F_ST_K3_0 + kf, 112, 30 + Y, 0); break;
  case SC_SERVE: spr_frame(F_ST_PYR, 136, 104 + Y, 0); spr_frame(F_ST_K3_0 + kf, 112, 34 + Y, 0); break;
  case SC_TEAR: {
    u16 tt = t > 40 ? 40 : t; u8 j = (u8)((tt + 2) / 4); if (j > ST_NH) j = ST_NH;
    spr_frame(F_ST_PYC, 240, 112 + Y, 0);
    spr_frame(F_ST_HL0 + j * 2, -(s16)(tt * 22 / 40), (s16)(tt * 26 / 40) + Y, 0);
    spr_frame(F_ST_HR0 + j * 2, (s16)(tt * 22 / 40), (s16)(tt * 34 / 40) + Y, 0);
    spr_frame(F_ST_K2_0 + kf, 20, 50 + (S.shake ? (vframe & 2) : 0) + Y, 0);
    break; }
  }
}
void scr_story_draw(void) {
  u8 sc = scene(), i; u16 t = S.t, full = full_len(); s16 n;
  if (sc != st_sc) { spr_begin(); spr_end(); wait_vblank(); bg_show(NG_PIC[sc < SC_THRONE ? NG_OPEN[sc].pic : NG_SCENE[sc].pic], 1); st_sc = sc; st_look = 0xFFFF; op_t = 0; }
  spr_begin();
  /* the scene, shaking. The opening's movers go first, then blank columns up to the most they take: the text, the box
     and the lines that type out, keep their sprites while the movers come and go (spr_put rewrites a sprite's tiles
     only when its column holds something else); they lie below the scene, so the order does not show */
  if (sc < SC_THRONE) {
    spr_dx = spr_dy = 0; if (S.shake) { spr_dx = (s16)(rnd16() % 5) - 2; spr_dy = (s16)(rnd16() % 5) - 2; }
    bg_shake(spr_dx, spr_dy);
    op_draw(sc, t); spr_pad(NG_OPEN[sc].cols);
  }
  spr_dx = spr_dy = 0;
  /* the text box, typed out */
  if (S.mode == M_ENDING && t > full) {
    ms_clock(t - full < EC_T ? EC_T - (t - full) : 0, EC_T);   /* the 10 s to choose */
    for (i = 0; i < 2; i++) {
      u8 on = S.ec == i; s16 x = i ? 210 : 110, ww = S.ja ? (i ? ST_CH_JA_W1 : ST_CH_JA_W0) : (i ? ST_CH_EN_W1 : ST_CH_EN_W0);
      if (on && ((t >> 3) & 1)) spr_text(">", x - ww / 2 - 10, 147 + Y, TP_m_, 0, 1, 1);
      spr_frame((S.ja ? F_ST_CH_JA00 : F_ST_CH_EN00) + i * 2 + on, 0, 0, 0);
    }
    spr_frame(F_ST_CHBOX, 0, 0, 0);
  }
  if (S.mode == M_ESERVE && t > full) spr_frame(F_ST_BADEND, 0, 0, 0);
  n = S.mode == M_OPENING && op_typed ? 0x7FFF : t / 2;
  { u16 c0 = spr_count();   /* (the lines take more columns as they type: the box behind them keeps its place) */
    for (i = 0; i < 3; i++) { u16 rv = line_rv(i); s16 len = NG_RV[rv].n, want = n < 0 ? 0 : n > len ? len : n; n -= len; spr_reveal(rv, want, 0, 0); }
    spr_pad(c0 + ST_LINE_COLS); }
  if (S.mode == M_OPENING) spr_frame(F_ST_SKIP, 0, 0, 0);
  spr_frame(sc == SC_BITE ? F_ST_BOX5 : F_ST_BOXQ, 0, 0, 0);
  /* the ending's scenes, shaking (behind the box) */
  if (sc >= SC_THRONE) {
    if (S.shake) { spr_dx = (s16)(rnd16() % 5) - 2; spr_dy = (s16)(rnd16() % 5) - 2; }
    bg_shake(spr_dx, spr_dy);
    st_set_look(sc, t); story_sprites(sc, t);
    spr_dx = spr_dy = 0;
  }
  spr_end();
}
