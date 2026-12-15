/* GHOST TRAIN for the NEOGEO. © 2026 CALMDUST */
#include "md.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"
extern void ng_init(void), pal_load(u16 pal0, const u16 *w, u16 npal);
int main(void) {
  s32 cx = -150;
  ng_init();
  pal_load(BG_PAL0, TH_ART[0].pal, BG_NPAL);
  for (;;) {
    pad_read();
    spr_begin();
    layers_draw(0, 0, cx, 0);
    spr_end();
    cx += (pad_h & B_LF) ? -1 : (pad_h & B_RT) ? 4 : 2;
    wait_vblank();
  }
  return 0;
}
