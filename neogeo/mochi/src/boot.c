/* PETTANTAN! (NEOGEO) — the BITBOX boot logo: the maker's logo and sound logo before the title (こあ2 2026-12-13
   「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」), the arcade's bitbox/js/bootlogo.js frame by frame.
   tools/ngart7.js replayed the arcade's drawing and recorded each frame's pictures (BOOT_DL: frame, x, y, palette, front
   first); here they go up as sprites, with the boot's own palettes (the fade darkens them a quarter a step, as the
   arcade's black veil). Song MU_LOGO plays under it. A, B, C, D or START skips it after the first 6 frames.
   claude/neogeo-mochi-spec.md. */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"
#include "ng.h"

static void boot_pals(u8 lv) {
  u8 i, k; const u16 *s = BOOT_PAL[lv];
  for (i = 0; i < BOOT_NPAL; i++) { volatile u16 *d = PALRAM + BOOT_PALN[i] * 16; for (k = 0; k < 16; k++) d[k] = *s++; }
}
void boot_run(void) {
  u16 t, lv = 0xFF;
  spr_begin(); spr_end(); wait_vblank();
  snd_play(MU_LOGO);
  for (t = 0; t < BOOT_END; t++) {
    const u16 *e = BOOT_DL + BOOT_DLO[t] * 4, *ee = BOOT_DL + BOOT_DLO[t + 1] * 4;
    u16 nl = t >= 150 ? 1 + ((t - 150) >> 2) : 0;
    pad_read();
    { extern void svc_poll(void), svc_gate(void); svc_poll(); svc_gate(); }   /* (a coin in now counts) */
    if (t >= 6 && (pad_p & (B_A | B_B | B_C | B_ST))) break;
    spr_begin();
    for (; e < ee; e += 4) spr_frame_pal(e[0], (s16)e[1], (s16)e[2], 0, (u8)e[3]);
    spr_end();
    wait_vblank();   /* (this frame's sprites went up in the V-blank: its colours now, still in it) */
    if (nl > 4) nl = 4;
    if (nl != lv) { lv = nl; boot_pals((u8)lv); }
    if (t < 12) PALRAM[BOOT_PWARM * 16 + 15] = BOOT_WARM[t];
  }
  snd_stop();
  spr_begin(); spr_end(); wait_vblank();
  { u16 i; for (i = 0; i < BOOT_NPAL; i++) { u16 p = BOOT_PALN[i] * 16, k; for (k = 0; k < 16; k++) PALRAM[p + k] = NG_PAL[p + k]; } }
}
