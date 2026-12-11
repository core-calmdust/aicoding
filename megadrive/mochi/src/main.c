#include "md.h"
void game_vblank(void) {}
void snd_vblank(void) {}
s16 isin(u16 a) { return 0; }
static const u32 tile1[8] = { 0x11111111, 0x12222221, 0x12333321, 0x12344321, 0x12344321, 0x12333321, 0x12222221, 0x11111111 };
int main(void) {
  u16 i;
  vdp_init();
  PAD1_CTRL = 0x40;
  vdp_dma_now(32, tile1, 16);
  pal_set(0, 0x000); pal_set(1, 0x0EE); pal_set(2, 0xE0E); pal_set(3, 0xEE0); pal_set(4, 0x0E0);
  for (i = 0; i < 40; i++) set_map(VR_PLANEB, i, i % 28, TILE_ATTR(0, 0, 0, 0, 1));
  vdp_display(1);
  __asm__ volatile("move.w #0x2000, %sr");
  for (;;) { wait_vblank(); pad_read(); }
}
