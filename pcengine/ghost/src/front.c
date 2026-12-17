/* GHOST TRAIN (PC Engine): the screens outside the game (overlay bank 30, its routines fronta.s): the title. Their data
   is in the card's page FRONT_PAGE from bank FRONT_BANK (tools/front.js → build/front.bin, front.h), mapped at 0x4000 and
   0x6000 (MPR2, MPR3: the stage's track's while it runs). Their RAM is the game's for its objects (o0, om): nothing of
   the game runs meanwhile, and a stage's start makes them again. claude/pce-ghost-spec.md §8. */
#pragma clang section text=".rom_bank30" rodata=".rom_bank30.rodata"
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/front.h"
#include "wheel.h"
void far(u8 bank, void (*f)(void));
void hi_digits(void);   /* rec2.c */
/* wheel.c is page code (bank 64 of page 0): the title's page (FRONT_PAGE) set back after */
static void wfar(void (*f)(void)) { *(volatile u8 *)0xFFF0 = 0; far(WH_BANK, f); *(volatile u8 *)(0xFFF0 + FRONT_PAGE) = 0; }
#define PROF (*(volatile u8 *)0x1800)
extern u8 o0[], om[], cur_page;
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern u8 pad, pad_new, front_res; void pad_poll(void);
#include "play.h"
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);   /* fast.s */
void lzv(const u8 *src, u8 *dst);   /* fronta.s */
void lzr(u8 items);
void tcomp(u8 sc, u8 tk, const u8 *p);

#define SATB0 0x7E00
#define SATB1 0x7F00
#define FB(b) (FRONT_BANK + (b))
#define AT(o) ((const u8 *)(0x6000 + (o)))
static const u8 *at3(u8 b, u16 o) { map3(FB(b)); return AT(o); }

/* the title's state (o0) */
typedef struct {
  u16 t, sat;             /* the frame; the sprite table being filled */
  u8 n;                   /* the sprites put this frame */
} Title;
#define Z (*(Title *)o0)

static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }
static void pal_load(u8 b, u16 o, u16 at, u16 n) {   /* n colours from data (b, o) to the VCE from colour at */
  const u8 *p = at3(b, o);
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < n; i++) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}
static void spr(s16 x, s16 y, u16 pat, u16 attr) {
  if (Z.n >= 64) return;
  vw((u16)(y + 64)); vw((u16)(x + 32)); vw(pat); vw(attr); Z.n++;
}

static void title_load(void) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0020);                              /* BAT 128 × 32 */
  *(volatile u8 *)(0xFFF0 + FRONT_PAGE) = 0; cur_page = FRONT_PAGE;
  for (u8 i = 0; i < TI_NCH; i++) lzv(at3(TI_CH_B[i], TI_CH_O[i]), (u8 *)TI_CH_V[i]);
  pal_load(TI_BGPAL_B, TI_BGPAL_O, 0, 256); pal_load(TI_SPPAL_B, TI_SPPAL_O, 256, 256);
  /* the wheel (wheel.c): drawn by the ROM, behind the background */
  WH.mask = TI_WMASK; WH.b0 = TI_W0; WH.b1 = TI_W1; WH.pal = TI_WPAL; WH.hx = 60; WH.hy = 150; wfar(wh_setup); WH.until = 113;   /* (the frame's end: 116.8) */
  vaddr(SATB0); for (u16 i = 0; i < 512; i++) vw(0);
  Z.sat = SATB0;
}

/* a frame's sprites: the sheets and Stella (front first), the flags, the wheel's cells */
static void title_sprites(u16 t, u16 s) {
  wfar(wh_pick);   /* (it may make a step now: before the table's address is set) */
  vaddr(Z.sat); Z.n = 0;
  const u8 *fr = t < 512 ? at3(TI_FR0_B, TI_FR0_O + t * 16) : at3(TI_FR1_B, TI_FR1_O + (t - 512) * 16);
  u8 *e = om; for (u8 i = 0; i < 16; i++) e[i] = fr[i];
  const u8 *lk = at3(TI_LK_B, TI_LK_O);
  for (u8 i = 0; i < 4; i++) {
    s16 x = (s16)(e[i * 4] | (e[i * 4 + 1] << 8)); u8 y = e[i * 4 + 2], l = e[i * 4 + 3];
    const u8 *p = lk + (lk[l * 2] | (lk[l * 2 + 1] << 8)); u8 n = *p++;
    for (u8 j = 0; j < n; j++, p += 5) spr(x + p[0], y + p[1], p[2] | (p[3] << 8), 0x80 | p[4]);
  }
  const u8 *f = at3(TI_FLAGS_B, TI_FLAGS_O);
  for (u8 i = 0; i < TI_NF; i++, f += 4) {
    s16 x = (s16)((f[0] | (f[1] << 8)) - s); if (x < -16) x += 640;
    if (x >= 320) continue;
    u16 w = f[2] | (f[3] << 8), pat = w & 0x0FFF; u8 pl = w >> 12;
    spr(x, 131, pat, pl); spr(x, 147, pat + 2, 0x80 | pl);
  }
  /* the wheel (wheel.c: its step's set, picked before the table's writes began) */
  /* (the wheel's entries last: written again only in the two frames after its set changed, one of each table; the
     tables' other entries clear before them) */
  u8 e0 = 64 - WH.n;
  if (Z.n > e0) WH_SATN = 2;
  else { while (Z.n < e0) { vw(0); vw(0); vw(0); vw(0); Z.n++; } if (WH_SATN) { wfar(wh_sat); WH_SATN--; } }
  vreg(0x13, Z.sat); Z.sat ^= SATB0 ^ SATB1;
}

static void title_bands(u16 s, u8 b) {
  spl_line[0] = 0;   spl_bx[0] = 0;              spl_by[0] = 0;               spl_col[0] = TI_BD0;   /* (the sky's colours) */
  spl_line[1] = 150; spl_bx[1] = s;              spl_by[1] = 158 - 1;         spl_col[1] = TI_BD1;
  spl_line[2] = 200; spl_bx[2] = 320 + (s & 7);  spl_by[2] = 208 + b * 16 - 1; spl_col[2] = 0xFFFF;
  spl_line[3] = 210; spl_bx[3] = 320 + (s & 7);  spl_by[3] = 218 + b * 16 - 1; spl_col[3] = 0;
  spl_line[4] = 216; spl_bx[4] = 0;              spl_by[4] = 216 - 1;         spl_col[4] = 0xFFFF;
  spl_n = 5; spl_ready = 1;
}

/* the title: 1 when the player starts, 0 at its end */
static u8 title(void) {
  title_load(); far(7, hi_digits);   /* (the high scores: the records') */
  vdc_cr = 0x000C; vreg(5, vdc_cr);   /* (the interrupts only: the first frame's work takes some frames, the screen on after it) */
  u16 s = 0; u8 sr = 4, q = 0, qr = 0;   /* (s = ((3 t + 4) / 10) % 640, q = (u8)(8 t / 5): kept as t goes on, no division) */
  for (Z.t = 0; Z.t < TI_T; Z.t++) {
    PROF = 1;
    u16 t = Z.t; u8 r = q - (s & 7), b = t & 1;
    /* the wheel's step (wheel.c: shown with this frame's sprites, the next one made after the blank) */
    WH.want = *at3(TI_STEP_B, TI_STEP_O + t);
    /* the strip with the track, into buffer b */
    vaddr((TI_CB + b * 82) * 16);
    map2(FB(TI_SC_B)); map3(FB((r & 4) ? TI_TK1_B : TI_TK0_B));
    tcomp((u8)(s >> 3), r >> 3, AT(((r & 4) ? TI_TK1_O : TI_TK0_O) + (r & 3) * 2048));
    PROF = 3;
    title_sprites(t, s);
    PROF = 4;
    title_bands(s, b);
#ifdef WHPROF
    PROF = 128 + (spent() >> 1);
#endif
    wfar(wh_work);   /* (the wheel's next step in the time left: not if it turned this frame, the other set still shown) */
    PROF = 2;
    fwait(); tmr_vbl();
    if (!t) { vdc_cr = 0x00CC; vreg(5, vdc_cr); }
    /* PUSH START blinks (shown with this frame) */
    if (!(t & 31)) { const u8 *p = at3(TI_PUSH_B, TI_PUSH_O) + ((t & 32) ? TI_PUSH_N * 2 : 0); vaddr(TI_PUSH_AT); for (u8 i = 0; i < TI_PUSH_N; i++) vw(p[i * 2] | (p[i * 2 + 1] << 8)); }
    pad_poll();
    if ((pad & (P_SEL | P_II)) == (P_SEL | P_II)) { front_res = 2; return 1; }   /* (the debug mode: debug.c) */
    if (pad_new & (P_I | P_RUN)) return 1;
    sr += 3; if (sr >= 10) { sr -= 10; if (++s == 640) s = 0; }
    qr += 8; while (qr >= 5) { qr -= 5; q++; }
  }
  return 0;
}

/* the attract: the title, CAST, BEST 10 round, the title's music on; front_res 1 when the player starts */
u8 front_res; void cast_run(void), scores_run(void);   /* front2.c */
void entry_run(void);   /* entry.c (page code) */
void title_run(void) {
  if (S.score) { *(volatile u8 *)(0xFFF0 + SEL_PAGE) = 0; cur_page = SEL_PAGE; far(65, entry_run); }   /* (after a game: its name's entry) */
  front_res = 0;
  music(MUS_TITLE);
  /* (after a name's entry (entry.c: om[106..107] 0xA5 0x5A): its board's BEST 10 first, its row om[105] blinking) */
  u8 go = om[106] == 0xA5 && om[107] == 0x5A; om[106] = 0;
  if (go) { om[254] = 2 - S.gm; far(21, scores_run); }
  om[105] = 255;
  if (!front_res) for (;;) {
    if (title()) break;
    far(21, cast_run); if (front_res) break;
    far(21, scores_run); if (front_res) break;
  }
  if (front_res != 2) { sfx(SFX_COIN); front_res = 1; }
  *(volatile u8 *)(0xFFF0 + SEL_PAGE) = 0; cur_page = SEL_PAGE;   /* (the select's code is in that page: main.c far(64, select_run)) */
}

/* back to the game's screen setup (stage_load makes the rest) */
void front_leave(void) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0050);                              /* BAT 64 × 64 */
  spl_n = 0;
}
