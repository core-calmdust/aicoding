/* GHOST TRAIN (NEOGEO) — the small runtime: the V-blank (the sprite list and the fix cells go up there), the pad,
   the palettes, the fix layer. */
#include "md.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"

volatile u16 vframe;
u16 lag;
static volatile u8 vflag;
extern void snd_vblank(void);
u16 vb_lines, vb_max;
#ifdef PERF
u32 tm_acc[24]; volatile u16 vb_spent;
#endif

/* ---- the fix layer: cells queued for the V-blank ---- */
#define FQ_N 1024
typedef struct { u16 a, w; } FixQ;
FixQ fq[FQ_N]; volatile u16 fq_n;   /* (dark.c adds to it straight) */
void fix_put(u8 col, u8 row, u16 w) {   /* row 0..27 = the screen's 8 px rows */
  u16 n = fq_n;
  if (n >= FQ_N) {   /* the queue is full (the dark all changing at once): straight into VRAM now, the V-blank kept out
                        for the two words (a cell drawn a frame early or late on the screen is not seen) */
    u16 sr; __asm__ volatile("move.w %%sr,%0\n\tori.w #0x0700,%%sr" : "=d"(sr));
    REG_VRAMADDR = FIXMAP + col * 32 + row + 2; REG_VRAMRW = w;
    __asm__ volatile("move.w %0,%%sr" : : "d"(sr));
    return;
  }
  fq[n].a = FIXMAP + col * 32 + row + 2; fq[n].w = w; fq_n = n + 1;
}
void fix_clear_now(void) { u16 i; REG_VRAMMOD = 1; REG_VRAMADDR = FIXMAP; for (i = 0; i < 40 * 32; i++) REG_VRAMRW = 0; fq_n = 0; }
static void fix_upload(void) { u16 i, n = fq_n; REG_VRAMMOD = 1; for (i = 0; i < n; i++) { REG_VRAMADDR = fq[i].a; REG_VRAMRW = fq[i].w; } fq_n = 0; }

/* palettes queued for the V-blank (a stage's backdrop palettes go up as it starts). Bank 1 holds the same palettes
   lifted 45 % toward white (game.js: the white over the play while S.flash runs): the screen shows it while
   pal_flash is set. The fix (the HUD, the dark) and the text palettes stay as they are there. */
#define FL0 (32 * 16)            /* the first entry bank 1 lifts */
static const u16 *pq_src; static u16 pq_dst, pq_n;
static const u16 *fl_src; static u16 fl_dst, fl_n;   /* bank 1's copy, lifted a little each V-blank (the RAM has no room for it whole) */
u8 pal_flash;
static u8 FLUT[32];
static u16 lift(u16 w) {
  u8 r = ((w >> 7) & 0x1E) | ((w >> 14) & 1), g = ((w >> 3) & 0x1E) | ((w >> 13) & 1), b = ((w << 1) & 0x1E) | ((w >> 12) & 1);
  r = FLUT[r]; g = FLUT[g]; b = FLUT[b];
  return ((r & 1) << 14) | ((g & 1) << 13) | ((b & 1) << 12) | ((r >> 1) << 8) | ((g >> 1) << 4) | (b >> 1);
}
static const u16 *th_pal;   /* the stage's backdrop palettes (128..254) */
#define DIM0_ (32 * 16)
static u8 pq_lift;
/* palettes into bank 0 at the next V-blank (and lifted into bank 1 after, for the flash: not for the front screens, lift 0) */
void pal_load_l(u16 pal0, const u16 *w, u16 npal, u8 lift) { pq_src = w; pq_dst = pal0 * 16; pq_n = npal * 16; pq_lift = lift; if (pal0 == BG_PAL0) th_pal = w; }
void pal_load(u16 pal0, const u16 *w, u16 npal) { pal_load_l(pal0, w, npal, 1); }
/* ---- the dim of the screens over the ride (K.dim: game.js darkens the play behind the stage clear, CONTINUE?, GAME
   OVER with a dither of '1'): the palettes of what is behind (the actors 32-127, the backdrop 128-255) go toward '1' by
   lv/16, in place in bank 0 (on show: no bank to switch, nothing flickers); the screens' own palettes (5-15) and the
   text's (16-31) stay. The main loop rewrites a share of them each frame (pal_dim_work): they catch up with the level
   over a few frames, a step of 1/16 or so apart where they meet; back at 0 they are the ROM's again. */
u8 pal_dim;                     /* the level wanted (0 none), set by the screens each frame */
static u8 dim_lv; static u16 dim_left, dim_i = DIM0_;   /* the entries still to rewrite at dim_lv, where the next is */
static u8 DL_R[32], DL_G[32], DL_B[32], DTH[256], DTL[256];   /* a colour word's high, low byte -> dimmed (G, B lose their lowest bit) */
void pal_dim_work(void) {
  u16 n, lv = pal_dim;
  if (pal_flash) return;
  if (lv != dim_lv) { u16 v;
    dim_lv = lv; dim_left = 4096 - DIM0_;
    for (v = 0; v < 32; v++) { DL_R[v] = v + (s8)(((s16)(DIM_KR - v) * (s16)lv + 8) >> 4); DL_G[v] = v + (s8)(((s16)(DIM_KG - v) * (s16)lv + 8) >> 4); DL_B[v] = v + (s8)(((s16)(DIM_KB - v) * (s16)lv + 8) >> 4); }
    for (v = 0; v < 256; v++) { u8 r = DL_R[((v & 15) << 1) | ((v >> 6) & 1)];
      DTH[v] = (v & 0x80) | ((r & 1) << 6) | (r >> 1);
      DTL[v] = ((DL_G[(v >> 3) & 0x1E] >> 1) << 4) | (DL_B[(v & 15) << 1] >> 1); } }
  if (!dim_left) return;
  for (n = 0; n < 16 && dim_left; n++, dim_left -= 16) {   /* 16 palettes a frame: the whole of 32-255 in 14 frames (32 took 20 lines of the frames the cards came in on) */
    u16 k, i = dim_i; volatile u16 *d = PALRAM + i; const u16 *s = i >= BG_PAL0 * 16 && i < 255 * 16 && th_pal ? th_pal + (i - BG_PAL0 * 16) : NG_PAL + i;
    if (lv) for (k = 16; k; k--) { u16 w = *s++; *d++ = ((u16)DTH[w >> 8] << 8) | DTL[w & 255]; }
    else for (k = 16; k; k--) *d++ = *s++;
    i += 16; if (i >= 4096) i = DIM0_;
    dim_i = i;
  }
}
static void pal_upload(void) {
  if (pq_n) { volatile u16 *d = PALRAM + pq_dst; const u16 *s = pq_src; u16 n = pq_n;
    REG_PALBANK0 = 0; while (n--) *d++ = *s++;
    fl_src = pq_src; fl_dst = pq_dst; fl_n = pq_lift ? pq_n : 0; pq_n = 0; pal_flash = 0; if (dim_lv) dim_left = 4096 - DIM0_; }
  else if (fl_n) { volatile u16 *d = PALRAM + fl_dst; const u16 *s = fl_src; u16 n = fl_n > 16 ? 16 : fl_n;   /* (a palette a V-blank: bank 1 shows while it is written, so this has to end before the screen starts) */
    fl_src += n; fl_dst += n; fl_n -= n;
    REG_PALBANK1 = 0; while (n--) *d++ = lift(*s++);
    if (fl_n) pal_flash = 0; }
  if (pal_flash) REG_PALBANK1 = 0; else REG_PALBANK0 = 0;
}

/* ---- the P ROM's banks (0x200000-0x2FFFFF): bank 0 the art's tables (data/..__bank.c files), bank 1 the front screens'
   (data/bank1/scrfront.c). The main loop takes bank 1 in only while it builds a front screen's sprite list (scr_front);
   the V-blank puts in the bank of the list it uploads (vb_bank) for the sprites, bank 0 for the rest, and leaves the
   bank as it found it */
#define BANKREG (*(volatile u16 *)0x2FFFF0)
u8 bank_cur, vb_bank; static u8 vb_last;
void bank_set(u8 b) { bank_cur = b; BANKREG = b; }
void rom_callback_VBlank(void) {
  u16 l0 = REG_LINE;
  vframe++;
  if (vflag) {   /* the main loop finished its frame: its sprites, palettes and fix cells go up now */
    pal_upload();   /* (first: the copy into the lifted bank shows that bank while it writes, so it must end inside the V-blank) */
    if (vb_bank != vb_last) {   /* (a column's tiles are kept by where they come from: the same address in the other bank is other tiles) */
      extern const u16 *spr_ce[]; u16 i; for (i = 0; i < MAX_COLS; i++) spr_ce[i] = (const u16 *)1;
      vb_last = vb_bank; }
    if (vb_bank != bank_cur) BANKREG = vb_bank;
    TMV(16,spr_upload());
    if (vb_bank) BANKREG = 0;
    TMV(17,layers_upload());
    TMV(18,fix_upload());
    if (bank_cur) BANKREG = bank_cur;
    vflag = 0;
    { u16 l1 = REG_LINE; vb_lines = l1 >= l0 ? l1 - l0 : l1 + 264 - l0; if (vb_lines > vb_max) vb_max = vb_lines; }
  } else lag++;
  snd_vblank();
#ifdef PERF
  { u16 l1 = REG_LINE; vb_spent += l1 >= l0 ? l1 - l0 : l1 + 264 - l0; }
#endif
}
void wait_vblank(void) { vflag = 1; while (vflag) { } }

/* ---- pad: A / C jump, B / D light, START, SELECT ---- */
u16 pad_h, pad_p, pad_r;
void pad_read(void) {
  u8 j = ~REG_P1CNT, s = ~REG_STATUS_B; u16 v = j & 0x0F, old = pad_h;
  if (j & (NGB_A | NGB_C)) v |= B_JUMP;
  if (j & (NGB_B | NGB_D)) v |= B_LIGHT;
  if (s & 1) v |= B_ST;
  if (s & 2) v |= B_SEL;
  pad_h = v; pad_p = v & ~old; pad_r = old & ~v;
}

void ng_init(void) {
  u16 i;
  for (i = 0; i < 32; i++) FLUT[i] = i + (((31 - i) * 115) >> 8);
  REG_PALBANK1 = 0; for (i = 0; i < 4096; i++) PALRAM[i] = i >= FL0 ? lift(NG_PAL[i]) : NG_PAL[i];
  REG_PALBANK0 = 0; for (i = 0; i < 4096; i++) PALRAM[i] = NG_PAL[i];
  REG_CRTFIX = 0;   /* fix tiles from the cartridge */
  REG_LSPCMODE = 1 << 8;   /* the tiles the hardware steps through itself (the rain, ngamb.js): a step every 2 frames */
  REG_VRAMMOD = 1;
  REG_VRAMADDR = SCB2; for (i = 0; i < 512; i++) REG_VRAMRW = 0x0FFF;
  REG_VRAMADDR = SCB3; for (i = 0; i < 512; i++) REG_VRAMRW = 0;
  fix_clear_now();
  spr_init();
  layers_init();
}
void crash(void) { PALRAM[0x1FFF] = 0x4F00; for (;;) { } }
