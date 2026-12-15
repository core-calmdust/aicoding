/* PETTANTAN! (NEOGEO) — the play screen: the backdrop as one layer of 20 sprites (the dango, blinking floors and
   conveyors are alternative tiles of it, data/gfx.c NG_LEVEL), actors / banners / boxes as sprites, the HUD on the
   fix layer. A port of the Mega Drive draw.c (itself a port of game.js draw()), at the same places. */
#include "game.h"
#include "leaves.h"
#include "gfx.h"
#include "ngdraw.h"

u8 screen_kind;
static u8 cur_lv = 0xFF;
static s16 shx, shy;
void game_num(u32 v, char *o, u8 pad);

/* ---- the backdrop's variables: 0 the blinking floors, 1 the conveyors, 2.. the dango (shown, bobbed, gone) ---- */
static const NgLevel *LV;
static u8 vst[2 + MAX_DANGO];
/* the scenery swaying in the wind (bamboo, the sakura bough, lanterns, the streamer, susuki: bitbox scenery.js) is baked
   as LV->swk keys, one every SW_STEP frames of a 900-frame loop: sw[t] is the picture tile t shows (the slowest of its
   variables), and LV->swc lists for each key the tiles that change from the key before (tools/ngart.js) */
static u8 sw[280], sw_k;
static u16 lv_ent(u16 t) {
  u16 i = LV->toff[t], e = LV->toff[t + 1], k = LV->tb[t];
  for (; i < e; i++) k += (u16)vst[LV->tvars[i * 2]] * LV->tvars[i * 2 + 1];
  if (sw[t]) k += (u16)sw[t] * LV->sws[t];
  return k;
}
#if SW_STEP != 4
#error "sw_key assumes SW_STEP 4"
#endif
static u8 sw_key(void) { return (u8)umod32_16(S.frame >> 2, LV->swk); }
/* one key: the tiles with dango / floors / conveyors through lv_ent; the plain ones straight from ROM, copied by the
   V-blank (bg_direct) when this is the key the frame shows, else queued like any cell */
static void sw_step(u8 k, u8 last) {
  const u16 *c = LV->swc + LV->swo[k] * 2, *e = LV->swc + LV->swo[k + 1] * 2, *d = LV->swd + LV->swdo[k] * 3; u16 n = LV->swdo[k + 1] - LV->swdo[k];
  for (; c < e; c += 2) { u16 t = c[0], q; u8 r; sw[t] = (u8)c[1]; q = lv_ent(t); r = (u8)udiv16(t, 20); bg_cell((u8)(t - r * 20), r, LV->ent[q * 2], LV->ent[q * 2 + 1]); }
  if (last) bg_direct(d, n);
  else for (; n; n--, d += 3) bg_cell((u8)((d[0] >> 6) - 1), (u8)((d[0] & 63) >> 1), d[1], d[2]);
}
static void sw_to(u8 k) { while (sw_k != k) { if (++sw_k >= LV->swk) sw_k = 0; sw_step(sw_k, sw_k == k); } }
static void update_sway(void) { if (LV->swk && !S.paused) sw_to(sw_key()); }
static void set_var(u8 v, u8 s) {
  u16 i, e; if (vst[v] == s) return;
  vst[v] = s;
  for (i = LV->vo[v], e = LV->vo[v + 1]; i < e; i++) {
    u16 t = LV->vt[i], k = lv_ent(t); u8 r = (u8)udiv16(t, 20);
    bg_cell((u8)(t - r * 20), r, LV->ent[k * 2], LV->ent[k * 2 + 1]);
  }
}
static u8 blink_state(void) {
  u8 bp = umod32_16(S.frame, 240), on = bp < 190, warn = bp >= 150 && bp < 190, hide = warn && ((S.frame >> 2) & 1);
  return !on ? 0 : hide ? 1 : 2 + (u8)umod32_16(S.frame >> 4, 5);
}
static u8 dango_bob_at(u8 i) { return ISIN((u8)((u16)((u16)S.frame * 745 + (u16)mulu16(i, 6705)) >> 8)) > 9830; }
void dango_hide(u8 i) { if (screen_kind == SK_PLAY && cur_lv < STAGE_BONUS + 1 + N_TUT && cur_lv != STAGE_BONUS) set_var(2 + i, 2); }
static void update_dyn(void) {
  u8 i;
  if (LV->nvar < 2) return;
  TM(10, set_var(0, blink_state()));
  TM(11, set_var(1, (u8)((S.frame >> 2) & 7)));
  { /* each dango's phase: (frame + 9 i) * 745; set_var only when its state changes (most frames: none of them) */
    static u8 bob_t[256]; static u8 bob_ok; u16 ph = (u16)S.frame * 745; u8 n = L.ndango, *vs = vst + 2; const u8 *got = S.got;
    if (!bob_ok) { u16 a; for (a = 0; a < 256; a++) bob_t[a] = ISIN(a) > 9830; bob_ok = 1; }
    if (n > LV->nvar - 2) n = LV->nvar - 2;
    for (i = 0; i < n; i++, ph += 6705) { u8 st = got[i] ? 2 : bob_t[(u8)(ph >> 8)]; if (vs[i] != st) set_var(2 + i, st); } }
}

/* ---- the HUD on the fix layer (data/gfx.c HUD_LAYOUT: composited words for every state of the elements a cell shows) ---- */
static const HudLayout *HL; static u8 hl_id = 0xFF;
static u8 hst[16]; static s8 hcell[80];
static u16 hud_word(u8 ci) {
  const HudCell *c = &HL->cells[ci]; const u8 *st = c->st; u16 k = c->w0; u8 j;
  for (j = 0; j < c->n; j++, st += 3) k += (u16)hst[st[0]] * (u16)(st[1] | (st[2] << 8));
  return HL->words[k];
}
static void hud_set(u8 e, u8 s) {
  u16 i, n; if (hst[e] == s) return;
  hst[e] = s;
  for (i = HL->eoff[e], n = HL->eoff[e + 1]; i < n; i++) { u8 ci = HL->ecells[i], cell = HL->cells[ci].cell; fix_put(cell % 40, cell / 40, hud_word(ci)); }
}
static void hud_layout(u8 l) {
  u8 i;
  hl_id = l; HL = &HUD_LAYOUT[l];
  fix_clear_now();
  memset(hcell, -1, sizeof hcell);
  for (i = 0; i < HL->ncell; i++) hcell[HL->cells[i].cell] = i;
  memset(hst, 0, sizeof hst);
  for (i = 0; i < HL->ncell; i++) { u8 cell = HL->cells[i].cell; fix_put(cell % 40, cell / 40, hud_word(i)); }
}
/* a number (or any text in the font) straight onto row 1 of the HUD: o the 1 px offset of the glyphs in their cells */
static char hnum[4][8]; static u8 hnum_pal[4];
static void hud_text(u8 slot, const char *s, u8 col, u8 o, u8 pal) {
  char *old = hnum[slot]; u8 i, row = 1, force = hnum_pal[slot] != pal;
  hnum_pal[slot] = pal;
  for (i = 0; i < 7; i++) {
    char c = s[i] ? s[i] : ' ';
    if (!force && old[i] == c) { if (!s[i]) break; continue; }
    if (c == ' ') { s8 ci = hcell[row * 40 + col + i]; fix_put(col + i, row, ci >= 0 ? hud_word((u8)ci) : 0); }
    else fix_put(col + i, row, (u16)pal << 12 | HUD_FONT[o][FONT_IDX[(u8)c & 127]]);
    old[i] = c;
    if (!s[i]) { u8 j; for (j = i + 1; j < 7 && old[j] && old[j] != ' '; j++) { s8 ci = hcell[row * 40 + col + j]; fix_put(col + j, row, ci >= 0 ? hud_word((u8)ci) : 0); old[j] = ' '; } break; }
  }
}
static void hud_text_clear(u8 slot) { memset(hnum[slot], ' ', 7); hnum[slot][7] = 0; hnum_pal[slot] = 0xFF; }
/* right-aligned at x = 313 - 8n (offset 1), left at x = 8 (offset 0), centred on 160: x = 160 - (8n - 1) / 2 */
static void hud_num_l(u8 slot, const char *s, u8 pal) { hud_text(slot, s, 1, 0, pal); }
static void hud_num_r(u8 slot, const char *s, u8 pal) { u8 n = 0; while (s[n]) n++; hud_text(slot, s, 39 - n, 1, pal); }
static void hud_num_c(u8 slot, const char *s, u8 pal) { u8 n = 0; s16 x; while (s[n]) n++; x = 160 - (8 * n - 1) / 2; hud_text(slot, s, (u8)(x >> 3), (u8)(x & 7), pal); }
static u8 tpal_fix(u8 c) { return c == 'm' ? FP_Tm : c == 'p' ? FP_Tp : c == 'x' ? FP_Tx : c == '8' ? FP_T8 : FP_T7; }

static u32 h_score; static s16 h_bonus; static u8 h_bcol, h_mid; static u32 h_hi; static s16 h_bt; static u8 h_bn;
static void hud_reset(void) { u8 i; for (i = 0; i < 4; i++) hud_text_clear(i); h_score = 0xFFFFFFFF; h_bonus = -1; h_bcol = 0xFF; h_mid = 0xFF; h_hi = 0xFFFFFFFF; h_bt = -1; h_bn = 0xFF; }
static u8 meter_state(u8 w) {   /* the fan meter: 1 + colour * (w + 1) + fill */
  u16 k = S.pow > 0 ? udiv16((u32)S.pow << 8, powT()) : 0; u8 c, f;
  if (!k) return 0;
  c = k > 128 ? 2 : k > 51 ? 1 : 0; f = (u8)((w * k + 255) >> 8); if (f > w) f = w;
  return 1 + c * (w + 1) + f;
}
static void draw_hud(void) {
  char b[12];
  if (S.tut) {
    u8 i, l = HL_TUT;
    if (hl_id != l) { hud_layout(l); hud_reset(); }
    { extern u8 ht_word(void); hud_set(HE_TUT_TUTW, ht_word()); }   /* TUTORIAL / HOW TO PLAY · PUSH START (howto.c) */
    hud_set(HE_TUT_LESSON, S.tut_i);
    for (i = 0; i < N_TUT; i++) hud_set(HE_TUT_DOT0 + i, i < S.tut_i || (i == S.tut_i && S.tut_ok) ? 2 : i == S.tut_i ? 1 : 0);
    hud_set(HE_TUT_FANICO, S.pow > 0);
    hud_set(HE_TUT_METER, meter_state(24));
    return;
  }
  if (S.bon) {
    if (hl_id != HL_BONUS) { hud_layout(HL_BONUS); hud_reset(); }
    hud_set(HE_BONUS_LIVES, S.lives > 1 ? MIN(6, S.lives - 1) : 0);
    hud_set(HE_BONUS_BLV, S.b_lv);
    hud_set(HE_BONUS_COUNT, S.b_n);
    if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); hud_num_l(0, b, FP_T7); }
    { s16 sec = (S.b_t + 59) / 60, key; if (sec < 0) sec = 0; key = sec * 2 + (sec <= 5 && ((S.frame >> 3) & 1));
      if (key != h_bt) { h_bt = key; game_num(sec, b, 2); hud_num_r(1, b, (key & 1) ? FP_Tp : FP_T7); } }
    return;
  }
  if (hl_id != HL_PLAY) { hud_layout(HL_PLAY); hud_reset(); }
  hud_set(HE_PLAY_LIVES, S.lives > 1 ? MIN(6, S.lives - 1) : 0);
  hud_set(HE_PLAY_BONUSW, S.tmode);   /* BONUS, or TIME after a TIME OVER */
  if (S.score != h_score) { h_score = S.score; game_num(S.score, b, 6); hud_num_l(0, b, FP_T7); }
  {
    u8 mid = umod32_16(S.frame - S.stageF, 360) >= 180;
    u32 hi = sav_scores(S.gm)[0].s; if (S.score > hi) hi = S.score;
    if (mid != h_mid && !(S.mode == M_CLEAR && h_mid != 0xFF)) {   /* (STAGE CLEAR holds it: the swap costs 60 lines, the souls want them) */
      h_mid = mid;
      if (mid) { hud_set(HE_PLAY_MID0, 0); hud_set(HE_PLAY_MID1, 0); h_hi = 0xFFFFFFFF; }
      else {
        u16 k = (u16)(S.round - 1) * 5 + S.stage;   /* "STAGE r-n" up to round 20; past it the plain stage number */
        hud_text_clear(2);
        { u8 j; for (j = 13; j < 27; j++) { s8 ci = hcell[40 + j]; fix_put(j, 1, ci >= 0 ? hud_word((u8)ci) : 0); } }
        hud_set(HE_PLAY_MID0, 1 + (k < 100 ? k : S.stage)); hud_set(HE_PLAY_MID1, 1 + (S.tut ? STAGE_TUT + S.tut_i : S.stage));
      }
    }
    if (h_mid == 1 && hi != h_hi) { h_hi = hi;   /* (h_mid: while STAGE CLEAR holds the stage's name, the number stays off it) */
      game_num(hi, b, 6); hud_num_c(2, b, FP_T7); }
  }
  { u8 col = S.bonus <= 1000 && ((S.frame >> 4) & 1);
    if (S.bonus != h_bonus || col != h_bcol) { h_bonus = S.bonus; h_bcol = col; game_num(S.bonus < 0 ? 0 : S.bonus, b, 4); hud_num_r(1, b, col ? FP_Tp : FP_T7); } }
  hud_set(HE_PLAY_FANICO, S.pow > 0 && (S.pow > 120 || ((S.frame >> 2) & 1) || (S.frame & 1)));
  hud_set(HE_PLAY_METER, meter_state(28));
}

/* ---- play_screen: a level's backdrop, the HUD, nothing else ---- */
void play_screen(u8 lv) {
  u16 t; static u16 buf[560]; u8 i;
  screen_kind = SK_PLAY; cur_lv = lv; LV = &NG_LEVEL[lv];
  memset(vst, 0, sizeof vst);
  memset(sw, 0, sizeof sw); sw_k = 0;
  amb_init();
  if (LV->nvar >= 2) {
    vst[0] = blink_state(); vst[1] = (u8)((S.frame >> 2) & 7);
    for (i = 0; i < L.ndango && 2 + i < LV->nvar; i++) vst[2 + i] = S.got[i] ? 2 : dango_bob_at(i);
  }
  for (t = 0; t < 280; t++) { u16 k = lv_ent(t); buf[t * 2] = LV->ent[k * 2]; buf[t * 2 + 1] = LV->ent[k * 2 + 1]; }
  if (LV->swk) {   /* the sway from key 0 to the frame's key: the plain tiles' words into buf, the others' pictures into sw */
    u8 k = sw_key();
    while (sw_k != k) {
      const u16 *c, *e, *d; u16 n;
      if (++sw_k >= LV->swk) sw_k = 0;
      for (c = LV->swc + LV->swo[sw_k] * 2, e = LV->swc + LV->swo[sw_k + 1] * 2; c < e; c += 2) sw[c[0]] = (u8)c[1];
      for (d = LV->swd + LV->swdo[sw_k] * 3, n = LV->swdo[sw_k + 1] - LV->swdo[sw_k]; n; n--, d += 3) { u16 q = ((d[0] & 63) >> 1) * 20 + (d[0] >> 6) - 1; buf[q * 2] = d[1]; buf[q * 2 + 1] = d[2]; }
    }
    for (t = 0; t < 280; t++) if (sw[t]) { u16 k2 = lv_ent(t); buf[t * 2] = LV->ent[k2 * 2]; buf[t * 2 + 1] = LV->ent[k2 * 2 + 1]; }
  }
  spr_begin(); spr_end(); wait_vblank();   /* the last screen's sprites go */
  bg_show(buf, 1);
  hl_id = 0xFF;
  ov_reset();
  draw_hud();
}

/* ---- sprites ---- */
static const u8 POPPAL[4] = { TP_C7, TP_m_, TP_p_, TP_x_ };
static void draw_pops(void) {
  u8 i;
  for (i = 0; i < MAX_POPS; i++) { Pop *p = &S.pops[i]; if (p->t > 0) spr_text(p->s, PX(p->x), PX(p->y) - 8, POPPAL[p->col & 3], 1, 1, 1); }
  if (S.mode == M_DYING && S.bonus <= 0 && !S.tut && S.t < 190) spr_text("TIME OVER", 160, 84, TP_p_, 1, 2, 1);   /* the miss of a TIME OVER */
  if (S.chainT > 0 && S.chain >= 2) { char t[4] = "x"; game_num(S.chain, t + 1, 1); spr_text(t, PX(S.P.x), PX(S.P.y) - 30, S.chain >= 5 ? TP_m_ : TP_C7, 1, 1, 1); }
}
/* the particles: dust '8'/'E', sparks '7'/'l', soup 'r'/'q', leaves (draw_fx_s of the Mega Drive) */
static const u16 LEAF_F[2][LEAF_N] = {
  { F_DOT2_G_, F_DOT2_H_, F_DOT2_S_, F_DOT2_D, F_DOT2_E, F_DOT2_G_, F_DOT2_D },
  { F_DOT1_G_, F_DOT1_H_, F_DOT1_S_, F_DOT1_D, F_DOT1_E, F_DOT1_G_, F_DOT1_D } };
static void draw_fx(void) {
  extern u8 fx_hi; Fx *f = S.fx, *end = S.fx + fx_hi;
  for (; f < end; f++) {
    s16 t = f->t; s32 x, y; u16 fr;
    if (t <= 0) continue;
    if (f->k == FK_LEAF) {
      const s16 *p;
      if (t < 6 && (t & 1)) continue;
      p = (const s16 *)f->vx - t * 2;
      x = f->x + p[0]; if ((u32)x >= (u32)WRAPW) x += x < 0 ? WRAPW : -WRAPW;
      y = f->y + p[1];
      fr = LEAF_F[(t >> 1) & 1][f->c];
    } else {
      x = f->x; y = f->y;
      fr = f->k == FK_DUST ? (t > 8 ? F_DOT0_E : F_DOT0_8) : f->k == FK_SPARK ? ((t & 2) ? F_DOT0_L_ : F_DOT0_7) : ((t & 4) ? F_DOT0_Q_ : F_DOT0_R_);
    }
    spr_frame(fr, PX(x), PX(y), 0);
  }
}
static void draw_player(s16 wx) {
  Player *P = &S.P; s16 x = PX(P->x) + wx, y = PX(P->y); u16 f = F_PY_STAND; u8 fl = P->face < 0 ? SF_H : 0;
  if (S.inv && (S.frame & 2)) return;
  if (S.mode == M_DYING) { spr_rot(F_PY_OUCH, x - 8, y - 16, S.t > 40 ? (s32)S.t * 64 : 0, 0); return; }
  if (S.pow > 0) {   /* the meter and the fan on her back first: they sit in front of her */
    u16 k = udiv16((u32)S.pow << 8, powT());
    if (k > 51 || ((S.frame >> 2) & 1)) {
      s16 w = (s16)((12 * k + 255) >> 8); if (w > 12) w = 12;
      spr_frame((k > 128 ? F_METER_X0 : k > 51 ? F_METER_M0 : F_METER_P0) + w, x - 7, y - 21, 0);
    }
    if (S.fanT == 0 && P->st != ST_LAD && P->st != ST_POLE && (S.pow > 120 || ((S.frame >> 2) & 1))) spr_frame(F_FAN_ICO, x - (P->face > 0 ? 11 : -3), y - 15, 0);
  }
  if (S.mode == M_CLEAR) { u8 bz = (S.t >> 3) & 3; spr_frame(F_PY_BANZAI0 + bz, x - 8, y - 16 - (bz == 2), fl); return; }   /* banzai on the moon: the paws pump (16 wide) */
  else if (P->st == ST_LAD || P->st == ST_POLE) f = F_PY_CLIMB0 + (udiv16((u16)PX(P->y), 6) & 1);
  else if (S.fanT > 0) f = F_PY_FAN;
  else if (P->st == ST_AIR) f = P->vy < 0 ? F_PY_JUMP : F_PY_FALL;
  else if (ABS(P->vx) > 51) f = F_PY_RUN0 + ((S.frame >> 3) & 3);
  else if ((umod32_16(S.frame, 200)) > 192) f = F_PY_BLINK;
  spr_frame(f, x - 8, y - 16, fl);
}
static u16 kick_base(u16 f) {
  if (f == F_WISP0 || f == F_WISP1 || f == F_WISP_S0 || f == F_WISP_S1) return F_WISP0;
  if (f == F_TANUKI_S0 || f == F_TANUKI_S1 || f == F_TANUKI0 || f == F_TANUKI1) return F_TANUKI_S0;
  if (f == F_CROW0 || f == F_CROW1) return F_CROW0;
  if (f == F_KASA0 || f == F_KASA1) return F_KASA0;
  if (f == F_TANUKI_BALL) return F_TANUKI_BALL;
  return F_DARUMA0;
}
static void draw_enemy(Actor *e, s16 wx) {
  s16 x = PX(e->x) - 8 + wx, y = PX(e->y) - 16; u16 f = 0; u8 fl = e->dir < 0 ? SF_H : 0, side = e->st == ES_WALK || e->st == ES_FALL;
  if (e->st == ES_WAIT) return;
  if (e->type == EN_ONI) {
    s16 ox = PX(e->x) - 12 + wx, oy = PX(e->y) - 32;
    f = side ? F_ONI_S0 + ((e->t >> 4) & 1) : e->st == ES_CLIMB ? F_ONI_B0 + ((e->t >> 4) & 1) : F_ONI0;
    if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1) { if (S.frame & 1) spr_frame(f, ox, oy, 0); } return; }
    if (e->st == ES_STUN) { spr_frame(F_STARS, ox + 4, oy - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, ox, oy, 0); return; }
    spr_frame(f, ox, oy, e->dir < 0 ? SF_H : 0); return;
  }
  if (e->st == ES_CLIMB && (e->type == EN_WISP || e->type == EN_TANUKI)) {
    s16 dy = e->type == EN_WISP ? ((ISIN((u8)(e->t * 1157 >> 8)) * 3 + 16384) >> 15) - 1 : 0;
    spr_frame((e->type == EN_WISP ? F_WISP_B0 : F_TANUKI_B0) + ((e->t >> 3) & 1), x, y + dy, 0); return;
  }
  if (e->type == EN_WISP) { f = (side ? F_WISP_S0 : F_WISP0) + ((e->t >> 4) & 1); y += ((ISIN((u8)(e->t * 1157 >> 8)) * 3 + 16384) >> 15) - 1; }
  else if (e->type == EN_TANUKI) { f = e->st == ES_ROLL || (e->st == ES_FALL && e->roll > 0) ? F_TANUKI_BALL : e->st == ES_CROUCH ? F_TANUKI1 : F_TANUKI_S0 + ((e->t >> 3) & 1); if (e->st == ES_CROUCH) y++; }
  else if (e->type == EN_CROW) f = F_CROW0 + ((e->t >> 3) & 1);
  else if (e->type == EN_KASA) f = e->st == ES_HOP || e->st == ES_FALL ? F_KASA1 : F_KASA0;
  if (e->st == ES_SPAWN) { if ((e->t >> 2) & 1 ? (umod32_16(S.frame, 3) == 0) : 1) spr_frame(f, x, y, fl); return; }
  if (e->st == ES_KICKED) { spr_rot(kick_base(f), x, y, (s32)e->t * 102, fl); return; }
  if (e->st == ES_STUN) { spr_frame(F_STARS, x + 4, y - 6 - ((e->t >> 3) & 1), 0); if (!(e->stunT < 50 && ((e->stunT >> 2) & 1) && (S.frame & 1))) spr_frame(f, x, y, ((e->t >> 3) & 1) ? SF_H : 0); return; }
  if (e->type == EN_TANUKI && e->st == ES_ROLL) { spr_rot(F_TANUKI_BALL, x, y, e->dir < 0 ? -((s32)e->t * 90) : (s32)e->t * 90, 0); return; }
  spr_frame(f, x, y, fl);
}
static void draw_daruma(Actor *d, s16 wx) {
  s16 x = PX(d->x) - 8 + wx, y = PX(d->y) - 16; s32 q; u8 k;
  if (d->hot && (S.frame & 2)) spr_frame(F_HOTBOX, x, y, 0);
  if (d->st == ES_LAD) { spr_frame(F_DARUMA_BACK, x, y, 0); return; }
  if (d->st == ES_WOB) { s32 kk = 256 - d->wt * 256 / WOB_T; s32 sway = ((s32)ISIN((u8)(d->wt * 4700 >> 8)) * 115 >> 14) * kk >> 8; sway = sway * kk >> 8; spr_rot(F_DARUMA0, x, y, sway, 0); return; }
  q = d->rot >> 8; k = (u8)(((q % 4) + 4) % 4);
  { static const u16 FR[4] = { F_DARUMA0, F_DARUMA_SIDE, F_DARUMA_BACK, F_DARUMA_SIDE };
    if (d->st == ES_KICKED) spr_rot(FR[k], x, y, (s32)d->t * 77, k == 3); else spr_frame(FR[k], x, y, k == 3 ? SF_H : 0); }
}
static void draw_tengu(void) {
  s16 x = L.perch.x, y = L.perch.y - 24; u16 f = F_TG_IDLE0 + ((S.frame >> 4) & 1); u8 fl;
  if (S.tg_st == 4) return;
  if (S.tg_st == 1) f = S.tg_t < 24 ? F_TG_THROW : F_TG_IDLE0;
  if (S.tg_st == 2) { f = F_TG_ANGRY; x += (S.frame & 2) ? 1 : -1; }
  if (S.tg_st == 3) { f = F_TG_FLY0 + ((S.frame >> 2) & 1); y -= (s16)((s32)S.tg_t * S.tg_t * 3 / 100); x += (s16)(S.tg_t * 6 / 10); }
  fl = (S.P.x < FX(x + 12) && S.tg_st != 3) ? SF_H : 0;
  spr_frame(f, x, y, fl);
}
static void draw_wind(Wind *w, s16 wx) {
  u16 f = F_WIND0_0 + w->seed * 30 + w->t; s16 x = w->x + wx;
  if (x < -80 || x > 400) return;
  if (w->dir > 0) spr_frame(f, x, w->y, 0);
  else spr_frame(f, x - WIND_W - 2 * WIND_X0, w->y, SF_H);
}
static void draw_mallet(const Mallet *m) {
  u8 c = mallet_cycle(m), down = c >= 70 && c < 84; s16 h, hy;
  if (c < 40) h = 4 + udiv16((u16)c * 55, 100); else if (c < 70) h = 26; else if (c < 74) h = 26 - (c - 70) * 13 / 2; else if (c < 84) h = 0; else h = udiv16((u16)(c - 84) * 35, 100);
  hy = m->y - 22 - h;
  if (c >= 70 && c < 76) { u8 i; for (i = 0; i < 4; i++) spr_frame(F_DOT0_7, m->x + 2 + i * 7, m->y - 15 - (c - 70), 0); }
  spr_frame(F_KINEFULL, m->x, hy, 0);
  spr_frame(down ? F_USU_MOCHI_FLAT : F_USU_MOCHI, m->x + 3, m->y - 16 + (down ? 1 : 0), 0);
  spr_frame(F_USU, m->x, m->y - 13, 0);
}
static void draw_actors(void) {
  static const s16 wxs[3] = { 0, -320, 320 }; u8 k, i, pside;
  { s16 px = PX(S.P.x); pside = px > 320 - 64 ? 1 : px < 64 ? 2 : 0; }
  for (k = 0; k < 3; k++) {
    s16 wx = wxs[k];
    if (k == 0 || pside == k) draw_player(wx);
    for (i = 0; i < MAX_WINDS; i++) if (S.winds[i].t >= 0 && S.winds[i].t < 30) draw_wind(&S.winds[i], wx);
    for (i = 0; i < MAX_DAR; i++) { Actor *d = &S.dar[i]; s16 px; if (!d->used) continue; px = PX(d->x);
      if (k == 0 || (k == 1 && px > 320 - 64) || (k == 2 && px < 64)) draw_daruma(d, wx); }
    for (i = 0; i < S.nen; i++) { Actor *e = &S.en[i]; s16 px; if (e->st == ES_WAIT) continue; px = PX(e->x);
      if (k == 0 || (k == 1 && px > 320 - 64) || (k == 2 && px < 64)) draw_enemy(e, wx); }
  }
}
static void draw_bonus_sprites(void) {
  Player *P = &S.P; u8 i;
  draw_pops(); draw_fx();
  if (!(S.mode == M_BEND && S.b_res == 2 && S.t > 30)) {
    u16 f = P->st == ST_SINK ? (S.b_sink < 5 ? F_PY_FALL : F_PY_STAND) : P->vy < -256 ? F_PY_JUMP : P->vy > 256 ? F_PY_FALL : F_PY_CHEER;
    if (S.mode == M_BEND && S.b_res == 1) f = ((S.t >> 4) & 1) ? F_PY_CHEER : F_PY_STAND;
    if (S.mode == M_BEND && S.b_res == 2) f = F_PY_OUCH;
    if (!(S.mode == M_BEND && S.b_res == 2 && PX(P->y) - 16 > 203 - 8)) spr_frame(f, PX(P->x) - 8, PX(P->y) - 16, P->face < 0 ? SF_H : 0);
  }
  for (i = 0; i < N_BONUS_DANGO; i++) if (!S.b_got[i]) { u8 bob = ISIN((u8)((S.frame + i * 9) * 745 >> 8)) > 9830 ? 1 : 0; spr_frame(F_DANGO_P, BONUS_DANGO[i][0] - 4, BONUS_DANGO[i][1] - 16 + bob, 0); }
  for (i = 0; i < 3; i++) {
    s32 d = S.pad_d[i]; s16 di = (s16)((d + (d >= 0 ? 128 : -128)) / 256);
    if (di < -4) di = -4; if (di > 8) di = 8;
    spr_frame(F_PAD8_0 + i * 13 + (di + 4), (BONUS_PADS[i][0] + BONUS_PADS[i][1]) / 2, BONUS_TOP, 0);
  }
}
static void set_scroll(void) {
  if (S.shake) { shx = (s16)(rnd16() % 5) - 2; shy = (s16)(rnd16() % 5) - 2; } else shx = shy = 0;
  if (S.paused) shx = shy = 0;
  spr_dx = shx; spr_dy = shy; bg_shake(shx, shy);
}
void draw_play(void) {
  u8 i, under;
  if (screen_kind != SK_PLAY) return;
  set_scroll();
  spr_begin();
  TM(14, under = ov_draw_front());   /* banners and boxes in front of everything (1: the tutorial's box goes behind instead) */
  TM(12, update_sway());
  if (S.bon) { draw_bonus_sprites(); TM(8, draw_ambient(TH_NIGHT)); draw_hud(); spr_dx = spr_dy = 0; spr_end(); return; }
  TM(2, update_dyn());
  TM(3, draw_pops(); draw_fx());
  if (S.onibi_on && !(S.ob_stun > 0 && (S.frame & 1))) spr_frame(F_ONIBI0 + ((S.frame >> 3) & 1), PX(S.ob_x) - 8, PX(S.ob_y) - 8, 0);
  TM(4, draw_actors());
  {
  TMX(0, for (i = 0; i < L.ncloud; i++) spr_frame(F_CLOUD_BAMBOO + DEF->theme, PX(L.cloud[i].x), PX(L.cloud[i].y), 0););
  TMX(1, if (S.moon_on) { u16 k = S.moon_t; s16 dy = k < 30 ? -30 + k : (s16)((ISIN((u8)((u32)k * 41 / 10)) * 2 + 8192) >> 14);
    spr_frame(F_MOON, S.moon_x, S.moon_y + dy, 0); if (ISIN((u8)((k % 640) * 68 / 10)) > -8000 && (S.frame & 1)) spr_frame(F_GLOW, S.moon_x, S.moon_y, 0); });
  TMX(2, if (!S.tut || DEF->goal == GOAL_MOON) draw_tengu(););
  TMX(3, for (i = 0; i < L.nfan; i++) { s16 b; if (S.fanGot[i]) continue; b = (s16)((ISIN((u8)((S.frame + i * 40) * 34 / 10)) * 2 + 8192) >> 14);
    spr_frame(F_FAN, L.fan[i].x - 8, L.fan[i].y - 18 + b, 0); if (S.frame & 1) spr_frame(F_GLOW, L.fan[i].x - 8, L.fan[i].y - 20 + b, 0); });
  TMX(4, if (S.item_on && (S.item_t > 120 || ((S.item_t >> 3) & 1))) spr_frame(F_KAKI + S.item_kind, S.item_x - 8, S.item_y - 16, 0););
  TMX(5, for (i = 0; i < L.nmallet; i++) draw_mallet(&L.mallet[i]););
  TMX(6, for (i = 0; i < L.nspring; i++) { Spring *s = &L.spring[i]; spr_frame(s->hit ? F_SPRING1 : F_SPRING0, s->x, s->y, 0); if (s->hit) s->hit--; });
  }
  TM(13, if (under) ov_draw_back());
  /* last: behind everything but the backdrop. Not while STAGE CLEAR's scroll stands open over the stage: its souls and
     soroban want the time, and the little lights would only show dimmed at the edges */
  if (!(S.mode == M_CLEAR && S.t > 44)) TM(8, draw_ambient(DEF->theme));
  TM(9, draw_hud());
  spr_dx = spr_dy = 0;
  TM(15, spr_end());
}
