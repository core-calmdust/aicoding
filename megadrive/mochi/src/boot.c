/* PETTANTAN! (Mega Drive) — the BITBOX boot logo and sound logo, before the title (こあ2 2026-12-13「移植盤と含めた各ゲーム、
   bitboxロゴとサウンドロゴを起動時につけてください」). The arcade's (bitbox/js/bootlogo.js) frame for frame; the cells, the tables
   and how each move is made on the VDP are in tools/boot.js (data/bootlogo.c). A, B, C or START skips it from the 6th frame.
   It runs alone, before game_init: the V-int's game_vblank hands the blank to boot_vblank (screen_kind SK_BOOT). */
#include "game.h"
#include "bootlogo.h"
#define BOOT_END 166
static s16 b_ha, b_vs; static u8 b_sh;   /* plane A's scroll (the growing pill's cap), the landing's jolt, shadow/highlight on */
extern u32 big_ram[];
void boot_vblank(void) {
  vdp_reg(11, 0); vdp_reg(12, b_sh ? 0x89 : 0x81);
  vdp_vram_addr(VR_HSCROLL); VDP_DATA = b_ha; VDP_DATA = 0;
  vdp_vsram_addr(0); VDP_DATA = -b_vs; VDP_DATA = -b_vs;
}
/* a colour num/4 as bright */
static u16 dim(u16 c, u16 num) {
  u16 r = (c >> 1) & 7, g = (c >> 5) & 7, b = (c >> 9) & 7;
  r = (r * num) >> 2; g = (g * num) >> 2; b = (b * num) >> 2;
  return (b << 9) | (g << 5) | (r << 1);
}
static void put(const BootSpr *s, s16 x, s16 y, u8 pal) { spr_tile(s->tile, s->x + x, s->y + y, s->w, s->h, TILE_ATTR(pal, 1, 0, 0, 0)); }
/* a twinkle u frames into its life (12 frames; slow: twice as long), centred on x, y */
static void star(s16 x, s16 y, u16 u, u8 slow) {
  u16 n = slow ? u >> 1 : u; u8 k;
  if (n >= 12) return;
  k = n < 2 || n >= 9 ? 0 : n < 4 || n >= 7 ? 1 : 2;
  put(&BOOT_STAR[k], x, y, 0);
}
/* plane B's pill cells, column c of the box (queued for the blank) */
static void pill_col(u8 c, const u16 *map) {
  u16 *q = map_queue_v(VR_PLANEB + ((u16)BOOT_MR0 * PLANE_W + BOOT_MC0 + c) * 2, BOOT_MRH); u8 r;
  for (r = 0; r < BOOT_MRH; r++) q[r] = map[(u16)r * BOOT_MCW + c];
}
/* the band of light's cells: the stripe where it lies over the mark (operator colour 14), for its top-left at sx, sy
   (cells in the order of BOOT_SHINE: column by column within each sprite) */
static void shine_cells(s16 sx, s16 sy) {
  u32 *o = big_ram; u8 p;
  for (p = 0; p < 4; p++) {
    const BootSpr *s = &BOOT_SHINE[p]; u8 c, r;
    for (c = 0; c < s->w; c++) {
      u8 cc = (u8)((s->x >> 3) + c); s16 mx = sx + s->x + c * 8 - BOOT_X0, bx = mx >> 3; u8 sh = mx & 7, inl = bx >= 0 && bx < BOOT_MASKW, inh = sh && bx + 1 >= 0 && bx + 1 < BOOT_MASKW;
      for (r = 0; r < s->h; r++) {
        s16 iy0 = s->y + r * 8, my = sy + iy0 - BOOT_Y0; u8 y;
        const u8 *st = BOOT_STRIPE + (u16)iy0 * 5 + cc, *row = BOOT_MASK + my * BOOT_MASKW + bx;
        for (y = 0; y < 8; y++, my++, st += 5, row += BOOT_MASKW) {
          u8 bits = *st, m = 0;
          if (bits && (u16)my < BOOT_H) m = (u8)(((inl ? row[0] : 0) << sh) | (inh ? row[1] >> (8 - sh) : 0)) & bits;   /* the mark's dots there */
          *o++ = BOOT_NIB[m];
        }
      }
    }
  }
  vdp_dma_vram(BOOT_SHINE[0].tile * 32, big_ram, 40 * 16);
}
void boot_run(void) {
  u16 t = 0, i; u8 rev = 0, full = 0, cap = 0;
  wait_vblank(); vdp_display(0);
  screen_kind = SK_BOOT; b_ha = b_vs = 0; b_sh = 0;
  vdp_reg(18, 0); vdp_reg(17, 0);
  vdp_fill(VR_PLANEA, 0x1000, 0); vdp_fill(VR_PLANEB, 0x1000, 0);
  vdp_dma_now(BOOT_TILE0 * 32, BOOT_TILES, BOOT_NTILES * 16);
  for (i = 0; i < 64; i++) pal_buf[i] = 0;
  pal_dirty = 1;
  spr_begin(); spr_end();
  wait_vblank(); vdp_display(1);
  snd_play(MU_LOGO);
  for (;;) {
    pad_read();
    if (t >= 6 && (pad_p & (B_A | B_B | B_C | B_ST))) break;
    if (t >= BOOT_END) break;
    /* ---- the palettes: the warm-up band dimming, the white flash, the fade */
    for (i = 0; i < 64; i++) pal_buf[i] = BOOT_PAL[i];
    if (t < 12) pal_buf[11] = dim(BOOT_PAL[11], (12 - t) / 3);
    if (t >= 96 && t < 99) for (i = 1; i < 16; i++) pal_buf[i] = BOOT_PAL[16 + i];
    if (t >= 150) { u16 st = t - 150 >= 12 ? 4 : 1 + ((t - 150) >> 2); for (i = 0; i < 64; i++) pal_buf[i] = dim(pal_buf[i], 4 - st); }
    pal_dirty = 1;
    /* ---- the planes: the pill grows (plane B opened column by column, plane A its cap slid left), then the whole mark */
    if (t >= 44 && t < 96) {
      s16 want = t < 62 ? BOOT_WANT[t - 44] : BOOT_PW;
      if (!cap) { u8 r; for (r = 0; r < BOOT_MRH; r++) map_queue(VR_PLANEA + ((u16)(BOOT_MR0 + r) * PLANE_W + BOOT_MC0) * 2, BOOT_CAPM + (u16)r * BOOT_MCW, BOOT_MCW); cap = 1; }
      b_ha = want - BOOT_PW;
      { s16 edge = BOOT_PX + want - BOOT_CAP; while (rev < BOOT_MCW && ((BOOT_MC0 + rev) << 3) < edge) pill_col(rev++, BOOT_PILL);   /* every column that starts left of the cap (the rest of it lies under the cap) */
        if (t >= 62) while (rev < BOOT_MCW) pill_col(rev++, BOOT_PILL); }
    }
    if (t >= 96 && !full) {
      u8 r; static const u16 Z[BOOT_MCW];
      for (r = 0; r < BOOT_MRH; r++) { map_queue(VR_PLANEB + ((u16)(BOOT_MR0 + r) * PLANE_W + BOOT_MC0) * 2, BOOT_FULL + (u16)r * BOOT_MCW, BOOT_MCW);
        map_queue(VR_PLANEA + ((u16)(BOOT_MR0 + r) * PLANE_W + BOOT_MC0) * 2, Z, BOOT_MCW); }
      full = 1; b_ha = 0;
    }
    b_vs = t >= 40 && t < 44 ? (s16)(t == 40 ? 2 : t == 41 ? -1 : t == 42 ? 1 : 0) : 0;
    spr_dy = b_vs;
    /* ---- the sprites */
    spr_begin();
    if (t < 4) {   /* the tube warming up: a line of light opens out of the middle */
      s16 lw = (s16)((320 * (t + 1)) >> 2), x = 160 - lw / 2;
      for (; x < 160 + lw / 2; x += 32) put(&BOOT_LINE, x, 112, 0);
    } else if (t < 12) {   /* … and opens into a band that fades */
      s16 lh = 8 + (t - 4) * 6, y;
      for (y = 112 - lh / 2; y < 112 + lh / 2; y += 8) { s16 x; for (x = 0; x < 320; x += 32) put(&BOOT_BAND, x, y, 0); }
    }
    for (i = 0; i < BOOT_NSTARS; i++) { u16 s0 = BOOT_STARS[i * 3 + 2]; if (t >= s0 && t < s0 + 26) star(BOOT_X0 + BOOT_STARS[i * 3], BOOT_Y0 + BOOT_STARS[i * 3 + 1], t - s0, 1); }
    if (t < 96) {
      /* the letters: one every 4 frames from 64, jumping in, white for their first 2 frames */
      for (i = 0; i < 6; i++) { u16 t0 = 64 + i * 4, u; if (t < t0) continue; u = t - t0; put(&BOOT_LET[i], 0, -(u < 6 ? BOOT_LIFT[u] : 0), u < 2 ? 2 : 0); }
      /* the dot: falls in from 84, bounces, a twinkle where it lands */
      if (t >= 84) { u16 u = t - 84; put(&BOOT_DOT, 0, u < 13 ? BOOT_DOTDY[u] : 0, u >= 8 && u < 10 ? 2 : 0);
        if (u >= 8 && u < 20) star(BOOT_DOT.x + 3, BOOT_DOT.y - 3, u - 8, 0); }
      /* the dust of the landing */
      if (t >= 40 && t < 52) { u16 u = t - 40; const s8 *d = BOOT_DUSTXY + u * 12; for (i = 0; i < 6; i++) put(&BOOT_DUST[u < 6 ? 0 : 1], BOOT_CUBE_CX + d[i * 2], BOOT_CUBE_FOOT + d[i * 2 + 1], 0); }
      /* the cube: falls from 12 with its trail (dark), lands squashed at 40 */
      if (t >= 12) {
        static const u8 SQI[8] = { 1, 2, 3, 4, 5, 6, 0, 0 };
        s16 fall = t < 40 ? BOOT_FALL[t - 12] : 0; u8 j;
        /* the trail: where it was 1.5 and 3 frames before, in shadow, each on every other frame (the flicker reads as see-through) */
        if (t < 40) { j = 1 + (t & 1); { s16 h = (s16)(t * 2) - j * 3, f2 = BOOT_FALLT[h < 0 ? 0 : h]; if (f2 - fall < -3) put(&BOOT_CUBE[0], 0, f2, 3); } }
        put(&BOOT_CUBE[t >= 40 && t < 48 ? SQI[t - 40] : 0], 0, fall, 0);
      }
    }
    /* the band of light: the VDP's highlight under a slanted stripe cut to the mark (99–121) */
    b_sh = t >= 99 && t < 122;
    if (b_sh) {
      s16 bx = -30 + (s16)(((u16)(t - 99) * (BOOT_W + 70)) / 22), sx = BOOT_X0 + bx - 22, sy = BOOT_Y0 - 4; u8 p;
      shine_cells(sx, sy);
      for (p = 0; p < 4; p++) put(&BOOT_SHINE[p], sx, sy, 3);
    }
    spr_end();
    wait_vblank();
    t++;
  }
  snd_stop();
  wait_vblank(); vdp_display(0);
  b_sh = 0; b_ha = b_vs = 0; spr_dy = 0;
  spr_begin(); spr_end();
  wait_vblank();
  screen_kind = SK_NONE;
}
