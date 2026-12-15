/* GHOST TRAIN (PC Engine) — prototype 2: a stage's world streamed into VRAM column by column as the camera scrolls,
   the track (rails, ties, trestles) drawn into the columns' tiles, the sky's colour bands by the raster interrupt. */
#define PCE_CONFIG_IMPLEMENTATION
#include <pce.h>
#include "hw.h"
#include "../build/data.h"
PCE_ROM_FIXED_BANK_SIZE(3);

u16 vdc_cr;
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
#define PROF (*(volatile u8 *)0x1800)

static void wait_vbl(void) { u8 f = vbl_count; while (f == vbl_count) ; }

#include "bg.h"
#define TRK ((const u8 *)0x4000)

static void rom_to_vce(u8 bank, u16 ofs, u16 len, u16 at) {
  const u8 *p = (const u8 *)(0x8000 + ofs);
  __asm__ volatile("tam #16" : : "a"(bank));
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < len; i += 2) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
}
static u16 camx, camx_f, camy, H;
static u8 tick;

/* the RAM routines (fast.s, in .data): copied here byte by byte (the library's own copy is a block transfer with its
   source and destination swapped, so .data would stay empty) */
extern u8 __data_start[], __data_load_start[], __data_size[];
static void copy_data(void) {
  volatile u8 *d = __data_start; const volatile u8 *s = __data_load_start;
  for (u16 n = (u16)__data_size; n; n--) *d++ = *s++;
}

int main(void) {
  __asm__ volatile("sei");
  copy_data();
  IRQ_DIS = 0x07;
  VCE_CTRL = 1;
  vreg(5, 0);
  vreg(9, 0x0050);                      /* BAT 64×64 */
  vreg(0x0A, 0x0503); vreg(0x0B, 0x0627); vreg(0x0C, 0x0C02); vreg(0x0D, 239); vreg(0x0E, 0x000C);
  vdc_cr = 0;
  vaddr(0); for (u16 i = 0; i < 0x8000; i++) vw(0);
  rom_to_vce(D_WPAL_BANK, D_WPAL_OFS, 480, 0);   /* palettes 0-14 */
  map2(D_TRACK_BANK); map3(D_TRACK_BANK + 1);
  H = ((const u16 *)TRK)[1];
  camx = 0; camy = H - 212;
  bg_init(camx, camy);
  vreg(0x13, 0x7F00); vreg(0x0F, 0x0010);
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
  IRQ_DIS = 0x05;
  __asm__ volatile("cli");
  for (;;) {
    PROF = 1;
    camx_f += 0x199; camx += camx_f >> 8; camx_f &= 0xFF;   /* 1.6 px a frame */
    /* (test) the camera goes up and down over the tall worlds */
    tick++;
    if (H > 212) { u16 span = H - 212; u8 ph = tick & 0x7F; u16 t = ph < 64 ? ph : 127 - ph; camy = span - (u16)(((u32)span * t) >> 6); }
    bg_update(camx, camy);
    /* bands: the HUD (rows 60-61), the world from line 16, the HUD at 228; the backdrop: black, then the sky's bands */
    u8 n = 0;
    spl_line[n] = 0; spl_bx[n] = 0; spl_by[n] = HUDROW * 8; spl_col[n] = 0; n++;
    spl_line[n] = 16; spl_bx[n] = camx & 511; spl_by[n] = camy - 1; spl_col[n] = 0xFFFF; n++;
    {
      __asm__ volatile("tam #16" : : "a"((u8)D_WBANDS_BANK));
      const u16 *bd = (const u16 *)(0x8000 + D_WBANDS_OFS);
      u8 nb = D_WBANDS_LEN / 4;
      u16 col = bd[1];
      for (u8 i = 1; i < nb; i++) {
        u16 y = bd[i * 2];
        if (y <= camy) { col = bd[i * 2 + 1]; continue; }
        if (y >= camy + 212) break;
        spl_line[n] = 16 + (u8)(y - camy); spl_bx[n] = camx & 511; spl_by[n] = y - 1; spl_col[n] = bd[i * 2 + 1]; n++;
      }
      spl_col[1] = col;
    }
    spl_line[n] = 228; spl_bx[n] = 0; spl_by[n] = HUDROW * 8 + 16 - 1; spl_col[n] = 0; n++;
    spl_n = n;
    spl_ready = 1;
    PROF = 2;
    wait_vbl();
  }
}
