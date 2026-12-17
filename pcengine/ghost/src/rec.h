/* GHOST TRAIN (PC Engine): the records (rec.c, bank 16: far(16, …)). REC (in lvl, while outside the game): its version,
   the last name (3), the plays (u16), the last mode (S.gm), the tutorial cleared, then per board (S.gm: 0 NORMAL, 1 EASY,
   2 ARCADE) its BEST 10: name (3), score (u24). claude/pce-ghost-spec.md §6.14. */
#pragma once
#include "play.h"
extern u8 lvl[];
#define REC lvl
#define REC_VER 1
#define REC_N (8 + 180)
#define REC_BOARD(gm) (gm)
#define REC_PLAYS (*(u16 *)(REC + 4))
#define REC_GM REC[6]
#define REC_TUT REC[7]
#define REC_ROW(b, i) (REC + 8 + (u16)(b) * 60 + (i) * 6)
static inline u32 rec_score(const u8 *e) { return e[3] | ((u32)e[4] << 8) | ((u32)e[5] << 16); }
#define rec_bram REC[REC_N]       /* (rec_load: 1 a formatted backup RAM) */
#define rec_rank REC[REC_N + 1]   /* (rec_insert: the new entry's row, 255 none) */
#define REC_OK REC[REC_N + 3]     /* (0x5A: REC holds the records (lvl is the game's from a stage's load: select.c clears it)) */
void rec_load(void), rec_save(void), rec_insert(void);   /* (far(16, …)) */
