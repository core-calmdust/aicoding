/* PETTANTAN! (Mega Drive) — the story: the opening (four panels), the throne after stage 5 and its two endings.
   game.js stepStory / drawStory: the lines type out two frames a character; B skips ahead, START skips the opening. */
#include "game.h"
#include "gfx.h"
#include "texts.h"

#define SDY (-14)
extern u32 big_ram[];
static Canvas tb;                 /* the text box (plane A) */
static u8 typed[3]; static u8 sc_shown = 0xFF; static u8 choice_key;
enum { SC_BITE, SC_KING, SC_DEAL, SC_SIGN, SC_THRONE, SC_SERVE, SC_TEAR };
static u8 scene(void) { return S.mode == M_OPENING ? S.sp : S.mode == M_ENDING ? SC_THRONE : S.mode == M_ESERVE ? SC_SERVE : SC_TEAR; }
static const u16 *line(u8 i) {
  u8 sc = scene(), ja = S.ja ? 3 : 0;
  if (sc <= SC_SIGN) return (S.ja ? TX_OPENING_JA : TX_OPENING_EN)[sc * 3 + i];
  if (sc == SC_THRONE) return TX_ENDING[ja + i];
  if (sc == SC_SERVE) return TX_SERVE[ja + i];
  return TX_TEAR[ja + i];
}
static u16 full_len(void) { return (u16)(cv_wlen(line(0)) + cv_wlen(line(1)) + cv_wlen(line(2))) * 2 + 20; }
extern void story_scene_enter(void);
extern void story_scene_draw(u8 sc, u16 t);
void scr_story_enter(void) {
  story_scene_enter();
  cv_init(&tb, VR_PLANEA, 0, 15, 40, 13, 1, big_ram, 1);
  sc_shown = 0xFF;
}
static void to_first_stage(void) { S.sp = 0; S.stage = 0; snd_stop(); load_stage(1); }
void scr_story_step(void) {
  u16 full = full_len(); u8 a = !!(pad_p & (B_B | B_C));
  if (S.mode == M_OPENING) {
    if ((pad_p & B_ST) && S.t > 10) { to_first_stage(); return; }
    if ((a && S.t > full) || S.t > full + 200) { S.sp++; S.t = 0; if (S.sp == 3) snd_sfx(SFX_DOOR); if (S.sp >= 4) to_first_stage(); return; }
    if (a && S.t < full) S.t = full;
    if (S.sp == 3 && S.t == 120) { snd_sfx(SFX_BONK); S.shake = 8; }
    if (S.shake) S.shake--;
    return;
  }
  if (S.mode == M_ENDING) {
    if (a && S.t < full) { S.t = full; return; }
    if (S.t <= full) return;
    if (pad_p & (B_LF | B_RT | B_UP | B_DN)) { S.ec ^= 1; snd_sfx(SFX_MOVE); }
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
void scr_story_draw(void) {
  u8 sc = scene(), i, jp = S.ja; u16 t = S.t, full = full_len(); s16 n;
  spr_begin();
  if (sc != sc_shown) {
    sc_shown = sc; typed[0] = typed[1] = typed[2] = 0; choice_key = 0xFF;
    cv_clear(&tb);
    cv_rect(&tb, 8, 170 + SDY, 304, 60, PC_BLACK); cv_frame(&tb, 8, 170 + SDY, 304, 60, sc == SC_BITE ? PC('5') : PC('q'));
    if (S.mode == M_OPENING) cv_text(&tb, "START = SKIP", 312, 232 + SDY, PC('9'), 2, 1, 0);
  }
  story_scene_draw(sc, t);
  /* type the lines out */
  n = t / 2;
  for (i = 0; i < 3; i++) {
    const u16 *l = line(i); s16 len = cv_wlen(l), want = n < 0 ? 0 : n > len ? len : n;
    n -= len;
    if (want > typed[i]) {
      u8 c = (i == 0 && (sc == SC_KING || sc == SC_THRONE)) ? PC('p') : PC('7');   /* the speaker's line */
      {
        /* draw just the new characters (each character's x is the width of the ones before it) */
        s16 x = 18, k;
        for (k = 0; k < typed[i]; k++) x += l[k] < 0x100 ? 8 : 16;
        for (k = typed[i]; k < want; k++) {
          u16 one[2]; one[0] = l[k]; one[1] = 0;
          if (jp) cv_wtext(&tb, one, x, 173 + i * 18 + SDY, c, 0, -1); else cv_wtext(&tb, one, x, 178 + i * 14 + SDY - 4, c, 0, -1);
          x += l[k] < 0x100 ? 8 : 16;
        }
      }
      typed[i] = (u8)want;
    }
  }
  if (S.mode == M_ENDING && t > full) {
    u8 key = S.ec | (((t >> 3) & 1) << 1);
    if (key != choice_key) {
      choice_key = key;
      cv_rect(&tb, 60, 138 + SDY, 200, 26, PC_BLACK); cv_frame(&tb, 60, 138 + SDY, 200, 26, PC('m'));
      for (i = 0; i < 2; i++) {
        u8 on = S.ec == i; s16 x = i ? 210 : 110, ww;
        if (jp) { const u16 *w = i ? TX_tear_ja : TX_serve_ja; ww = cv_wtw(w); cv_wtext(&tb, w, x, 143 + SDY, on ? PC('m') : PC('8'), 1, -1); }
        else { const char *w = i ? "TEAR IT UP" : "SERVE"; ww = cv_tw(w, 1); cv_text(&tb, w, x, 147 + SDY, on ? PC('m') : PC('8'), 1, 1, 1); }
        if (on && ((t >> 3) & 1)) cv_text(&tb, ">", x - ww / 2 - 10, 147 + SDY, PC('m'), 0, 1, 1);
      }
    }
  }
  if (S.mode == M_ESERVE && t > full && choice_key != 0xEE) {
    s16 w = cv_tw("BAD END", 2) + 24, y = 104 - 60 + SDY; choice_key = 0xEE;
    cv_rect(&tb, 160 - w / 2, y, w, 26, PC_BLACK); cv_frame(&tb, 160 - w / 2, y, w, 26, PC('q')); cv_text(&tb, "BAD END", 160, y + 6, PC('q'), 1, 2, 1);
  }
  cv_flush(&tb);
  spr_end();
}
/* the scenes: placeholder until the baked pictures land */
void story_scene_enter(void) { full_screen(); screen_kind = SK_STORY; }
void story_scene_draw(u8 sc, u16 t) { (void)sc; (void)t; }
