/* GHOST TRAIN (PC Engine): STAGE CLEAR's ticket, a row of it shown (clear.c): its BAT words from the staging to the
   BAT. Overlay bank 12 (out of ticket.c's full bank 16). */
#include "play.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank12" rodata=".rom_bank12.rodata"
extern u16 tk_stg;
/* a row of the ticket shown: its BAT words from the staging to the BAT (the world's columns wrap at 64) */
extern u8 tk_vr, tk_vc0, tk_vc1;
void tk_reveal(void) {                  /* (row tk_vr, columns tk_vc0..tk_vc1; VRAM to VRAM: reads go by MARR, writes by MAWR) */
  u8 r = tk_vr, c = tk_vc0;
  if (tk_stg == 0xFFFF) return;
  vreg(1, tk_stg + (u16)r * TCOLS + c);
  u16 row = (u16)(tk_wr0 + r) << 6;
  while (c <= tk_vc1) {
    u8 bc = (u8)(tk_wc0 + c) & 63; vaddr(row + bc);
    do { u8 lo = VDC_LO, hi = VDC_HI; VDC_LO = lo; VDC_HI = hi; c++; } while (c <= tk_vc1 && ++bc < 64);
  }
}
