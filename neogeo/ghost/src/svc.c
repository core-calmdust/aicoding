/* GHOST TRAIN (NEOGEO) — the cabinet's side, as on an MVS board and as the NEOGEO PETTANTAN!'s (neogeo/mochi/src/svc.c,
   こあ 2026-12-16「ゴーストのコインオペ指針もぺったんと同じに」): the soft DIP (the rank in 8 levels round NORMAL, lives,
   extends, a fixed game mode, continues, the select's time, the coins, the demo sound), coins and credits, the
   bookkeeping, and the test mode the TEST button opens (input, sound, colour and monitor tests, the settings, the
   bookkeeping, data clear). The same items as BITBOX ARCADE's test mode (bitbox/js/service.js). The settings and the
   books are kept on the memory card at $720 (save.c keeps the scores at $600). The game counts the coins itself
   (REG_STATUS_A bit 3 — coin slot 3 — bit 2 the service button, REG_SYSTYPE bit 7 the test button; the site's core
   passes them). claude/neogeo-ghost-spec.md §3.6. */
#include "gt.h"
#include "gfx.h"
#include "snd.h"
#include "spr.h"
#include "ng.h"

void card_write(u16 at, const void *src, u16 n);
void card_read(u16 at, void *dst, u16 n);
void sav_clear_scores(void);
void layers_off(void); void fix_clear_now(void);
#define REG_SYSTYPE REG8(0x300081)
static void game_num(u32 v, char *o, u8 pad) {   /* v in decimal, at least pad digits */
  char t[12]; u8 k = 0, i;
  do { t[k++] = '0' + (u8)umod32_16(v, 10); v = udiv32_16(v, 10); } while (v && k < 10);
  while (k < pad) t[k++] = '0';
  for (i = 0; i < k; i++) o[i] = t[k - 1 - i]; o[k] = 0;
}

/* ---------------- the settings and the books ---------------- */
enum { D_DIFF, D_LIVES, D_EXT, D_MODE, D_CONT, D_TIME, D_COIN, D_DEMO, N_D };
static const u8 D0[N_D] = { 3, 1, 0, 0, 0, 0, 0, 0 };   /* the factory settings: LEVEL-4 NORMAL, 3 lives, FREE PLAY */
static const u8 DN[N_D] = { 8, 4, 4, 4, 4, 4, 8, 2 };   /* how many values each has */
static const u8 COIN_IN[8] = { 0, 1, 1, 1, 2, 2, 3, 4 }, COIN_CR[8] = { 0, 1, 2, 3, 1, 3, 1, 1 };
static const u8 SEL_SEC[4] = { 20, 10, 30, 0 };
#define DIP_AT 0x720
typedef struct { char magic[4]; u8 d[N_D]; u32 coins, svcs, plays, conts, tuts, frames, longest; u16 modes[3]; u8 pad, sum; } Svc;
static Svc sv;
s16 dip_rk8 = 256, dip_rk6 = 256; u8 dip_lv0 = 3, dip_contall;
static u8 credits, coin_acc, flash;
static u8 sys_h, sys_p;   /* K_COIN, K_SVC, K_TEST as now and as pressed this frame */
#define K_COIN 1
#define K_SVC 2
#define K_TEST 4

static u8 sv_sum(void) { const u8 *p = (const u8 *)&sv; u16 i; u8 s = 0xA5; for (i = 0; i < __builtin_offsetof(Svc, sum); i++) s = (u8)((s << 1 | s >> 7) ^ p[i]); return s; }
static void sv_write(void) { sv.sum = sv_sum(); card_write(DIP_AT, &sv, sizeof sv); }
static void apply(void) {
  dip_rk8 = 256 + 20 * ((s16)sv.d[D_DIFF] - 3);   /* (0.08 × 256 = 20.48: LEVEL-1 ×0.77 … LEVEL-8 ×1.31: the ghosts' speed) */
  dip_rk6 = 256 + 15 * ((s16)sv.d[D_DIFF] - 3);   /* (0.06: the light's drain; game.js spd, drain × BB.rk) */
  /* coin play: AS THE MODE is as many continues as coins (こあ 2026-12-16「コインオペの時はコンティニュー回数無制限（投入すればOK）」) */
  dip_lv0 = 2 + sv.d[D_LIVES]; dip_contall = sv.d[D_CONT] == 1 || (sv.d[D_CONT] == 0 && sv.d[D_COIN]);
}
static void books_clear(void) { sv.coins = sv.svcs = sv.plays = sv.conts = sv.tuts = sv.frames = sv.longest = 0; sv.modes[0] = sv.modes[1] = sv.modes[2] = 0; }
static void factory(void) { u8 i; for (i = 0; i < N_D; i++) sv.d[i] = D0[i]; }
void svc_init(void) {
  u8 i;
  card_read(DIP_AT, &sv, sizeof sv);
  if (sv.magic[0] != 'D' || sv.magic[1] != 'I' || sv.magic[2] != 'P' || sv.magic[3] != '1' || sv.sum != sv_sum()) {
    memset(&sv, 0, sizeof sv); sv.magic[0] = 'D'; sv.magic[1] = 'I'; sv.magic[2] = 'P'; sv.magic[3] = '1'; factory(); sv_write();
  }
  for (i = 0; i < N_D; i++) if (sv.d[i] >= DN[i]) sv.d[i] = D0[i];
  apply();
}

/* ---------------- coins and credits ---------------- */
u8 svc_coinop(void) { return sv.d[D_COIN] != 0; }
u8 svc_diff(void) { return sv.d[D_DIFF]; }
u8 svc_credits(void) { return credits; }
u8 svc_flash(void) { return flash; }
void svc_noc(void) { flash = 60; }   /* START with no credit (howto.c): INSERT COIN flashes */
u8 svc_quiet(void) { return sv.d[D_DEMO] == 1 && !(sv.d[D_COIN] && credits); }   /* DEMO SOUND OFF: the title, the cast and the best 10 are silent (until a credit is in) */
u8 svc_demo_off(void) { return sv.d[D_DEMO] == 1; }
static void add_credits(u8 n) { credits = credits + n > 9 ? 9 : credits + n; }
static void coin(void) {
  u8 c = sv.d[D_COIN];
  sv.coins++; snd_sfx(SFX_COIN);
  if (!c) { sv_write(); return; }
  if (++coin_acc >= COIN_IN[c]) { coin_acc = 0; add_credits(COIN_CR[c]); }
  sv_write();
}
void svc_poll(void) {
  u8 a = ~REG_STATUS_A, y = ~REG_SYSTYPE, k = (a & 8 ? K_COIN : 0) | (a & 4 ? K_SVC : 0) | (y & 0x80 ? K_TEST : 0);
  sys_p = k & ~sys_h; sys_h = k;
  if (flash) flash--;
}
u8 svc_want_test(void) { return sys_p & K_TEST; }
u8 svc_pay(void) {   /* a continue: in coin play it costs a credit (none: INSERT COIN flashes, YES does nothing) */
  if (svc_coinop()) { if (!credits) { flash = 60; return 0; } credits--; }
  sv.conts++;
  return 1;
}
u8 svc_cont(u8 def) { u8 c = sv.d[D_CONT]; return c == 0 ? (dip_contall ? 9 : def) : c == 1 ? 9 : c == 2 ? 3 : 0; }
u8 svc_start_pause(void) { return !svc_coinop(); }   /* coin play: START doesn't pause (the player's menu does; こあ 2026-12-16) */
u32 svc_ext(u32 n) { u8 e = sv.d[D_EXT]; return n == 0xFFFFFFFFUL || e == 0 ? n : e == 1 ? n >> 1 : e == 2 ? (n >= 0x80000000UL ? 0xFFFFFFFFUL : n << 1) : 0xFFFFFFFFUL; }   /* (game.js: score ≥ nextLife × BB.ext) */
u8 svc_fixed_mode(void) { return sv.d[D_MODE]; }   /* 0 the player chooses, 1 EASY, 2 NORMAL, 3 ARCADE only */
u16 svc_sel_frames(void) { return SEL_SEC[sv.d[D_TIME]] * 60; }

/* before the game's frame: the coins (and SELECT, a coin in coin play: the touch screen has no coin slot), START at the
   title only with a credit (it takes one) */
static u8 run_on, run_tut, last_mode = 0xFF; static u32 run_f;
void svc_gate(void) {
  u8 m = S.mode, attract_ = m == M_TITLE || m == M_CAST || m == M_SCORES, q = svc_quiet();
  if (sys_p & K_COIN) coin();
  if (sys_p & K_SVC) { add_credits(1); sv.svcs++; snd_sfx(SFX_COIN); sv_write(); }
  if (svc_coinop() && (pad_p & B_SEL) && m != M_ENTRY) coin();
  /* the first credit into a silent attract (DEMO SOUND OFF): back to the title, its song from the top (as PETTANTAN!'s,
     こあ2 2026-12-15「コインを入れたらタイトル曲が最初からなるように」) */
  if (q && !svc_quiet() && attract_) { extern void attract(void); attract(); pad_p &= ~B_ST; return; }
  if (attract_ && (pad_p & B_ST) && svc_coinop()) {
    if (!credits) { pad_p &= ~B_ST; flash = 60; } else credits--;
  }
}
static void run_end(void) {
  if (!run_on) return;
  run_on = 0; sv.frames += run_f; if (!run_tut && run_f > sv.longest) sv.longest = run_f;
  sv_write();
}
/* after it: the books (a game or a tutorial begun from the select, the time played, the end of the run) */
u8 svc_skip;   /* set by scr_select_enter when GAME MODE is fixed: the run starts straight from the title */
void svc_track(void) {
  u8 m = S.mode;
  if ((last_mode == M_SELECT || svc_skip) && m != M_SELECT && m != M_TITLE) {
    svc_skip = 0; run_end(); run_on = 1; run_f = 0; run_tut = S.tut;
    if (S.tut) sv.tuts++; else { sv.plays++; if (S.gm < 3) sv.modes[S.gm]++; }
  }
  if (run_on) {
    if (m == M_TITLE || m == M_CAST || m == M_SCORES || m == M_SELECT || m == M_ENTRY) run_end();
    else if (m != M_CONTINUE && m != M_GAMEOVER) run_f++;
  }
  last_mode = m;
}

/* ================ the test mode ================ */
/* everything on the fix layer, written straight into VRAM after each V-blank from a copy of the screen */
static u16 (*fm)[40]; static u32 fdirty;   /* (the screen's copy lives in a sprite list's buffer: the test mode shows no sprites, and the RAM is full) */
enum { P_WHITE = 1, P_YEL, P_CYAN, P_RED, P_GREY, P_INV, P_FIELD, P_BAR };   /* P_BAR..P_BAR+8: the colour bars */
static u16 ngc(u8 r, u8 g, u8 b) { return (u16)(((r & 1) << 14) | ((g & 1) << 13) | ((b & 1) << 12) | ((r >> 1) << 8) | ((g >> 1) << 4) | (b >> 1)); }
#define BLACK 0x8000
static void pal_text(u8 p, u16 bg, u16 fg) { volatile u16 *d = PALRAM + p * 16; u8 i; d[0] = 0; for (i = 1; i < 16; i++) d[i] = bg; d[15] = fg; }
static void pals(void) {
  u8 i, k;
  pal_text(P_WHITE, BLACK, ngc(31, 31, 31)); pal_text(P_YEL, BLACK, ngc(31, 27, 6)); pal_text(P_CYAN, BLACK, ngc(10, 26, 31));
  pal_text(P_RED, BLACK, ngc(31, 9, 9)); pal_text(P_GREY, BLACK, ngc(17, 17, 19)); pal_text(P_INV, ngc(31, 31, 31), BLACK);
  pal_text(P_FIELD, BLACK, BLACK);
  /* the bars: red, green, blue, white, levels 1..15 and 16..30 (two palettes each), and the four level 31s */
  for (k = 0; k < 4; k++) for (i = 1; i < 16; i++) {
    u8 a = i, b = i + 15;
    PALRAM[(P_BAR + k * 2) * 16 + i] = ngc(k == 0 || k == 3 ? a : 0, k == 1 || k == 3 ? a : 0, k == 2 || k == 3 ? a : 0);
    PALRAM[(P_BAR + k * 2 + 1) * 16 + i] = ngc(k == 0 || k == 3 ? b : 0, k == 1 || k == 3 ? b : 0, k == 2 || k == 3 ? b : 0);
  }
  for (k = 0; k < 4; k++) PALRAM[(P_BAR + 8) * 16 + 1 + k] = ngc(k == 0 || k == 3 ? 31 : 0, k == 1 || k == 3 ? 31 : 0, k == 2 || k == 3 ? 31 : 0);
  PALRAM[0x0FFF] = BLACK;   /* the backdrop */
}
static void fput(u8 c, u8 r, u16 w) { if (c < 40 && r < 28 && fm[r][c] != w) { fm[r][c] = w; fdirty |= 1UL << r; } }
static u16 glyph(char ch, u8 pal) { return (u16)pal << 12 | TEST_FONT[TEST_FIDX[(u8)ch & 127]]; }
static u8 slen(const char *s) { u8 n = 0; while (s[n]) n++; return n; }
static void ftext(u8 c, u8 r, const char *s, u8 pal) { for (; *s; s++, c++) fput(c, r, *s == ' ' && pal != P_INV ? 0 : glyph(*s, pal)); }
static void fpad(u8 c, u8 r, const char *s, u8 pal, u8 w) { u8 n = slen(s); ftext(c, r, s, pal); for (; n < w; n++) fput(c + n, r, pal == P_INV ? glyph(' ', pal) : 0); }
static void fright(u8 c1, u8 r, const char *s, u8 pal) { ftext((u8)(c1 + 1 - slen(s)), r, s, pal); }
static void fcentre(u8 r, const char *s, u8 pal) { ftext((u8)(20 - slen(s) / 2), r, s, pal); }
static void fclear(void) { u8 r, c; for (r = 0; r < 28; r++) for (c = 0; c < 40; c++) fput(c, r, 0); }
static void fflush(void) {
  u8 r, c;
  if (!fdirty) return;
  REG_VRAMMOD = 32;
  for (r = 0; r < 28; r++) if (fdirty & (1UL << r)) { REG_VRAMADDR = FIXMAP + r + 2; for (c = 0; c < 40; c++) REG_VRAMRW = fm[r][c]; }
  REG_VRAMMOD = 1; fdirty = 0;
}
static char *cat(char *o, const char *s) { while (*s) *o++ = *s++; *o = 0; return o; }
static char *num(char *o, u32 v, u8 w) { game_num(v, o, w); while (*o) o++; return o; }
static void hms(char *o, u32 frames) {   /* H:MM:SS */
  u32 s = frames / 60, h = s / 3600; u8 m = (u8)(s / 60 % 60), x = (u8)(s % 60);
  o = num(o, h, 1); *o++ = ':'; *o++ = '0' + m / 10; *o++ = '0' + m % 10; *o++ = ':'; *o++ = '0' + x / 10; *o++ = '0' + x % 10; *o = 0;
}

/* the panel, raw (1 = held): up 1 down 2 left 4 right 8 A 16 B 32 C 64 D 128, START 256 SELECT 512 */
static u16 p1h, p1p, p2h; static u8 rep_t;
static void pads(void) {
  u8 st = ~REG_STATUS_B; u16 o = p1h;
  p1h = (u8)~REG_P1CNT | (st & 1 ? 256 : 0) | (st & 2 ? 512 : 0);
  p2h = (u8)~REG_P2CNT | (st & 4 ? 256 : 0) | (st & 8 ? 512 : 0);
  p1p = p1h & ~o;
  if (p1h & 15) { if (!(o & 15)) rep_t = 0; else if (++rep_t >= 22) { rep_t = 17; p1p |= p1h & 15; } }   /* the lever repeats */
}
#define T_UP 1
#define T_DN 2
#define T_LF 4
#define T_RT 8
#define T_A 16
#define T_B 32
#define T_ST 256

enum { PG_MAIN, PG_INPUT, PG_SOUND, PG_COLOR, PG_MONITOR, PG_GAME, PG_COIN, PG_BOOK, PG_CLEAR };
static u8 page, cur, sub, conf; static u16 pt;
static const char *const MAIN_L[9] = { "INPUT TEST", "SOUND TEST", "COLOR TEST", "MONITOR TEST", "GAME SETTINGS", "COIN SETTINGS", "BOOKKEEPING", "DATA CLEAR", "EXIT" };

static const char *const DIFF_N[8], *const COIN_N[8];
static void header(const char *title) {
  char b[16];
  ftext(2, 1, "GHOST TRAIN  TEST MODE", P_WHITE);
  if (svc_coinop()) { cat(num(cat(b, "CREDIT "), credits, 2), ""); fright(37, 1, b, P_YEL); } else fright(37, 1, "FREE PLAY", P_YEL);
  { u8 c; for (c = 2; c < 38; c++) fput(c, 2, glyph('-', P_GREY)); }
  if (title) ftext(2, 4, title, P_YEL);
}
static void footer(const char *a, const char *b) { fpad(2, 25, a, P_GREY, 36); fpad(2, 26, b ? b : "", P_GREY, 36); }
static void go(u8 pg) { page = pg; cur = 0; sub = 0; conf = 0; pt = 0; fclear(); }

/* ---- main menu ---- */
static void pg_main(void) {
  u8 i; char b[40];
  if (p1p & T_UP) { cur = (cur + 8) % 9; snd_sfx(SFX_MOVE); }
  if (p1p & T_DN) { cur = (cur + 1) % 9; snd_sfx(SFX_MOVE); }
  if (p1p & (T_A | T_ST)) { u8 c = cur; snd_sfx(SFX_SELECT); if (c == 8) { page = 0xFF; return; } go(PG_INPUT + c); return; }
  header("MAIN MENU");
  for (i = 0; i < 9; i++) { char *o = b; *o++ = ' '; *o++ = '1' + i; *o++ = '.'; *o++ = ' '; cat(o, MAIN_L[i]); fpad(3, (u8)(6 + i * 2), b, i == cur ? P_INV : P_WHITE, 26); }
  footer("UP/DOWN CHOOSE   A OK", "TEST BUTTON: BACK TO THE GAME");
}

/* ---- input test ---- */
static u16 cnt[6];
static void tlamp(u8 c, u8 r, const char *s, u8 on) { ftext(c, r, s, on ? P_INV : P_WHITE); }
static void lever(u8 c, u8 r, u16 h) {
  static const char AR[4] = { 4, 5, 7, 6 };   /* ↑ ↓ ← → (the font's) */
  u8 u = h & 1, d = (h >> 1) & 1, l = (h >> 2) & 1, rt = (h >> 3) & 1, x, y;
  for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) {
    u8 on = (y == 0 ? u : y == 2 ? d : !u && !d) && (x == 0 ? l : x == 2 ? rt : !l && !rt);
    char ch = x == 1 && y == 0 ? AR[0] : x == 1 && y == 2 ? AR[1] : y == 1 && x == 0 ? AR[2] : y == 1 && x == 2 ? AR[3] : x == 1 ? '+' : '.';
    fput(c + x * 2, r + y, on ? (u16)P_YEL << 12 | TF_SOLID(15) : glyph(ch, P_GREY));
  }
}
static void pg_input(void) {
  static const char *const BN[6] = { "A", "B", "C", "D", "START", "SELECT" };
  static const char *const ROLE[4] = { "JUMP", "LIGHT", "JUMP", "LIGHT" };
  static const u8 BX[6] = { 13, 19, 25, 31, 13, 22 };
  u8 i, p; char b[8];
  for (i = 0; i < 6; i++) if (p1p & (16 << i)) cnt[i]++;
  header("INPUT TEST");
  for (p = 0; p < 2; p++) {
    u8 r = p ? 14 : 6; u16 h = p ? p2h : p1h;
    ftext(3, r, p ? "2P" : "1P", P_CYAN); lever(6, r, h);
    for (i = 0; i < 6; i++) {
      u8 rr = i < 4 ? r : r + 3;
      tlamp(BX[i], rr, BN[i], (h >> (4 + i)) & 1);
      if (!p) { num(b, cnt[i], 3); ftext(BX[i], rr + 1, b, P_GREY); if (i < 4) ftext(BX[i], rr + 2, ROLE[i], P_GREY); }
    }
  }
  ftext(3, 20, "SYSTEM", P_CYAN);
  tlamp(13, 20, "COIN", sys_h & K_COIN); tlamp(20, 20, "SERVICE", (sys_h & K_SVC) != 0); tlamp(30, 20, "TEST", (sys_h & K_TEST) != 0);
  num(b, sv.coins, 6); ftext(13, 21, b, P_GREY);
  { u8 n = (u8)(pt >= 90 ? 18 : pt / 5), c; ftext(3, 23, "HOLD START", P_GREY); for (c = 0; c < 18; c++) fput(15 + c, 23, c < n ? (u16)P_YEL << 12 | TF_LAMP : (u16)P_GREY << 12 | TF_BOX); }
  footer("HOLD 1P START TO GO BACK", "");
  if (p1h & T_ST) { if (++pt >= 90) { snd_sfx(SFX_SELECT); go(PG_MAIN); cur = 0; } } else pt = 0;
}

/* ---- sound test ---- */
static const char *const BGM_N[N_SONG] = { "TITLE", "STORY", "START", "STAGE 1", "STAGE 2", "STAGE 3", "STAGE 4", "STAGE 5", "BOSS",
  "STAGE CLEAR", "MISS", "GAME OVER", "NAME ENTRY", "ENDING", "BITBOX LOGO", "RESTART", "FINALE" };
static const char *const SE_N[N_SFX] = { "JUMP", "LAND", "CLACK 1", "CLACK 2", "FORK", "CLICK", "DUD", "HUM", "LOW BATTERY", "FREEZE",
  "CATCH 1", "CATCH 2", "CATCH 3", "CATCH 4", "CATCH 5", "BATTERY", "ITEM", "CHECKPOINT", "TIER", "1UP",
  "BOING", "FIZZ", "TOSS", "CAPE", "HAT", "BOSS HIT", "BOSS DOWN", "ROAR", "SPIT", "CHOMP",
  "THUD", "CREAK", "GLASS", "SCREAM", "FALL", "TALLY", "MOVE", "SELECT", "COIN", "PAUSE",
  "TICK", "TICKET 1", "TICKET 2", "TICKET 3", "TICKET 4", "TICKET 5", "TICKET 6", "TICKET 7", "TICKET 8", "TICKET 9", "TICKET 10", "TICKET 11", "TICKET 12" };
static u8 s_bgm, s_se, s_play = 0xFF; static u16 s_t;
static void pg_sound(void) {
  char b[40], *o;
  if (p1p & (T_UP | T_DN)) { cur ^= 1; snd_sfx(SFX_MOVE); }
  if (p1p & T_LF) { if (cur) s_se = (s_se + N_SFX - 1) % N_SFX; else s_bgm = (s_bgm + N_SONG - 1) % N_SONG; }
  if (p1p & T_RT) { if (cur) s_se = (s_se + 1) % N_SFX; else s_bgm = (s_bgm + 1) % N_SONG; }
  if (p1p & T_A) { if (cur) snd_sfx(s_se); else { snd_stop(); snd_play(s_bgm); s_play = s_bgm; s_t = 0; } }
  if (p1p & T_B) { snd_stop(); s_play = 0xFF; }
  if (p1p & T_ST) { snd_stop(); s_play = 0xFF; go(PG_MAIN); cur = 1; return; }
  if (s_play != 0xFF) s_t++;
  header("SOUND TEST");
  o = num(cat(b, " BGM  "), s_bgm, 2); cat(cat(o, "  "), BGM_N[s_bgm]); fpad(3, 7, b, cur == 0 ? P_INV : P_WHITE, 30);
  o = num(cat(b, " SE   "), s_se, 2); cat(cat(o, "  "), SE_N[s_se]); fpad(3, 9, b, cur == 1 ? P_INV : P_WHITE, 30);
  if (s_play != 0xFF) { o = cat(b, "PLAYING  "); o = cat(o, BGM_N[s_play]); o = cat(o, "  "); hms(o, s_t); fpad(3, 13, b, P_YEL, 34); }
  else fpad(3, 13, "", P_YEL, 34);
  ftext(3, 16, "YM2610  FM 4  SSG 3  ADPCM 7", P_GREY);
  footer("UP/DOWN BGM OR SE  LEFT/RIGHT NUMBER", "A PLAY   B STOP   START BACK");
}

/* ---- colour test: red, green, blue, white in 32 steps (the NEOGEO's 5 bits) ---- */
static void pg_color(void) {
  static const char *const CN[4] = { "RED", "GREEN", "BLUE", "WHITE" };
  u8 k, l, y;
  if (p1p & (T_A | T_B | T_ST)) { go(PG_MAIN); cur = 2; return; }
  if (!pt++) {
    header("COLOR TEST");
    for (k = 0; k < 4; k++) { ftext(2, (u8)(7 + k * 4), CN[k], P_WHITE);
      for (l = 1; l < 32; l++) { u16 w = l < 16 ? (u16)(P_BAR + k * 2) << 12 | TF_SOLID(l) : l < 31 ? (u16)(P_BAR + k * 2 + 1) << 12 | TF_SOLID(l - 15) : (u16)(P_BAR + 8) << 12 | TF_SOLID(1 + k);
        for (y = 0; y < 2; y++) fput(6 + l, (u8)(8 + k * 4 + y), w); } }
    ftext(6, 23, "0", P_GREY); ftext(13, 23, "8", P_GREY); ftext(21, 23, "16", P_GREY); ftext(29, 23, "24", P_GREY); ftext(36, 23, "31", P_GREY);
    footer("A / B / START: BACK", "");
  }
}

/* ---- monitor test ---- */
static const char *const MON_N[7] = { "CROSS HATCH", "DOTS", "WHITE", "RED", "GREEN", "BLUE", "BLACK" };
static void mon_draw(void) {
  static const u16 FC[7] = { BLACK, BLACK, 0x7FFF, 0x4F00, 0x20F0, 0x100F, BLACK };
  u8 r, c;
  PALRAM[P_FIELD * 16 + 15] = 0x7FFF; PALRAM[0x0FFF] = FC[sub];
  for (r = 0; r < 28; r++) for (c = 0; c < 40; c++) {
    u16 w = 0; u8 e = 0;
    if (sub == 0) e = (r % 2 == 0 ? 1 : 0) | (c % 2 == 0 ? 2 : 0) | (c == 39 ? 4 : 0) | (r == 27 ? 8 : 0);   /* a line every 16 px and round the edge */
    else if (sub == 1) { if (r % 2 == 0 && c % 2 == 0) w = (u16)P_FIELD << 12 | TF_DOT; }
    else if (sub == 6) e = (r == 0 ? 1 : 0) | (c == 0 ? 2 : 0) | (c == 39 ? 4 : 0) | (r == 27 ? 8 : 0);   /* black: the picture's edge */
    if (e) w = (u16)P_FIELD << 12 | TF_EDGE(e);
    fput(c, r, w);
  }
}
static void pg_monitor(void) {
  if (p1p & T_ST) { PALRAM[0x0FFF] = BLACK; go(PG_MAIN); cur = 3; return; }
  if (p1p & (T_A | T_RT)) { sub = (sub + 1) % 7; pt = 0; }
  if (p1p & (T_B | T_LF)) { sub = (sub + 6) % 7; pt = 0; }
  if (pt == 0 || pt == 150) mon_draw();
  if (pt < 150) { u8 p = sub == 2 ? P_INV : P_WHITE; fpad(2, 1, MON_N[sub], p, 12); fpad(2, 2, "A NEXT  B BACK  START EXIT", p, 27); }   /* its name for 2.5 s */
  if (pt <= 150) pt++;
}

/* ---- settings ---- */
static const char *const DIFF_N[8] = { "LEVEL-1  EASIEST", "LEVEL-2", "LEVEL-3", "LEVEL-4  NORMAL", "LEVEL-5", "LEVEL-6", "LEVEL-7", "LEVEL-8  HARDEST" };
static const char *const EXT_N[4] = { "STANDARD", "EARLY", "LATE", "NONE" };
static const char *const EXT_AT[4] = { "1UP 50000 +250000 TO 1000000", "1UP 25000 +125000 TO 500000", "1UP 100000 +500000 TO 2000000", "NO 1UP" };
static const char *const MODE_N[4] = { "SELECT", "EASY ONLY", "NORMAL ONLY", "ARCADE ONLY" };
static const char *const CONT_N[4] = { "AS THE MODE", "UNLIMITED", "3 TIMES", "NONE" };
static const char *const TIME_N[4] = { "20 SEC", "10 SEC", "30 SEC", "NONE" };
static const char *const COIN_N[8] = { "FREE PLAY", "1 COIN 1 CREDIT", "1 COIN 2 CREDITS", "1 COIN 3 CREDITS", "2 COINS 1 CREDIT", "2 COINS 3 CREDITS", "3 COINS 1 CREDIT", "4 COINS 1 CREDIT" };
static const char *val(u8 k) {
  static char b[8];
  switch (k) {
    case D_DIFF: return DIFF_N[sv.d[k]];
    case D_LIVES: b[0] = '2' + sv.d[k]; b[1] = 0; return b;
    case D_EXT: return EXT_N[sv.d[k]];
    case D_MODE: return MODE_N[sv.d[k]];
    case D_CONT: return !sv.d[k] && sv.d[D_COIN] ? "UNLIMITED (COIN)" : CONT_N[sv.d[k]];
    case D_TIME: return TIME_N[sv.d[k]];
    case D_COIN: return COIN_N[sv.d[k]];
    default: return sv.d[k] ? "OFF" : "ON";
  }
}
static const char *const LBL[N_D] = { "DIFFICULTY", "LIVES", "EXTEND", "GAME MODE", "CONTINUE", "SELECT TIME", "COIN", "DEMO SOUND" };
static u8 dirty_set;
static void pg_settings(u8 first, u8 n, u8 back) {
  /* rows: the n settings from first, then FACTORY SETTINGS, EXIT */
  u8 i, rows = n + 2, row; char b[40];
  if (p1p & T_UP) { cur = (cur + rows - 1) % rows; snd_sfx(SFX_MOVE); }
  if (p1p & T_DN) { cur = (cur + 1) % rows; snd_sfx(SFX_MOVE); }
  if (cur < n && (p1p & (T_LF | T_RT | T_A))) {
    u8 k = first + cur, was = sv.d[k]; sv.d[k] = (sv.d[k] + (p1p & T_LF ? DN[k] - 1 : 1)) % DN[k];
    /* FREE PLAY to coin play: GAME MODE goes to ARCADE ONLY (it can be changed again; こあ 2026-12-16) */
    if (k == D_COIN && !was && sv.d[k]) sv.d[D_MODE] = 3;
    apply(); dirty_set = 1; snd_sfx(SFX_MOVE);
  }
  if ((p1p & (T_A | T_ST)) && cur == n) { for (i = 0; i < n; i++) sv.d[first + i] = D0[first + i]; apply(); dirty_set = 1; snd_sfx(SFX_SELECT); }
  if (((p1p & (T_A | T_ST)) && cur == n + 1) || (p1p & T_B)) { if (dirty_set) { sv_write(); dirty_set = 0; } snd_sfx(SFX_SELECT); go(PG_MAIN); cur = back; return; }
  header(first ? "COIN SETTINGS" : "GAME SETTINGS");
  for (i = 0, row = 6; i < n; i++) {
    u8 k = first + i, on = cur == i;
    fpad(3, row, LBL[k], on ? P_INV : P_WHITE, 15);
    fpad(18, row, val(k), on ? P_INV : sv.d[k] == D0[k] ? P_WHITE : P_YEL, 20);
    if (k == D_DIFF) {   /* 8 lamps and the pace */
      u8 l; char *o;
      for (l = 0; l < 8; l++) fput(18 + l, row + 1, l <= sv.d[k] ? (u16)(l < 3 ? P_CYAN : l == 3 ? P_WHITE : P_RED) << 12 | TF_LAMP : (u16)P_GREY << 12 | TF_BOX);
      { u16 x = (u16)(((u32)dip_rk8 * 100 + 128) >> 8); o = cat(b, "PACE X"); *o++ = '0' + x / 100; *o++ = '.'; *o++ = '0' + x / 10 % 10; *o++ = '0' + x % 10; *o = 0; }
      fpad(28, row + 1, b, P_GREY, 10);
    }
    if (k == D_EXT) fpad(7, row + 1, EXT_AT[sv.d[k]], P_GREY, 32);
    row += 2;
  }
  fpad(3, row, "FACTORY SETTINGS", cur == n ? P_INV : P_WHITE, 20); row += 2;
  fpad(3, row, "EXIT", cur == n + 1 ? P_INV : P_WHITE, 20); row += 2;
  if (!first) fpad(3, row, "", P_RED, 34);   /* (ARCADE continues as NORMAL now: no warning, こあ2 2026-12-15) */
  else {
    b[0] = 0; if (svc_coinop()) { cat(num(cat(b, "CREDIT "), credits, 2), ""); }
    fpad(3, row, b, P_YEL, 34);
    fpad(3, row + 2, "COIN: COIN SLOT 1 OR KEY 5, SELECT", P_GREY, 36);
    fpad(3, row + 3, "SERVICE CREDIT: SERVICE OR KEY 9", P_GREY, 36);
  }
  footer("UP/DOWN CHOOSE   LEFT/RIGHT CHANGE", "B BACK (SAVED ON THE CARD)");
}

/* ---- bookkeeping ---- */
static void pg_book(void) {
  char b[40], *o; u8 r = 6;
  if (p1p & (T_A | T_B | T_ST)) { go(PG_MAIN); cur = 6; return; }
  header("BOOKKEEPING");
#define BL(l, ...) { o = cat(b, l); __VA_ARGS__; fpad(3, r, b, P_WHITE, 34); r += 2; }
  BL("COINS              ", num(o, sv.coins, 6));
  BL("SERVICE CREDITS    ", num(o, sv.svcs, 6));
  BL("GAMES PLAYED       ", num(o, sv.plays, 6));
  o = cat(b, "EASY "); o = num(o, sv.modes[GM_EASY], 4); o = cat(o, " NORMAL "); o = num(o, sv.modes[GM_NORMAL], 4); o = cat(o, " ARCADE "); num(o, sv.modes[GM_ARCADE], 4); fpad(5, r - 1, b, P_GREY, 34);
  r++;
  BL("CONTINUES          ", num(o, sv.conts, 6));
  BL("TUTORIALS          ", num(o, sv.tuts, 6));
  BL("PLAY TIME          ", hms(o, sv.frames));
  BL("LONGEST GAME       ", hms(o, sv.longest));
  BL("AVERAGE GAME       ", hms(o, sv.plays + sv.tuts ? sv.frames / (sv.plays + sv.tuts) : 0));
  footer("A / B / START: BACK", "DATA CLEAR CLEARS THESE");
}

/* ---- data clear ---- */
static const char *const CLR_N[4] = { "CLEAR BOOKKEEPING", "CLEAR HIGH SCORES", "ALL TO FACTORY", "EXIT" };
static void pg_clear(void) {
  u8 i;
  if (conf) {   /* NO / YES */
    if (p1p & (T_LF | T_RT)) { conf ^= 3; snd_sfx(SFX_MOVE); }
    if (p1p & T_B) conf = 0;
    if (p1p & (T_A | T_ST)) {
      if (conf == 2) {
        if (cur == 0 || cur == 2) books_clear();
        if (cur == 1 || cur == 2) sav_clear_scores();
        if (cur == 2) { factory(); apply(); }
        sv_write(); sub = 120; snd_sfx(SFX_SELECT);
      }
      conf = 0;
    }
  } else {
    if (p1p & T_UP) { cur = (cur + 3) % 4; snd_sfx(SFX_MOVE); }
    if (p1p & T_DN) { cur = (cur + 1) % 4; snd_sfx(SFX_MOVE); }
    if (((p1p & (T_A | T_ST)) && cur == 3) || (p1p & T_B)) { go(PG_MAIN); cur = 7; return; }
    if (p1p & (T_A | T_ST)) { conf = 1; snd_sfx(SFX_SELECT); }
  }
  header("DATA CLEAR");
  for (i = 0; i < 4; i++) fpad(3, (u8)(6 + i * 2), CLR_N[i], i == cur ? P_INV : P_WHITE, 24);
  if (conf) { ftext(3, 16, "ARE YOU SURE?", P_RED); fpad(19, 16, "NO", conf == 1 ? P_INV : P_WHITE, 2); fpad(24, 16, "YES", conf == 2 ? P_INV : P_WHITE, 3); }
  else { fpad(3, 16, sub ? "CLEARED" : "", P_YEL, 34); }
  if (sub) sub--;
  fpad(3, 19, cur == 2 ? "SETTINGS, BOOKKEEPING AND HIGH SCORES" : "", P_GREY, 37);
  footer("UP/DOWN CHOOSE   A OK", conf ? "LEFT/RIGHT NO OR YES" : "B BACK");
}

/* the test mode itself: its own loop until EXIT or the TEST button, then the board starts again (the boot logo, the
   title), as an MVS does */
void svc_test(void) {
  spr_begin(); spr_end(); layers_off(); wait_vblank();
  { u16 i; REG_VRAMMOD = 1; REG_VRAMADDR = SCB3; for (i = 0; i < 512; i++) REG_VRAMRW = 0; }   /* (every sprite off: the board starts again after) */
  fix_clear_now(); snd_stop();
  { extern void *spr_scratch(void); fm = (u16 (*)[40])spr_scratch(); } memset(fm, 0, 28 * 40 * 2); fdirty = 0;
  REG_PALBANK0 = 0; pals();
  pads(); p1p = 0;
  go(PG_MAIN);
  for (;;) {
    svc_poll(); pads();
    if (sys_p & K_TEST && page != PG_INPUT) break;
    switch (page) {
      case PG_MAIN: pg_main(); break;
      case PG_INPUT: pg_input(); break;
      case PG_SOUND: pg_sound(); break;
      case PG_COLOR: pg_color(); break;
      case PG_MONITOR: pg_monitor(); break;
      case PG_GAME: pg_settings(D_DIFF, 6, 4); break;
      case PG_COIN: pg_settings(D_COIN, 2, 5); break;
      case PG_BOOK: pg_book(); break;
      default: pg_clear(); break;
    }
    if (page == 0xFF) break;
    wait_vblank(); fflush();
  }
  if (dirty_set) { sv_write(); dirty_set = 0; }
  snd_stop();
  wait_vblank(); fix_clear_now();
}
