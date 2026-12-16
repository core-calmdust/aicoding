/* GHOST TRAIN (PC Engine): the worlds' and levels' tables (build/data.h, tools/packall.py), out of the fixed bank:
   desc_get() copies stage desc_n's level and world into RAM (main.c stage_load). Overlay bank 15 (far()). */
#include "hw.h"
#pragma clang section text=".rom_bank15" rodata=".rom_bank15.rodata"
#include "../build/data.h"
u8 desc_n; LevelDesc cur_ld; WorldDesc cur_wd;
void desc_get(void) { cur_ld = LEVEL[desc_n]; cur_wd = WORLD[cur_ld.world]; }
