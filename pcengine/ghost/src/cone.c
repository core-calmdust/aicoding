/* GHOST TRAIN (PC Engine): the flashlight's light on the bare sky and through the background's gaps. The background's
   tiles take the light by their palettes (beam.c), but colour 0 (the backdrop) has no palette to change: there the
   light is sprites behind the background, drawn to the dot in strips of 16×16 cells (conea.s cone_sata, bank 12). Its entries are the last of the sprite table (behind
   every other sprite): the game's, a boss's, the moon's (moon.c puts them where cone_mlo says), then the light's.
   Bank 14 (far()). */
#include "hw.h"
#include "bg.h"
#include "spr.h"
#include "play.h"
#include "game.h"
#pragma clang section text=".rom_bank14" rodata=".rom_bank14.rodata"
#include "boss.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

#define SATB_B (56 * 64)
extern u16 base_pal[64];      /* (beam2.c: its tail free in the play; THE END borrows it) */
#define CZ(t, o) (*(t *)((u8 *)base_pal + (o)))   /* (conea.s cz_*: base_pal's tail) */
#define cz_play CZ(u8, 98)
#define cz_top CZ(u8, 99)
#define cz_b0 CZ(u8, 100)
#define cz_t CZ(u8, 101)
void ol_sat(void);   /* outline.s (bank 13): conea.s cone_sata, the outline's entries before it */
extern u8 sat_n, bm_pals, cz_lo[2]; extern u16 sat_base;

void cone_reset(void) {   /* (conea.s: no strips, none to make till the cone is made anew) */
  cz_lo[0] = cz_lo[1] = 64;
  CZ(u8, 102) = 0; CZ(u8, 103) = 0; CZ(u8, 104) = 0; CZ(u8, 109) = 0; CZ(u8, 110) = 1;   /* (sk_ns, sk_nn, sk_p, sk_ka, sk_new) */
  CZ(u8, 0) = 0; CZ(u8, 74) = 0;   /* (fill.s FST, FCD: none, made when the cone is) */
  CZ(u8, 90) = 0; CZ(u8, 94) = 0;   /* (outline.s OBS, OBD: none being made, none waiting) */
}

/* before the moon's entries (moon.c moon_frame), after every other sprite */
void cone_sat(void) {
#ifdef NOSKY
  cz_play = 0;
#else
  cz_play = S.mode == M_PLAY && bm_pals;
#endif
  cz_top = BS.von ? BS.sat0 + BS.nsat : sat_n; cz_b0 = BS.von ? BS.sat0 : 64;
  cz_t = sat_base == SATB_B;
  far(13, ol_sat);
}
#pragma clang attribute pop
