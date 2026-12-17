/* GHOST TRAIN (PC Engine): the manor map between stages (map.c: its loop, bank 29; map2.c: its loading, bank 15) */
#pragma once
#include "../build/map.h"
#include "../build/spill.h"
typedef struct { u8 d, ncap, nrd, ns; s16 xcap, xrd, wx, wy; u16 t, sat; } MapState;
extern u8 om[];
#define MZ (*(MapState *)om)   /* (the RAM of the stage's pictures: made again when the next one loads) */
void map_load(void);
void map_sprites(void);
