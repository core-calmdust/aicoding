#ifndef DKDATA_H
#define DKDATA_H
#include "md.h"
/* stamps: DK_<name> + sub (0..3: x 0/4 + 2 × y 0/4); the beam: DK_BEAM + (b · 27 + q) · 4 + sub */
#define DK_CART 0
#define DK_GHOST 4
#define DK_PEEK 8
#define DK_PEEKE 12
#define DK_SHOT 16
#define DK_BAT 20
#define DK_GAP 24
#define DK_CP 28
#define DK_WIN 32
#define DK_BEAM 36
extern const u8 DK_DATA[]; extern const u32 DK_OFF[]; extern const u8 DK_LVL[4 * 256];
#endif
