/* GHOST TRAIN (PC Engine) — the main loop: the stage, the cart, the camera, the screen's bands.
   Memory: MPR2/3 the stage's track (bg.c, phys.c rail_below), MPR4 the code bank of the part of the game running
   (overlays, far()) or for a moment a data bank, MPR5-7 the fixed code. */
#define PCE_CONFIG_IMPLEMENTATION
#include <pce.h>
#include "hw.h"
#include "bg.h"
#include "spr.h"
#include "play.h"
#include "snd.h"
#include "../build/dataaddr.h"
extern u8 desc_n; void desc_get(void);   /* desc.c (bank 15): the level's and world's descriptions into scratch[] */
extern u8 scratch[], om[], o0[], o1[];   /* (bg.c: the track's overlay) */
#include "../build/defs.h"
#define CLRSEC
#include "../build/clear.h"
#include "boss.h"
PCE_ROM_FIXED_BANK_SIZE(3);
/* the overlay banks (physical 3-17), each mapped at 0x8000 */
asm(".global __rom_bank3\n.global __rom_bank3_size\n.equ __rom_bank3, (4 << 13)\n.equ __rom_bank3_size, (1 << 13)\n");
asm(".global __rom_bank4\n.global __rom_bank4_size\n.equ __rom_bank4, (4 << 13)\n.equ __rom_bank4_size, (1 << 13)\n");
asm(".global __rom_bank5\n.global __rom_bank5_size\n.equ __rom_bank5, (4 << 13)\n.equ __rom_bank5_size, (1 << 13)\n");
asm(".global __rom_bank6\n.global __rom_bank6_size\n.equ __rom_bank6, (4 << 13)\n.equ __rom_bank6_size, (1 << 13)\n");
asm(".global __rom_bank7\n.global __rom_bank7_size\n.equ __rom_bank7, (4 << 13)\n.equ __rom_bank7_size, (1 << 13)\n");
asm(".global __rom_bank8\n.global __rom_bank8_size\n.equ __rom_bank8, (4 << 13)\n.equ __rom_bank8_size, (1 << 13)\n");
asm(".global __rom_bank9\n.global __rom_bank9_size\n.equ __rom_bank9, (4 << 13)\n.equ __rom_bank9_size, (1 << 13)\n");
asm(".global __rom_bank10\n.global __rom_bank10_size\n.equ __rom_bank10, (4 << 13)\n.equ __rom_bank10_size, (1 << 13)\n");
asm(".global __rom_bank11\n.global __rom_bank11_size\n.equ __rom_bank11, (4 << 13)\n.equ __rom_bank11_size, (1 << 13)\n");
asm(".global __rom_bank12\n.global __rom_bank12_size\n.equ __rom_bank12, (4 << 13)\n.equ __rom_bank12_size, (1 << 13)\n");
asm(".global __rom_bank13\n.global __rom_bank13_size\n.equ __rom_bank13, (4 << 13)\n.equ __rom_bank13_size, (1 << 13)\n");
asm(".global __rom_bank14\n.global __rom_bank14_size\n.equ __rom_bank14, (4 << 13)\n.equ __rom_bank14_size, (1 << 13)\n");
asm(".global __rom_bank15\n.global __rom_bank15_size\n.equ __rom_bank15, (4 << 13)\n.equ __rom_bank15_size, (1 << 13)\n");
asm(".global __rom_bank16\n.global __rom_bank16_size\n.equ __rom_bank16, (4 << 13)\n.equ __rom_bank16_size, (1 << 13)\n");
asm(".global __rom_bank17\n.global __rom_bank17_size\n.equ __rom_bank17, (4 << 13)\n.equ __rom_bank17_size, (1 << 13)\n");
asm(".global __rom_bank18\n.global __rom_bank18_size\n.equ __rom_bank18, (4 << 13)\n.equ __rom_bank18_size, (1 << 13)\n");
asm(".global __rom_bank19\n.global __rom_bank19_size\n.equ __rom_bank19, (4 << 13)\n.equ __rom_bank19_size, (1 << 13)\n");
asm(".global __rom_bank20\n.global __rom_bank20_size\n.equ __rom_bank20, (4 << 13)\n.equ __rom_bank20_size, (1 << 13)\n");
asm(".global __rom_bank21\n.global __rom_bank21_size\n.equ __rom_bank21, (4 << 13)\n.equ __rom_bank21_size, (1 << 13)\n");
asm(".global __rom_bank22\n.global __rom_bank22_size\n.equ __rom_bank22, (4 << 13)\n.equ __rom_bank22_size, (1 << 13)\n");
asm(".global __rom_bank23\n.global __rom_bank23_size\n.equ __rom_bank23, (4 << 13)\n.equ __rom_bank23_size, (1 << 13)\n");
asm(".global __rom_bank24\n.global __rom_bank24_size\n.equ __rom_bank24, (4 << 13)\n.equ __rom_bank24_size, (1 << 13)\n");
asm(".global __rom_bank25\n.global __rom_bank25_size\n.equ __rom_bank25, (4 << 13)\n.equ __rom_bank25_size, (1 << 13)\n");
asm(".global __rom_bank26\n.global __rom_bank26_size\n.equ __rom_bank26, (4 << 13)\n.equ __rom_bank26_size, (1 << 13)\n");
asm(".global __rom_bank27\n.global __rom_bank27_size\n.equ __rom_bank27, (4 << 13)\n.equ __rom_bank27_size, (1 << 13)\n");
asm(".global __rom_bank28\n.global __rom_bank28_size\n.equ __rom_bank28, (4 << 13)\n.equ __rom_bank28_size, (1 << 13)\n");
asm(".global __rom_bank29\n.global __rom_bank29_size\n.equ __rom_bank29, (4 << 13)\n.equ __rom_bank29_size, (1 << 13)\n");
asm(".global __rom_bank30\n.global __rom_bank30_size\n.equ __rom_bank30, (4 << 13)\n.equ __rom_bank30_size, (1 << 13)\n");
asm(".global __rom_bank31\n.global __rom_bank31_size\n.equ __rom_bank31, (4 << 13)\n.equ __rom_bank31_size, (1 << 13)\n");
asm(".global __rom_bank32\n.global __rom_bank32_size\n.equ __rom_bank32, (4 << 13)\n.equ __rom_bank32_size, (1 << 13)\n");
asm(".global __rom_bank33\n.global __rom_bank33_size\n.equ __rom_bank33, (4 << 13)\n.equ __rom_bank33_size, (1 << 13)\n");
asm(".global __rom_bank34\n.global __rom_bank34_size\n.equ __rom_bank34, (4 << 13)\n.equ __rom_bank34_size, (1 << 13)\n");
asm(".global __rom_bank64\n.global __rom_bank64_size\n.equ __rom_bank64, (4 << 13)\n.equ __rom_bank64_size, (1 << 13)\n");   /* (the card's page 0: tools/rom.py) */
asm(".global __rom_bank65\n.global __rom_bank65_size\n.equ __rom_bank65, (4 << 13)\n.equ __rom_bank65_size, (1 << 13)\n");   /* (the card's page 0: tools/rom.py) */
asm(".global __rom_bank66\n.global __rom_bank66_size\n.equ __rom_bank66, (4 << 13)\n.equ __rom_bank66_size, (1 << 13)\n");   /* (the card's page 0: tools/rom.py) */
asm(".global __rom_bank67\n.global __rom_bank67_size\n.equ __rom_bank67, (4 << 13)\n.equ __rom_bank67_size, (1 << 13)\n");   /* (the card's page 0: tools/rom.py) */
asm(".global __rom_bank68\n.global __rom_bank68_size\n.equ __rom_bank68, (4 << 13)\n.equ __rom_bank68_size, (1 << 13)\n");   /* (the card's page 0: tools/rom.py) */


u16 vdc_cr;
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern const u8 *blk_src; extern u8 *blk_dst; extern u16 blk_len; void blk_copy(void);
#define PROF (*(volatile u8 *)0x1800)

/* a call into an overlay bank: maps it at 0x8000 for the call, then puts back the caller's */
__attribute__((noinline)) void far(u8 bank, void (*f)(void)) { u8 s = get4(); set4(bank); f(); set4(s); }

u8 tmr_last;
/* tmr_start(), spent(): sndrv.s (the time from the sound interrupt's count and the timer's counter) */
static void wait_vbl(void) { u8 f = vbl_count; while (f == vbl_count) ; }

/* colours to the VCE from ROM (bank, offset), at colour `at`; the interrupt also writes the VCE: none meanwhile */
__attribute__((noinline)) static void rom_to_vce(u8 bank, u16 ofs, u16 len, u16 at) {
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
u8 pad, pad_prev, pad_new;
void pad_poll(void) { pad_prev = pad; pad = pad_read(); pad_new = pad & ~pad_prev; }

/* ---------------- the game's state ---------------- */
State S NOZP;
Cart C;
s32 cam_x, cam_y;                 /* the camera (16.16, the course's coordinates) */
u16 frame;
u8 bm_pals; u16 bm_vce[8 * 16] NOZP __attribute__((used));   /* (used: beam_pals names it in assembly) */ u8 bm_dirty;   /* the flashlight's (beam.c) */
void beam_init(void); void beam_step(void);
/* the flashlight's lit palettes to the VCE (at the top of the frame, in the blank) */
static void beam_pals(void) {
  if (!bm_dirty) return;
  bm_dirty = 0; u8 k = bm_pals;
  /* (a block transfer to the VCE's data port, its two bytes in turn: about 1.6k cycles for the 128 colours; a loop
      here took 15k, past the blank and into the bands, the interrupts held off: the raster lost its place) */
  __asm__ volatile("sei");
  VCE_ALO = (u8)(k << 4); VCE_AHI = 0;
  if (k >= 4) __asm__ volatile(".byte 0xE3\n.word bm_vce\n.word 0x0404\n.word 256" ::: "memory");
  else if (k == 3) __asm__ volatile(".byte 0xE3\n.word bm_vce\n.word 0x0404\n.word 192" ::: "memory");
  else if (k == 2) __asm__ volatile(".byte 0xE3\n.word bm_vce\n.word 0x0404\n.word 128" ::: "memory");
  else __asm__ volatile(".byte 0xE3\n.word bm_vce\n.word 0x0404\n.word 64" ::: "memory");
  __asm__ volatile("cli");
}
s16 gspd; u16 cap_mul;
u32 hiscore = 50000;
const u8 *lvx, *lvr, *lvs;
_Static_assert(LVL_RAM <= LVL_MAX, "lvl too small for packall's LVL_RAM");
extern u16 hud_t0;
void play_start(u8 fresh); void play_step(void); extern u8 play_result;
void view_draw(void); void hud_init(void); void hud_step(void);
volatile u16 camx, camy;                 /* the background's camera this frame (world px: x + XOFF), for the test tools */
u8 cur_world, cur_page; u8 bands_b, nbands; u16 bands_o;   /* (beam2.c: the light's sky colours by band) */
u8 cur_pal_b; u16 cur_pal_o;             /* the world's palettes in ROM (clear.c dims them) */
/* the screens' dim (clear.c): a colour blended lv/16 toward the dark (game.js K.dim lays a dither of colour 1) */
u8 dim_lv;
u8 dk_lv, dk_r[8], dk_b[8]; u16 dk_g[8];   /* (each channel's 8 values at dk_lv) */
u16 dim_col(u16 c) {
  if (!dim_lv) return c;
  if (dk_lv != dim_lv) {
    s8 l = (s8)((dk_lv = dim_lv) & 15), wh = dim_lv & 0x80, bk = dim_lv & 0x20;   /* (bit 7: toward white, flash.c; bit 5: toward black, dark.c) */
    for (s8 v = 0; v < 8; v++) {
      dk_g[v] = (u16)(u8)(v + (s8)((((wh ? 7 : bk ? 0 : DK_G) - v) * l + 8) >> 4)) << 6;
      dk_r[v] = (u8)(v + (s8)((((wh ? 7 : bk ? 0 : DK_R) - v) * l + 8) >> 4)) << 3;
      dk_b[v] = (u8)(v + (s8)((((wh ? 7 : bk ? 0 : DK_B) - v) * l + 8) >> 4));
    }
  }
  u8 lo = (u8)c, hi = (u8)(c >> 8);
  return dk_g[(u8)(hi << 2 | lo >> 6) & 7] | dk_r[(lo >> 3) & 7] | dk_b[lo & 7];
}
static u16 H;
extern u16 wsk_c0; void wsk_init(void);   /* (view2.c) */

static void play_start1(void) { play_start(1); }
/* a block transfer (blk_src/dst/len) from bank b at 0x8000 (for code in a bank: it must not map over itself) */
__attribute__((noinline)) static void blk_far(u8 b) { u8 s = get4(); set4(b); blk_copy(); set4(s); }
/* the stage's loading, in overlay bank 15 (the fixed bank is full): its bank switches are in fixed-bank functions */
u8 sl_n;   /* (also tut.c: a lesson's reload) */
void tut_begin(void), tut_bands(void);   /* (tut2.c, tuta.s) */
static u8 scr_on_next;   /* the screen on at the top of the loop's n-th turn from here (the first turns' bands, sprites and
                            tiles not all made yet: two showed rubbish) */
void moon_init(void), moon_frame(void); extern u8 moon_n; extern u16 moon_pal_o, moon_rpal_o;   /* (moon.c) */
__attribute__((noinline, section(".rom_bank15"))) void stage_load_b(void) {
  desc_n = sl_n; far(15, desc_get); const LevelDesc *ld = (const LevelDesc *)scratch; const WorldDesc *w = (const WorldDesc *)(scratch + sizeof(LevelDesc));
  vdc_cr = 0; vreg(5, 0);                                   /* the screen off while the world comes in */
  { u8 i = 0; do { om[i] = 0; o0[i] = 0; o0[256 + i] = 0; o1[i] = 0; } while (++i); }   /* (the track's overlay empty: the screens
                                                                   between stages borrow it; bg.c) */
  cur_page = ld->page; *(volatile u8 *)(0xFFF0 + ld->page) = 0;   /* (its page of the 20 Mbit card at 0x40-0x7F: tools/packall.py) */
  blk_src = (const u8 *)(0x8000 + ld->lvl_o); blk_dst = lvl; blk_len = ld->lvl_len; blk_far(ld->lvl_b);
  bg_trk_bank = ld->trk_b; bg_map_bank = w->map_b; bg_map_ofs = w->map_o; wt_bank = w->tiles_b;
  bg_st_tb = ST_TILES_BANK; bg_pc_n = w->pc_n; bg_pc_tb = w->pc_tb; bg_pc_mb = w->pc_mb;
  for (u8 i = 0; i < NPC; i++) { bg_pc_c0[i] = w->pc_c0[i]; bg_pc_w[i] = w->pc_w[i]; bg_pc_r0[i] = w->pc_r0[i]; bg_pc_nr[i] = w->pc_nr[i]; bg_pc_o[i] = w->pc_o[i]; }
  bg_st_b = ld->st_b; bg_st_o = ld->st_o; bg_st_c0 = ld->st_c0; bg_st_n = ld->st_n; bg_st_r0 = ld->st_r0; bg_st_nr = ld->st_nr;
  boss_bank = w->boss_b;
  cur_world = ld->world; bg_blank_top = w->blank_top; bands_b = w->bands_b; bands_o = w->bands_o; nbands = w->nbands; H = w->H;
  lvx = (const u8 *)ld->lvx;
  lvr = LV(LH_ORAILS) < ld->lvl_len ? lvl : lvx; lvs = LV(LH_OSEGS) < ld->lvl_len ? lvl : lvx;
  rom_to_vce(w->pal_b, w->pal_o, 480, 0); bm_pals = w->pals; cur_pal_b = w->pal_b; cur_pal_o = w->pal_o; dim_lv = 0;
  rom_to_vce(D_SPAL_BANK, D_SPAL_OFS, 512, 256);
  map2(bg_trk_bank); map3(bg_trk_bank + 1);
  lvl_speeds(S.bonus || S.tut ? 1 : S.round, S.gm == 1);   /* (the lessons and the parade at the first round's speeds) */
  far(3, play_start1);
  bg_toff = 0; bg_init((u16)(PX(cam_x + (FX_HALF)) + XOFF), (u16)PX(cam_y + FX_HALF));
  camx = (u16)(PX(cam_x + (FX_HALF)) + XOFF);
  hud_t0 = bg_tiles_end();
  wsk_c0 = (hud_t0 + 120 + 3) >> 2; spr_init((wsk_c0 + 5) << 2); far(13, wsk_init);   /* (the wheels' sparks' 5 cells: view2.c) */
  moon_init();                                        /* (the sky's moon: moon.c) */
  far(5, hud_init);
  far(14, beam_init);
  vdc_cr = 0x0008; vreg(5, vdc_cr); scr_on_next = 3;   /* (still off: the loop puts it on) */
  if (S.tut) far(31, tut_begin);   /* (a lesson: its box, tut2.c) */
}
static void stage_load(u8 n) { sl_n = n; far(15, stage_load_b); }

/* the screen's bands for the next frame: the HUD, the world (its backdrop colour band by band), the HUD below */
static void bands(u16 bx, u16 by) {
  u8 n = 0;
  spl_line[n] = 0; spl_bx[n] = 0; spl_by[n] = HUDROW * 8; spl_col[n] = 0; n++;
  /* (the HUD's second row without sprites: only the lives are sprites, in its first; things coming in from above stay
      out of sight, as the browser's HUD covers them) */
  spl_line[n] = 8; spl_bx[n] = 0x8000; spl_by[n] = HUDROW * 8 + 7; spl_col[n] = 0xFFFF; n++;
  spl_line[n] = PY; spl_bx[n] = bx & 511; spl_by[n] = by - 1; spl_col[n] = 0xFFFF; n++;
  u8 m4 = get4(); set4(bands_b);
  const u16 *bd = (const u16 *)(0x8000 + bands_o);
  u16 col = bd[1]; u8 k0 = 0;
  for (u8 i = 1; i < nbands; i++) {
    u16 y = bd[i * 2];
    if (y <= by) { col = bd[i * 2 + 1]; k0 = i; continue; }
    if (y >= by + PH) break;
    spl_line[n] = PY + (u8)(y - by); spl_bx[n] = (bx & 511) | ((u16)(i + 1) << 10); spl_by[n] = y - 1; spl_col[n] = bd[i * 2 + 1]; n++;
  }
  spl_col[2] = col; spl_bx[2] |= (u16)(k0 + 1) << 10;   /* (bits 10-13: the band + 1, for the light's colours: irq.s) */
  if (dim_lv) for (u8 i = 2; i < n; i++) spl_col[i] = dim_col(spl_col[i]);
  set4(m4);
  /* the bottom band: a separator line (the backdrop over a blank row), then the HUD's row 62 from line 230 */
  spl_line[n] = PY + PH; spl_bx[n] = 0x8000; spl_by[n] = 63 * 8 - 1; spl_col[n] = VCE_C2; n++;
  spl_line[n] = PY + PH + 1; spl_bx[n] = 0x8000; spl_by[n] = 63 * 8; spl_col[n] = 0; n++;
  spl_line[n] = PY + PH + 2; spl_bx[n] = 0x8000; spl_by[n] = 62 * 8 - 1; spl_col[n] = 0; n++;
  /* (a band of one line: no time in its interrupt for the light's colours, irq.s setcol) */
  for (u8 i = 2; i + 1 < n; i++) if ((u8)(spl_line[i + 1] - spl_line[i]) < 2) spl_bx[i] &= ~0x3C00;
  spl_n = n;
  if (S.tut) far(27, tut_bands);   /* (a lesson's box over the world: tut.c) */
  spl_ready = 1;
}

void bands_now(void) { bands(camx, camy); }

/* CONTINUE? and GAME OVER (scene.c, bank 31), over the still world; after a new life, the world as it was */
extern u8 sc_arg, sc_res; void scene_run(void), scene_over(void), ending(void);

/* the title (front.c, bank 30) */
void title_run(void), select_run(void), story_run(void), map_run(void), debug_run(void); extern u8 front_res;

void clear_idle(void), card_idle(void), cone_end(void);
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
  snd_init();                           /* (the timer: its interrupt plays the sound) */
  IRQ_DIS = 0x01;
  __asm__ volatile("cli");
  S.rng = 0x1234;
front:
#ifndef STAGE_TEST
  do { far(30, title_run);
    if (front_res == 2) { far(31, debug_run); if (front_res) goto dbg; continue; }   /* (SELECT + II: debug.c) */
sel: far(64, select_run); } while (!front_res);   /* (select.c: S.gm, S.cont, S.tut; front_leave) */
  if (!S.tut) far(68, story_run);       /* (the opening: story.c, in the card's page 0 as the select) */
#endif
  S.round = 1; S.lives = 3; S.next_life = EXT1; S.score = 0; S.stage = STAGE0;
#ifdef STAGE_TEST
  S.cont = 2;
#endif
#ifdef SCGO
  S.cont = 0;   /* (a test: GAME OVER at once) */
#endif
#ifdef TUTTEST
  S.tut = 3; S.tut_i = TUTTEST - 1;     /* (a test: lesson TUTTEST at once) */
#endif
#ifdef ENDTEST
  S.gm = ENDTEST - 1; S.tut = 0; far(31, ending); if (S.gm == 1) goto front;   /* (a test: the ending at once, then the parade, or (2) EASY's end) */
  S.stage = 15; S.bonus = 1; S.caught0 = 0; stage_load(LV_BONUS); if (0)
#endif
#ifdef BONUSTEST
  S.stage = 15; S.bonus = 1; S.caught0 = 0; S.round = BONUSTEST; stage_load(LV_BONUS); if (0)   /* (a test: the parade at once) */
#endif
#ifdef MAPTEST
  S.stage = MAPTEST; S.round = MAPROUND; far(29, map_run); S.round = 1;   /* (a test: the map after stage MAPTEST) */
#endif
#ifndef STAGE_TEST
  if (0) { dbg: if (S.bonus) { stage_load(LV_BONUS); goto run; } }   /* (the debug mode's stage: debug2.c) */
#endif
  stage_load(S.tut ? LV_TUT0 + S.tut_i : S.stage);   /* (the tutorial's lessons: tut.c) */
run:
  for (;;) {
    PROF = 1; tmr_start();
    if (scr_on_next && !--scr_on_next) { vdc_cr = 0x00CC; vreg(5, vdc_cr); }
    beam_pals();
    if (BS.nup) far(B_BOSSV, boss_upload);   /* (the boss's blocks that changed: in the blank, ahead of the beam; bossv.c) */
    pad_prev = pad; pad = pad_read(); pad_new = pad & ~pad_prev;
    far(3, play_step);
#ifndef STAGE_TEST
    if (play_result == 4) goto sel;   /* (the tutorial over: play.c, tut.c) */
#endif
    if (play_result == 1) {   /* the station: the next stage */
      if (S.bonus) { S.bonus = 0; S.bonus_out = 0; S.round++; S.stage = 0; stage_load(0); continue; }   /* (the parade over: the next round) */
      if (S.stage + 1 >= 16) {   /* the last stage: the ending (scene.c, story.c), then the parade (EASY: THE END) */
        far(31, ending);
        if (S.gm == 1) goto front;
        S.bonus = 1; S.caught0 = 0; stage_load(LV_BONUS); continue;
      }
      S.stage++;
      far(29, map_run);   /* (the manor map: map.c) */
      stage_load(S.stage); continue;
    }
    if (play_result == 2) {   /* the last life gone: CONTINUE? (a new life) or GAME OVER (scene.c) */
      far(31, scene_over);
      if (sc_res) goto front;
      continue;
    }
    s16 cx = PX(cam_x + FX_HALF), cy = PX(cam_y + FX_HALF);
    if ((u16)(cx + XOFF + bg_toff - camx + 64) > 128) {   /* the camera jumped (a new life back at the checkpoint): every column anew,
                                                    the screen off meanwhile (about a third of a second; streamed a column a
                                                    frame, the old world would show through for most of a second) */
      vdc_cr = 0; vreg(5, 0);
      bg_init((u16)(cx + XOFF + bg_toff), (u16)cy);
      vdc_cr = 0x0008; vreg(5, vdc_cr); scr_on_next = 3;
    }
    camx = (u16)(cx + XOFF + bg_toff); camy = (u16)cy;
    bg_update(camx, (u16)cy);
    if (S.mode != M_CLEAR || S.t < 60) far(12, beam_step);   /* (at the station: off, its tiles back, before the ticket takes palette 11) */
#ifndef BGTEST
    far(4, view_draw);
    far(5, hud_step);
    if (BS.k) far(B_BOSSV, boss_draw);   /* (behind the rest) */
#endif
    far(15, moon_frame);   /* (the backdrops' moving things, and the moon's entries when the camera has moved up or down: moon.c) */
    spr_end();
    bands(camx, (u16)cy);
    far(6, cone_end);   /* (the light on the sky: its outline, its strips made in what is left of the frame, conea.s) */
    if (S.mode == M_CLEAR) far(14, clear_idle);   /* (the ticket's tiles, in what is left of the frame) */
    else { if (S.mode == M_INTRO && !S.tut) far(20, card_idle); bg_idle(); }   /* (the stage card's ticket: card5.c) */
    PROF = 2;
    wait_vbl();
  }
}
