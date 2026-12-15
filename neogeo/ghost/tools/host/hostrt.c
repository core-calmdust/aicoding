/* the 68000 helpers in C, for building the game's logic on the PC (tools/physcheck.js) */
#include "fxm.h"
#include <string.h>
fx fmul(fx a, fx b) {   /* as lib68k.s: |a|·|b| >> 16 with the sign put back (rounds toward zero) */
  unsigned long long p = (unsigned long long)(u32)(a < 0 ? -a : a) * (u32)(b < 0 ? -b : b);
  fx r = (fx)(u32)(p >> 16); return (a < 0) != (b < 0) ? -r : r;
}
