/* PETTANTAN! (Mega Drive) — battery-backed records (SRAM at $200001, odd bytes): three best-10 tables (NORMAL, ARCADE,
   EASY), the number of games played (it sets NORMAL's continues), the tutorial done flag, the last name and mode. */
#include "game.h"

typedef struct { char magic[4]; u8 lang, tut, lastgm, pad; u16 plays; char name[4]; ScoreRow tab[3][10]; u8 sum; } Save;
static Save sv;
static const char *const DEF_N[10] = { "PYN", "KRB", "MOC", "DNG", "USA", "TSK", "KAG", "NYA", "BIT", "BOX" };
static const u32 DEF_S[10] = { 30000, 25000, 20000, 15000, 10000, 8000, 6000, 4000, 2000, 1000 };

static u8 sum(void) { const u8 *p = (const u8 *)&sv; u16 i; u8 s = 0x5A; for (i = 0; i < __builtin_offsetof(Save, sum); i++) s = (u8)((s << 1 | s >> 7) ^ p[i]); return s; }
static void write_all(void) {
  const u8 *p = (const u8 *)&sv; u16 i;
  sv.sum = sum();
  SRAM_CTRL = 1;
  for (i = 0; i < sizeof sv; i++) SRAM[i * 2] = p[i];
  SRAM_CTRL = 0;
}
static void defaults(void) {
  u8 t, i;
  memset(&sv, 0, sizeof sv); sv.magic[0] = 'P'; sv.magic[1] = 'T'; sv.magic[2] = 'N'; sv.magic[3] = '1';
  sv.lang = (IO_VER & 0x80) ? 0 : 1;   /* a Japanese console shows Japanese */
  sv.lastgm = GM_NORMAL; sv.name[0] = 'A'; sv.name[1] = 'A'; sv.name[2] = 'A';
  for (t = 0; t < 3; t++) for (i = 0; i < 10; i++) { memcpy(sv.tab[t][i].n, DEF_N[i], 4); sv.tab[t][i].s = DEF_S[i]; }
}
void sav_init(void) {
  u8 *p = (u8 *)&sv; u16 i;
  SRAM_CTRL = 1;
  for (i = 0; i < sizeof sv; i++) p[i] = SRAM[i * 2];
  SRAM_CTRL = 0;
  if (sv.magic[0] != 'P' || sv.magic[1] != 'T' || sv.magic[2] != 'N' || sv.magic[3] != '1' || sv.sum != sum()) { defaults(); write_all(); }
}
static u8 tix(u8 gm) { return gm == GM_ARCADE ? 1 : gm == GM_EASY ? 2 : 0; }
ScoreRow *sav_scores(u8 gm) { return sv.tab[tix(gm)]; }
void sav_commit(u8 gm, const char *name, u32 score) {
  ScoreRow *t = sv.tab[tix(gm)]; s8 i, at = 10;
  for (i = 0; i < 10; i++) if (score > t[i].s) { at = i; break; }
  if (at < 10) { for (i = 9; i > at; i--) t[i] = t[i - 1]; memcpy(t[at].n, name, 3); t[at].n[3] = 0; t[at].s = score; }
  memcpy(sv.name, name, 3); sv.name[3] = 0;
  write_all();
}
u16 sav_plays(void) { return sv.plays; }
void sav_add_play(u8 gm) { if (sv.plays < 60000) sv.plays++; sv.lastgm = gm; write_all(); }
u8 sav_tut(void) { return sv.tut; }
void sav_set_tut(void) { sv.tut = 1; write_all(); }
u8 sav_lastgm(void) { return sv.lastgm; }
const char *sav_name(void) { return sv.name; }
u8 sav_lang(void) { return sv.lang; }
void sav_set_lang(u8 ja) { sv.lang = ja; write_all(); }
