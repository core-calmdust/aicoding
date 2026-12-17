/* GHOST TRAIN (PC Engine): the flashlight on bare sky in the colours of the band under it (こあ 2026-12-17「ライトの
   描写がほぼモザイクできつい」). beam.c lights bare sky with the light's own solid tiles (beam2.c: palette 14, entry 1
   the rim's, 2 the core's); the sky's colour 0 changes down the screen band by band (the raster), so their colours
   follow the band under the cone's middle row: its backdrop colour lit as beam2.c lights the world's colours (game.js's
   'screen' of the light: BLUT), the cone on the open sky as on the world. Each time the cone's tiles are laid (beam.c
   beam_tiles, 30 Hz). Overlay bank 23 (far()). claude/pce-ghost-spec.md §2. */
#include "play.h"
#pragma clang section text=".rom_bank23" rodata=".rom_bank23.rodata"
#define TABSEC __attribute__((section(".rom_bank23.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define LPAL 14
static const u8 BLUT[2][2][2][3][8] TABSEC = {   /* [warm][dip][level][B R G][c]: tools/tables.py (beam2.c's) */
#include "../build/blut.inc"
};
extern volatile u8 spl_n; extern u16 spl_by[16], spl_col[16];   /* (main.c bands: the next frame's) */
extern u8 band_k0;
u8 bsk_key; static u16 o_c2;   /* (the last colours' key: 255 none, beam.c beam_init) */
#define o_key bsk_key
void beam_sky(void) {
  u8 dip = ((frame >> 2) * 37 & 63) == 5, warm = S.bat < (25 << 8);   /* (beam2.c beam_pal_step's) */
  u8 n = spl_n;
  /* (only when they change: the bands on the screen, the light's dip or warmth, the screen's dimming) */
  u8 key = band_k0 | (u8)(n << 4);
  u16 cv = (spl_col[2] & 0x1FF) | ((u16)dip << 14) | ((u16)warm << 13);
  if (key == o_key && cv == o_c2) return;
  o_key = key; o_c2 = cv;
  for (u8 i = 2; i + 3 < n; i++) {   /* (the world's bands on the screen: 2 .. n - 4) */
    u16 c = spl_col[i];
    if (c & 0x8000) continue;
    u8 j = band_k0 + i - 2; if (j >= 7) j -= 7; if (j >= 7) j -= 7;
    u16 o[2];
    for (u8 lv = 0; lv < 2; lv++) {
      const u8 (*L)[8] = BLUT[warm][dip][lv];
      o[lv] = (u16)L[0][c & 7] | ((u16)L[1][(c >> 3) & 7] << 3) | ((u16)L[2][(c >> 6) & 7] << 6);
    }
    __asm__ volatile("sei");
    VCE_ALO = (LPAL << 4) + (j << 1) + 1; VCE_AHI = 0;
    VCE_DLO = (u8)o[0]; VCE_DHI = o[0] >> 8; VCE_DLO = (u8)o[1]; VCE_DHI = o[1] >> 8;
    __asm__ volatile("cli");
  }
}
#pragma clang attribute pop
