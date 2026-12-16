/* GHOST TRAIN (PC Engine): a wave of ghosts comes in — game.js spawnWave. Overlay bank 11. */
#include "play.h"
#include "snd.h"
#include "spr.h"
#pragma clang section text=".rom_bank11" rodata=".rom_bank11.rodata"
#define TABSEC __attribute__((section(".rom_bank11.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
static s32 sp(s32 v) { return ((v >> 4) * gspd) >> 8; }
static Ghost *gnew(u8 k) {
  for (u8 i = 0; i < MAXGH; i++) if (!gh[i].st) { Ghost *g = &gh[i]; g->k = k; g->t = 0; g->cap = 0; g->lit = 0; g->gi = 255; g->ct = 0; g->vx = g->vy = 0; return g; }
  return 0;
}
static s16 rail_at_max(s16 x, u8 lowest) {   /* the highest (or lowest) rail at x; 0x7FFF none */
  s16 best = 0x7FFF; u8 n = (u8)LV(LH_NRAILS);
  for (u8 i = 0; i < n; i++) {
    const LRail *r = &RAILS[i]; if (x < r->x0 || x >= r->x1) continue;
    s16 y = PX(rail_y(i, (s32)x << FX) + FX_HALF);
    if (best == 0x7FFF || (lowest ? y > best : y < best)) best = y;
  }
  return best;
}
static u8 gap_near(s16 x0, s16 x1) {   /* a broken rail overlapping (x0, x1) */
  const LGap *g = GAPS; for (u8 i = (u8)LV(LH_NGAPS); i; i--, g++) if ((s16)(g->x + g->w) > x0 && (s16)g->x < x1) return 1;
  return 0;
}
static void spawn_wave(const LWave *w, u8 gi) {
  s32 ex = cam_x + ((s32)336 << FX); s16 cy = PX(cam_y); s16 p = w->p;
  u8 n0 = 0; Ghost *g;
  Ghost *made[6]; u8 nm = 0;
  switch (w->kind) {
  case W_SHEET:
    if (!(g = gnew(G_SHEET))) return;
    g->x = ex + ((s32)(p >> 1) << FX); g->y = g->by = (s32)w->y << FX; g->st = (p & 1) ? GS_FIX : GS_FREE; g->e = 0;
    g->ph = (p & 1) ? (u16)((u32)(w->x % 7) * 10430) : (u16)rnd8() * 245;   /* (x % 7) rad · 65536 / 2π; rng · 6 rad */
    made[nm++] = g; break;
  case W_POP: {
    u8 n = p ? (u8)p : 4; S.packs++;
    for (u8 i = 0; i < n; i++) { if (!(g = gnew(G_POP))) break; g->x = ex + ((s32)(i * 16) << FX); g->y = g->by = (s32)w->y << FX; g->t = -(s16)(i * 8); g->e = 0; g->st = GS_FREE; g->pack = S.packs & 7; g->n = n; if (nm < 6) made[nm++] = g; }
    S.pack_caught[S.packs & 7] = 0;
    break; }
  case W_PEEK:
    if (!(g = gnew(G_PEEK))) return;
    g->x = ex; g->y = (s32)w->y << FX; g->st = GS_FREE; made[nm++] = g; break;
  case W_SPLASH: {
    s16 sx = PX(cam_x) + 250; s16 ry = rail_at_max(sx, 1); if (ry == 0x7FFF) ry = cy + 160;
    if (!(g = gnew(G_SPLASH))) return;
    s16 h = p ? p : 62;
    g->x = (s32)sx << FX; g->y = g->by = (s32)(ry + 40) << FX; g->a = ry - h; g->st = GS_WAIT; made[nm++] = g; break; }
  case W_COMET:
    if (!(g = gnew(G_COMET))) return;
    g->x = cam_x + ((s32)340 << FX); g->y = (s32)w->y << FX; g->st = GS_FREE;
    g->vx = -sp(V(2.1)); g->vy = sp(((s32)(p ? p : 45) << FX) / 100); made[nm++] = g; break;
  case W_FRAME:
    if (!(g = gnew(G_FRAME))) return;
    g->x = cam_x + ((s32)290 << FX); g->a = PX(g->x); g->y = (s32)w->y << FX; g->b = w->y; g->st = GS_FRAME; made[nm++] = g; break;
  case W_SPIDER: {
    if (!(g = gnew(G_SPIDER))) return;
    s16 sx = PX(cam_x) + 300; s16 r = rb(sx, cy - 40);
    g->x = (s32)sx << FX; g->y = (s32)(cy - 8) << FX; g->a = cy - 30; g->b = r != 0x7FFF ? r : cy + 160; g->e = p; g->st = GS_DROP; made[nm++] = g; break; }
  case W_COG: S.cog_q++; S.cog_qt = 0; return;
  case W_SHELL: S.shell_q++; S.shell_qt = 0; return;
  case W_HAND: {
    s16 hx = PX(cam_x) + 290 + p; s16 r = rb(hx, cy - 40);
    if (r != 0x7FFF && !gap_near(hx - 50, hx + 50)) {
      for (u8 i = 0; i < MAXSH; i++) if (!sh[i].k) { Shot *b = &sh[i]; b->k = SK_HAND; sh_kinds |= SHK(SK_HAND); b->x = (s32)hx << FX; b->y = (s32)r << FX; b->t = 0; b->cap = 0; b->a = hx % 3; break; }
    }
    return; }
  case W_BALLOON:
    if (!(g = gnew(G_BAL))) return;
    g->e = 210 + p; g->x = cam_x + ((s32)g->e << FX); g->y = (s32)(cy - 30) << FX; g->st = GS_DOWN; made[nm++] = g; break;
  case W_IMP: {
    s16 ix = (s16)w->x + 40; s16 ry = rail_at_max(ix, p == 1);
    if (ry == 0x7FFF) return;
    if (!(g = gnew(G_IMP))) return;
    g->x = (s32)ix << FX; g->y = (s32)ry << FX; g->st = GS_SIT; made[nm++] = g; break; }
  default: return;
  }
  if (gi != 255) for (u8 i = 0; i < nm; i++) made[i]->gi = gi + i;
  (void)n0;
}

LWave wave_arg; u8 wave_gi;
void ghosts_spawn(void) { spawn_wave(&wave_arg, wave_gi); }
#pragma clang attribute pop
