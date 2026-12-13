/* PETTANTAN! (NEOGEO) — the small runtime: the V-blank (sprites, backdrop cells, fix cells go up there), the pad,
   palettes, the fix layer, helpers. */
#include "md.h"
#include "spr.h"
#include "gfx.h"
#include "game.h"

volatile u16 vframe;
u16 lag;
static volatile u8 vflag;
extern void bg_upload(void);
extern void snd_vblank(void);
u16 vb_lines, vb_max;
#ifdef PERF
u32 tm_acc[24]; volatile u16 vb_spent;
#endif   /* (tests) lines the V-blank's writes took */

/* ---- the fix layer: cells queued for the V-blank ---- */
#define FQ_N 200
static struct { u16 a, w; } fq[FQ_N]; static volatile u16 fq_n;
void fix_put(u8 col, u8 row, u16 w) {   /* row 0..27 = the screen's 8 px rows */
  u16 n = fq_n;
  if (n >= FQ_N) { wait_vblank(); n = fq_n; }
  fq[n].a = FIXMAP + col * 32 + row + 2; fq[n].w = w; fq_n = n + 1;
}
void fix_clear_now(void) { u16 i; REG_VRAMMOD = 1; REG_VRAMADDR = FIXMAP; for (i = 0; i < 40 * 32; i++) REG_VRAMRW = 0; fq_n = 0; }
static void fix_upload(void) { u16 i, n = fq_n; REG_VRAMMOD = 1; for (i = 0; i < n; i++) { REG_VRAMADDR = fq[i].a; REG_VRAMRW = fq[i].w; } fq_n = 0; }

void rom_callback_VBlank(void) {
  u16 l0 = REG_LINE;
  vframe++;
  if (vflag) {   /* the main loop finished its frame: its sprites, cells and HUD go up now */
    /* (the story: its backdrop's changed cells lie high up — the lanterns — and the sprites written last are its text
       box low down, so the cells go first; elsewhere the actors do) */
    if (screen_kind == SK_STORY) { bg_upload(); spr_upload(); } else { spr_upload(); bg_upload(); }
    fix_upload();
    vflag = 0;
    { u16 l1 = REG_LINE; vb_lines = l1 >= l0 ? l1 - l0 : l1 + 264 - l0; if (vb_lines > vb_max) vb_max = vb_lines; }
  } else lag++;
  snd_vblank();
#ifdef PERF
  { u16 l1 = REG_LINE; vb_spent += l1 >= l0 ? l1 - l0 : l1 + 264 - l0; }
#endif
}
void wait_vblank(void) { vflag = 1; while (vflag) { } }

/* ---- pad: the NEOGEO's A jumps (B_B), B blows the fan (B_A), C jumps, D blows; START, SELECT ---- */
u16 pad_h, pad_p, pad_r;
void pad_read(void) {
  u8 j = ~REG_P1CNT, s = ~REG_STATUS_B; u16 v = j & 0x0F, old = pad_h;
  if (j & NGB_A) v |= B_B;
  if (j & NGB_B) v |= B_A;
  if (j & NGB_C) v |= B_C;
  if (j & NGB_D) v |= B_A;
  if (s & 1) v |= B_ST;
  if (s & 2) v |= B_SEL;
  pad_h = v; pad_p = v & ~old; pad_r = old & ~v;
}

void ng_init(void) {
  u16 i;
  for (i = 0; i < 4096; i++) PALRAM[i] = NG_PAL[i];
  REG_CRTFIX = 0;   /* fix tiles from the cartridge */
  REG_VRAMMOD = 1;
  REG_VRAMADDR = SCB2; for (i = 0; i < 512; i++) REG_VRAMRW = 0x0FFF;
  REG_VRAMADDR = SCB3; for (i = 0; i < 512; i++) REG_VRAMRW = 0;
  fix_clear_now();
  spr_init();
}

/* ---- helpers ---- */
u32 rnd32(u32 *seed) { u32 x = *seed; x ^= x << 13; x ^= x >> 17; x ^= x << 5; *seed = x ? x : 0x9E3779B9UL; return *seed; }
s16 isin(u16 a) { extern const s16 SIN256[]; return (s16)(SIN256[(u8)(a >> 2)] >> 6); }
void crash(void) { PALRAM[0x1FFF] = 0x4F00; for (;;) { } }
