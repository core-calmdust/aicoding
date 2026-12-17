/* GHOST TRAIN (PC Engine): the world background.
   The PC Engine has one background layer and the track covers the scenery everywhere, so the scenery is laid into the
   world at the track's rate (tools/world.py) and the track is drawn into its tiles here, as the camera brings them in.
   VRAM: the BAT is 64×64 at 0 (world row r = BAT row r, r < 39; the HUD in rows 60-63). Each cell of the world's
   columns on screen (all its rows: the camera can go up and down freely) has its own tile slot: column % NCOL ·
   rows + row from tile SLOT0. A column coming in is streamed whole.
   Drawing the track: build_recipe() lists, for a column, what crosses it (rail runs, posts, trestle panels, stubs)
   from the stage's track data; exec_recipe() draws a list into the overlay (draw.s), for any window of rows. */
#include "hw.h"
#include "bg.h"

#define TRK ((const u8 *)0x4000)                       /* MPR2+3: the stage's track (16 KB) */
u8 bg_trk_bank, bg_map_bank; u16 bg_map_ofs;           /* the stage's track (2 banks) and world map (set by the loader) */
#define WMAP ((const u16 *)(0x8000 + bg_map_ofs))       /* MPR4: the world map (columns of `rows` words) */

u8 bg_rows; s16 bg_gy; u16 bg_H;
u8 bg_st_b, bg_st_n, bg_st_r0, bg_st_nr, bg_st_tb; u16 bg_st_o, bg_st_c0;   /* the station's patch (tools/station.py) */
u8 bg_pc_n, bg_pc_tb, bg_pc_mb, bg_pc_w[NPC], bg_pc_r0[NPC], bg_pc_nr[NPC]; u16 bg_pc_c0[NPC], bg_pc_o[NPC];   /* the set pieces' (tools/scenery.py) */
s16 bg_toff;
u8 bg_rtop, bg_blank_top;          /* rows above bg_rtop are blank sky everywhere (the blank tile 255; no slots) */
s16 colL, colR;             /* the world columns in VRAM */

/* ---- the overlay (draw.s writes it, fast.s reads it) ---- */
#define OVH 256
u8 om[OVH] __attribute__((section(".bss.om")));
u8 o0[OVH * 2] __attribute__((section(".bss.o0")));   /* (o0 and o2 in a row: the ticket of STAGE CLEAR draws in them) */
u8 o1[OVH] __attribute__((section(".bss.o1")));
#define o2 (o0 + OVH)
u8 rowhit[32] __attribute__((section(".bss.rowhit")));
extern u8 fx_y, fx_pm, fx_p0; extern const u8 *fx_src;
void tile_copy(void); void tile_comp(void); void tile_post(void); void post_merge(void);
extern u8 pf_i0, pf_i1, pf_bb, pf_b15;
extern u8 lv[3], lva[3], lvb[3], ldy[3], ldya[3], ldyb[3], lbit, ln, lodd, lkmax, llimL, llimB; extern s16 lbase;
extern const u8 *rc_ys; extern u8 rc_n, rc_bit, rc_lim, rc_base;
void post_fill(void); void ledger_col(void); void rail_col(void);

/* ---- recipes ---- */
typedef struct { s16 x0, x1; u16 yofs, pofs, npost; s16 ex, ey, sx, sy; } Rail;
enum { R_END, R_RAIL, R_POST, R_PANEL, R_PLOT, R_SEP };
#define RECSZ 72
static u8 rec[RECSZ] __attribute__((section(".bss.rec")));   /* (one column is built at a time) */
#ifdef RECMAX
u8 rec_max;   /* (a test build: the most a column used) */
#endif
static const u8 BIT[8] = { 0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01 };
static s16 cX;
static inline u8 xbit(s16 x) { u16 d = (u16)(x - cX); return d < 8 ? BIT[d] : 0; }

static u8 *rp;
static inline void put8(u8 v) { *rp++ = v; }   /* (RECSZ: rec_max, the most a column used, is checked over every stage in a -DRECMAX build) */
static void put16(u16 v) { put8((u8)v); put8((u8)(v >> 8)); }
static void plot_cmd(s16 y, u8 bits, u8 en) { if (!bits) return; put8(R_PLOT); put16((u16)y); put8(bits); put8(en); }

static void build_recipe(s16 X, u8 *out) {
  const u8 *T = TRK;
  const Rail *R = (const Rail *)(T + 6);
  s16 X1 = X + 8;
  cX = X; rp = out;
  /* the rails that can draw in this 64 px block */
  const u16 *bt = (const u16 *)(T + *(const u16 *)(T + 4)); u16 k = (u16)X >> 6; if (k > bt[0]) k = bt[0];
  const u8 *bl = T + bt[1 + k];
  for (u8 nl = *bl++; nl; nl--) {
    const Rail *r = &R[*bl++];
    if (r->x1 + 4 < X || r->x0 - 34 > X1) continue;
    put8(R_SEP);                                 /* (a rail's things start: exec_recipe orders the posts by it) */
    /* the posts are every 32 px from the first: only the one or two whose panel reaches this column */
    if (r->npost) {
      const u8 *p0 = T + r->pofs; s16 w0 = *(const s16 *)p0;
      s16 ja = (s16)((u16)(X - 31 - w0 + 1024) >> 5) - 32, jb = (s16)((u16)(X1 + 1 - w0 + 1024) >> 5) - 32;
      if (ja < 0) ja = 0; if (jb >= (s16)r->npost) jb = (s16)r->npost - 1;
      const u8 *pp = p0 + ja * 5;
      /* the posts first (no panel reaches a post: a rail's posts can go under the rest of the column) */
      for (s16 j = ja; j <= jb; j++, pp += 5) {
        s16 wx = *(const s16 *)pp;
        u16 y8 = *(const u16 *)(pp + 2);
        /* the post: x-1 entry 14, x and x+1 entry 15, rows round(y + 3) .. the ground */
        u8 b14 = xbit(wx - 1), b15 = xbit(wx) | xbit(wx + 1);
        if (b14 | b15) {
          s16 top = (s16)((y8 + 128) >> 8) + 3, bot = bg_gy - (s16)((y8 + 127) >> 8) + (s16)((y8 + 128) >> 8);
          if (top < bot) { put8(R_POST); put8(b14 | b15); put8(b15); put16((u16)top); put16((u16)bot); }
        }
      }
      pp = p0 + ja * 5;
      for (s16 j = ja; j <= jb; j++, pp += 5) {
        s16 wx = *(const s16 *)pp;
        if (wx - 1 >= X1 || wx + 31 < X) continue;
        u16 y8 = *(const u16 *)(pp + 2);
        if (!pp[4]) continue;
        u16 y8n = *(const u16 *)(pp + 7);
        s16 i0 = X - wx, i1 = X1 - wx; if (i0 < 2) i0 = 2; if (i1 > 31) i1 = 31;
        if (i0 >= i1) continue;
        u16 m8 = y8 < y8n ? y8 : y8n;
        /* the ledgers: k < kmax, those with min(y, y2) + 12 + 28k <= gy - 4 */
        u8 kmax = 0; { s16 room = bg_gy - 16 - (s16)((m8 + 255) >> 8); while (room >= 0) { kmax++; room -= 28; } }
        if (!kmax) continue;
        s16 dY = (s16)(y8n - y8);
        s32 v = ((s32)y8 << 5) + 4096, d = dY; for (u8 i = (u8)i0; i; i >>= 1, d <<= 1) if (i & 1) v += d;   /* v += dY · i0 */
        put8(R_PANEL); put8((u8)v); put8((u8)(v >> 8)); put8((u8)(v >> 16)); put16((u16)dY); put8((u8)i0); put8((u8)(i1 - i0)); put8((u8)(wx + i0 - X)); put8(kmax);
      }
    }
    s16 a = r->x0 > X ? r->x0 : X, b = r->x1 < X1 ? r->x1 : X1;
    if (a < b) { put8(R_RAIL); put16((u16)(T + r->yofs + (a - r->x0))); put8((u8)(b - a)); put8((u8)(a - X)); }
    if (r->ex != -1) { s16 x = r->ex, y = r->ey; u8 b2 = xbit(x) | xbit(x + 1), b3 = xbit(x + 1) | xbit(x + 2); plot_cmd(y - 3, b2, 13); plot_cmd(y - 2, b2, 13); plot_cmd(y - 4, b3, 11); }
    if (r->sx != -1) { s16 x = r->sx, y = r->sy; u8 b2 = xbit(x - 2) | xbit(x - 1); plot_cmd(y - 2, b2, 11); plot_cmd(y - 1, b2, 11); plot_cmd(y, b2, 11); }
  }
  *rp = R_END;
#ifdef RECMAX
  { u8 used = (u8)(rp - out); if (used > rec_max) rec_max = used; }
#endif
}

static const u32 D6[32] = { 0, 6144, 12288, 18432, 24576, 30720, 36864, 43008, 49152, 55296, 61440, 67584, 73728, 79872,
  86016, 92160, 98304, 104448, 110592, 116736, 122880, 129024, 135168, 141312, 147456, 153600, 159744, 165888, 172032,
  178176, 184320, 190464 };   /* 6144 · i */
static void put24(u8 *d, s32 v) { d[0] = (u8)v; d[1] = (u8)(v >> 8); d[2] = (u8)(v >> 16); }
static s16 wyb; static u8 wlim;    /* the overlay's window: world y of row 0, rows */

/* one pixel group set to an entry (stubs: rare) */
static void plot_slow(s16 y, u8 bits, u8 en) {
  u16 d = (u16)(y - wyb); if (d >= wlim) return;
  u8 i = (u8)d, nb = ~bits;
  om[i] |= bits;
  o0[i] = en & 1 ? o0[i] | bits : o0[i] & nb; o1[i] = en & 2 ? o1[i] | bits : o1[i] & nb;
  o2[i] = en & 4 ? o2[i] | bits : o2[i] & nb;
  rowhit[i >> 3] = 1;
}

static u8 ex_drawn;                     /* something other than posts drawn in the column */
static u8 ex_sep;                       /* a new rail has begun since the last over-span was kept */
/* the posts kept as spans, laid in as the tiles are made: pixels, entry-15 pixels, rows, 1 = over what was drawn
   before it (a later rail's post: over the earlier rails, under its own rail and stubs, which never reach it) */
static u8 ps_n; static u8 ps_bb[4] NOZP, ps_b15[4] NOZP, ps_t[4] NOZP, ps_b[4] NOZP, ps_ov[4] NOZP;
/* a rail after an over-span draws: the over-spans go into the overlay now (they must be under it) */
static void flush_over(void) {
  u8 k = 0;
  for (u8 j = 0; j < ps_n; j++) {
    if (ps_ov[j]) { pf_bb = ps_bb[j]; pf_b15 = ps_b15[j]; pf_i0 = ps_t[j]; pf_i1 = ps_b[j]; post_fill(); continue; }
    ps_bb[k] = ps_bb[j]; ps_b15[k] = ps_b15[j]; ps_t[k] = ps_t[j]; ps_b[k] = ps_b[j]; ps_ov[k] = 0; k++;
  }
  ps_n = k; ex_sep = 0;
}
static u8 any_over;
static const u8 *ex_p;                  /* the recipe's next command (it is drawn over several steps) */
/* a command's cost, in thousands of cycles: a trestle panel's ledgers about n · kmax / 3 (n pixels wide, kmax deep) */
static u8 cmd_w(const u8 *p) {
  u8 c = *p;
  return c == R_RAIL ? 4 : c == R_PANEL ? (u8)(mulu8(p[7], p[9]) / 3) + 1 : 1;
}
/* the cost of the next exec_recipe step: the commands up to the next rail or panel, that one too */
static u8 exec_w(void) {
  u8 w = 1;
  for (const u8 *p = ex_p;;) {
    u8 c = *p; if (c == R_END) return w;
    w += cmd_w(p);
    if (c == R_RAIL || c == R_PANEL) return w;
    p += c == R_SEP ? 1 : c == R_POST ? 7 : 5;
  }
}
static void exec_begin(const u8 *p) { ex_drawn = 0; ps_n = 0; ex_sep = 0; any_over = 0; ex_p = p; }
/* draw the recipe up to and with its next rail or panel (about 4k to 20k cycles): 1 when it is all drawn */
static u8 exec_recipe(void) {
  const u8 *p = ex_p;
  for (;;) {
    u8 cmd = *p++;
    if (cmd == R_END) { ex_p = p - 1; return 1; }
    if (cmd == R_SEP) { if (any_over) ex_sep = 1; continue; }
    if (cmd != R_POST && ex_sep) { flush_over(); any_over = 0; }
    if (cmd == R_RAIL) {
      rc_ys = *(const u8 * const *)p; rc_n = p[2]; rc_bit = p[3]; p += 4;
      if (wyb <= 250) { rc_lim = wlim; rc_base = (u8)(wyb + 2); rail_col(); ex_drawn = 1; }   /* (the rails' y < 248) */
      ex_p = p; return *p == R_END;
    } else if (cmd == R_POST) {
      s16 top = *(const s16 *)(p + 2) - wyb, bot = *(const s16 *)(p + 4) - wyb;
      if (top < 0) top = 0; if (bot > wlim) bot = wlim;
      if (top < bot) {
        /* (an over-span's top rows now: its own rail's ties, drawn after it, can reach them on a slope) */
        if (ex_drawn && ps_n < 4) { s16 m = top + 4 < bot ? top + 4 : bot; pf_bb = p[0]; pf_b15 = p[1]; pf_i0 = (u8)top; pf_i1 = (u8)m; post_fill(); top = m; }
        if (top >= bot) {}
        else if (ps_n < 4) { ps_bb[ps_n] = p[0]; ps_b15[ps_n] = p[1]; ps_t[ps_n] = (u8)top; ps_b[ps_n] = (u8)bot; ps_ov[ps_n] = ex_drawn; if (ex_drawn) any_over = 1; ps_n++; }
        else { pf_bb = p[0]; pf_b15 = p[1]; pf_i0 = (u8)top; pf_i1 = (u8)bot; if (ex_drawn) post_fill(); else post_merge(); }
      }
      p += 6;
    } else if (cmd == R_PANEL) {
      /* p: v (24 bits: y·8192 + 4096 + dY·i0), dY, i0, n, bit, kmax */
      u8 i0 = p[5];
      ln = p[6]; lbit = p[7]; lkmax = p[8]; lodd = i0 & 1; lbase = -wyb;
      s16 l = bg_gy - wyb; llimL = l <= 0 ? 0 : l < wlim ? (u8)l : wlim; l--; llimB = l <= 0 ? 0 : l < wlim ? (u8)l : wlim;
      s32 v = (s32)p[0] | ((s32)p[1] << 8) | ((s32)(s8)p[2] << 16); s16 dY = *(const s16 *)(p + 3);
      s32 d6 = (s32)D6[i0];
      put24(lv, v); put24(lva, v + d6); put24(lvb, v - d6);
      put24(ldy, dY); put24(ldya, (s32)dY + 6144); put24(ldyb, (s32)dY - 6144);
      ledger_col(); ex_drawn = 1;
      p += 9;
      ex_p = p; return *p == R_END;
    } else {   /* R_PLOT */
      plot_slow(*(const s16 *)p, p[2], p[3]); p += 4; ex_drawn = 1;
    }
  }
}

/* ---- streaming ---- */
u8 slL;                                /* the slot of column colL */
u8 bg_sky[NCOL][5] NOZP;               /* per slot column: its bare-sky rows (bit r & 7 of byte r >> 3, MSB first) */
const u8 SKYBIT[8] = { 0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01 };
s16 bg_newcol = -1, bg_newcol2 = -1;    /* the columns whose BAT was written since beam.c last took them */
/* (not inlined: the compiler would otherwise fold the slot's arithmetic into the array indexing as multiplications) */
static __attribute__((noinline)) u8 slot_of(s16 c) { u8 s = (u8)(c - colL) + slL; return s >= NCOL ? s - NCOL : s; }
u16 colbase[NCOL] NOZP;         /* each column slot's first tile (row bg_rtop's) */
static u8 ovr0;                        /* the first world row the track can reach (the overlay's row 0 is ovr0 · 8) */
static u8 ovlim;                       /* the overlay's rows */

u16 mcol[40] __attribute__((section(".bss.mcol")));
u8 gpm[32] NOZP, gp0[32] NOZP, gfull[32] NOZP, gov[32] NOZP;
extern u8 cl_r, cl_end, cl_ovr0, *cl_sky; extern u16 cl_base; void cells(void); void bat_col(void);
extern const u8 *blk_src; extern u8 *blk_dst; extern u16 blk_len; void blk_copy(void);
/* the posts of row group g laid into the overlay under what is there (cells: a group with posts and more) */
void merge_group(u8 g) {
  u8 y0 = g << 3, y1 = y0 + 8;
  for (u8 pass = 0; pass < 2; pass++)          /* the under-spans, then the over-spans */
    for (u8 j = 0; j < ps_n; j++) {
      u8 t = ps_t[j], b = ps_b[j];
      if (ps_ov[j] != pass || (u8)(b - 1) < y0 || (y1 && t >= y1)) continue;
      pf_bb = ps_bb[j]; pf_b15 = ps_b15[j]; pf_i0 = t > y0 ? t : y0;
      pf_i1 = (y1 && b > y1) ? y1 : b;
      if (pass) post_fill(); else post_merge();
    }
}

/* a whole column: every world row has its slot (the world is at most 38 rows: 43 · 38 tiles). In steps (one a frame,
   see bg_update): 0 the column's map and recipe, 1 the track into the overlay, then the tiles CHUNK rows a step, and the BAT */
static s16 job_c; static u8 job_sc, job_r; u8 job_step; extern u8 job_rs, job_re;   /* (job_rs .. job_re - 1: the rows made, bg_redo_rows; in cells.s's zero page) */   /* (job_step, col_top: also amb.c) */
#define JOB_NONE 255
#define BG_IDLE_END 106                       /* (the frame's end, less its blank's work and a margin) */
#define CHUNK 5                               /* tile rows a step */
static u16 bg_w;                                 /* the column's work done so far (thousands of cycles, as chunk_w) */
static u8 bg_colw = 96;                          /* the last column's work: the next one's guess */
static u8 chunk_w(u8 r0) { return r0 >= ovr0 ? 11 : r0 + CHUNK > ovr0 ? 8 : 4; }   /* (rows with the track cost more) */
static u8 step_w(void) { return job_step == 0 ? 13 : job_step == 1 ? exec_w() : chunk_w(job_r); }
static u8 ov0(void) { return job_rs > ovr0 ? job_rs : ovr0; }   /* (the overlay's first row: bg_redo_rows's rows' when below it) */
static void col_step(void) {
  u8 sc = job_sc; s16 c = job_c;
  bg_w += step_w();
  if (job_step == 0) {
    set4(bg_map_bank);
    blk_src = (const u8 *)(WMAP + mulu8((u8)((u16)c % 80u), bg_rows)); blk_dst = (u8 *)mcol; blk_len = (u16)bg_rows * 2; blk_copy();
    { u16 k = (u16)(c - (bg_toff >> 3)) - bg_st_c0;   /* the station's columns (on the track: bg_toff): their rows from its patch */
      if (k < bg_st_n) { set4(bg_st_b); blk_src = (const u8 *)(0x8000 + bg_st_o + mulu8((u8)k, bg_st_nr) * 2); blk_dst = (u8 *)(mcol + bg_st_r0); blk_len = (u16)bg_st_nr * 2; blk_copy(); st_bank = bg_st_tb; } }
    for (u8 i = 0; i < bg_pc_n; i++) {           /* a set piece's columns: the same from its patch, its tiles from its banks */
      u16 k = (u16)c - bg_pc_c0[i];
      if (k < bg_pc_w[i]) { set4(bg_pc_mb); blk_src = (const u8 *)(0x8000 + bg_pc_o[i] + mulu8((u8)k, bg_pc_nr[i]) * 2); blk_dst = (u8 *)(mcol + bg_pc_r0[i]); blk_len = (u16)bg_pc_nr[i] * 2; blk_copy(); st_bank = bg_pc_tb; }
    }
    if (job_re <= ovr0) { job_step = 2; job_r = job_rs; return; }   /* (rows above the track's: no overlay) */
    build_recipe((s16)((u16)c * 8u - (u16)bg_toff), rec); exec_begin(rec);
    job_step = 1;
    return;
  }
  if (job_step == 1) {                            /* (the track: a rail or a trestle panel a step) */
    { u8 o = ov0(); wyb = (s16)o * 8; u16 l = (u16)(job_re - o) << 3; wlim = l < ovlim ? (u8)l : ovlim; }
    if (!exec_recipe()) return;
    /* the posts kept as spans, by overlay row group */
    for (u8 g = 0; g < 32; g++) { gpm[g] = 0; gp0[g] = 0; gfull[g] = 1; gov[g] = 0; }
    for (u8 j = 0; j < ps_n; j++) {
      u8 t = ps_t[j], b = ps_b[j], g0 = t >> 3, g1 = (u8)(b - 1) >> 3;
      for (u8 g = g0; g <= g1; g++) {
        gpm[g] |= ps_bb[j]; gp0[g] |= ps_b15[j]; gov[g] |= ps_ov[j];
        if ((g == g0 && (t & 7)) || (g == g1 && (b & 7))) gfull[g] = 0;
      }
    }
    job_step = 2; job_r = job_rs;
    return;
  }
  /* the tiles, down the column's slots (consecutive), CHUNK rows a step, then the BAT */
  u8 r0 = job_r, r1 = r0 + CHUNK;
  if (r1 > job_re) r1 = job_re;
  /* (cells marks which of them are bare sky: the blank world tile, no track: the flashlight lights those with its own
      tiles) */
  cl_sky = bg_sky[sc];
  if (r0 == bg_rtop) for (u8 i = 0; i < 5; i++) cl_sky[i] = 0;
  vaddr((colbase[sc] + r0 - bg_rtop) << 4);
  cl_r = r0; cl_end = r1; cl_ovr0 = ov0();
  cells();
  if (r1 < job_re) { job_r = r1; return; }
  vinc(0x1000);                                   /* +64 a write: down the column */
  vaddr(((u16)job_rs << 6) | ((u16)c & 63));
  if (job_rs == bg_rtop) { vaddr((u16)c & 63); for (u8 r = bg_rtop; r; r--) vw(0x00FF); }
  cl_base = colbase[sc] + job_rs - bg_rtop; cl_r = job_rs; cl_end = job_re; bat_col();
  if (c <= colR) { bg_newcol2 = bg_newcol; bg_newcol = c; }   /* (the flashlight lights it again; a column made early: as it comes in) */
  vinc(0);
  job_step = JOB_NONE;
  bg_colw = bg_w > 220 ? 220 : (u8)bg_w;
}
static void job_finish(void) { while (job_step != JOB_NONE) col_step(); }
void bg_settle(void) { u8 m4 = get4(); map2(bg_trk_bank); map3(bg_trk_bank + 1); job_finish(); set4(m4); }   /* (a column on its way: finished now) */
static void stream_col(s16 c) { job_finish(); job_c = c; job_sc = slot_of(c); job_step = 0; bg_w = 0; job_rs = bg_rtop; job_re = bg_rows; }
void bg_redo(s16 c) { stream_col(c); }   /* (column c made again, from its first step: the stage card's VRAM back, card.c) */
void bg_redo_rows(s16 c, u8 r0, u8 r1) {   /* (only its rows r0 .. r1 - 1: the stage card's ticket, card5.c; the track's
                                              overlay then only those rows: ov0, all of it read and so left zero, fast.s) */
  stream_col(c); if (r0 < bg_rtop) r0 = bg_rtop; job_rs = r0; job_re = r1;
}
s16 col_top;                               /* the last column begun: colR, or colR + 1 once bg_idle has begun it */

void bg_init(u16 camx, u16 camy) {
  (void)camy; u8 m4 = get4();
  map2(bg_trk_bank); map3(bg_trk_bank + 1);
  const u8 *T = TRK;
  bg_H = ((const u16 *)T)[1]; bg_gy = (s16)bg_H; bg_rows = (u8)((bg_H + 7) >> 3);
  /* the overlay: from the row group above the highest rail (its stubs reach y - 4) to the ground (< 256 rows) */
  u8 ymin = 255; u16 n = *(const u16 *)T; const Rail *R = (const Rail *)(T + 6);
  for (u16 ri = 0; ri < n; ri++) { const u8 *y = T + R[ri].yofs; for (s16 x = R[ri].x0; x < R[ri].x1; x++, y++) if (*y < ymin) ymin = *y; }
  ovr0 = (u8)((ymin - 6) >> 3);
  { s16 l = bg_gy - (s16)ovr0 * 8; ovlim = l > 255 ? 255 : (u8)l; }
  bg_rtop = bg_blank_top < ovr0 ? bg_blank_top : ovr0;
  for (u8 i = 0; i < NCOL; i++) colbase[i] = SLOT0 + (u16)i * (bg_rows - bg_rtop);
  colL = (s16)(camx >> 3) - 1; if (colL < 0) colL = 0; colR = colL + NCOL - 2; slL = (u8)((u16)colL % NCOL);
  job_step = JOB_NONE;
  for (s16 c = colL; c <= colR; c++) { stream_col(c); job_finish(); }
  col_top = colR;
  set4(m4);
}

/* keep the VRAM up with the camera: colL..colR = the screen's columns and one each side (the screen shows the last
   frame's camera while this one streams), and colR + 1 in the last slot when bg_idle has had time for it. A new
   column is streamed a step a call; when the camera needs another before it is done, it is finished at once. */
void bg_update(u16 camx, u16 camy) {
  (void)camy; u8 m4 = get4();   /* (MPR4: the caller's code bank, put back at the end) */
  map2(bg_trk_bank); map3(bg_trk_bank + 1);
  s16 l = (s16)(camx >> 3) - 1; if (l < 0) l = 0;
  if (l > colL) {
    colL++; colR++; if (++slL == NCOL) slL = 0;
    if (col_top < colR) { stream_col(colR); col_top = colR; }               /* (not begun early) */
    else if (job_step == JOB_NONE) { bg_newcol2 = bg_newcol; bg_newcol = colR; }   /* (made early: the flashlight lights it) */
  } else if (l < colL) {
    /* (back: the new colL takes the last slot, colR + 1's; a column begun there early is dropped) */
    if (col_top > colR && job_step != JOB_NONE) job_step = JOB_NONE;
    colL--; colR--; slL = slL ? slL - 1 : NCOL - 1; stream_col(colL); job_finish(); col_top = colR + 1;
  }
  /* a column is about 40k to 130k cycles: done at a steady rate as the camera crosses its 8 px, the work so far at
     least the last column's work (the guess for this one, an eighth more) times the camera's pixels into it over 8
     (when it is not done as the camera reaches the next column, stream_col finishes it then); bg_idle does more when
     the frame has time left */
  if (job_step != JOB_NONE && job_c <= colR) {   /* (colR + 1, begun early: bg_idle only) */
    u16 cred = mulu8(bg_colw + (bg_colw >> 3), (u8)((camx & 7) + 1));
    while (job_step != JOB_NONE && (bg_w << 3) + (step_w() << 2) <= cred) col_step();
  }
  set4(m4);
}
/* at the end of the frame (the sprites and the HUD done): more steps while they fit in what is left of it, so the
   next frames have less to do (spent() counts thousands of cycles; a frame is about 119) */
void bg_idle(void) {
  if (job_step == JOB_NONE && col_top > colR) return;
  u8 m4 = get4();
  map2(bg_trk_bank); map3(bg_trk_bank + 1);
  for (;;) {
    if (job_step == JOB_NONE) {                   /* the next column, early, into the last slot */
      if (col_top > colR || spent() + 13 >= BG_IDLE_END) break;
      col_top = colR + 1; job_c = col_top; job_sc = slot_of(job_c); job_step = 0; bg_w = 0; job_rs = bg_rtop; job_re = bg_rows;
    }
    if (spent() + step_w() >= BG_IDLE_END) break;
    col_step();
  }
  set4(m4);
}
/* (the boss loop, boss.c: the background's x 10240 px back, the columns in VRAM with it: 1280 columns, a whole number
   of the map's 80 and of the BAT's 64) */
__attribute__((section(".rom_bank18"))) void bg_rebase(void) {
  bg_toff -= 10240; colL -= 1280; colR -= 1280; col_top -= 1280; job_c -= 1280;
  if (bg_newcol >= 0) bg_newcol -= 1280;
  if (bg_newcol2 >= 0) bg_newcol2 -= 1280;
}
u16 bg_tiles_end(void) { return SLOT0 + (u16)NCOL * (bg_rows - bg_rtop); }
