/* PETTANTAN! (NEOGEO) — the background's small life (the browser's drawAmbient and scenery.js gustLeaves): stars
   brightening into a cross, falling leaves and petals, fireflies, glints on the waves, dust and embers, crows, a
   shooting star, the leaves a gust tears away. Tiny sprites drawn last (behind every actor), from the frame count and
   the ROM tables of tools/ngart5.js. The swaying scenery itself is baked into the backdrop (draw.c sw_*). */
#include "game.h"
#include "gfx.h"
#include "ngdraw.h"

static s16 wrap320(s16 x) { while (x < 0) x += 320; while (x >= 320) x -= 320; return x; }
static s16 sway(u16 f, u16 k, u8 ph, s16 reach) { return (s16)(muls16(ISIN((u8)((mulu16(f, k) >> 8) + ph)), reach) >> 14); }
/* each of these frames is one tile: written straight into the frame's sprite list (spr_tile's work without its call:
   a call costs the 68000 more than the drawing; a frame here has 10-20 of them) */
typedef struct { u16 t; s8 x, y; u8 p, pad; } AmbTile;
static AmbTile at[AMB_F1 - AMB_F0];
void amb_init(void) {
  u16 f;
  for (f = AMB_F0; f < AMB_F1; f++) {
    const NgFrame *fr = &NG_FRAME[f]; const NgCol *c = &NG_COL[fr->c0]; AmbTile *a = &at[f - AMB_F0];
    a->t = c->e[0]; a->p = (u8)(c->e[1] >> 8); a->x = (s8)(fr->ox + c->dx); a->y = (s8)(fr->oy + c->dy);
  }
}
static SprCol *pc, *pe;
/* Room for them? They are decoration: once this frame's work is near the next V-blank (or past it) the rest are left
   out, so they never make a frame late (60 fps first; they are back the next frame). The 68000 spends about a line on
   each. */
#define AMB_LAST (0x1F0 - 20)
static u8 late(void) { extern u16 frame_vf; u16 l = REG_LINE; return vframe != frame_vf || (l >= AMB_LAST && l < 0x1F0); }
#define put(f, X, Y) do { const AmbTile *a_ = &at[(f) - AMB_F0]; s16 x_ = (X) + a_->x + spr_dx, y_ = (Y) + a_->y + spr_dy; \
  if (pc < pe && (u16)(x_ + 15) < 335 && y_ >= 16 && y_ < 224)   /* (none under the HUD) */ { pc->e = 0; pc->t0 = a_->t; pc->x = x_; pc->y = y_; pc->n = 1; pc->fl = 0; pc->pal = a_->p; pc++; } } while (0)

static void ambient(u8 th) {
  u32 F = S.frame; u16 f = (u16)F; u8 i;
  pc = spr_cols + spr_ncol; pe = spr_cols + MAX_COLS;
#ifdef AMBTEST
  if (AMBTEST) return;   /* (tests: without them, to compare) */
#endif
  if (late()) return;
  /* stars: a dot, a cross at the peak of its twinkle */
  for (i = AMB_TW_I[th]; i < AMB_TW_I[th + 1]; i++) {
    const s16 *a = AMB_TW + i * 4; u16 ph = (f + a[3]) & a[2];
    if (ph > 30) continue;
    put(ph > 10 && ph < 20 ? F_AMB_CROSS : F_AMB_DOT55, a[0], a[1]);
  }
  /* motes: along their path (down, or up), swaying; a leaf or petal turning over every 16 frames */
  if (late()) return;
  if (AMB_MO_I[th] < AMB_MO_I[th + 1]) {
    const s16 *py = AMB_MY + (th << 8); const s8 *psw = AMB_MSW + (th << 8); u8 lo = AMB_MT[th], hi = 255 - lo, k = 0;
    for (i = AMB_MO_I[th]; i < AMB_MO_I[th + 1]; i++, k++) {
      const u16 *m = AMB_MO + i * 6; u8 t8 = (u8)((mulu16(f, m[1]) >> 6) + m[2]);
      if (t8 < lo || t8 > hi) continue;
      if (!(k & 3) && late()) return;
      put(((f + k * 17) >> 4) & 1 ? m[4] : m[5], wrap320((s16)m[0] + psw[(u8)(t8 + m[3])]), py[t8]);
    }
  }
  if (late()) return;
  if (th == TH_BAMBOO) {
    /* fireflies wandering low among the stalks, glowing on and off */
    s16 drift = (s16)(mulu16(f, 10) >> 8);
    for (i = 0; i < 5; i++) {
      const s16 *a = AMB_FF + i * 8; s16 on = ISIN((u8)((mulu16(f, (u16)a[6]) >> 8) + a[7]));
      if (on < AMB_FF_DIM) continue;
      put(on >= AMB_FF_ON ? F_AMB_DOT108 : F_AMB_DOT104, wrap320(a[0] + sway(f, (u16)a[2], (u8)a[3], 30) + drift), a[1] + sway(f, (u16)a[4], (u8)a[5], 12));
    }
    /* the gust's torn leaves: every 900 frames, racing just behind its front */
    { u16 t = umod32_16(F, 900), n = udiv16(F, 900) & 7;
      if (t >= 20 && t <= 260) for (i = 0; i < 9; i++) {
        s16 u = (s16)t - 14 - i * 13; const s16 *b, *o; s16 x;
        if (u < 6 || u > 102) continue;
        b = AMB_GB + (n * 9 + i) * 2; o = AMB_GO + (i * 121 + u) * 2; x = b[0] + o[0];
        if (x > 320) continue;
        put((i % 3 ? F_AMB_GL105_0 : F_AMB_GL104_0) + (((u + i * 3) >> 2) & 3), x, b[1] + o[1]);
      } }
  } else if (th == TH_SHRINE) {   /* moonlight glinting on the waves */
    s16 drift = (s16)(mulu16(f, 38) >> 8);
    for (i = 0; i < 7; i++) {
      const s16 *a = AMB_GL + i * 3;
      if (ISIN((u8)((mulu16(f, 209) >> 8) + a[2])) < 8192) continue;   /* sin(f/50 + 2.3 i) above a half */
      { s16 x = a[1] + drift; while (x >= 330) x -= 330; put(F_AMB_GLINT, x - 5, a[0]); }
    }
  } else if (th == TH_CASTLE) {   /* crows crossing the sky, slowly */
    for (i = 0; i < 2; i++) {
      s16 x = (s16)umod32_16((mulu16(f, i ? 64 : 46) >> 8) + i * 170, 360) - 20, y = 34 + i * 22 + sway(f, 174, (u8)(i * 41), 4);
      put(F_AMB_CROW0 + (((f >> 3) + i) & 1), x, y);
    }
  } else if (th == TH_MOON) {   /* a shooting star every 12 seconds, faint and short */
    u16 sp = umod32_16(F, 720);
    if (sp < 22) { const s16 *a = AMB_SS + (udiv16(F, 720) & 15) * 2; put(sp < 12 ? F_AMB_SS0 : F_AMB_SS1, a[0] - sp * 3, a[1] + ((sp * 3) >> 1)); }
  }
}
void draw_ambient(u8 th) { ambient(th); spr_ncol = (u16)(pc - spr_cols); }
