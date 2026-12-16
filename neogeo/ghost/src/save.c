/* GHOST TRAIN (NEOGEO) — the records on the memory card: the three best-10 tables (NORMAL, ARCADE, EASY), the last
   name and mode, the games played, the tutorial cleared. The card is 2 KB of bytes at the odd addresses of $800000; the
   records sit at byte $600 (clear of the BIOS's directory), as in the NEOGEO PETTANTAN!; the test mode's settings and
   books at $720 (svc.c). No card: the records live in RAM. */
#include "gt.h"
#define CARD ((volatile u8 *)0x800001)
#define CARD_AT 0x600
typedef struct { char magic[4]; u8 tut, lastgm, en, pad; u16 plays; char name[4]; ScoreRow tab[3][10]; u8 sum; } Save;
static Save sv;
/* the browser's table before anyone plays (game.js scores) */
static const char DEF_N[10][4] = { "LMI", "BOO", "GHO", "STT", "POP", "IMP", "PEK", "BAL", "BIT", "BOX" };
static const u32 DEF_S[10] = { 50000, 40000, 30000, 25000, 20000, 15000, 10000, 8000, 5000, 3000 };
#define REG8(a) (*(volatile u8 *)(a))
static u8 sum(void) { const u8 *p = (const u8 *)&sv; u16 i; u8 s = 0x5A; for (i = 0; i < __builtin_offsetof(Save, sum); i++) s = (u8)((s << 1 | s >> 7) ^ p[i]); return s; }
/* the card takes writes only while both of its locks are open */
void card_write(u16 at, const void *src, u16 n) {
  const u8 *p = (const u8 *)src; u16 i;
  REG8(0x3A0005) = 0; REG8(0x3A0017) = 0;
  for (i = 0; i < n; i++) CARD[(at + i) * 2] = p[i];
  REG8(0x3A0015) = 0; REG8(0x3A0007) = 0;
}
void card_read(u16 at, void *dst, u16 n) { u8 *p = (u8 *)dst; u16 i; for (i = 0; i < n; i++) p[i] = CARD[(at + i) * 2]; }
static void write_all(void) { sv.sum = sum(); card_write(CARD_AT, &sv, sizeof sv); }
static void defaults(void) {
  u8 t, i;
  memset(&sv, 0, sizeof sv); memcpy(sv.magic, "GHTR", 4); sv.lastgm = GM_NORMAL; memcpy(sv.name, "AAA", 4);
  for (t = 0; t < 3; t++) for (i = 0; i < 10; i++) { memcpy(sv.tab[t][i].n, DEF_N[i], 4); sv.tab[t][i].s = DEF_S[i]; }
}
void sav_init(void) {
  card_read(CARD_AT, &sv, sizeof sv);
  if (sv.magic[0] != 'G' || sv.magic[1] != 'H' || sv.magic[2] != 'T' || sv.magic[3] != 'R' || sv.sum != sum()) { defaults(); write_all(); }
  lang_ja = !sv.en;
}
/* the test mode's DATA CLEAR (svc.c): the three tables back to the browser's */
void sav_clear_scores(void) { u8 t, i; for (t = 0; t < 3; t++) for (i = 0; i < 10; i++) { memcpy(sv.tab[t][i].n, DEF_N[i], 4); sv.tab[t][i].s = DEF_S[i]; } write_all(); }
static u8 tix(u8 gm) { return gm == GM_ARCADE ? 1 : gm == GM_EASY ? 2 : 0; }
ScoreRow *sav_scores(u8 gm) { return sv.tab[tix(gm)]; }
/* a new score into its table (game.js commitEntry): returns its row (10: not in) */
u8 sav_commit(u8 gm, const char *name, u32 score) {
  ScoreRow *t = sv.tab[tix(gm)]; s8 i, at = 10;
  for (i = 0; i < 10; i++) if (score > t[i].s) { at = i; break; }
  if (at < 10) { for (i = 9; i > at; i--) t[i] = t[i - 1]; memcpy(t[at].n, name, 3); t[at].n[3] = 0; t[at].s = score; }
  memcpy(sv.name, name, 3); sv.name[3] = 0;
  write_all(); return (u8)at;
}
u16 sav_plays(void) { return sv.plays; }
void sav_add_play(u8 gm) { if (sv.plays < 60000) sv.plays++; sv.lastgm = gm; write_all(); }
u8 sav_tut(void) { return sv.tut; }
/* the language: Japanese (0, the default: a fresh card or one saved before the choice was there) or English; the
   title's left/right turns it (front.c step_attract) */
u8 lang_ja = 1;
void sav_set_lang(u8 ja) { lang_ja = ja; sv.en = !ja; write_all(); }
void sav_set_tut(void) { if (!sv.tut) { sv.tut = 1; write_all(); } }
u8 sav_lastgm(void) { return sv.lastgm; }
const char *sav_name(void) { return sv.name; }
