/* GHOST TRAIN (NEOGEO) — the bosses (game.js bossStart … bossDie): MR. MIDNIGHT (the ring), KING CUCKOO (the clock),
   THUNDERHEAD (the storm), THE MANOR. */
#include "gt.h"
#include "snd.h"
void boss_start(void) { S.hasBoss = 1; memset(&S.boss, 0, sizeof S.boss); S.boss.dead = 1; }
void boss_reset(void) { }
void boss_step(void) { }
void boss_draw(void) { }
