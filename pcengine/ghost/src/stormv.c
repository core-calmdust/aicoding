/* GHOST TRAIN (PC Engine): THUNDERHEAD's pictures but the cloud itself — game.js drawThunder (its rain, the lightning
   flickering in it while it charges, the heart in the rent and its rays, the strikes: the column the bolt will fill, the
   cart's dashed outline, the count, the mark and its ring of dots, the dots down from the cloud, the hint; the bolt with
   its forks, its burst and its sparks) and drawBoss's arrow at the heart. The cloud is his pose (bossv.c); these are in
   front of it, in the world's sprite entries (sprites of the cache: tools/dump-shots.js 'st…'), but for the heart and the
   columns, blocks of his own VRAM (tools/boss.py EXTRA; the heart's 24 pictures streamed into its block, storm_upload).
   Overlay bank 24 (bossv.c calls it through far()). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "boss.h"
#include "../build/boss.h"
#pragma clang section text=".rom_bank24" rodata=".rom_bank24.rodata"
#define TABSEC __attribute__((section(".rom_bank24.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
extern u8 spr_up_max; extern u8 scratch[];
#define BPAL 8                /* his first sprite palette (bossv.c) */
TABSEC static const u8 XPAL[] = BOSS_STORM_XPAL;
STRIKE_TAB(TABSEC);
#define XCELL(i) (BS.vc0 + BOSS_STORM_NSLOT * 4 + 8 + (i) * 4)   /* (his extra blocks' VRAM cells) */
#define SX(x) (PX((x) + FX_HALF) - cx)
#define SY(y) (PX((y) + FX_HALF) - cy + PY)

/* ---------------- the heart's picture into its block (the frame's start: bossv.c boss_upload) ---------------- */
void storm_upload(void) {
  u8 w = (u8)BS.th_hw; if (w == BS.th_hc) return;
  u16 o = BOSS_STORM_BLK + ((u16)(BQ_STHRTM0 + w) << 9);
  map3(boss_bank + (u8)(o >> 13));
  vaddr(XCELL(BX_STHRTM0) << 6); blk_src = (const u8 *)(0x6000 + (o & 0x1FFF)); blk_len = 512; vdc_copy();
  map3(bg_trk_bank + 1);
  BS.th_hc = w;
}

/* a run of one cell (SP1_*: its ROM cell, its palette) n times from a table of (dx, dy) about (x, y) (spra.s dots_puta) */
extern const s8 *sp_p; extern u8 sp_n; extern s16 sp_x, sp_y; extern u16 sp_a, sp_k; void dots_puta(void);
static void dots(const s8 *t, u8 n, s16 x, s16 y, u16 v) {
  u16 c = cell_of(v & 0x0FFF); if (c == 0xFFFF) return;
  sp_p = t; sp_n = n; sp_x = x + 32; sp_y = y + 64; sp_k = c; sp_a = SA_FRONT | (v >> 12); dots_puta();
}
/* the rain's drops (drawThunder: i × 37, i × 53 mod 120, of i % 5 = 0 or 2: 16 of its 40) */
TABSEC static const u8 RAINX[16] = { 0, 74, 65, 19, 10, 84, 75, 29, 20, 94, 85, 39, 30, 104, 95, 49 };
TABSEC static const u8 RAINY[16] = { 0, 106, 25, 11, 50, 36, 75, 61, 100, 86, 5, 111, 30, 16, 55, 41 };
/* the cloud's puffs (drawThunder's puffs: the first five, where the lightning flickers) */
TABSEC static const u8 FLK[256] = {   /* (the flicker by the frame's low byte: f % 23 < 3 || f % 37 < 2 → 0x80 | (f / 23 % 5) << 4 | f % 7) */
  128, 129, 130, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 146, 147, 148, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 146, 147, 0, 0, 0, 0, 0, 0, 0, 164, 165, 166, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 182, 176, 177, 0, 0, 180, 181, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 193, 194, 195, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 198, 192, 0, 0, 131, 132, 133, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 149, 150, 144, 0, 0, 0, 0, 0, 0, 0, 145, 146, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 160, 161, 162, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 178, 179, 180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 196, 197, 198, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 197, 198, 0, 0, 0, 0, 0, 0, 134, 128, 129, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 145, 146, 147 };
TABSEC static const s8 PUFF[5][2] = { { -44, 18 }, { -24, 8 }, { 2, 2 }, { 28, 8 }, { 48, 18 } };
TABSEC static const s8 SPK[10][20] = {   /* (its sparks by the bolt's frames left, r = 10 + (10 − bolt) × 2 at (cos, 0.6 sin): the odd ones ('l'), then the even ('7')) */
  { -29, -6, -18, -15, 0, -18, 18, -15, 29, -6, -30, 0, -24, -11, -9, -17, 9, -17, 24, -11 },
  { -27, -5, -16, -14, 0, -17, 16, -14, 27, -5, -28, 0, -23, -10, -9, -16, 9, -16, 23, -10 },
  { -25, -5, -15, -13, 0, -16, 15, -13, 25, -5, -26, 0, -21, -9, -8, -15, 8, -15, 21, -9 },
  { -23, -4, -14, -12, 0, -14, 14, -12, 23, -4, -24, 0, -19, -8, -7, -14, 7, -14, 19, -8 },
  { -21, -4, -13, -11, 0, -13, 13, -11, 21, -4, -22, 0, -18, -8, -7, -13, 7, -13, 18, -8 },
  { -19, -4, -12, -10, 0, -12, 12, -10, 19, -4, -20, 0, -16, -7, -6, -11, 6, -11, 16, -7 },
  { -17, -3, -11, -9, 0, -11, 11, -9, 17, -3, -18, 0, -15, -6, -6, -10, 6, -10, 15, -6 },
  { -15, -3, -9, -8, 0, -10, 9, -8, 15, -3, -16, 0, -13, -6, -5, -9, 5, -9, 13, -6 },
  { -13, -3, -8, -7, 0, -8, 8, -7, 13, -3, -14, 0, -11, -5, -4, -8, 4, -8, 11, -5 },
  { -11, -2, -7, -6, 0, -7, 7, -6, 11, -2, -12, 0, -10, -4, -4, -7, 4, -7, 10, -4 } };
/* the bolt: from the cloud's underside (x, y + 40) to the spot in 8-row steps, each across toward the spot with its
   jags ((yy × 7 + f × 3) % 11 − 5; f: the frame it fell, so its cells stay in the cache), its forks from every third
   step, the burst and its ring of sparks */
static void bolt(Shot *b, s16 x, s16 y, s16 sx, s16 sy) {
  u8 hot = b->c > 5; s16 by = y + 40, h = sy - by; if (h <= 0) return;
  u8 jg = (u8)((u16)(mulu8((u8)(by - PY), 7) + mulu8((u8)b->b, 3)) % 11);   /* ((yy × 7 + f × 3) % 11: + 56 ≡ 1 a step) */
  s16 bx = x, dbx = x;   /* (the step's start: where the browser has it, where the drawn steps have it) */
  u8 j = 0;
  s16 w = sx - x; if (w > 500) w = 500; else if (w < -500) w = -500;
  s16 k = (s16)((w << 6) / h), lx = (x << 6) + (k << 3);   /* (nx = x + (sx − x)(yy + 8 − by) / h, in 1/64 px) */
  for (s16 yy = by; yy < sy; yy += 8, j++, lx += k << 3, jg = jg == 10 ? 0 : jg + 1) {
    s16 ye = yy + 8 < sy ? yy + 8 : sy;
    s16 nx = yy + 8 < sy ? (s16)((lx + 32) >> 6) + (s16)jg - 5 : sx;
    s16 d = nx - dbx; s8 q = (s8)((d + (d < 0 ? -2 : 2)) / 4); if (q > 6) q = 6; else if (q < -6) q = -6;
    s16 dx = q * 4, x0 = dx < 0 ? -dx : 0;
    spr_put(SP_STBS00 + (hot ? 13 : 0) + (u8)(q + 6), dbx - x0, ye - 8, SA_FRONT);
    if (j >= 2 && (u8)(j - 2) % 3 == 0 && yy + 16 < sy) {   /* (a fork from the step's start, away by (j + x) & 1) */
      u8 rt = (j + (u8)PX(b->x)) & 1;
      spr_put(SP_STFORK0 + hot, rt ? bx : bx - 21, yy, SA_FRONT | (rt ? 0 : SA_FLIPX));
    }
    bx = nx; dbx += dx;
  }
  spr_put(SP_STBURST0 + hot, sx - 9, sy - 11, SA_FRONT);
  dots(SPK[b->c], 5, sx, sy - 3, SP1_STSPK0); dots(SPK[b->c] + 10, 5, sx, sy - 3, SP1_STSPK1);
}
/* a strike to come: its column, the outline, the count, the dots down from the cloud, the ring, the mark, the hint */
static void marks(Shot *b, s16 x, s16 y, s16 sx, s16 sy) {
  u8 u = (u8)(255 - (u8)(mulu16((u16)b->t, (u16)b->vy) >> 8));   /* (1 − t / T, 8 bits: vy = 65535 / T, stormr.c) */
  u8 on = (frame >> (u > 179 ? 1 : 2)) & 1;
  s16 top = y + 40;
  if (sy - top > 0) {   /* (the column: 32 × 16 rows of his own, the last one ending on the rail, by 4s) */
    u8 lv = u < 115 ? 0 : u < 192 ? 1 : on ? 3 : 2, ph = (frame >> 1) & 3;
    u16 c = XCELL(lv < 2 ? BX_STCOL01 : BX_STCOL23) + ((lv & 1) << 1);
    u8 pl = BPAL + XPAL[lv < 2 ? BX_STCOL01 : BX_STCOL23];
    u16 at = 0x0100 | SA_FRONT | (lv ? ((ph & 1) ? SA_FLIPX : 0) | ((ph & 2) ? SA_FLIPY : 0) : 0);
    s16 yy = top;
    for (; yy + 16 < sy; yy += 16) spr_raw(c, sx - 16, yy, pl, at);
    spr_raw(c, sx - 16, sy - 16 - ((sy - 16 - top) & 3), pl, at);
  }
  if (on || u < 179) spr_put(SP_STCART, sx - 16, sy - 16, SA_FRONT);
  { s16 t = b->t; u8 n = t > 120 ? 3 : t > 80 ? 2 : t > 40 ? 1 : 0;   /* (the count: ceil(t / 40)) */
    spr_put(SP_STN1P + (n << 1) + (u > 179 ? 0 : 1), sx - 8, sy - 38, SA_FRONT); }
  spr_put(SP_STMARK0 + on, sx - 1, sy - 22, SA_FRONT);
  { u8 r4 = 4 - (u8)((u + 32) >> 6), p = (u8)((u8)(mulu8((u8)frame, 147) >> 8) % 3);   /* (12 − round(4u); f / 10 rad: a twelfth in 5.24 frames) */
    spr_put(SP_STRING800 + (u8)((r4 << 2) + (r4 << 1)) + (p << 1) + on, sx - 16, sy - 11, SA_FRONT); }
  if (BS.cyc < 2) spr_put(SP_STHINT, sx - 64, sy - 52, SA_FRONT);   /* (the first two rounds of strikes) */
  /* the dots down from the cloud toward the spot, every 6 rows, a third of them lit at a time */
  { s16 hh = sy - y; if (hh > 0) {
    s16 w = sx - x; if (w > 500) w = 500; else if (w < -500) w = -500;
    s16 k = (s16)((w << 6) / hh), k6 = (k << 2) + (k << 1), px = (k6 << 3) - (k << 2);   /* (1/64 px from x: across a row; 44 rows down) */
    s8 *t = (s8 *)scratch; u8 n = 0;
    /* (the rows go by 6, so (yy >> 1) by 3: all lit or none, by the first's) */
    if ((u16)((u16)((44 + y - PY) >> 1) + (frame >> 1)) % 3) return;
    for (s16 yy = 44; yy < sy - y - 6 && n < 24; yy += 6, px += k6) {
      s16 dx = px >> 6; if (dx < -128 || dx > 127 || yy > 227) continue;
      t[0] = (s8)dx; t[1] = (s8)(yy - 100); t += 2; n++;
    }
    dots((const s8 *)scratch, n, x, y + 100, u > 153 ? SP1_STDOT1 : SP1_STDOT0);
  } }
}

/* ---------------- the frame's (bossv.c boss_draw, before his own entries) ---------------- */
void storm_front(void) {
  s16 cx = PX(cam_x + FX_HALF), cy = PX(cam_y + FX_HALF);   /* (the camera, whole px) */
  s16 x = PX(BS.sx + FX_HALF), y = PX(BS.sy + FX_HALF) + PY;
  u8 ch = BS.st == ST_CHARGE;
  /* the heart in the rent while it charges (and as it falls): its picture streamed into its block */
  if (ch || BS.dead) {
    u8 p = (u8)(mulu8((u8)frame & 0xFE, 186) >> 8) & 7;   /* (its rays turn a quarter in 7π / 2 frames: 8 pictures, a new one every other frame at most, so the block is sent at most every other frame) */
    u8 w = (BS.hit && (frame & 2) ? 16 : (frame >> 2) & 1 ? 8 : 0) + p;
    if (w != (u8)BS.th_hw) { BS.th_hw = (s8)w; BS.nup = 1; }
    u8 c = BS.th_hc; if (c != 255) spr_raw(XCELL(BX_STHRTM0), x - 16, y + 14, BPAL + XPAL[3 + c], 0x1100 | SA_FRONT);
  }
  if (!BS.dead && !BS.hit && ch && ((frame >> 3) & 1) && S.mode == M_PLAY) {
    spr_put(SP_CKARROW, x - 32, y + 23, SA_FRONT);
    if (BS.cyc < 2) spr_put(SP_CKLIGHT, x - 64, y + 42, SA_FRONT);
  }
  /* the strikes (the bolts first: on a crowded line the VDC leaves out the later entries), their cells a few more a
     frame while one falls */
  u8 any = 0;
  FOR_STRIKES(b) if (b->c) { any = 1; u8 m = spr_up_max; spr_up_max = 16; bolt(b, x, y, SX(b->x), SY(b->y)); spr_up_max = m; }
  FOR_STRIKES(b) if (!b->c) { any = 1; marks(b, x, y, SX(b->x), SY(b->y)); }
  /* the lightning flickering in it while it charges */
  if (ch && !BS.dead) {
    u8 v = FLK[(u8)frame];   /* (the browser's by the whole frame count: a table by its low byte) */
    if (v) { u8 k = (v >> 4) & 7; spr_put(SP_STFLK0 + (v & 7), x + PUFF[k][0] - 8, y + PUFF[k][1] - 22, SA_FRONT); }
  }
  /* the rain (16 of its 40 drops, while no strike is about: the entries go to them then) */
  if (!any) {
    u16 r = mulu8((u8)(frame >> 8), 16) + (u8)frame;   /* (frame % 120: 256 ≡ 16, then by subtraction) */
    for (u16 q = 3840; q >= 120; q >>= 1) if (r >= q) r -= q;
    u8 fm = (u8)r, f2 = fm << 1; u16 f5 = mulu8(fm, 5);   /* (f × 2, f × 5 mod 120) */
    if (f2 >= 120) f2 -= 120;
    while (f5 >= 120) f5 -= 120;
    s8 *t = (s8 *)scratch;
    for (u8 i = 0; i < 16; i++, t += 2) {
      u8 a = RAINX[i] + f2, c = RAINY[i] + (u8)f5; if (a >= 120) a -= 120; if (c >= 120) c -= 120;
      t[0] = (s8)((s16)a - 60 - (s16)((u8)(c + 30) >> 3)); t[1] = (s8)((s16)c - 60);
    }
    dots((const s8 *)scratch, 16, x, y + 90, SP1_STDROP);
  }
}
#pragma clang attribute pop
