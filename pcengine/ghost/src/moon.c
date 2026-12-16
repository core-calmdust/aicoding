/* GHOST TRAIN (PC Engine): the sky's moon and its halo (tools/moon.py), 32×32 sprites behind the background, fixed on
   the screen as the browser's sky is (across: the world's sky goes by in front of it; up and down it goes with the
   world's sky, as the world's sky is the browser's seen with the camera at the bottom).
   Their cells: the BAT rows under the world (blocks of 4 from row 48 down), then cells the sprite cache gives up; their
   entries: the last of the sprite table (behind every other sprite, the first to go on a crowded line), written again
   into the table being filled when the camera has moved up or down. Overlay bank 8 (far()). */
#include "hw.h"
#include "bg.h"
#include "spr.h"
#include "play.h"
#pragma clang section text=".rom_bank8" rodata=".rom_bank8.rodata"
#include "../build/data.h"
#include "../build/moon.h"

#define SATB_A (52 * 64)
#define SATB_B (56 * 64)
#define MPAL 14                       /* its sprite palette (the ride's, the sign's and the screens' are 0-12, the words 15) */
extern u8 cur_world, sat_max, nslot, sc_nt, sat_prev[2];
extern volatile u16 camy;
u16 spr_reserve(u8 n);
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);

void moon_frame(void);
u8 moon_n;                            /* its entries (0: no moon) */
u16 moon_pal_o;                       /* its palette in moon.bin (clear.c dims it with the sky) */
static u16 moon_cy[2];                /* the camera each table's entries were put up for */
/* its entries' words, low and high bytes apart (moon_puta, spra.s; y: + 64 + its world row) */
u8 m_yl[12] NOZP, m_yh[12] NOZP, m_xl[12] NOZP, m_xh[12] NOZP, m_pl[12] NOZP, m_ph[12] NOZP, m_al[12] NOZP, m_ah[12] NOZP;
static u16 mcell[12] NOZP;            /* its blocks' first cells (VRAM address / 64) */

extern u16 sat_base, mp_cy; void moon_puta(void);   /* spra.s: the entries for the camera at y mp_cy, into the table at MAWR */

/* the stage's moon (after spr_init): its cells, palette and entries; or none */
void moon_init(void) {
  const MoonDef *d = &MOON[cur_world];
  u8 n = d->n;
  moon_n = n; sat_max = 64 - n;
  /* (both tables cleared: the last stage's entries, and sprites past sat_max) */
  vaddr(SATB_A); for (u16 i = 0; i < 512; i++) vw(0);
  sat_prev[0] = sat_prev[1] = sat_max;
  if (!n) return;
  /* the cells: BAT rows under the world, 4 at a time from 48 down (the cache's BAT rows stop short of them), then the
     cache's own */
  u8 nu = d->nu, i = 0, r0 = (bg_rows + 3) & ~3;
  for (u8 r = 48; i < nu && r >= r0; r -= 4) mcell[i++] = r;
  if (i) { u8 lo = (u8)mcell[i - 1]; u8 top = bg_rows + (u8)(nslot - sc_nt); if (top > lo) nslot -= top - lo; }
  if (i < nu) { u16 c = (spr_reserve((u8)((nu - i) * 4 + 3)) + 3) & ~3u; for (; i < nu; i++, c += 4) mcell[i] = c; }
  /* the blocks' pixels (moon.bin through 0x6000) and the palette */
  u8 m3 = bg_trk_bank + 1;
  for (i = 0; i < nu; i++) {
    u32 o = (u32)D_MOON_OFS + 512 + ((u32)(d->b0 + i) << 9);
    map3(D_MOON_BANK + (u8)(o >> 13));
    vaddr(mcell[i] << 6); blk_src = (const u8 *)(0x6000 + ((u16)o & 0x1FFF)); blk_len = 512; vdc_copy();
  }
  moon_pal_o = D_MOON_OFS + (u16)d->pal * 32;
  map3(D_MOON_BANK);
  { const u8 *p = (const u8 *)(0x6000 + moon_pal_o);
    __asm__ volatile("sei");
    VCE_ALO = (u8)(256 + MPAL * 16); VCE_AHI = (u8)((256 + MPAL * 16) >> 8);
    for (u8 k = 0; k < 32; k += 2) { VCE_DLO = p[k]; VCE_DHI = p[k + 1]; }
    __asm__ volatile("cli"); }
  map3(m3);
  for (i = 0; i < n; i++) {
    const MoonBlk *e = &d->e[i];
    u16 y = (u16)(PY + 64 + d->y + e->y), x = (u16)(d->x + e->x + 32), pt = mcell[e->b] << 1;
    m_yl[i] = (u8)y; m_yh[i] = (u8)(y >> 8); m_xl[i] = (u8)x; m_xh[i] = (u8)(x >> 8); m_pl[i] = (u8)pt; m_ph[i] = (u8)(pt >> 8);
    m_al[i] = MPAL; m_ah[i] = 0x11 | e->a;           /* (32×32, behind the background, its palette; flipped) */
  }
  moon_cy[0] = moon_cy[1] = 0xFFFF;
}

/* each frame, before spr_end: the table being filled gets the entries again when the camera has gone up or down since
   it last had them (the moon goes with the world's sky) */
void moon_frame(void) {
  u8 t = sat_base == SATB_B;
  if (moon_cy[t] != camy) { moon_cy[t] = mp_cy = camy; vaddr(sat_base + (u16)sat_max * 4); moon_puta(); }
}
