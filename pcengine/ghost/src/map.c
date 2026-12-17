/* GHOST TRAIN (PC Engine): the manor map between stages (game.js drawMap): after stage d (1-15) is cleared, its ghosts
   fly home into window d − 1, which lights with a flash (t 40), the cart rides to window d (t 70-150), whose ghosts peek
   out, and the next stage's caption blinks under it; on at t 330, or at I / RUN from t 41. From tools/map.js
   (build/map.bin: spilled into the banks left, build/spill.h; build/map.h): the background is the browser's screens
   (their tiles: the groups of the maps that show them), the BAT of L 0 and the changes on to L d − 1, L d and C d (its
   blink on and off); the sprites the ROM's: the ghosts at home, the eyes, the bats, the cart and its light, the flying
   ghosts, the flash (its disc's mask in the Bayer dither of its fading, made each frame), the caption and ROUND n (the
   font's letters made into cells: map2.c, the loading). Bank 29. claude/pce-ghost-spec.md §6.10. */
#pragma clang section text=".rom_bank29" rodata=".rom_bank29.rodata"
#define TABSEC __attribute__((section(".rom_bank29.rodata")))
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#include "hw.h"
#include "snd.h"
#include "play.h"
#include "map.h"
extern u8 cur_page;
extern u8 pad, pad_new; void pad_poll(void);
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
void far(u8 bank, void (*f)(void));

static const u8 SPILL[] TABSEC = SPILL_MAP;
static const u8 *mp_at(u8 b, u16 a) {
  u8 p = SPILL[b * 2];
  if (p != 0xFF) { *(volatile u8 *)(0xFFF0 + p) = 0; cur_page = p; }
  map3(SPILL[b * 2 + 1]);
  return (const u8 *)a;
}
#define REF(k) mp_at(MP_REF[(k) * 3], MP_REF[(k) * 3 + 1] | (MP_REF[(k) * 3 + 2] << 8))
#define R16(p) ((u16)((p)[0] | ((p)[1] << 8)))
static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }

/* the BAT changes of L n − 1 → L n */
static void ldiff(u8 n) {
  const u8 *p = mp_at(MP_LD[(n - 1) * 3], MP_LD[(n - 1) * 3 + 1] | (MP_LD[(n - 1) * 3 + 2] << 8)); u8 k = *p++;
  for (; k; k--, p += 4) { vaddr(R16(p)); vw(R16(p + 2)); }
}
/* window d's blink: its cells on (from L d) or off */
static void cset(u8 d, u8 on) {
  const u8 *p = mp_at(MP_CD[(d - 1) * 3], MP_CD[(d - 1) * 3 + 1] | (MP_CD[(d - 1) * 3 + 2] << 8)); u8 k = *p++;
  for (; k; k--, p += 6) { vaddr(R16(p)); vw(on ? R16(p + 2) : R16(p + 4)); }
}
/* the flash's 9 cells at level j (0-9) into set b */
static void map_flash(void) {
  u8 j = (u8)(MZ.t - 40), b = MZ.t & 1;
  const u8 *mk = REF(5);
  vaddr((u16)(MP_CFL + b * 9) << 6);
  for (u8 cy = 0; cy < 3; cy++) for (u8 cx = 0; cx < 3; cx++) {
    const u8 *m = mk + cy * 96 + cx * 2;
    for (u8 r = 0; r < 16; r++, m += 6) vw((m[0] | (m[1] << 8)) & MP_BAY[j * 4 + (r & 3)]);
    for (u8 r = 0; r < 48; r++) vw(0);
  }
}

void map_run(void) {
  far(15, map_load);
  u8 d = MZ.d;
  spl_line[0] = 0; spl_bx[0] = 0; spl_by[0] = 0; spl_col[0] = MP_BG; spl_n = 1; spl_ready = 1;
  MZ.wx = MP_WX[d - 1]; MZ.wy = MP_WY[d - 1];
  MZ.sat = MP_SATB; MZ.t = 0; far(21, map_sprites);   /* (the first frame's sprites before the picture comes on) */
  vreg(0x13, MZ.sat); MZ.sat ^= 0x100;
  u8 shown = 0;   /* the BAT shows: 0 L d − 1, 1 L d, 2 C d off, 3 C d on */
  u16 t = 0;
  vdc_cr = 0x0008; vreg(5, vdc_cr);             /* (the blank's interrupt on, the picture still off: fwait) */
  fwait(); fwait();
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
  for (;;) {
    pad_poll();
    if (t > 40 && (pad_new & (P_I | P_RUN))) break;
    if (++t > 330) break;
    MZ.t = t;
    if (t == 40) sfx(SFX_BATTERY);
    if (t > 70 && t < 150 && t % 10 == 0) sfx(SFX_TICK);
    if (t == 150) sfx(SFX_CP);
    /* ---- the sprites, front first (the browser draws the bats, the windows, the flying ghosts, the flash, the cart, its
       light, the words) ---- */
    far(21, map_sprites);
    if (t >= 40 && t < 50) map_flash();
    /* ---- in the blank: the table shown, the background's changes, the caption's colour ---- */
    vreg(0x13, MZ.sat); MZ.sat ^= 0x100;   /* (the table copied at the blank's start: so the one just made) */
    fwait();
    { u8 want = t < 40 ? 0 : t < 150 ? 1 : 2 + ((t >> 3) & 1);
      if (want != shown) {
        if (shown == 0) ldiff(d);
        if (want >= 2) {
          if (shown < 2) { const u8 *b = REF(3); for (u8 r = 0; r < 2; r++) { vaddr((28 + r) * 64 + 5); for (u8 c = 0; c < 30; c++, b += 2) vw(R16(b)); } }
          cset(d, want == 3);
        }
        shown = want;
      } }
    if (t >= 150) { u16 k = MP_TXC[((t >> 4) & 1) ^ 1]; VCE_ALO = (u8)(256 + 4 * 16 + 1); VCE_AHI = 1; VCE_DLO = (u8)k; VCE_DHI = (u8)(k >> 8); }
  }
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0050);                              /* BAT 64 × 64 */
  spl_n = 0;
}
#pragma clang attribute pop
