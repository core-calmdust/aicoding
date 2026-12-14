/* PETTANTAN! (Mega Drive) — hardware sprites (see spr.h). */
#include "spr.h"
#include "gfx.h"

u16 sat[80 * 4];
u8 nspr;
s16 spr_dx, spr_dy;
static u16 pool0, pooln;
u16 fc_v[N_FRAMES];          /* VRAM tile of a cached frame, 0 = not in VRAM */
u16 fc_t[N_FRAMES];          /* the frame counter when it was last drawn */
static u16 owner[400];              /* pool cell -> frame + 1 */
static u16 nfree;                   /* the pool's cells that no frame owns (alloc skips its scan when fewer than it needs) */
u16 now;
static u8 sl_n, sl_cells; static u16 sl_f[4];   /* spr_slots */

void spr_init(u16 pool, u16 n) { sl_n = 0; pool0 = pool; pooln = n > 400 ? 400 : n; if (pooln > SPR_STREAM_N) pooln -= SPR_STREAM_N; spr_flush_cache(); }
/* The stream: the last SPR_STREAM_N cells of the pool, refilled every frame for frames that change every frame (the
   gust: 150 frames of up to 54 cells, each shown once). Through the cache each new gust frame had to find a run of
   free cells and evicted frame after frame (a scan of every frame per eviction): fanning cost several frames. */
static u16 st_used, st_list[4]; static u8 st_n;
void spr_stream_begin(void) { st_used = 0; }
u8 spr_stream(u16 f) {
  u16 n = SPR_FRAMES[f].tiles;
  if (fc_v[f]) return 1;   /* already here this frame (or a cached frame) */
  if (!n || st_n >= 4 || st_used + n > SPR_STREAM_N) return 0;
  fc_v[f] = pool0 + pooln + (u16)sl_n * sl_cells + st_used; st_list[st_n++] = f; st_used += n;
  vdp_dma_vram(fc_v[f] * 32, SPR_TILES + SPR_PARTS[SPR_FRAMES[f].p0].t * 8, n * 16);
  return 1;
}
void spr_stream_end(void) { while (st_n) fc_v[st_list[--st_n]] = 0; }
/* Slots: fixed cells before the stream, each holding one frame that is loaded again only when it changes (the bonus
   stage's three bridges: 48 cells each, a new bend nearly every frame while they sway; through the cache each change
   hunted for 48 free cells and evicted frame after frame) */
void spr_slots(u8 n, u8 cells) { sl_n = n; sl_cells = cells; pooln -= (u16)n * cells; memset(sl_f, 0xFF, sizeof sl_f); spr_flush_cache(); }
void spr_slot_frame(u8 s, u16 f, s16 x, s16 y, u8 fl) {
  u16 v = pool0 + pooln + (u16)s * sl_cells;
  if (s >= sl_n || SPR_FRAMES[f].tiles > sl_cells) return;
  if (sl_f[s] != f) { sl_f[s] = f; vdp_dma_vram(v * 32, SPR_TILES + SPR_PARTS[SPR_FRAMES[f].p0].t * 8, SPR_FRAMES[f].tiles * 16); }
  fc_v[f] = v; spr_frame(f, x, y, fl); fc_v[f] = 0;
}
void spr_flush_cache(void) { memset(fc_v, 0, sizeof fc_v); memset(owner, 0, sizeof owner); st_n = 0; nfree = pooln; }
/* the first n cells of the pool kept out of it (GAME OVER's clouds), until the next spr_init */
void spr_reserve(u16 n) { spr_flush_cache(); nfree -= n; while (n--) owner[n] = 0xFFFF; }
/* the last n cells of the cache kept out of it (GAME OVER's clouds, with the stream after them) */
void spr_reserve_end(u16 n) { u16 i = pooln; spr_flush_cache(); nfree -= n; while (n--) owner[--i] = 0xFFFF; }
void spr_begin(void) { nspr = 0; now++; }
u8 spr_count(void) { return nspr; }
void spr_end(void) {
  if (!nspr) { sat[0] = 0; sat[1] = 0; sat[2] = 0; sat[3] = 0; nspr = 1; }   /* one sprite off screen */
  /* every entry was linked to the next as it was put (a pass over the table here cost ~6 lines a frame): end the list */
  sat[(u16)(nspr - 1) * 4 + 1] &= 0x0F00;
#if defined(VBTEST) || defined(SATHASH)
  { extern u32 sat_hash; u16 i; for (i = 0; i < (u16)nspr * 4; i++) sat_hash = (sat_hash << 5) + (sat_hash >> 27) + sat[i]; }
#endif
  vdp_dma_vram(VR_SAT, sat, nspr * 4);
}
/* The 68000 pays ~1000 cycles for a C call with six arguments, so the hot paths below write the table directly. */
#define PUT_SPR(hx, hy, size, attr) { u16 *e_ = sat + ((u16)nspr << 2); e_[0] = (hy); e_[1] = (size) | (nspr + 1); e_[2] = (attr); e_[3] = (hx) < 1 ? 1 : (hx); nspr++; }
void spr_tile(u16 tile, s16 x, s16 y, u8 w, u8 h, u16 attr) {
  s16 hx = x + spr_dx + 128, hy = y + spr_dy + 128, pw = (s16)w << 3, ph = (s16)h << 3;
  if (nspr >= 80 || hx <= 128 - pw || hx >= 448 || hy <= 128 - ph || hy >= 352) return;
  PUT_SPR(hx, hy, (u16)(((w - 1) << 2) | (h - 1)) << 8, attr | tile);
}
/* a frame cut into parts of 6 bytes (cx, cy in tiles; h-1 | (w-1) << 2 | pal << 4: the size as the VDP takes it; -; first tile, u16): the opening's
   movers (story.c, tools/mdopen.js), a C call each part cost ~1000 cycles */
void spr_parts(const u8 *p, u8 np, u16 v, s16 x, s16 y) {
  x += spr_dx + 128; y += spr_dy + 128;
  for (; np; np--, p += 6) {
    u8 m = p[2], h = (m & 3) + 1, w = ((m >> 2) & 3) + 1; s16 hx = x + ((s16)p[0] << 3), hy = y + ((s16)p[1] << 3);
    if (nspr >= 80) return;
    if (hx <= 128 - ((s16)w << 3) || hx >= 448 || hy <= 128 - ((s16)h << 3) || hy >= 352) continue;
    PUT_SPR(hx, hy, (u16)(m & 15) << 8, ((u16)(m >> 4) << 13) | (v + *(const u16 *)(p + 4)));
  }
}
#if defined(VBTEST) || defined(SATHASH)
u32 sat_hash;   /* a hash of every sprite table (main.c, perf.py): a faster way must put the same sprites */
#endif
/* Room for a frame of n cells: the first free run of n in the pool; with none, evict the frame drawn longest ago (ties: the
   lowest frame number) and look again, up to 40 times. Before, every eviction scanned all 335 frames for the oldest and
   then the whole pool again, ~30 lines each: a new sprite on a full cache cost 60-100 lines at once (a dropped frame,
   こあ「NEOGEOで遊ぶとメガドラのフレーム落ちが気になる」). The same choices, cheaper: the candidates are the frames in the
   pool (walked frame by frame), and after an eviction only the free run around the cells it freed can be new. */
static u16 evict_one(void) {   /* returns the first freed cell + 1, 0 if nothing could go */
  u16 i = 0, best = 0, bf = 0xFFFF;
  while (i < pooln) {
    u16 o = owner[i];
    if (!o || o == 0xFFFF) { i++; continue; }
    { u16 f = o - 1; if (fc_t[f] != now) { u16 age = now - fc_t[f]; if (bf == 0xFFFF || age > best || (age == best && f < bf)) { best = age; bf = f; } }
      { u16 st = fc_v[f] - pool0; i = fc_v[f] && st <= i ? st + SPR_FRAMES[f].tiles : i + 1; } }
  }
  if (bf == 0xFFFF) return 0;
  { u16 v = fc_v[bf] - pool0, n = SPR_FRAMES[bf].tiles, k = v; nfree += n; while (n--) owner[k++] = 0; fc_v[bf] = 0; return v + 1; }
}
static u16 take(u16 f, u16 s, u16 n) { u16 k; nfree -= n; for (k = s; k < s + n; k++) owner[k] = f + 1; return pool0 + s; }
static u16 alloc(u16 f, u16 n) {
  u8 tries;
  if (nfree >= n) { u16 i, run = 0;   /* (fewer free cells than n: no run of n, the same answer without the walk) */
    for (i = 0; i < pooln; i++) { if (owner[i]) run = 0; else if (++run == n) return take(f, i + 1 - n, n); } }
  for (tries = 0; tries < 40; tries++) {
    u16 c = evict_one(), l, r;
    if (!c) return 0;
    if (tries == 39) return 0;   /* (the old loop looked again only before its 40th eviction) */
    l = c - 1; while (l > 0 && !owner[l - 1]) l--;
    r = c - 1; while (r < pooln && !owner[r]) r++;
    if (r - l >= n) return take(f, l, n);
  }
  return 0;
}
/* a frame not in VRAM: find it room (evicting the oldest) and queue its tiles; spr_frame itself is in spr68k.s */
u16 spr_load(u16 f) {
  const SprFrame *F = &SPR_FRAMES[f]; u16 v = alloc(f, F->tiles);
  if (!v) return 0;
  fc_v[f] = v;
  vdp_dma_vram(v * 32, SPR_TILES + SPR_PARTS[F->p0].t * 8, F->tiles * 16);
  return v;
}
/* a frame into VRAM ahead, on a quiet frame (spr_load's hunt for room can cost ~60 lines) */
void spr_preload(u16 f) { if (!fc_v[f] && spr_load(f)) fc_t[f] = now; }
/* rot: 16 steps of 22.5 degrees; frames base (0°) and base@1..7 (22.5°..157.5°, 24×24 at -4,-4); half a turn = both mirrors.
   The browser mirrors first and then turns, so a mirrored sprite turns the other way. */
extern const u16 ROT_BASE[];
void spr_rot(u16 base, s16 x, s16 y, s32 rot, u8 flip) {
  s32 n = rot * 16 + 804; s16 k = n > -52690000 && n < 52690000 ? sdiv16(n, 1608) : (s16)(n / 1608);   /* 1608 = 2 pi in 1/256 rad, +half a step to round */
  u8 st = (u8)(k & 15), fl = 0; u16 f;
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
  extern const u8 FONT_IDX[128];
  s16 n = 0, w, hy = y + spr_dy + 128, hx; u16 tb = VT_FONT + (col & 1) * 64, attr = (u16)(2 + (col >> 1)) << 13;
  while (s[n]) n++;
  w = n * 8 - 1; x = align == 1 ? x - w / 2 : align == 2 ? x - w : x;
  if (hy <= 120 || hy >= 352) return w;
  for (hx = x + spr_dx + 128; *s; s++, hx += 8) {
    if (*s == ' ' || hx <= 120 || hx >= 448) continue;
    if (nspr >= 80) break;
    PUT_SPR(hx, hy, 0, attr | (tb + FONT_IDX[(u8)*s & 127]));
  }
  return w;
}
