/* GHOST TRAIN (PC Engine) — the main loop: the stage, the cart, the camera, the screen's bands.
   Memory: MPR2/3 the stage's track (bg.c, phys.c rail_below), MPR4 the code bank of the part of the game running
   (overlays, far()) or for a moment a data bank, MPR5-7 the fixed code. */
#define PCE_CONFIG_IMPLEMENTATION
#include <pce.h>
#include "hw.h"
#include "bg.h"
#include "spr.h"
#include "game.h"
#include "../build/data.h"
PCE_ROM_FIXED_BANK_SIZE(3);
/* the overlay banks (physical 3-7), each mapped at 0x8000 */
asm(".global __rom_bank3\n.global __rom_bank3_size\n.equ __rom_bank3, (4 << 13)\n.equ __rom_bank3_size, (1 << 13)\n");
asm(".global __rom_bank4\n.global __rom_bank4_size\n.equ __rom_bank4, (4 << 13)\n.equ __rom_bank4_size, (1 << 13)\n");
asm(".global __rom_bank5\n.global __rom_bank5_size\n.equ __rom_bank5, (4 << 13)\n.equ __rom_bank5_size, (1 << 13)\n");
asm(".global __rom_bank6\n.global __rom_bank6_size\n.equ __rom_bank6, (4 << 13)\n.equ __rom_bank6_size, (1 << 13)\n");
asm(".global __rom_bank7\n.global __rom_bank7_size\n.equ __rom_bank7, (4 << 13)\n.equ __rom_bank7_size, (1 << 13)\n");

#define XOFF 640                  /* the background's world x = the course's x + 640 (tools/trackbin.js) */
#define PY 16                     /* the world's first screen line */
#define PH 212                    /* its height on screen */
#define CARTX 100

u16 vdc_cr;
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern const u8 *blk_src; extern u8 *blk_dst; extern u16 blk_len; void blk_copy(void);
#define PROF (*(volatile u8 *)0x1800)

/* a call into an overlay bank: maps it at 0x8000 for the call, then puts back the caller's */
__attribute__((noinline)) void far(u8 bank, void (*f)(void)) { u8 s = get4(); set4(bank); f(); set4(s); }

static void wait_vbl(void) { u8 f = vbl_count; while (f == vbl_count) ; }

/* colours to the VCE from ROM (bank, offset), at colour `at`; the interrupt also writes the VCE: none meanwhile */
static void rom_to_vce(u8 bank, u16 ofs, u16 len, u16 at) {
  u8 m4 = get4(); set4(bank);
  const u8 *p = (const u8 *)(0x8000 + ofs);
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < len; i += 2) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
  set4(m4);
}

/* the RAM routines (fast.s, in .data): copied here byte by byte (the library's own copy is a block transfer with its
   source and destination swapped, so .data would stay empty) */
extern u8 __data_start[], __data_load_start[], __data_size[];
static void copy_data(void) {
  volatile u8 *d = __data_start; const volatile u8 *s = __data_load_start;
  for (u16 n = (u16)__data_size; n; n--) *d++ = *s++;
}

/* the pad: bits 0-3 up right down left, 4 I, 5 II, 6 SELECT, 7 RUN (1 = held) */
static u8 pad_read(void) {
  PAD = 1; PAD = 3; PAD = 1;
  __asm__ volatile("nop\n nop\n nop\n nop\n nop\n nop\n nop\n nop\n nop");
  u8 d = PAD & 15;
  PAD = 0;
  __asm__ volatile("nop\n nop\n nop\n nop\n nop\n nop\n nop\n nop\n nop");
  u8 b = PAD & 15;
  return (u8)~(d | (b << 4));
}
#define P_U 1
#define P_R 2
#define P_D 4
#define P_L 8
#define P_I 16
#define P_II 32
#define P_SEL 64
#define P_RUN 128
u8 pad, pad_prev, pad_new;

/* ---------------- the game's state ---------------- */
Cart C;
s32 cam_x, cam_y;                 /* the camera (16.16, the course's coordinates) */
u16 frame;
volatile u16 camx, camy;                 /* the background's camera this frame (world px: x + XOFF), for the test tools */
static u8 cur_world, bands_b, nbands; static u16 bands_o;
static u16 H;

static void stage_load(u8 n) {
  const LevelDesc *ld = &LEVEL[n]; const WorldDesc *w = &WORLD[ld->world];
  vdc_cr = 0; vreg(5, 0);                                   /* the screen off while the world comes in */
  u8 m4 = get4();
  set4(ld->lvl_b); blk_src = (const u8 *)(0x8000 + ld->lvl_o); blk_dst = lvl; blk_len = ld->lvl_len; blk_copy();
  set4(m4);
  bg_trk_bank = ld->trk_b; bg_map_bank = w->map_b; bg_map_ofs = w->map_o; wt_bank = w->tiles_b;
  cur_world = ld->world; bg_blank_top = w->blank_top; bands_b = w->bands_b; bands_o = w->bands_o; nbands = w->nbands; H = w->H;
  rom_to_vce(w->pal_b, w->pal_o, 480, 0);
  rom_to_vce(D_SPAL_BANK, D_SPAL_OFS, 512, 256);
  map2(bg_trk_bank); map3(bg_trk_bank + 1);
  lvl_speeds(1, 0);
  cart_new(&C, -200);
  cam_x = C.x - ((s32)CARTX << FX);
  { s16 ty = PX(C.y) - 140; if (ty > (s16)H - PH) ty = (s16)H - PH; if (ty < 0) ty = 0; cam_y = (s32)ty << FX; }
  bg_init((u16)(PX(cam_x + (FX_HALF)) + XOFF), (u16)PX(cam_y + FX_HALF));
  spr_init(bg_tiles_end());
  vdc_cr = 0x00CC; vreg(5, vdc_cr);
}

/* the camera (game.js stepCam): ahead of the cart by its speed, eased; up and down with it inside the world */
static void step_cam(void) {
  s32 tx = C.x - ((s32)CARTX << FX) + (C.vx - V(1.6)) * 18;
  cam_x += ((tx - cam_x) >> 4) * 492 >> 8;                 /* × 0.12 */
  s16 ty = PX(C.y) - 132; if (ty > (s16)H - PH) ty = (s16)H - PH; if (ty < 0) ty = 0;
  cam_y += ((((s32)ty << FX) - cam_y) >> 4) * 328 >> 8;     /* × 0.08 */
}

static u8 game_in(void) {
  u8 in = 0;
  if (pad & P_U) in |= IN_U;
  if (pad & P_D) in |= IN_D;
  if (pad & P_L) in |= IN_L;
  if (pad & P_R) in |= IN_R;
  if (pad_new & P_I) in |= IN_JP;
  if (pad & P_I) in |= IN_JH;
  return in;
}

static u8 blink_at(u16 f) { u16 k = f % 420; return (k >= 70 && k < 78) || (k >= 200 && k < 208) || (k >= 214 && k < 222) || (k >= 330 && k < 338); }

static void draw_cart(s16 sx, s16 sy) {
  u8 air = C.rail < 0, bl = blink_at(frame);
  u8 id = air ? (bl ? SP_LUMI_JUMP_BLINK : SP_LUMI_JUMP) : bl ? SP_LUMI_BLINK : SP_LUMI;
  s16 bob = ((frame >> 3) & 1) && !air && C.vx > V(2) ? 1 : 0;
  s16 x = sx, y = sy - 7;
  spr_put(id, x - 15, y - 21 - air + bob, SA_FRONT);
  spr_put(((frame >> 2) & 1) && !air ? SP_CART1 : SP_CART0, x - 16, y - 7, SA_FRONT);
}

/* the screen's bands for the next frame: the HUD, the world (its backdrop colour band by band), the HUD below */
static void bands(u16 bx, u16 by) {
  u8 n = 0;
  spl_line[n] = 0; spl_bx[n] = 0; spl_by[n] = HUDROW * 8; spl_col[n] = 0; n++;
  spl_line[n] = PY; spl_bx[n] = bx & 511; spl_by[n] = by - 1; spl_col[n] = 0xFFFF; n++;
  u8 m4 = get4(); set4(bands_b);
  const u16 *bd = (const u16 *)(0x8000 + bands_o);
  u16 col = bd[1];
  for (u8 i = 1; i < nbands; i++) {
    u16 y = bd[i * 2];
    if (y <= by) { col = bd[i * 2 + 1]; continue; }
    if (y >= by + PH) break;
    spl_line[n] = PY + (u8)(y - by); spl_bx[n] = bx & 511; spl_by[n] = y - 1; spl_col[n] = bd[i * 2 + 1]; n++;
  }
  spl_col[1] = col;
  set4(m4);
  spl_line[n] = PY + PH; spl_bx[n] = 0; spl_by[n] = HUDROW * 8 + 16 - 1; spl_col[n] = 0; n++;
  spl_n = n;
  spl_ready = 1;
}

int main(void) {
  __asm__ volatile("sei");
  copy_data();
  IRQ_DIS = 0x07;
  VCE_CTRL = 1;
  vreg(5, 0);
  vreg(9, 0x0050);                      /* BAT 64×64 */
  vreg(0x0A, 0x0503); vreg(0x0B, 0x0627); vreg(0x0C, 0x0C02); vreg(0x0D, 239); vreg(0x0E, 0x000C);
  vdc_cr = 0;
  vaddr(0); for (u16 i = 0; i < 0x8000; i++) vw(0);
  vreg(0x0F, 0x0010);                   /* the sprite table: DMA at every blank */
  spr_bank0 = D_SPAT_BANK;
  IRQ_DIS = 0x05;
  __asm__ volatile("cli");
  stage_load(STAGE0);
  for (;;) {
    PROF = 1;
    pad_prev = pad; pad = pad_read(); pad_new = pad & ~pad_prev;
    frame++;
    cart_step(&C, game_in());
    if (C.inv) C.inv--;
    step_cam();
    s16 cx = PX(cam_x + FX_HALF), cy = PX(cam_y + FX_HALF);
    camx = (u16)(cx + XOFF); camy = (u16)cy;
    bg_update((u16)(cx + XOFF), (u16)cy);
#ifndef BGTEST
    draw_cart(PX(C.x + FX_HALF) - cx, PX(C.y + FX_HALF) - cy + PY);
#endif
    spr_end();
    bands((u16)(cx + XOFF), (u16)cy);
    PROF = 2;
    wait_vbl();
  }
}
