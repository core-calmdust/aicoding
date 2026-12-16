/* GHOST TRAIN (PC Engine): the bosses' pictures — game.js drawBoss, drawMidnight (his juggling, the wind-up), bossBar,
   drawShot 'ball' (and where it comes down), 'cell'. Overlay bank 19 (main.c calls it through far()).
   He is drawn from 32×32 blocks (tools/boss.py) in slots of VRAM of his own, taken from the sprites' cache for the fight
   (spr_reserve) with sprite palettes 8-12 (lent: the station's sign and ticket and the BIG JUMP sign's; given back when
   he is gone). A pose sends only its slots that changed, at the start of the next frame (boss_upload: in the blank and
   ahead of the beam, top rows first), so a pose never shows half made. */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "boss.h"
#include "../build/boss.h"
#include "../build/dataaddr.h"
#pragma clang section text=".rom_bank19" rodata=".rom_bank19.rodata"
#define TABSEC __attribute__((section(".rom_bank19.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern u16 sc_c0; extern u8 sc_nt, nslot; u16 spr_reserve(u8 n);
extern u16 sr_c, sr_a; extern s16 sr_x, sr_y; void spr_rawa(void);   /* spra.s */
extern const u8 *sp_p; extern s16 sp_x, sp_y, sp_xf; extern u16 sp_a, sp_k; extern u8 sp_n; void conf_puta(void), boss_putr(void);   /* spra.s */
extern u16 sat_base; extern u8 sat_max;
#define SATB_A (52 * 64)   /* (moon.c) */
#define SATB_B (56 * 64)
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
extern u8 scratch[];
#define cellbuf ((u16 *)scratch)
u8 boss_bank;
#define MAXUP 8               /* cells a frame may send (about 0.8k cycles each: a new pose over 2-3 frames, top rows first) */
#define BPAL 8                /* his first sprite palette */
static s16 cx, cy;            /* the camera, whole px */
#define SX(x) (PX((x) + FX_HALF) - cx)
#define SY(y) (PX((y) + FX_HALF) - cy + PY)

/* his bin (tools/boss.py) through MPR3 (the track's second bank put back after) */
static const u8 *rom(u16 o) { map3(boss_bank + (u8)(o >> 13)); return (const u8 *)(0x6000 + (o & 0x1FFF)); }
static void unrom(void) { map3(bg_trk_bank + 1); }
static void vce_words(const u8 *p, u16 at, u8 n) {
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (; n; n--) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}
static void vce_word(u16 at, u16 v) {
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8); VCE_DLO = (u8)v; VCE_DHI = (u8)(v >> 8);
  __asm__ volatile("cli");
}
static const BossArt *art(void) { return &BART[(BS.k ? BS.k : (u8)LV(LH_BOSS)) - 1]; }   /* (before he comes: boss_prep) */

/* his VRAM and palettes, lent for the fight */
static void lend(void) {
  const BossArt *a = art();
  u16 need = (u16)a->nslot * 4 + 8, end = sc_c0 + sc_nt, first = (end - need) & ~3u;
  BS.vn = (u8)(end - first); BS.vc0 = spr_reserve(BS.vn);
  for (u8 s = 0; s < 16; s++) BS.cur[s] = 255;
  BS.bar_cur = 255; BS.fl_on = 0;
  vce_words(rom(a->pal), 256 + BPAL * 16, (u8)(a->npal * 16)); unrom();
  sat_max -= BSAT; BS.sat0 = sat_max; BS.kp[0] = BS.kp[1] = 0xFE; BS.nup = 1;   /* (his entries: neither table has them yet; his blocks to send) */
  BS.von = 1;
}
static void sat_clear(u16 tb) { vaddr(tb + (u16)BS.sat0 * 4); for (u8 i = 0; i < BSAT * 4; i++) vw(0); }
/* … and given back (the sprites' own palettes from their ROM, the cells to the cache) */
static void release(void) {
  map3(D_SPAL_BANK + (u8)((D_SPAL_OFS + BPAL * 32) >> 13));
  vce_words((const u8 *)(0x6000 + ((D_SPAL_OFS + BPAL * 32) & 0x1FFF)), 256 + BPAL * 16, 5 * 16); unrom();
  sc_nt += BS.vn; nslot += BS.vn; spr_flush();
  sat_clear(SATB_A); sat_clear(SATB_B); sat_max += BSAT;
  BS.von = 0; BS.nup = 0;
}

/* ---------------- the frame's start: the slots and the bar's cells that changed ---------------- */
void boss_upload(void) {
  BS.nup = 0;
  if (!BS.von) return;
  const BossArt *a = art();
  /* the bar: the cells between the old and the new lit width (full where lit, empty past it: bossBar) */
  if (BS.bar_w != BS.bar_cur) {
    u8 lo = BS.bar_cur == 255 ? 0 : BS.bar_w < BS.bar_cur ? BS.bar_w : BS.bar_cur, hi = BS.bar_cur == 255 ? 127 : BS.bar_w > BS.bar_cur ? BS.bar_w : BS.bar_cur;
    for (u8 k = (u8)((lo + 1) >> 4); k <= (u8)((hi + 1) >> 4) && k < 8; k++) {
      /* (the lit columns: x < 1 + w, x from 16k) */
      s16 n = (s16)BS.bar_w + 1 - (s16)(k * 16);
      vaddr((BS.vc0 + (u16)a->nslot * 4 + k) << 6); blk_len = 128;
      if (n <= 0 || n >= 16) blk_src = rom(a->bar + (n <= 0 ? 1024 : 0) + (u16)k * 128);   /* (all empty, all lit: as it is) */
      else {   /* (lit up to its column n: the planes' words, bit 15 the left column; low byte the right 8) */
        u16 m = (u16)(0xFFFF0000UL >> n); u8 ml = (u8)m, mh = (u8)(m >> 8);
        const u8 *fu = rom(a->bar + (u16)k * 128), *em = fu + 1024; u8 *d = scratch;
        for (u8 i = 0; i < 128; i += 2) { d[i] = (fu[i] & ml) | (em[i] & ~ml); d[i + 1] = (fu[i + 1] & mh) | (em[i + 1] & ~mh); }
        blk_src = scratch;
      }
      vdc_copy(); unrom();
    }
    BS.bar_cur = BS.bar_w;
  }
  /* the pose's blocks (in slot order: top rows first) */
  /* (only the cells that differ from the slot's block in VRAM: the same cell has the same id, tools/boss.py) */
  const BPose *ps = &BPOSES[BS.pose]; const BPart *pt = &BPARTS[ps->first]; u8 n = 0, max = BS.k ? MAXUP : MAXUP / 2;
  for (u8 i = 0; i < ps->n; i++, pt++) {
    u8 s = pt->slot, b = (u8)pt->blk, o = BS.cur[s]; if (b == o) continue;
    if (n >= max) { BS.nup = 1; break; }   /* (more than a frame's worth: the rest at the next) */
    u8 m = 15;
    if (o != 255) {   /* (the ids may sit in another 8 KB than the cells: read first) */
      u16 bi = a->cid + ((u16)b << 3), bo = a->cid + ((u16)o << 3); m = 0;
      if ((bi >> 13) == (bo >> 13)) {   /* (the usual: both in one 8 KB) */
        const u16 *pi = (const u16 *)rom(bi), *po = (const u16 *)((const u8 *)pi + (bo - bi));
        for (u8 q = 0; q < 4; q++) { m >>= 1; if (pi[q] != po[q]) m |= 8; }
      } else for (u8 q = 0; q < 8; q += 2) { m >>= 1; if (*(const u16 *)rom(bi + q) != *(const u16 *)rom(bo + q)) m |= 8; }
    }
    u16 c = (BS.vc0 + (u16)s * 4) << 6; const u8 *src = rom(a->blk + ((u16)b << 9));   /* (a block never crosses 8 KB) */
    for (u8 q = 0; q < 4; q++, c += 64, src += 128, m >>= 1)
      if (m & 1) { vaddr(c); blk_src = src; blk_len = 128; vdc_copy(); n++; }
    BS.cur[s] = b;
  }
  unrom();
}

/* ---------------- his shots (one pass; returns 1 while a ball is out) ---------------- */
static u8 draw_bshots(void) {
  u8 any = 0, mk = 0;
  if (!(sh_kinds & (SHK(SK_BALL) | SHK(SK_CELL)))) return 0;
  for (Shot *b = sh; b < sh + MAXSH; b++) {
    u8 k = b->k;
    if (k == SK_CELL) { spr_put(SP_CELL0 + ((frame >> 3) & 1), SX(b->x) - 8, SY(b->y) - 24, SA_FRONT); continue; }
    if (k != SK_BALL) continue;
    any = 1; if (b->a != 0x7FFF) mk = 1;
    if (b->t >= 0) spr_put(SP_BALLP + (b->c & 3), SX(b->x) - 5, SY(b->y) - 5, SA_FRONT);
  }
  /* (where they come down: behind the balls) */
  if (mk) for (Shot *b = sh; b < sh + MAXSH; b++)
    if (b->k == SK_BALL && b->a != 0x7FFF) spr_put(SP_BMARK00 + ((frame >> 1) & 2) + ((frame >> 3) & 1), b->a - cx - 10, b->b - cy + PY - 15, SA_FRONT);
  return any;
}

/* ---------------- the confetti when he falls (game.js bossDie, its 'conf' bits: tools/boss.py BCONF) ---------------- */
static void cell_up(u16 c) { vaddr(c << 6); blk_src = (const u8 *)cellbuf; blk_len = 128; vdc_copy(); }
static void confetti(void) {
  u16 t = BS.t2; if (t > 100) return;
  s16 x0 = BS.cf_x - cx, y0 = BS.cf_y - cy + PY; u8 w = (t >> 2) & 1;   /* (2 × 1, then 1 × 2, by turns) */
  /* (each colour's cell, after cellbuf in scratch: spra.s conf_puta reads them) */
  u16 *cc = (u16 *)(scratch + 128);
  for (u8 k = 0; k < BCONF_NC; k++) {
    u8 c = BCONF_C[k]; u16 cl = spr_dyn(0x8120 | ((u16)w << 4) | c);
    if (cl != 0xFFFF && spr_fresh) {
      for (u8 j = 0; j < 64; j++) cellbuf[j] = 0;
      for (u8 p = 0; p < 4; p++) if ((c >> p) & 1) { cellbuf[p * 16] = w ? 0xC000 : 0x8000; if (!w) cellbuf[p * 16 + 1] = 0x8000; }
      cell_up(cl);
    }
    cc[k] = cl;
  }
  /* (their places this frame: tools/boss.py conf.bin, a row a frame) */
  u16 o = D_CONF_OFS + (t << 8); map3(D_CONF_BANK + (u8)(o >> 13));
  sp_p = (const u8 *)(0x6000 + (o & 0x1FFF)); sp_x = x0 + 32; sp_y = y0 + 64; sp_xf = PY + 64; sp_k = PY + PH + 64; sp_a = SA_FRONT | SPAL_TEXT;
  conf_puta();
  unrom();
}

/* ---------------- MR. MIDNIGHT ---------------- */
static u8 pose_ring(void) {
  u8 a = (frame >> 3) & 7;
  if (BS.st != BS_OPEN) return BP_RING_C0 + a;
  return BS.t < 5 ? BP_RING_R3 : BS.t < 9 ? BP_RING_R7 : BP_RING_O0 + a;
}
/* his juggling while the hat is down, faster and higher in the wind-up, with a "!" over his hand */
static void juggle(s16 x, s16 y, u8 any) {
  u8 wind = BS.wind > 0;
  if (!any) {
    u8 a0 = wind ? (u8)(mulu16(frame, 3477) >> 8) : (u8)(mulu16(frame, 1490) >> 8);   /* f / 3, f / 7 (radians) */
    for (u8 k = 0; k < 3; k++) {
      u8 a = a0 + (u8)(k * 85);
      s16 bx = x - 32 + (s16)((cos8(a) * (wind ? 9 : 7)) >> 8), by = y + (wind ? 20 : 28) + (s16)((sin8(a) * (wind ? 16 : 12)) >> 8);
      spr_put(SP_JBALLP + k, bx - 4, by - 4, SA_FRONT);
      if (wind) spr_put((frame >> 1) & 1 ? SP_JGLOWL : SP_JGLOWM, bx - 6, by - 6, SA_FRONT);
    }
  }
  if (wind) spr_put(SP_JWIND0 + ((frame >> 2) & 1), x - 32 - 8, y - 6 - ((frame >> 2) & 1) - 8, SA_FRONT);
}

/* ---------------- the approach: his VRAM lent and his blocks sent ahead, a few a frame, the pose kept up with ---------------- */
void boss_prep(void) {
  if (!BS.von) lend();
  u8 p = pose_ring(); if (p != BS.pose) { BS.pose = p; BS.nup = 1; }
}

/* ---------------- the frame's sprites (after the rest: he is behind them) ---------------- */
void boss_draw(void) {
  cx = PX(cam_x + FX_HALF); cy = PX(cam_y + FX_HALF);
  if (BS.dead && S.mode != M_CLEAR) confetti();
  if (S.mode == M_CLEAR || (BS.dead && BS.t2 > 90)) { if (BS.von) release(); return; }
  if (!BS.von) lend();
  if (BS.wait) { u8 t = sat_base == SATB_B; if (BS.kp[t] != 0xFD) { BS.kp[t] = 0xFD; sat_clear(sat_base); } return; }   /* (gone till the cart is back: his entries empty) */
  const BossArt *a = art();
  u8 any = draw_bshots();
  s16 x = PX(BS.sx + FX_HALF), y = PX(BS.sy + FX_HALF) + PY;
  u8 open = BS.st == BS_OPEN;
  if (!open && !BS.dead) juggle(x, y, any);
  /* the bar (bossBar: the name and the strength left, at (8, 4) of the play area) */
  if (!BS.dead) {
    if (BS.hit) BS.bar_w = (u8)((mulu16(102, (u16)(BS.hp > 0 ? BS.hp : 0)) + (BS.max >> 1)) / (u16)BS.max);   /* (it only goes down while hit) */
    if (BS.bar_w != BS.bar_cur) BS.nup = 1;
  }
  /* the face flashes white while the light hits it */
  { u8 fl = BS.hit && (frame & 2);
    if (fl != BS.fl_on) {
      BS.fl_on = fl;
      const u8 *e = BFLASH[BS.k - 1]; const u16 *pw = (const u16 *)rom(a->pal);
      for (u8 i = 0; i < a->nflash; i++) { u8 p = e[i * 2], n = e[i * 2 + 1]; vce_word(256 + (BPAL + p) * 16 + n, fl ? BOSS_FLASH_W : pw[p * 16 + n]); }
      unrom();
    } }
  /* the pose: its blocks into their slots (sent at the next frame's start), its sprites */
  u8 pose = pose_ring();
  if (pose != BS.pose) { BS.pose = pose; BS.nup = 1; }   /* (boss_upload sends what changed) */
  /* (after the fall he fades: shown in fewer frames, game.js's alpha 1 − t2 / 90) */
  u8 hide = BS.dead && (u8)((u8)(frame * 37) % 90) < BS.t2;
  /* his entries, in this table when they changed (spra.s boss_putr) */
  u8 t = sat_base == SATB_B, kp = hide ? 0xFF : pose | (BS.dead ? 0 : 0x80);
  if (BS.kx[t] == (u16)x && BS.ky[t] == (u8)y && BS.kp[t] == kp) return;
  BS.kx[t] = (u16)x; BS.ky[t] = (u8)y; BS.kp[t] = kp;
  vaddr(sat_base + (u16)BS.sat0 * 4);
  if (!BS.dead) { u16 c = (BS.vc0 + (u16)a->nslot * 4) << 1; for (u8 k = 0; k < 4; k++) { vw(PY + 4 + 64); vw(8 + k * 32 + 32); vw(c + k * 4); vw(SA_FRONT | 0x0100 | SPAL_TEXT); } }
  else for (u8 k = 0; k < 16; k++) vw(0);
  u8 n = 0;
  if (!hide) {
    const BPose *ps = &BPOSES[pose]; n = ps->n;
    sp_p = (const u8 *)&BPARTS[ps->first]; sp_n = n; sp_xf = (s16)(u16)&BSLOTS[a->slot0]; sp_x = x + 32; sp_y = y + 64; sp_k = BS.vc0; sp_a = SA_FRONT | 0x1100 | BPAL;
    boss_putr();   /* (spra.s) */
  }
  for (; n < 16; n++) { vw(0); vw(0); vw(0); vw(0); }
}
#pragma clang attribute pop
