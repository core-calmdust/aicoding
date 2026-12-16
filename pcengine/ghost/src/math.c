/* GHOST TRAIN (PC Engine): what the fixed bank keeps of the maths: the dice, the rail under a point. */
#include "play.h"
u8 rnd8(void) {
  u16 x = S.rng; x ^= x << 7; x ^= x >> 9; x ^= x << 8; S.rng = x ? x : 0xACE1; return (u8)(x >> 3);
}
s16 rb(s16 x, s16 y) { return rail_below(x + XOFF, y); }
