/* GHOST TRAIN (PC Engine): what scene.c and scene2.c share (included after their banks' section pragmas). */
#pragma once
#include "play.h"
#include "bg.h"
#include "spr.h"
#include "snd.h"
#include "boss.h"
#include "../build/data.h"
#include "../build/scenes.h"

extern u16 spl_bx[16], hud_t0, wsk_c0; void wsk_init(void);
extern u8 o0[], om[], o1[], hslot[], slot_age[]; extern u16 slot_key[], mcol[];
extern u16 sc_c0; extern u8 sc_nt, sc_r0, nslot;
extern u8 cur_page, cur_pal_b, bm_pals, dim_lv, dk_lv, dk_r[8], dk_b[8], sat_max; extern u16 cur_pal_o, dk_g[8], moon_pal_o, moon_rpal_o;
extern u8 pad, pad_new; extern volatile u8 vbl_count; extern volatile u16 camx, camy;
extern s16 colL; extern u8 slL; extern u16 colbase[];
extern u8 bg_rows, bg_rtop, rowhit[];
extern u8 sc_arg, sc_res;   /* the scene (and CONTINUE?'s credits << 4); the answer (0 YES, 1 NO) */
void pad_poll(void);
u16 dim_col(u16 c);
void bands_now(void);

/* the scene's state (over mcol: the background makes no columns meanwhile) */
typedef struct {
  u16 f, nfr;                  /* the movie's frame (from its uploads-only start), its frames */
  u8 pre, id;                  /* frames before the story; the scene (0 CONTINUE?, 1 GAME OVER) */
  u8 fb; u16 fo;               /* the frames' table */
  u8 lb; u16 lo;               /* the looks (tickets, arrow, numbers; letters) */
  u8 lvA, lvD, lit, pal_on;    /* the palettes' state: the dim, the dark, the beam (and whether the world's are to send) */
  s16 c0; u8 r0;               /* the screen's first world column and row */
  u8 P, cs, cr;                /* the world's palettes; the ticket chosen; credits */
  u8 ng, rb; u16 go;           /* this frame's work: its groups, their bank and place (frame_work) */
  u8 rise, lift, fl;           /* this frame's: the booth's rise, the ticket's lift, flags */
  u16 t;
  u8 short_;                   /* (the VRAM was short of what the movie needs: a test tool reads it) */
  u8 lutA[3][8], lutB[3][8];   /* B R G */
} Sc;
#define Z (*(Sc *)mcol)
_Static_assert(sizeof(Sc) <= 80, "Sc over mcol");
#define TB0 ((u16 *)o0)        /* BG slot → tile: 0 .. 255 */
#define TB1 ((u16 *)om)        /* (256 ..: none, SC_NB) */
_Static_assert(SC_NB <= 192, "SC_NB");   /* (o0 + 384 ..: scenea2.s dk_rb) */
_Static_assert(SC_NB <= 256, "SC_NB");   /* (scenea.s reads TB0 only; om + 128 ..: CBL, CBH) */
#define CBL (om + 128)
#define CBH (om + 168)
_Static_assert(SC_NS + SC_NW + ((SC_NX + 3) & ~3) <= 110, "SC_NS");   /* (slot_key[110 ..]: SCW) */
#define SCELL slot_key         /* sprite slot → VRAM cell */
#define SCW ((u8 *)(slot_key + 110))   /* scenea.s scr_runs's parameters */
void scr_runs(void);
#define DG (rowhit)            /* the score's digits */
#define DG_N (rowhit[8])
#define ZVB (rowhit[31])         /* (the blanks counted at the frame's start) */
#define ZNS (rowhit[9])          /* this scene's single cells, double cells (after them: the looks' cells), BG tiles */
#define ZNW (rowhit[10])
#define ZNX (rowhit[11])          /* (its looks' cells) */
#define ZNB (*(u16 *)(rowhit + 12))
static u16 tb(u16 j) { return j < 256 ? TB0[j] : TB1[j - 256]; }
static void tb_set(u16 j, u16 v) { if (j < 256) TB0[j] = v; else TB1[j - 256] = v; }

/* the world's cells' palettes (as the scene found them): 4 bits a cell, 27 rows of 40: o1 (rows 0-11), hslot (12-23),
   slot_age (24-26), 20 bytes a row */
static u8 *nrow(u8 rr) { u8 *b = o1; if (rr >= 24) { b = slot_age; rr -= 24; } else if (rr >= 12) { b = hslot; rr -= 12; } return b + (u8)((rr << 4) + (rr << 2)); }


/* page 3's data at 0x4000 (MPR2) and 0x6000 (MPR3) */
#define P3 0x40
static void page3(void) { *(volatile u8 *)(0xFFF3) = 0; }
static void page_stage(void) { *(volatile u8 *)(0xFFF0 + cur_page) = 0; }
static const u8 *at2(u8 b, u16 o) { map2(P3 + b); return (const u8 *)(0x4000 + o); }
static const u8 *at3(u8 b, u16 o) { map3(P3 + b); return (const u8 *)(0x6000 + o); }
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
static void up(u16 vaddr_, const u8 *p, u16 n) { vaddr(vaddr_); blk_src = p; blk_len = n; vdc_copy(); }

static u16 bat_at(u8 sr, u8 c) {   /* screen row sr, column c → its BAT word's address */
  if (sr < 2) return ((u16)(60 + sr) << 6) + c;
  return ((u16)(Z.r0 + sr - 2) << 6) + ((Z.c0 + c) & 63);
}
static u16 hud_save(u8 sr, u8 c) { return c < 24 ? ((u16)(60 + sr * 2) << 6) + 40 + c : ((u16)(61 + sr * 2) << 6) + 16 + c; }
static u16 vread(u16 a) { vreg(1, a); vsel(2); u8 lo = VDC_LO; return lo | ((u16)VDC_HI << 8); }

#define XS ((u8)(ZNS + ZNW))
#define XG ((u8)(XS + ((SC_NX + 3) & ~3)))   /* the HUD's letters' cells: two a group */
/* ---- the looks the ROM puts up: n, x, y, then per piece dx, dy, palette (| 0x10: 32 × 32, four cells in a row), its
   cells (far). Their slots are cells in a row from a multiple of 4 (pools()), a 32 × 32 piece's from a multiple of 4. */
#define LOOK(i) (Z.lo + (u16)(i) * 64)
static void look_up(u8 i, u8 slot) {   /* a look's cells into the sprite slots from slot (page 3) */
  const u8 *L = at2(Z.lb, LOOK(i)); u8 n = L[0];
  for (u8 k = 0; k < n; k++) { const u8 *p = L + 5 + k * 6; u8 big = p[2] & 0x10; if (big) slot = XS + ((u8)(slot - XS + 3) & ~3);
    up(SCELL[slot] << 6, at3(p[3], p[4] | (p[5] << 8)), big ? 512 : 128); slot += big ? 4 : 1; L = at2(Z.lb, LOOK(i)); }
}
/* CONTINUE?'s looks: 0 YES on, 1 YES off, 2 NO on, 3 NO off, 4 the arrow, 5 '1', 6 '2'; their slots after the movie's */
#define ZHN (rowhit[15])         /* the HUD's letters: groups of 4 columns from ZHG[g]; DG[16 ..]: the columns the scene takes */
#define ZHG (rowhit + 22)
