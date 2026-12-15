/* PETTANTAN! (NEOGEO) — the records on the memory card (as the Mega Drive's battery RAM: three best-10 tables, the games
   played, the tutorial flag, the last name and mode, the language). The card is 2 KB of bytes at the odd addresses of
   $800000; the records sit at byte $600, clear of where the BIOS would keep its own directory. */
#include "game.h"
#define CARD ((volatile u8 *)0x800001)
#define CARD_AT 0x600   /* (the test mode's settings and bookkeeping: svc.c, at $720) */

typedef struct { char magic[4]; u8 lang, tut, lastgm, pad; u16 plays; char name[4]; ScoreRow tab[3][10]; u8 sum; } Save;
static Save sv;
static const char *const DEF_N[10] = { "PYN", "KRB", "MOC", "DNG", "USA", "TSK", "KAG", "NYA", "BIT", "BOX" };
static const u32 DEF_S[10] = { 30000, 25000, 20000, 15000, 10000, 8000, 6000, 4000, 2000, 1000 };

static u8 sum(void) { const u8 *p = (const u8 *)&sv; u16 i; u8 s = 0x5A; for (i = 0; i < __builtin_offsetof(Save, sum); i++) s = (u8)((s << 1 | s >> 7) ^ p[i]); return s; }
#define REG8(a) (*(volatile u8 *)(a))
/* the card takes writes only while both of its locks are open (REG_CRDUNLOCK1/2), and they are closed again after */
void card_write(u16 at, const void *src, u16 n) {
  const u8 *p = (const u8 *)src; u16 i;
  REG8(0x3A0005) = 0; REG8(0x3A0017) = 0;
  for (i = 0; i < n; i++) CARD[(at + i) * 2] = p[i];
  REG8(0x3A0015) = 0; REG8(0x3A0007) = 0;
}
void card_read(u16 at, void *dst, u16 n) { u8 *p = (u8 *)dst; u16 i; for (i = 0; i < n; i++) p[i] = CARD[(at + i) * 2]; }
static void write_all(void) { sv.sum = sum(); card_write(CARD_AT, &sv, sizeof sv); }
static void def_scores(void) { u8 t, i; for (t = 0; t < 3; t++) for (i = 0; i < 10; i++) { memcpy(sv.tab[t][i].n, DEF_N[i], 4); sv.tab[t][i].s = DEF_S[i]; } }
static void defaults(void) {
  memset(&sv, 0, sizeof sv); sv.magic[0] = 'P'; sv.magic[1] = 'T'; sv.magic[2] = 'N'; sv.magic[3] = 'G';
  sv.lang = 1;   /* Japanese first (the BITBOX CONSOLE page passes its language at start) */
  sv.lastgm = GM_NORMAL; sv.name[0] = 'A'; sv.name[1] = 'A'; sv.name[2] = 'A';
  def_scores();
}
void sav_clear_scores(void) { def_scores(); write_all(); }   /* the test mode's DATA CLEAR (svc.c) */
void sav_init(void) {
  card_read(CARD_AT, &sv, sizeof sv);
  if (sv.magic[0] != 'P' || sv.magic[1] != 'T' || sv.magic[2] != 'N' || sv.magic[3] != 'G' || sv.sum != sum()) { defaults(); write_all(); }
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
