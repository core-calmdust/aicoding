/* GHOST TRAIN (PC Engine): a miss in a boss fight (game.js bossReset, こあ 2026-12-17 全機種共通): NORMAL and EASY keep
   what the light took off and the boss heals a tenth of his full strength (THE MANOR: its eye's, and each unbroken
   window's light goes back a tenth of 75; broken windows stay broken); ARCADE brings him back whole (THE MANOR: its
   three windows too). THE MANOR's open window shuts. Overlay bank 21 (boss.c boss_respawn; the bar in 33). */
#include "play.h"
#include "snd.h"
#pragma clang section text=".rom_bank21" rodata=".rom_bank21.rodata"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#include "boss.h"
#include "../build/boss.h"
#include "../build/defs.h"

void boss_bar(void);
void boss_heal(void) {
  u8 arc = S.gm == 2, man = BS.k == BK_MANOR;
  if (man) {
    BS.mn_wo = 255; BS.mn_open = 0;
    u8 need = boss_easy() ? 54 : 75, d = boss_easy() ? 5 : 8;   /* (75 / 10 of the browser's light: EASY's fills 1.4 times as fast) */
    for (u8 i = 0; i < 3; i++) { u8 *w = mn_wc(i); if (arc) *w = 0; else if (*w < need) *w = *w > d ? *w - d : 0; }
    if (arc) { BS.st = MN_WIN; BS.hp = BS.max = 3; }
  }
  if (arc) BS.hp = BS.max;
  else if (!man || BS.st == MN_DOOR) { s16 h = BS.hp + (s16)((u16)BS.max / 10); BS.hp = h > BS.max ? BS.max : h; }
  far(33, boss_bar);
}
__attribute__((section(".rom_bank33"))) void boss_bar(void) {   /* (the bar as bossv.c works it out while he is hit) */
  BS.bar_w = (u8)((mulu16(102, (u16)(BS.hp > 0 ? BS.hp : 0)) + (BS.max >> 1)) / (u16)BS.max);
}
#pragma clang attribute pop
