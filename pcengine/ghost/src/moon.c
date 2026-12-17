/* GHOST TRAIN (PC Engine): the sky's moon and its halo (tools/moon.py), 32×32 sprites behind the background, fixed on
   the screen as the browser's sky is (across: the world's sky goes by in front of it; up and down it goes with the
   world's sky, as the world's sky is the browser's seen with the camera at the bottom).
   Their cells: the BAT rows under the world (blocks of 4 from row 48 down), then cells the sprite cache gives up; their
   entries: the last of the sprite table (behind every other sprite, the first to go on a crowded line), written again
   into the table being filled when the camera has moved up or down. Overlay bank 15 (with stage_load; far()). */
#include "hw.h"
#include "bg.h"
#include "spr.h"
#include "play.h"
#include "game.h"
#pragma clang section text=".rom_bank15" rodata=".rom_bank15.rodata"
#include "boss.h"
#include "../build/ambon.h"
#include "../build/data.h"
#include "../build/moon.h"

#define SATB_A (52 * 64)
#define SATB_B (56 * 64)
#define MPAL 14                       /* its sprite palette (the ride's, the sign's and the screens' are 0-12, the words 15) */
#define RPAL 13                       /* the lake's moon road's */
extern u8 cur_world, sat_max, nslot, sc_nt, sat_prev[2];
extern volatile u16 camy;
u16 spr_reserve(u8 n);
extern const u8 *blk_src; extern u16 blk_len; void lz_far(void);   /* (scene.c) */

void moon_frame(void);
#ifndef AMB_GO
#define AMB_GO 90
#endif
#ifndef AMB_BUSY
#define AMB_BUSY 8
#endif
extern u8 job_step; extern s16 col_top;   /* (bg.c) */
void amb_frame(void), amb_init(void);   /* (amb.c bank 33, amb2.c bank 34) */
u8 moon_n;                            /* its entries (0: no moon) */
u16 moon_pal_o, moon_rpal_o;          /* its palette in moon.bin, and the road's (clear.c dims them with the sky) */
static u16 moon_cy[2];                /* the camera each table's entries were put up for */
static u8 moon_at[2];                 /* … and where in the table (the light's cone after them: cone.c) */
extern u8 cone_mlo; void cone_sat(void);
#define ME 24                         /* (the most entries: the moon's 9 or so, the lake's road 11) */
/* its entries' words, low and high bytes apart (moon_puta, spra.s; y: + 64 + its world row) */
u8 m_yl[ME] NOZP, m_yh[ME] NOZP, m_xl[ME] NOZP, m_xh[ME] NOZP, m_pl[ME] NOZP, m_ph[ME] NOZP, m_al[ME] NOZP, m_ah[ME] NOZP;
static u16 mcell[16] NOZP;            /* its blocks' first cells (VRAM address / 64) */
static u8 gl_e0, gl_t;                /* the road's glints: their first entry (0: none), the frame count */
static u16 gl_ph[GL_N] NOZP;          /* each group's phase (8.8, 64 steps a period) */

extern u16 sat_base, mp_cy; void moon_puta(void);   /* spra.s: the entries for the camera at y mp_cy, into the table at MAWR */

/* 16 colours from moon.bin (offset o: in its first bank) to the VCE at colour at */
static void pal16(u16 o, u16 at) {
  const u8 *p = (const u8 *)(0x6000 + o);
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u8 k = 0; k < 32; k += 2) { VCE_DLO = p[k]; VCE_DHI = p[k + 1]; }
  __asm__ volatile("cli");
}

/* the stage's moon (after spr_init): its cells, palettes and entries; or none */
void moon_init(void) {
  const MoonDef *d = &MOON[cur_world];
  u8 n = d->n;
  far(34, amb_init);
  moon_n = n; sat_max = 64 - n; gl_e0 = 0; moon_rpal_o = 0;
  /* (both tables cleared: the last stage's entries, and sprites past sat_max) */
  vaddr(SATB_A); for (u16 i = 0; i < 512; i++) vw(0);
  sat_prev[0] = sat_prev[1] = sat_max;
  if (!n) return;
  /* the cells: the 32×32 blocks in BAT rows under the world, 4 at a time from 48 down (the cache's BAT rows stop short
     of them), the rest and the 32×16 blocks (2 cells) in cells the cache gives up */
  u8 n4 = d->nu4, nu = n4 + d->nu2, i = 0, r0 = S.tut ? 52 : (bg_rows + 3) & ~3;   /* (a lesson: all in cells, its box's BAT rows under 52: tut.c) */
  for (u8 r = 48; i < n4 && r >= r0; r -= 4) mcell[i++] = r;
  if (i) { u8 lo = (u8)mcell[i - 1]; u8 top = bg_rows + (u8)(nslot - sc_nt); if (top > lo) nslot -= top - lo; }
  if (i < nu) {
    u16 c = (spr_reserve((u8)((n4 - i) * 4 + d->nu2 * 2 + 3)) + 3) & ~3u;
    for (; i < nu; i++) { mcell[i] = c; c += i < n4 ? 4 : 2; }
  }
  /* the blocks' pixels (moon.bin through 0x6000) and the palettes */
  u8 m3 = bg_trk_bank + 1;
  for (i = 0; i < nu; i++) {   /* (packed, none across a bank: tools/moonpack.js; moon.bin is under 64 KB) */
    map3(D_MOON_BANK); u16 o = D_MOON_OFS + ((const u16 *)(0x6000 + D_MOON_OFS + 1536))[d->b0 + i];
    map3(D_MOON_BANK + (u8)(o >> 13));
    blk_src = (const u8 *)(0x6000 + (o & 0x1FFF)); blk_len = mcell[i] << 6; far(31, lz_far);
  }
  map3(D_MOON_BANK);
  moon_pal_o = D_MOON_OFS + (u16)d->pal * 32; pal16(moon_pal_o, 256 + MPAL * 16);
  if (d->rpal != 255) { moon_rpal_o = D_MOON_OFS + (u16)d->rpal * 32; pal16(moon_rpal_o, 256 + RPAL * 16); gl_e0 = d->ge0; }
  map3(m3);
  for (i = 0; i < GL_N; i++) gl_ph[i] = (u16)GL_PH0[i] << 8;
  for (i = 0; i < n; i++) {
    const MoonBlk *e = &d->e[i];
    u16 y = (u16)(PY + 64 + d->y + e->y), x = (u16)(d->x + e->x + 32), pt = mcell[e->b] << 1;
    m_yl[i] = (u8)y; m_yh[i] = (u8)(y >> 8); m_xl[i] = (u8)x; m_xh[i] = (u8)(x >> 8); m_pl[i] = (u8)pt; m_ph[i] = (u8)(pt >> 8);
    m_al[i] = e->p; m_ah[i] = e->a;                 /* (its size and flip; behind the background) */
  }
  moon_cy[0] = moon_cy[1] = 0xFFFF; moon_at[0] = moon_at[1] = 64 - n;
}

/* the road's glints: one group a frame (each comes round every GL_N frames), its two entries from its colour's tables
   at its phase; not in a late frame (it waits for the next) */
static void glints(void) {
  if (spent() > 104) return;
  u8 g = gl_t; if (++gl_t >= GL_N) gl_t = 0;
  gl_ph[g] += GL_STEP[g] * GL_N;
  u8 m3 = bg_trk_bank + 1; map3(D_MOON_BANK);
  const u8 *t = (const u8 *)(0x6000 + D_MOON_OFS + 512 + ((u16)GL_COL[g] << 8) + (((gl_ph[g] >> 8) & 63) << 1));
  u8 a0 = t[0], a1 = t[1], b0 = t[128], b1 = t[129];
  map3(m3);
  u16 at = 256 + RPAL * 16 + gl_e0 + g * 2;
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  VCE_DLO = a0; VCE_DHI = a1; VCE_DLO = b0; VCE_DHI = b1;
  __asm__ volatile("cli");
}

/* each frame, before spr_end: the table being filled gets the entries again when the camera has gone up or down since
   it last had them (the moon goes with the world's sky); the road's glints (not at the station: dimmed there) */
void moon_frame(void) {
  /* (they start only before AMB_GO, less when a column of the background is still to make early in what is left of the
     frame, bg_idle: leave it its time, or the frames after it pay for it; none in a boss's fight: the boss's parts want the whole sprite cache) */
  { u8 a = AMB_ON[cur_world], go = AMB_GO; if (job_step != 255 || col_top <= colR) go -= AMB_BUSY; if (BS.k) go = 0;
    if (spent() <= go && (a == 1 || (a == 2 && ((u8)frame < 26 || (u16)((frame + 77) & 511) < 26)))) far(33, amb_frame); }   /* (what moves in the backdrops: after the game's sprites, before the moon's) */
  far(14, cone_sat);   /* (the light's cells and entries, at the table's end: cone.c) */
  if (!moon_n) return;
  u8 t = sat_base == SATB_B, at = cone_mlo;
  /* (a late frame leaves them: this table shows them a frame behind the sky, and gets them again next time round;
     not when they move in the table: the cone's entries are where they were) */
  if (moon_at[t] != at || (moon_cy[t] != camy && spent() < 104)) { moon_cy[t] = mp_cy = camy; moon_at[t] = at; vaddr(sat_base + (u16)at * 4); moon_puta(); }   /* (a boss's entries are before them) */
  if (gl_e0 && S.mode != M_CLEAR) glints();
}
