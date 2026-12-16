/* GHOST TRAIN (PC Engine): the worlds' and levels' tables (build/data.h, tools/packall.py), out of the fixed bank:
   desc_get() copies stage desc_n's level and world into RAM (main.c stage_load), the shared scratch buffer (svc.c: no one
   else uses it while the stage loads). Overlay bank 15 (far()). */
#include "hw.h"
#pragma clang section text=".rom_bank15" rodata=".rom_bank15.rodata"
#include "../build/data.h"
u8 desc_n; extern u8 scratch[];
_Static_assert(sizeof(LevelDesc) + sizeof(WorldDesc) <= 32 + 12 * 10, "scratch");
void desc_get(void) { LevelDesc *l = (LevelDesc *)scratch; *l = LEVEL[desc_n]; *(WorldDesc *)(scratch + sizeof(LevelDesc)) = WORLD[l->world]; }
