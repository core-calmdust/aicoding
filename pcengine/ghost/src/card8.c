/* GHOST TRAIN (PC Engine): the stage card's ticket's place (card5.c draws it): its width from the stage's name (o1[15],
   tkitems.c tk_name), centred under the sign on the world's tiles, drawn into them (no staging, no spares), its
   paper tiles in the card's last cell group (card.c), STAGE CLEAR's ticket palette (BG 11). Overlay bank 10. */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank10" rodata=".rom_bank10.rodata"
#define CLRSEC __attribute__((section(".rom_bank10.rodata")))
#include "../build/clear.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#include "card.h"
extern u16 tk_pcell[5], tk_mcell; extern volatile u16 camy; extern u8 tk_new;
void tki_place(void) {
  u8 n = o1[15]; if (n < 14) n = 14;
  u8 w = tk_tw = n * 8 - 1 + 80;   /* (the browser's + 74: 6 more, so a long name clears the punched hole) */
  tk_th = 38; tk_rows = 5;
  u16 cx = camx, cy = camy;
  tk_wc0 = (s16)((cx + 164 - (w >> 1)) >> 3); tk_x = (s16)((u16)tk_wc0 << 3) - (s16)cx;
  u8 r = (u8)((cy + 100 - PY + 4) >> 3); if (r < bg_rtop) r = bg_rtop; if (r + 8 > bg_rows) r = bg_rows - 8;   /* (and the line's 3 under it: cardD.c) */
  tk_wr0 = r; tk_y = (s16)((u16)r << 3) - (s16)cy + PY;
  LN.tc0 = LN.lc0 = tk_wc0; LN.tr0 = r; LN.lnc = 0; LN.ls = 0;   /* (the line: none yet, cardC.c) */
  tk_hid = 0; tk_stg = 0xFFFF; tk_spn = 0; tk_new = 2; tk_pr = 1; tk_cr = (s16)w + 2;   /* (tk_pr: its rows printed, card5.c; and tk_clip's) */
  u16 g = GRP[CD.ng - 1]; for (u8 i = 0; i < 5; i++) tk_pcell[i] = g + (i < 2 ? i : 2);   /* (the card's last cell group: card.c; its last cell the masks') */
  tk_mcell = g + 3; vaddr(tk_mcell << 6); for (u8 i = 0; i < 64; i++) vw(i < 16 ? 0xFFFF : 0);   /* (colour 1 all over: cardB.c's masks) */
  __asm__ volatile("sei"); VCE_ALO = 11 << 4; VCE_AHI = 0;
  for (u8 i = 0; i < 16; i++) { u16 v = TK_VCE[i]; VCE_DLO = (u8)v; VCE_DHI = (u8)(v >> 8); }
  __asm__ volatile("cli");
}

#pragma clang attribute pop
