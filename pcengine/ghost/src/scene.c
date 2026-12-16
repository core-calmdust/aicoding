/* GHOST TRAIN (PC Engine): the story scenes over the still world: CONTINUE? and GAME OVER (game.js drawContinue,
   drawOver), played from the movies tools/scenes.js makes of the browser's own drawing (page 3 of the card,
   build/scenes.bin). claude/pce-ghost-spec.md §6.6.
   The world stays as the last frame of the miss left it, its camera on whole tiles (play.c pans it there in the miss's
   last frames). A movie frame brings tiles and cells into VRAM ahead of need, sets the BAT cells that change (a scene
   tile in BG palette 12 or 13, or the world's own cell again in one of three palette sets: A 0 .. P−1 dimmed (and
   GAME OVER's dark), B P .. 2P−1 dimmed, C 2P .. 3P−1 lit by the beam), and lists its sprites. The tickets, the arrow,
   the CREDIT number and the SCORE line are put up here (they are the player's).
   VRAM for the scene: the sprite cache's cells (spr.c: flushed after) and the world's tile slots off the screen
   (bg_init makes them again after). RAM: the background's column buffers (bg.c o0, om, o1, mcol) and the sprite
   cache's tables (spr.c), all made again after.
   Overlay bank 31 (far()). */
#pragma clang section text=".rom_bank31" rodata=".rom_bank31.rodata"
#define TABSEC __attribute__((section(".rom_bank31.rodata")))
#include "scene.h"
u8 sc_arg, sc_res;
void scene_enter(void), scene_pals(void);

/* the BAT word of world cell (screen row sr ≥ 2, column c) in palette set m */
static u16 world_word(u8 sr, u8 c, u8 m) {
  u8 wr = Z.r0 + sr - 2;
  if (wr < bg_rtop) return 0x00FF;
  u8 *nb = nrow(sr - 2); u8 p = nb[c >> 1]; p = c & 1 ? p & 15 : p >> 4;
  if (p < Z.P) p += m == 1 ? Z.P : m == 2 ? Z.P + Z.P : 0;
  s16 wc = (s16)Z.c0 + c; u8 s = (u8)(wc - colL) + slL; if (s >= NCOL) s -= NCOL;
  return ((u16)p << 12) | (colbase[s] + wr - bg_rtop);
}
/* a run of the frame's cells: n values from (row, column) */
static void bat_run(const u8 *q, u8 sr, u8 c, u8 n) {
  for (; n; n--, c++, q += 2) {
    u16 v = q[0] | ((u16)q[1] << 8), w;
    if (v & 0x8000) w = ((u16)(12 + ((v >> 14) & 1)) << 12) | tb(v & 0x3FFF);
    else if (sr < 2) w = vread(hud_save(sr, c));
    else w = world_word(sr, c, (u8)v);
    vaddr(bat_at(sr, c)); vw(w);
  }
}

static void look_put(u8 i, u8 slot, s16 x, s16 y) {   /* (page 3) */
  const u8 *L = at2(Z.lb, LOOK(i)); u8 n = L[0];
  for (u8 k = 0; k < n; k++) { const u8 *p = L + 5 + k * 6; spr_raw(SCELL[slot + k], x + (s8)p[0], y + (s8)p[1], p[2], SA_FRONT); }
}
static s16 look_x(u8 i) { const u8 *L = at2(Z.lb, LOOK(i)); return (s16)(L[1] | (L[2] << 8)); }
static s16 look_y(u8 i) { const u8 *L = at2(Z.lb, LOOK(i)); return (s16)(L[3] | (L[4] << 8)); }
static void tickets_up(void) { look_up(Z.cs ? 1 : 0, XS); look_up(Z.cs ? 2 : 3, XS + 8); Z.cs_on = Z.cs; }

/* ---- a frame ---- */
static void wait_vbl(void) { u8 f = vbl_count; while (f == vbl_count) ; }
static void frame_play(void) {
  page3();
  const u8 *ft = at2(Z.fb, Z.fo + Z.f * 3); u8 rb = ft[0]; u16 ro = ft[1] | (ft[2] << 8);
  const u8 *h = at2(rb, ro);
  u8 nub = h[0], nus = h[1], nr = h[2], nsp = h[3];
  if (!(h[9] & 0x80)) {
    u8 lvA = h[4], lvD = h[5], lit = h[6];
    if (lvA != Z.lvA || lvD != Z.lvD || lit != Z.lit) { Z.lvA = lvA; Z.lvD = lvD; Z.lit = lit; Z.pal_on = 1; }
    Z.rise = h[7]; Z.lift = h[8]; Z.fl = h[9];
  }
  u16 o = ro + 12;
  /* the uploads (each a tile or a cell from its bank, at 0x6000) */
  for (u8 i = 0; i < nub; i++) { h = at2(rb, o); u16 sl = h[0] | (h[1] << 8); u8 b = h[2]; u16 so = h[3] | (h[4] << 8); up(tb(sl) << 4, at3(b, so), 32); o += 5; }
  for (u8 i = 0; i < nus; i++) { h = at2(rb, o); u8 sl = h[0]; u8 b = h[1]; u16 so = h[2] | (h[3] << 8); up(SCELL[sl] << 6, at3(b, so), 128); o += 4; }
  /* the BAT */
  for (u8 i = 0; i < nr; i++) { h = at2(rb, o); u16 cell = h[0] | (h[1] << 8); u8 n = h[2]; bat_run(h + 3, (u8)(cell >> 6), (u8)cell & 63, n); o += 3 + (u16)n * 2; }
  /* the sprites: the ROM's own first (in front), then the movie's */
  if (Z.f >= Z.pre) {
    if (Z.id == 0) {
      s16 ry = (s16)Z.rise;
      for (u8 k = 0; k < 2; k++) { u8 on = Z.cs == k, li = k ? (on ? 2 : 3) : (on ? 0 : 1);
        s16 x = look_x(li), y = look_y(li) + ry - (on ? Z.lift : 0);
        if (on && (Z.fl & 1)) look_put(4, XS + 16, x + look_x(4), y + look_y(4));
        look_put(li, XS + k * 8, x, y); }
      u8 li = Z.cr == 2 ? 6 : 5; look_put(li, XS + 17, look_x(li), look_y(li) + ry);
    } else if (Z.t > 70 && S.score) {
      /* 'SCORE ' + the score in six digits or more, centred on x 200 (8 px a letter) */
      u8 nd = DG_N, n = 6 + nd; s16 x = 200 - (((s16)n * 8 - 1) >> 1);
      for (u8 i = 0; i < 5; i++) look_put(i, XS + i, x + i * 8, 214);
      for (u8 i = 0; i < nd; i++) { u8 d = DG[nd - 1 - i]; look_put(5 + d, XS + 5 + d, x + (u8)(6 + i) * 8, 214); }
    }
    for (u8 i = 0; i < nsp; i++) { h = at2(rb, o); s16 x = (s16)(h[0] | (h[1] << 8)), y = (s16)(h[2] | (h[3] << 8)); spr_raw(SCELL[h[4]], x, y, h[5], SA_FRONT); o += 6; }
  }
  page_stage();
}

/* the scene (sc_arg): 0 CONTINUE? (sc_res: 0 YES, 1 NO), 1 GAME OVER */
void scene_run(void) {
  far(32, scene_enter);
  for (;;) {
    wait_vbl();
    if (Z.pal_on) { far(32, scene_pals); Z.pal_on = 0; }
    pad_poll();
    if (Z.f >= Z.pre) Z.t = Z.f - Z.pre;
    frame_play();
    spr_end();
    bands_now();
    if (Z.f >= Z.pre) {
      u16 t = Z.t;
      if (Z.id == 0) {
        if (pad_new & (P_L | P_R)) { Z.cs ^= 1; sfx(SFX_MOVE); }
        if (t % 60 == 1) sfx(SFX_TICK);
        if (pad_new & (P_I | P_RUN)) { sc_res = Z.cs; if (!Z.cs) sfx(SFX_COIN); break; }
        if ((pad_new & P_II) || t >= 600) { sc_res = 1; break; }
        if (Z.cs != Z.cs_on) { page3(); tickets_up(); page_stage(); }
      } else {
        if (t >= 300 || (t > 60 && (pad_new & (P_I | P_RUN)))) break;
      }
    }
    if (++Z.f >= Z.nfr) { sc_res = 1; break; }
  }
  dim_lv = dk_lv = 0;
}
