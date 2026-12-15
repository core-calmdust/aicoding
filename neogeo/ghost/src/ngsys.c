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
static struct { u16 a, w; } fq[FQ_N]; static volatile u16 fq_n;
void fix_put(u8 col, u8 row, u16 w) {   /* row 0..27 = the screen's 8 px rows */
  u16 n = fq_n;
  if (n >= FQ_N) { wait_vblank(); n = fq_n; }
  fq[n].a = FIXMAP + col * 32 + row + 2; fq[n].w = w; fq_n = n + 1;
}
void fix_clear_now(void) { u16 i; REG_VRAMMOD = 1; REG_VRAMADDR = FIXMAP; for (i = 0; i < 40 * 32; i++) REG_VRAMRW = 0; fq_n = 0; }
static void fix_upload(void) { u16 i, n = fq_n; REG_VRAMMOD = 1; for (i = 0; i < n; i++) { REG_VRAMADDR = fq[i].a; REG_VRAMRW = fq[i].w; } fq_n = 0; }

/* palettes queued for the V-blank (a stage's backdrop palettes go up as it starts) */
static const u16 *pq_src; static u16 pq_dst, pq_n;
void pal_load(u16 pal0, const u16 *w, u16 npal) { pq_src = w; pq_dst = pal0 * 16; pq_n = npal * 16; }
static void pal_upload(void) { if (pq_n) { volatile u16 *d = PALRAM + pq_dst; const u16 *s = pq_src; u16 n = pq_n; while (n--) *d++ = *s++; pq_n = 0; } }

void rom_callback_VBlank(void) {
  u16 l0 = REG_LINE;
  vframe++;
  if (vflag) {   /* the main loop finished its frame: its sprites, palettes and fix cells go up now */
    TM(16,spr_upload());
    TM(17,layers_upload());
    pal_upload();
    TM(18,fix_upload());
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
  for (i = 0; i < 4096; i++) PALRAM[i] = NG_PAL[i];
  REG_CRTFIX = 0;   /* fix tiles from the cartridge */
  REG_VRAMMOD = 1;
  REG_VRAMADDR = SCB2; for (i = 0; i < 512; i++) REG_VRAMRW = 0x0FFF;
  REG_VRAMADDR = SCB3; for (i = 0; i < 512; i++) REG_VRAMRW = 0;
  fix_clear_now();
  spr_init();
  layers_init();
}
void crash(void) { PALRAM[0x1FFF] = 0x4F00; for (;;) { } }
