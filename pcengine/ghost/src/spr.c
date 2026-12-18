/* GHOST TRAIN (PC Engine): sprites. The sprites' 16×16 cells live in ROM (tools/sprites.py, packed: spra.s spr_unz)
   and come into VRAM when a frame needs them, into whatever VRAM the stage's world leaves free: the tiles after the world's column slots and
   the BAT rows under the world (a BAT row is 64 words: one cell). A cell stays until its slot is wanted for another
   and has not been used for longest. Each frame the game puts its sprites (spr_put) and spr_end writes the sprite
   table into one of two VRAM copies (the VDC shows the other) and has the VDC take it at the blank.
   Finding a cell: a 256-entry open-addressing table, ROM cell → slot (linear probing, backward-shift deletion). */
#define SPR_TABLES   /* (build/spr.h: the sprite tables are defined here) */
#include "hw.h"
#include "bg.h"
#include "spr.h"

#define SATB_A (52 * 64)          /* the two sprite tables: BAT rows 52-55 and 56-59 */
#define SATB_B (56 * 64)
#define MAXSLOT 128
u16 slot_key[MAXSLOT] NOZP;   /* the ROM cell in it (0xFFFF: none) */
u16 sc_c0; u8 sc_nt, sc_r0;          /* the slots' VRAM cells (address / 64): sc_nt tiles from sc_c0, then BAT rows from sc_r0 */
static u16 slot_cell(u8 s) { return s < sc_nt ? sc_c0 + s : (u16)(sc_r0 + (u8)(s - sc_nt)); }
u8 slot_age[MAXSLOT] NOZP;    /* the frame it was last used */
u8 hslot[256] NOZP;           /* the table: slot index, 255 empty */
static u8 satb_b; u8 nslot, frame8, sat_n;   /* (frame8, sat_n, the slots, the table: also spra.s; nslot: moon.c) */
u8 sat_prev[2] NOZP;
u8 sat_max = 64;                     /* the entries the frame's sprites may have (the last ones past it: the moon, moon.c) */
extern u16 sat_base;   /* spra.s: the table being filled (the one the VDC does not show) */
u8 spr_bank0;                        /* the first ROM bank of the cells (packed: tools/sprites.py) */
u8 spr_up_max = 8;                   /* cells a frame may bring in */
static u8 ups; u8 hand;

void spr_unz(const u8 *src);   /* spra.s, bank 9 */

/* (lo << 5: cells of one sprite, numbered in a row, spread over the table, not one long run to probe through) */
static inline u8 hof(u16 k) { u8 h = (u8)(k >> 8), l = (u8)k; return l ^ (u8)(l << 5) ^ h ^ (u8)(h << 3) ^ (u8)(h << 5); }

/* the free VRAM for this stage: from tile t0 to the end, and the BAT rows under the world */
void spr_init(u16 t0) {
  sc_c0 = (t0 + 3) >> 2; { u16 n = 512 - sc_c0; sc_nt = n > MAXSLOT ? MAXSLOT : (u8)n; }
  sc_r0 = bg_rows; nslot = sc_nt; { u8 n = 52 - bg_rows; if (n > MAXSLOT - nslot) n = MAXSLOT - nslot; nslot += n; }
  spr_flush();
  sat_n = 0; satb_b = 0; sat_prev[0] = sat_prev[1] = 64; sat_base = SATB_A;
}
void spr_flush(void) {
  for (u8 i = 0; i < nslot; i++) { slot_key[i] = 0xFFFF; slot_age[i] = 0; }
  for (u16 i = 0; i < 256; i++) hslot[i] = 255;
  hand = 0;
}

static void hdel(u16 k) {
  u8 i = hof(k);
  while (hslot[i] != 255 && slot_key[hslot[i]] != k) i++;
  if (hslot[i] == 255) return;
  /* backward shift: pull later entries of the run into the hole when their home allows it */
  u8 j = i;
  for (;;) {
    j++;
    if (hslot[j] == 255) break;
    u8 h = hof(slot_key[hslot[j]]);
    /* the entry at j may move to i if its home is not in (i, j] (cyclically) */
    if ((u8)(j - h) >= (u8)(j - i)) { hslot[i] = hslot[j]; i = j; }
  }
  hslot[i] = 255;
}

/* the slot holding key k (255: none) */
static u8 find(u16 k) {
  u8 i = hof(k);
  for (;;) { u8 s = hslot[i]; if (s == 255) return 255; if (slot_key[s] == k) return s; i++; }
}
/* a slot for key k: the next one round the clock not used this frame or the last, nor kept for the next (its age frame8 + 1:
   the light's cones kept, conesw.s), those only when none else (255: none) */
u8 sp_full;   /* frame8 + 1 when take() found no slot: none this frame either (none gets free in it but by spr_forget) */
u8 tk_scan(void);   /* spra.s */
static u8 take(u16 k) {
  u8 s = tk_scan();
  if (s == 255) return 255;
  hand = s;
  if (slot_key[s] != 0xFFFF) hdel(slot_key[s]);
  slot_key[s] = k; slot_age[s] = frame8;
  u8 i = hof(k); while (hslot[i] != 255) i++;
  hslot[i] = s;
  return s;
}
/* a cell the game draws itself (key 0x8000 and up): its VRAM cell (address / 64); spr_fresh = 1 when it was not
   there and must be filled (spr_fill). 0xFFFF: no room this frame */
u8 spr_fresh;
u8 spr_used, spr_used1;   /* the game's cells this frame, the last (cone.c leaves the cache room for them) */
static void touch(u8 s) { if (slot_age[s] != frame8) { slot_age[s] = frame8; spr_used++; } }
u16 spr_dyn(u16 k) {
  u8 s = find(k);
  if (s != 255) { touch(s); spr_fresh = 0; return slot_cell(s); }
  if (ups >= spr_up_max) return 0xFFFF;
  s = take(k); if (s == 255) return 0xFFFF;
  ups++; spr_used++; spr_fresh = 1;
  return slot_cell(s);
}
/* n cells in a row given up by the cache for good (until the next spr_init): the last of its tile cells; returns the
   first (the slots from there on are emptied: the BAT rows' slots are numbered after the tiles') */
u16 spr_reserve(u8 n) {
  if (n > sc_nt) n = sc_nt;
  u8 s0 = sc_nt - n;
  for (u8 s = s0; s < nslot; s++) if (slot_key[s] != 0xFFFF) { hdel(slot_key[s]); slot_key[s] = 0xFFFF; slot_age[s] = 0; }
  sc_nt -= n; nslot -= n; hand = 0;
  return sc_c0 + s0;
}
/* the light's cells (conea.s): the slot of key k kept this frame (255: none); its VRAM cell, a slot taken for it if
   need be (0xFFFF: no room). Not the game's cells (spr_used) */
u8 spr_lfind(u16 k) { u8 s = find(k); if (s != 255) slot_age[s] = frame8; return s; }
u8 spr_lslot;
u16 spr_lcell(u16 k) { u8 s = find(k); if (s == 255) { s = take(k); if (s == 255) return 0xFFFF; } slot_age[s] = frame8; spr_lslot = s; return slot_cell(s); }
/* a cell drawn by the game is out of date */
void spr_forget(u16 k) { u8 s = find(k); if (s != 255) { hdel(k); slot_key[s] = 0xFFFF; slot_age[s] = 0; sp_full = frame8; } }
/* a cell put up directly: VRAM cell c, palette p */
extern u16 sr_c, sr_a; extern s16 sr_x, sr_y; void spr_rawa(void);   /* spra.s */
void spr_raw(u16 c, s16 x, s16 y, u8 p, u16 a) { sr_c = c; sr_x = x; sr_y = y; sr_a = a | p; spr_rawa(); }

/* ROM cell k into VRAM (not there: find() missed), its VRAM cell (address / 64); 0xFFFF: no room this frame */
__attribute__((noinline)) u16 cell_new(u16 k) {
  if (ups >= spr_up_max) return 0xFFFF;
  u8 s = take(k); if (s == 255) return 0xFFFF;
  ups++; spr_used++;
  u16 c = slot_cell(s);
  /* (packed, tools/sprites.py: its place from the table at the start; the cells at 0x6000 (MPR3: the track's, put
     back after), the unpacker in bank 9 at 0x8000) */
  u8 m4 = get4(), m3 = get3(); map3(spr_bank0);
  u16 e = ((const u16 *)0x6000)[k];
  map3(spr_bank0 + (u8)(e >> 12)); set4(9);
  vaddr(c << 6);
  spr_unz((const u8 *)(0x6000 + ((e << 1) & 0x1FFF)));
  map3(m3); set4(m4);
  return c;
}
/* the VRAM cell (address / 64) holding ROM cell k, brought in if need be (0xFFFF: no room this frame) */
u16 cell_of(u16 k) {
  u8 s = find(k);
  if (s != 255) { touch(s); return slot_cell(s); }
  return cell_new(k);
}

/* a 16×16 cell at screen (x, y): ROM cell k, palette p (0-15), attributes a (SA_*) */
void spr_cell(u16 k, s16 x, s16 y, u8 p, u16 a) {
  if (sat_n >= sat_max || x <= -16 || x >= 320 || y <= -16 || y >= 240) return;
  u16 c = cell_of(k); if (c == 0xFFFF) return;
  spr_raw(c, x, y, p, a);
}
/* a sprite of tools/sprites.py (its parts), top-left at (x, y); SA_FLIPX mirrors it in its width: spra.s spr_put */
_Static_assert(SPR_TAB_BANK == 25, "spra.s spr_put maps bank 25");
_Static_assert(sizeof(SprPart) == 5, "spra.s spr_puta");

/* the frame's sprites into the VRAM table the VDC does not show, then the VDC takes that one at the blank */
void spr_end(void) {
  u8 b = satb_b, n = sat_prev[b];
  /* (the entries the last use of this table had past this frame's: off the screen) */
  if (sat_n < n) { vaddr(sat_base + (u16)sat_n * 4); for (u8 i = sat_n; i < n; i++) { vw(0); vw(0); vw(0); vw(0); } }
  vreg(0x13, sat_base);
  sat_prev[b] = sat_n; satb_b ^= 1; sat_n = 0; ups = 0; frame8++; sp_full = frame8; spr_used1 = spr_used; spr_used = 0;
  sat_base = satb_b ? SATB_B : SATB_A;
}
