#ifndef LAYER_H
#define LAYER_H
#include "md.h"
#define VY0 8   /* the screen y of the browser's play-view row 0 (its rows 8..203 show, between the HUD's top 16 and bottom 12) */
void layers_init(void);
void layers_draw(u8 th, u8 course, s32 cx, s32 bx, s32 cy, u32 f);
void layers_off(void);
void layers_upload(void);   /* in the V-blank */
#endif
