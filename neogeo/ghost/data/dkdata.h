#ifndef DKDATA_H
#define DKDATA_H
#include "md.h"
/* stamps: DK_<name> + sub (0..3: x 0/4 + 2 × y 0/4); the beam: DK_BEAM + (b · 27 + q) · 4 + sub */
#define DK_CART 0
#define DK_GHOST 4
#define DK_PEEK 8
#define DK_PEEKE 12
#define DK_GHOSTM 16
#define DK_PEEKM 20
#define DK_SHOT 24
#define DK_BAT 28
#define DK_GAP 32
#define DK_CP 36
#define DK_WIN 40
#define DK_BEAM 44
extern const u8 DK_DATA[]; extern const u32 DK_OFF[]; extern const u8 DK_LVL[4 * 256];
#endif
