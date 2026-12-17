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
void scene_enter(void), scene_pals(void), scene_luts(void);
void sc_lzv(const u8 *src, u8 *dst);   /* scenea.s */
extern const u8 *blk_src; extern u16 blk_len;
/* packed data (tools/lzw.js) at blk_src (mapped at 0x6000) into VRAM at blk_len: the moons (moon.c), the map's tiles (map2.c) */
void lz_far(void) { sc_lzv(blk_src, (u8 *)blk_len); }

/* a run of the frame's cells: n values from (row, column) */
static void hud_run(const u8 *q, u8 sr, u8 c, u8 n) {   /* (the HUD's rows: its words as the scene found them) */
  for (; n; n--, c++, q += 2) { u16 v = q[0] | ((u16)q[1] << 8), w;
    w = v & 0x8000 ? ((u16)(12 + ((v >> 14) & 1)) << 12) | tb(v & 0x3FFF) : vread(hud_save(sr, c));
    vaddr(bat_at(sr, c)); vw(w); }
}

/* the screen's columns' world tiles at the world's top row (scenea.s: om + 128, + 168) */
void cb_make(void) {
  for (u8 c = 0; c < 40; c++) { u8 s = (u8)((s16)Z.c0 + c - colL) + slL; if (s >= NCOL) s -= NCOL; u16 b = colbase[s]; CBL[c] = (u8)b; CBH[c] = (u8)(b >> 8); }
  for (u8 r = 0; r < 27; r++) { u16 p = (u16)nrow(r); om[r] = (u8)p; om[32 + r] = (u8)(p >> 8); }   /* (ROWPL, ROWPH) */
  u8 ph = Z.P << 4; om[96] = ph;   /* (a delta run's: old set × 3 + new set → the old set's first palette, the new set's; P) */
  for (u8 k = 0, mo = 0; mo < 3; mo++) for (u8 mn = 0; mn < 3; mn++, k++) { om[64 + k] = mo * ph; om[80 + k] = mn * ph; }
}

static void look_put(u8 i, u8 slot, s16 x, s16 y) {   /* (page 3) */
  const u8 *L = at2(Z.lb, LOOK(i)); u8 n = L[0];
  for (u8 k = 0; k < n; k++) { const u8 *p = L + 5 + k * 6; u8 big = p[2] & 0x10; if (big) slot = XS + ((u8)(slot - XS + 3) & ~3);
    spr_raw(SCELL[slot], x + (s8)p[0], y + (s8)p[1], p[2] & 15, big ? SA_FRONT | 0x1100 : SA_FRONT); slot += big ? 4 : 1; }
}
static s16 look_x(u8 i) { const u8 *L = at2(Z.lb, LOOK(i)); return (s16)(L[1] | (L[2] << 8)); }
static s16 look_y(u8 i) { const u8 *L = at2(Z.lb, LOOK(i)); return (s16)(L[3] | (L[4] << 8)); }

/* the HUD's letters under the scene's cells in its rows (columns ZHC .. + 4 ZHN) as 32 × 16 sprites (two cells), shown
   behind the background: where a scene tile there is see-through, the letters show as in the browser */
static u16 hud_tile(u8 sr, u8 c) {   /* (0: none, or a blank one) */
  if (c >= 40) return 0;
  u16 t = (vread(hud_save(sr, c)) & 0x7FF) << 4;
  vreg(1, t); vsel(2); for (u8 i = 0; i < 16; i++) { u8 lo = VDC_LO, hi = VDC_HI; if (lo | hi) return t; }
  return 0;
}
void hud_groups(void) {   /* the groups: from each column the scene takes over a letter, 4 columns on */
  u8 n = 0, hn = ZHN;
  for (u8 c = 0; c < 40 && n < hn; c++) {
    if (!(DG[16 + (c >> 3)] & (1 << (c & 7))) || !(hud_tile(0, c) | hud_tile(1, c))) continue;
    ZHG[n++] = c; c += 3;
  }
  ZHN = n;
}
void hud_letters(void) {
  for (u8 g = 0; g < ZHN; g++) for (u8 h = 0; h < 2; h++) {
    u8 c = ZHG[g] + h * 2; u16 ta[2][2];
    for (u8 sr = 0; sr < 2; sr++) { ta[sr][0] = hud_tile(sr, c); ta[sr][1] = hud_tile(sr, c + 1); }
    u16 dst = (SCELL[XG + g * 2] + h) << 6;
    for (u8 p = 0; p < 4; p++) for (u8 y = 0; y < 16; y++) {
      u8 sr = y >> 3; u16 o = (p >> 1) * 8 + (y & 7); u8 v[2];
      for (u8 k = 0; k < 2; k++) { u16 t = ta[sr][k]; if (!t) { v[k] = 0; continue; } vreg(1, t + o); vsel(2); u8 lo = VDC_LO, hi = VDC_HI; v[k] = p & 1 ? hi : lo; }
      vaddr(dst + p * 16 + y); vw(((u16)v[0] << 8) | v[1]);
    }
  }
}

/* the boss's VRAM, which the scene took: all of it to send again (bossv.c boss_upload: his blocks, his bar's cells,
   his extra blocks, THUNDERHEAD's heart). (THUNDERHEAD keeps his pose in cur[15]) */
void boss_relend(void) {
  for (u8 s = 0; s < (BS.k == BK_STORM ? 15 : 16); s++) BS.cur[s] = 255;
  BS.bar_cur = 255; BS.xup = 0; BS.nup = 1; BS.kp[0] = BS.kp[1] = 0xFE;
  if (BS.k == BK_STORM) BS.th_hc = 255;   /* (th_hc is another field of his otherwise) */
}

/* ---- a frame ---- */
static void wait_vbl(void) { u8 f = vbl_count; while (f == vbl_count) ; }
static void frame_play(void) {   /* its header and its sprites; its work: frame_work */
  page3();
  const u8 *ft = at2(Z.fb, Z.fo + Z.f * 3); u8 rb = ft[0]; u16 ro = ft[1] | (ft[2] << 8);
  const u8 *h = at2(rb, ro);
  u8 nsp = h[3]; Z.ng = h[0]; Z.rb = rb;
  if (!(h[9] & 0x80)) {
    u8 lvA = h[4], lvD = h[5], lit = h[6];
    if (lvA != Z.lvA || lvD != Z.lvD || lit != Z.lit) { Z.lvA = lvA; Z.lvD = lvD; Z.lit = lit; Z.pal_on = 1; }
    Z.rise = h[7]; Z.lift = h[8]; Z.fl = h[9];
  }
  u16 o = ro + 12;
  /* the sprites (shown from the next blank): the ROM's own first (in front), then the movie's, then the HUD's letters */
  if (Z.f >= Z.pre) {
    if (Z.id == 0) {
      s16 ry = (s16)Z.rise;
      for (u8 k = 0; k < 2; k++) { u8 on = Z.cs == k, li = k ? (on ? 2 : 3) : (on ? 0 : 1);
        s16 x = look_x(li), y = look_y(li) + ry - (on ? Z.lift : 0);
        if (on && (Z.fl & 1)) look_put(4, XS + 32, x + look_x(4), y + look_y(4));
        look_put(li, XS + li * 8, x, y); }
      u8 li = Z.cr == 2 ? 6 : 5; look_put(li, XS + 33, look_x(li), look_y(li) + ry);
    } else if (Z.t > 70 && S.score) {
      /* 'SCORE ' + the score in six digits or more, centred on x 200 (8 px a letter) */
      u8 nd = DG_N, n = 6 + nd; s16 x = 200 - (((s16)n * 8 - 1) >> 1);
      for (u8 i = 0; i < 5; i++) look_put(i, XS + i, x + i * 8, 214);
      for (u8 i = 0; i < nd; i++) { u8 d = DG[nd - 1 - i]; look_put(5 + d, XS + 5 + d, x + (u8)(6 + i) * 8, 214); }
    }
    for (u8 i = 0; i < nsp; i++) { h = at2(rb, o); s16 x = (s16)(h[0] | (h[1] << 8)), y = (s16)(h[2] | (h[3] << 8)); u8 sl = h[4]; spr_raw(SCELL[sl], x, y, h[5], sl >= ZNS ? SA_FRONT | 0x0100 : SA_FRONT); o += 6; }
    for (u8 g = 0; g < ZHN; g++) spr_raw(SCELL[XG + g * 2], (s16)ZHG[g] * 8, 0, 12, 0x0100);   /* (the HUD's letters: behind) */
  }
  Z.go = o;
  page_stage();
}
/* the frame's work, in groups: each waits for the raster to pass a screen row (the screen shows the last frame whole
   while this one's cells and tiles go in behind the raster: the next shows it, with its sprites), then its uploads
   (each a tile or a cell from its bank, at 0x6000) and its BAT runs */
static const u8 ROWK[30] = {15,18,22,25,29,33,36,40,43,47,50,54,57,61,65,68,72,75,79,82,86,90,93,97,100,104,107,111,114,118};   /* ((32 + r*8) * 57 + 127) >> 7 */
static void wait_row(u8 r) {   /* (the timer since the blank, 1024 cycles a count: the row's last line + 1 drawn) */
  u8 k = ROWK[r];
  while (spent() < k) ;
}
static void frame_work(void) {
  page3();
  u8 rb = Z.rb; u16 o = Z.go;
  for (u8 g = Z.ng; g; g--) {
    const u8 *h = at2(rb, o); u8 key = h[0], nub = h[1], nus = h[2], nr = h[3]; o += 4;
    if (key != 255) wait_row(key);
    for (u8 i = 0; i < nub; i++) { h = at2(rb, o); u16 sl = h[0] | (h[1] << 8); u8 b = h[2]; u16 so = h[3] | (h[4] << 8); up(tb(sl) << 4, at3(b, so), 32); o += 5; }
    for (u8 i = 0; i < nus; i++) { h = at2(rb, o); u8 sl = h[0]; u8 b = h[1]; u16 so = h[2] | (h[3] << 8); if (b & 0x80) up(SCELL[sl] << 6, at3(b & 0x7F, so), sl >= ZNS ? 256 : 128); else sc_lzv(at3(b, so), (u8 *)(SCELL[sl] << 6)); o += 4; }   /* (packed: tools/lzw.js; bit 7 of its bank: as it is) */
    /* the runs: scenea.s, and here those in the HUD's rows */
    h = at2(rb, o);
    SCW[0] = (u8)(u16)h; SCW[1] = (u8)((u16)h >> 8); SCW[2] = nr; SCW[3] = Z.c0; SCW[4] = Z.r0 - 2; SCW[5] = Z.r0 - 2 - bg_rtop; SCW[6] = Z.P; SCW[7] = Z.P + Z.P;
    for (;;) { scr_runs(); if (!SCW[2]) break;
      const u8 *q = (const u8 *)(SCW[0] | (SCW[1] << 8)); u8 n = q[2]; hud_run(q + 3, q[0] >> 6, q[0] & 63, n);
      q += 3 + n * 2; SCW[0] = (u8)(u16)q; SCW[1] = (u8)((u16)q >> 8); SCW[2]--; }
    o = (SCW[0] | (SCW[1] << 8)) - 0x4000;
  }
  /* this frame's palettes (sent at the next one's start, as its cells show) made now, in the time left */
  if (Z.pal_on == 1 && spent() < 104) { page_stage(); far(32, scene_luts); Z.pal_on = 2; }
  page_stage();
}

/* the last life gone (main.c): CONTINUE? while there are credits (YES: three lives, the score from 0, back at the
   checkpoint: sc_res 0), else or on NO: GAME OVER (sc_res 1, to the title) */
void play_continue(void); void scene_leave(void); void scene_run(void);
void scene_over(void) {
  if (S.cont) {
    music_stop(); sc_arg = (u8)(S.cont << 4); scene_run();
    if (!sc_res) { S.cont--; S.lives = 3; S.score = 0; S.next_life = EXT1; far(3, play_continue); far(32, scene_leave); return; }
  }
#ifdef ENTSCORE
  S.score = ENTSCORE;   /* (a test: the name's entry after GAME OVER) */
#endif
  music(MUS_OVER); sc_arg = 1; scene_run(); music_stop(); sc_res = 1;
}

/* the scene (sc_arg): 0 CONTINUE? (sc_res: 0 YES, 1 NO), 1 GAME OVER */
void scene_run(void) {
  far(32, scene_enter);
  for (;;) {
    u8 late = vbl_count != ZVB;
    if (!late) wait_vbl();   /* (not if a blank went by in the last frame's work: its time from that blank) */
    ZVB = vbl_count; tmr_vbl();
    /* the palettes (the last frame's, as its cells show); a frame begun late leaves them to the next, a frame on */
    if (Z.pal_on && !(late && spent() > 6)) { far(32, scene_pals); Z.pal_on = 0; }
    pad_poll();
    if (Z.f >= Z.pre) Z.t = Z.f - Z.pre;
    frame_play();
    spr_end();
    bands_now(); spl_bx[1] = 0;   /* (sprites on the HUD's second row too, behind: its letters) */
    frame_work();
    if (Z.f >= Z.pre) {
      u16 t = Z.t;
      if (Z.id == 0) {
        if (pad_new & (P_L | P_R)) { Z.cs ^= 1; sfx(SFX_MOVE); }
        if (t % 60 == 1) sfx(SFX_TICK);
        if (pad_new & (P_I | P_RUN)) { sc_res = Z.cs; if (!Z.cs) sfx(SFX_COIN); break; }
        if ((pad_new & P_II) || t >= 600) { sc_res = 1; break; }
      } else {
        if (t >= 300 || (t > 60 && (pad_new & (P_I | P_RUN)))) break;
      }
    }
    if (++Z.f >= Z.nfr) { sc_res = 1; break; }
  }
  dim_lv = dk_lv = 0;
}

/* after the last stage: the ending (story.c, page code bank 68: page 0 first, as the title's leaving sets it); EASY's
   then THE END (end.c) */
void ending_run(void), end_run(void);
void ending(void) {
#ifndef THEENDFAST
  *(volatile u8 *)0xFFF0 = 0; cur_page = 0; far(68, ending_run);
#endif
  if (S.gm == 1) far(30, end_run);
}
