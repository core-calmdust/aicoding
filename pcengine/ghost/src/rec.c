/* GHOST TRAIN (PC Engine): the records (game.js BB.load / BB.save: each board's BEST 10, the last name, the plays, the
   last mode, the tutorial cleared) in the backup RAM (the Tennokoe / CD-ROM² / Duo's 2 KB, bank $F7, "HUBM": one file
   GHOSTTRAIN). In RAM only while a screen outside the game needs them: REC (lvl: the game makes it at a stage's load),
   read again from the backup RAM each time. With no backup RAM the defaults (and a new entry until the next game).
   Bank 16, called through far(). claude/pce-ghost-spec.md §6.14. */
#pragma clang section text=".rom_bank16" rodata=".rom_bank16.rodata"
#include "rec.h"
#define TABSEC __attribute__((section(".rom_bank16.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

/* game.js scores' defaults (each board) */
TABSEC static const u8 DEF[60] = { 'L','M','I', 0x50,0xC3,0x00, 'B','O','O', 0x40,0x9C,0x00, 'G','H','O', 0x30,0x75,0x00,
  'S','T','T', 0xA8,0x61,0x00, 'P','O','P', 0x20,0x4E,0x00, 'I','M','P', 0x98,0x3A,0x00, 'P','E','K', 0x10,0x27,0x00,
  'B','A','L', 0x40,0x1F,0x00, 'B','I','T', 0x88,0x13,0x00, 'B','O','X', 0xB8,0x0B,0x00 };
/* the file's name: 2 bytes of id, 10 letters */
TABSEC static const u8 NAME[12] = { 0, 0, 'G','H','O','S','T','T','R','A','I','N' };
#define BR ((u8 *)0x6000)      /* (the backup RAM in MPR 3: its offsets; its own addresses are 0x8000 + offset) */
#define M3 REC[REC_N + 2]   /* (MPR 3 before: REC's spare bytes, no RAM of its own) */
static u8 br_open(void) {
  M3 = get3(); *(volatile u8 *)0x1807 = 0x80; map3(0xF7);
  return BR[0] == 'H' && BR[1] == 'U' && BR[2] == 'B' && BR[3] == 'M';
}
static void br_close(void) { (void)*(volatile u8 *)0x1803; map3(M3); }
static u16 br16(u16 o) { return BR[o] | (BR[o + 1] << 8); }
/* our file's offset (0: none) */
static u16 br_find(void) {
  u16 end = br16(4) - 0x8000, p = 0x10;
  while (p + 16 <= end) {
    u16 n = br16(p); if (!n) break;
    u8 k = 0; while (k < 12 && BR[p + 4 + k] == NAME[k]) k++;
    if (k == 12) return n == 16 + REC_N ? p : 0;
    p += n;
  }
  return 0;
}

void rec_load(void) {
  u8 ok = 0;
  rec_bram = br_open();
  if (rec_bram) {
    u16 p = br_find();
    if (p && BR[p + 16] == REC_VER) { for (u8 i = 0; i < REC_N; i++) REC[i] = BR[p + 16 + i]; ok = 1; }
  }
  br_close();
  if (!ok && REC_OK != 0x5A) {   /* (none saved: the defaults, unless REC holds the records since the last game) */
    REC[0] = REC_VER; REC[1] = REC[2] = REC[3] = 'A'; REC[4] = REC[5] = REC[6] = REC[7] = 0;
    for (u8 b = 0; b < 3; b++) for (u8 i = 0; i < 60; i++) REC[8 + b * 60 + i] = DEF[i];
  }
  REC_OK = 0x5A;
}

void rec_save(void) {
  if (!br_open()) { br_close(); return; }
  u16 p = br_find();
  if (!p) {   /* (a new file at the first free byte, if it fits before the end with the list's 0 after it) */
    u16 f = br16(6) - 0x8000, end = br16(4) - 0x8000;
    if (f < 0x10 || f + 16 + REC_N + 2 > end) { br_close(); return; }
    p = f; f += 16 + REC_N;
    BR[6] = (u8)(f + 0x8000); BR[7] = (u8)((f + 0x8000) >> 8); BR[f] = 0; BR[f + 1] = 0;
    BR[p] = 16 + REC_N; BR[p + 1] = 0;
    for (u8 k = 0; k < 12; k++) BR[p + 4 + k] = NAME[k];
  }
  u16 s = 0;
  for (u8 k = 0; k < 12; k++) s += NAME[k];
  for (u8 i = 0; i < REC_N; i++) { u8 v = REC[i]; BR[p + 16 + i] = v; s += v; }
  s = -s; BR[p + 2] = (u8)s; BR[p + 3] = (u8)(s >> 8);   /* (the system card's: the bytes after it sum to minus it) */
  br_close();
}

/* REC_SC (the score S.score of board S.gm) into its BEST 10 under REC's name: its rank (0-9), 255 under the tenth */
void rec_insert(void) {
  u8 *b = REC + 8 + (u16)REC_BOARD(S.gm) * 60;
  u32 v = S.score; u8 r = 0;
  while (r < 10 && (b[r * 6 + 3] | ((u32)b[r * 6 + 4] << 8) | ((u32)b[r * 6 + 5] << 16)) >= v) r++;
  rec_rank = r < 10 ? r : 255;
  if (r >= 10) return;
  for (u8 i = 9 * 6 + 5; i >= r * 6 + 6; i--) b[i] = b[i - 6];
  u8 *e = b + r * 6; e[0] = REC[1]; e[1] = REC[2]; e[2] = REC[3]; e[3] = (u8)v; e[4] = (u8)(v >> 8); e[5] = (u8)(v >> 16);
}
#pragma clang attribute pop
