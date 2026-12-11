/* PETTANTAN! (Mega Drive) — hardware sprites (see spr.h). */
#include "spr.h"
#include "gfx.h"

static u16 sat[80 * 4];
static u8 nspr;
s16 spr_dx, spr_dy;
static u16 pool0, pooln;
static u16 fc_v[N_FRAMES];          /* VRAM tile of a cached frame, 0 = not in VRAM */
static u16 fc_t[N_FRAMES];          /* the frame counter when it was last drawn */
static u16 owner[400];              /* pool cell -> frame + 1 */
static u16 now;

void spr_init(u16 pool, u16 n) { pool0 = pool; pooln = n > 400 ? 400 : n; spr_flush_cache(); }
void spr_flush_cache(void) { memset(fc_v, 0, sizeof fc_v); memset(owner, 0, sizeof owner); }
void spr_begin(void) { nspr = 0; now++; }
u8 spr_count(void) { return nspr; }
void spr_end(void) {
  u8 i;
  if (!nspr) { sat[0] = 0; sat[1] = 0; sat[2] = 0; sat[3] = 0; nspr = 1; }   /* one sprite off screen */
  for (i = 0; i < nspr; i++) sat[i * 4 + 1] = (sat[i * 4 + 1] & 0x0F00) | (i + 1 < nspr ? i + 1 : 0);
  vdp_dma_vram(VR_SAT, sat, nspr * 4);
}
void spr_tile(u16 tile, s16 x, s16 y, u8 w, u8 h, u16 attr) {
  s16 hx, hy; u16 *e;
  x += spr_dx; y += spr_dy;
  if (nspr >= 80 || x <= -(s16)(w * 8) || x >= 320 || y <= -(s16)(h * 8) || y >= 224) return;
  hx = x + 128; hy = y + 128; if (hx < 1) hx = 1;
  e = sat + nspr * 4;
  e[0] = hy; e[1] = (u16)(((w - 1) << 2) | (h - 1)) << 8; e[2] = attr | tile; e[3] = hx;
  nspr++;
}
static void evict_one(void) {
  u16 i, best = 0xFFFF, bf = 0xFFFF;
  for (i = 0; i < N_FRAMES; i++) if (fc_v[i] && fc_t[i] != now) { u16 age = now - fc_t[i]; if (bf == 0xFFFF || age > best) { best = age; bf = i; } }
  if (bf == 0xFFFF) return;
  { u16 v = fc_v[bf] - pool0, n = SPR_FRAMES[bf].tiles; while (n--) owner[v++] = 0; fc_v[bf] = 0; }
}
static u16 alloc(u16 f, u16 n) {
  u8 tries;
  for (tries = 0; tries < 40; tries++) {
    u16 i = 0, run = 0;
    for (i = 0; i < pooln; i++) {
      if (owner[i]) run = 0; else if (++run == n) { u16 s = i + 1 - n, k; for (k = s; k <= i; k++) owner[k] = f + 1; return pool0 + s; }
    }
    evict_one();
  }
  return 0;
}
u8 spr_frame(u16 f, s16 x, s16 y, u8 flags) {
  const SprFrame *F = &SPR_FRAMES[f]; u16 v, i; s16 bx, by;
  bx = x + F->ox; by = y + F->oy;
  if (bx + spr_dx >= 320 || by + spr_dy >= 224 || bx + F->w + spr_dx <= 0 || by + F->h + spr_dy <= 0) return 0;
  v = fc_v[f];
  if (!v) {
    v = alloc(f, F->tiles); if (!v) return 0;
    fc_v[f] = v;
    vdp_dma_vram(v * 32, SPR_TILES + SPR_PARTS[F->p0].t * 8, F->tiles * 16);
  }
  fc_t[f] = now;
  for (i = 0; i < F->n; i++) {
    const SprPart *p = &SPR_PARTS[F->p0 + i]; s16 dx = p->dx, dy = p->dy;
    if (flags & SF_H) dx = F->w - dx - p->w * 8;
    if (flags & SF_V) dy = F->h - dy - p->h * 8;
    spr_tile(v + (p->t - SPR_PARTS[F->p0].t), bx + dx, by + dy, p->w, p->h,
             ((flags & SF_PRI) ? 0x8000 : 0) | ((u16)p->pal << 13) | ((flags & SF_V) ? 0x1000 : 0) | ((flags & SF_H) ? 0x0800 : 0));
  }
  return 1;
}
/* rot: 16 steps of 22.5 degrees; frames base (0°) and base@1..7 (22.5°..157.5°, 24×24 at -4,-4); half a turn = both mirrors.
   The browser mirrors first and then turns, so a mirrored sprite turns the other way. */
extern const u16 ROT_BASE[];
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip) {
  s32 k = (rot * 16 + 804) / 1608;          /* 1608 = 2 pi in 1/256 rad, +half a step to round */
  u8 st = (u8)(((k % 16) + 16) % 16), fl = 0; u16 f;
  if (flip) { st = (16 - st) & 15; fl = SF_H; }
  if (st >= 8) { st -= 8; fl ^= SF_H | SF_V; }
  f = st == 0 ? base : ROT_BASE[base] + st - 1;
  spr_frame(f, x, y, fl);
}
void spr_char(char ch, s16 x, s16 y, u8 col) {
  extern const u8 FONT_IDX[128]; u8 fi = FONT_IDX[(u8)ch & 127];
  if (ch == ' ') return;
  spr_tile(VT_FONT + (col & 1) * 64 + fi, x, y, 1, 1, (u16)(2 + (col >> 1)) << 13);
}
s16 spr_text(const char *s, s16 x, s16 y, u8 col, u8 align) {
  s16 n = 0, w; while (s[n]) n++;
  w = n * 8 - 1; x = align == 1 ? x - w / 2 : align == 2 ? x - w : x;
  while (*s) { spr_char(*s++, x, y, col); x += 8; }
  return w;
}
