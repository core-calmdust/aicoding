/* GHOST TRAIN (PC Engine): STAGE CLEAR at the station (game.js stepClear, drawClear). The ride dims (its palettes
   blended toward the dark, as the browser lays its dither of colour 1 over it), the camera has eased to a stop, the
   bulb sign drops in on its chains and lights letter by letter, the ride's ADMIT ONE ticket prints out under it and
   Fuwarin the conductor punches a hole for each line of the tally as it is added; NO MISS / PERFECT! is a rubber stamp.
   The sign: sprites (tools/sign.py: a strip a letter, its palette its state; the bulbs chase by colour) in VRAM the
   frozen world leaves free (the tiles of its rows and columns off the screen; else the sprite cache gives some up).
   The ticket: drawn into the world's own tiles under it (the camera does not move again on this stage), a tile at a
   time, in BG palette 11 (the flashlight's, off now). Overlay bank 14: clear_step from play.c, clear_sprites from
   view.c (in front of everything). */
#include "play.h"
#include "spr.h"
#include "bg.h"
#include "station.h"
#pragma clang section text=".rom_bank14" rodata=".rom_bank14.rodata"
#define TABSEC __attribute__((section(".rom_bank14.rodata")))
#define CLRSEC TABSEC
#include "fxmath.h"
#include "../build/clear.h"
#include "../build/sign.h"
#include "../build/dataaddr.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)

extern u8 scratch[];
extern const u8 *blk_src; extern u16 blk_len; void vdc_copy(void);
extern volatile u16 camx, camy;
extern u8 dim_lv; u16 dim_col(u16 c);                  /* main.c (the backdrop bands use it too) */
extern u8 cur_pal_b, bm_pals; extern u16 cur_pal_o;
extern u8 sc_nt; u16 spr_reserve(u8 n);

#define T (S.t)
#define SEI() __asm__ volatile("sei")
#define CLI() __asm__ volatile("cli")
#define VCE_A(a) do { VCE_ALO = (u8)(a); VCE_AHI = (u8)((a) >> 8); } while (0)
static void vce_w(u16 c) { VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }

/* ---- the dim ---- */
extern u8 moon_n; extern u16 moon_pal_o, moon_rpal_o;   /* (moon.c) */
void dim16(u16 at, const u16 *src);   /* dima.s */
static void dim_pals(u8 spr) {   /* (the world's BG palettes, or its sprites': a frame each) */
  u8 m3 = bg_trk_bank + 1;
  dim_col(0);                            /* (its tables for the level) */
  map3(cur_pal_b); const u16 *w = (const u16 *)(0x6000 + (cur_pal_o & 0x1FFF));
  if (!spr) for (u8 p = 0; p < 14; p++) {
    if (p >= bm_pals && p < 12) continue;
    dim16((u16)p << 4, w + ((u16)p << 4));
  }
  if (!spr && moon_n) {   /* (the moon and the lake's road with the sky) */
    map3(D_MOON_BANK); dim16(256 + 14 * 16, (const u16 *)(0x6000 + moon_pal_o));
    if (moon_rpal_o) dim16(256 + 13 * 16, (const u16 *)(0x6000 + moon_rpal_o));
  }
  map3(D_SPAL_BANK); w = (const u16 *)(0x6000 + D_SPAL_OFS);
  if (spr) for (u8 p = 0; p < SPR_WPALS; p++) {
    dim16(256 + ((u16)p << 4), w + ((u16)p << 4));
  }
  map3(m3);
}

/* ---- the sign ---- */
#define NS SG_STAGECLEAR_N
extern u16 sg_pair[NS], sg_one[NS];      /* (ticket.c sign_alloc) */
void sign_alloc(void);
static u16 sg_ofs;                       /* the sign's cells in sign.bin */
static void cell_up(u16 vc, u16 k) {     /* sign.bin cell k to VRAM cell vc */
  u32 o = (u32)D_SIGN_OFS + sg_ofs + ((u32)k << 7);
  u8 m3 = bg_trk_bank + 1; map3(D_SIGN_BANK + (u8)(o >> 13));
  vaddr(vc << 6); blk_src = (const u8 *)(0x6000 + ((u16)o & 0x1FFF)); blk_len = 128; vdc_copy();
  map3(m3);
}
static u8 sg_up;                         /* cells sent so far */
static u8 chase = 255;
static void sign_bulbs(void) {
  u8 c = (u8)(T >> 2) % 3; if (c == chase) return; chase = c;
  for (u8 j = 0; j < 3; j++) {
    SEI(); VCE_A(256 + ((u16)(SIGN_PAL + j) << 4) + 10);
    for (u8 p = 0; p < 3; p++) { u8 on = (u8)((p + c) % 3) != 0; vce_w(on ? SIGN_BULB_ON : SIGN_BULB_OFF); vce_w(on ? SIGN_BULB_HOT : SIGN_BULB_OFF); }
    CLI();
  }
}

/* ---- the ticket (ticket.c, tkitems.c) ---- */
u8 tk_rows, tk_pr, tk_wr0; u16 tk_th; s16 tk_wc0, tk_x, tk_y;
u8 tk_c0, tk_c1, tk_r0, tk_r1;
/* tiles to draw again: a rectangle, TPF tiles of it a frame (a new one joins it) */
extern u8 tk_new;
#define SL 8                             /* tiles a slice (ticket.c) */
extern u8 tk_fin; void tk_step(void); extern u8 tk_vr, tk_vc0, tk_vc1;
static u8 pd_c;                          /* the next column of row pd_r0 */
static u8 pd_c0, pd_c1, pd_r0, pd_r1, pd_on, pd_rs;   /* (the rectangle being drawn again; pd_r0: its row now) */
static u8 q_c0[3], q_c1[3], q_r0[3], q_r1[3], q_n;   /* (those waiting) */
/* each rectangle is drawn as the ticket will stand at tally clock `at` (the lines added by then: s), out of sight
   (spares for the tiles on show), and goes to the BAT whole when the clock gets there: a line added shows on its
   frame, with its sound */
static u8 tk_i_req; static u16 tk_bl_at;   /* (the next line to ask for; the blink's last change asked for) */
static u8 bk_on, bk_r, bk_c;              /* (the spares going home: row, column next) */
static u8 pd_s, q_s[3], pd_wait; static u16 pd_tc, q_tc[3];
static void redraw(u8 c0, u8 c1, u8 r0, u8 r1, u8 sh, u16 at) {
  if (!pd_on) { tk_new |= 1; pd_c0 = c0; pd_c1 = c1; pd_r0 = pd_rs = r0; pd_r1 = r1; pd_on = 1; pd_c = 0; pd_s = sh; pd_tc = at; pd_wait = 0; return; }
  u8 i = q_n; if (i == 3) return;        /* (clear_step asks only with room) */
  q_c0[i] = c0; q_c1[i] = c1; q_r0[i] = r0; q_r1[i] = r1; q_s[i] = sh; q_tc[i] = at; q_n++;
}
static void next_rect(void) {
  pd_on = 0; if (!q_n) return;
  pd_c0 = q_c0[0]; pd_c1 = q_c1[0]; pd_r0 = pd_rs = q_r0[0]; pd_r1 = q_r1[0]; pd_on = 1; pd_c = 0; pd_wait = 0; tk_new |= 1; pd_s = q_s[0]; pd_tc = q_tc[0];
  for (u8 i = 1; i < q_n; i++) { q_c0[i - 1] = q_c0[i]; q_c1[i - 1] = q_c1[i]; q_r0[i - 1] = q_r0[i]; q_r1[i - 1] = q_r1[i]; q_s[i - 1] = q_s[i]; q_tc[i - 1] = q_tc[i]; }
  q_n--;
}
/* the ticket's tiles are drawn in what is left of each frame (main.c calls clear_idle last): TPF at a time while the
   frame's timer has room; printing, a row starts when the last is done */
#define IDLE_LIST 80                     /* (a row's things are listed only before this: it takes up to 20 ticks) */
#define IDLE_END 96                      /* (timer ticks of 1024 cycles: a frame is 116) */
static u8 prep_r;                        /* rows drawn ahead */
void tk_reveal(void);
static u8 pp_c, tk_busy;                  /* (the column drawn ahead next; the slice being drawn: 1 ahead, 2 again) */
void clear_idle(void) {
  tk_lim = IDLE_LIST;
  if (pd_wait && tk_tc >= pd_tc) {       /* (its time: to the BAT at once, then the spares home) */
    pd_wait = 0; tk_vc0 = pd_c0; tk_vc1 = pd_c1;
    for (tk_vr = pd_rs; tk_vr <= pd_r1; tk_vr++) if (tk_vr < tk_pr) far(12, tk_reveal);
    bk_r = pd_rs; bk_c = pd_c0; bk_on = 1;
  }
  while (spent() < IDLE_END) {
    if (bk_on) {
      tk_br0 = tk_br1 = bk_r; tk_bc0 = bk_c; tk_bc1 = bk_c + 7; if (tk_bc1 > pd_c1) tk_bc1 = pd_c1;
      far(16, tk_back);
      bk_c = tk_bc1 + 1; if (bk_c > pd_c1) { bk_c = pd_c0; if (bk_r++ >= pd_r1) { bk_on = 0; tk_br1 = 255; far(16, tk_back); next_rect(); } }
      continue;
    }
    if (!tk_busy) {
      if (tk_hid) {                      /* (ahead, out of sight) */
        if (prep_r >= tk_rows || tk_full || tk_stg == 0xFFFF) { tk_hid = 0; continue; }
        u8 c1 = pp_c + SL - 1; if (c1 >= TCOLS) c1 = TCOLS - 1;
        tk_c0 = pp_c; tk_c1 = c1; tk_r0 = prep_r; tk_busy = 1; tk_ishow = 0; tk_tcs = tk_tc;
      } else if (pd_on && !pd_wait) {
        if (pd_c < pd_c0) pd_c = pd_c0;
        u8 c1 = pd_c + SL - 1; if (c1 > pd_c1) c1 = pd_c1;
        tk_c0 = pd_c; tk_c1 = c1; tk_r0 = pd_r0; tk_busy = 2; tk_ishow = pd_s; tk_tcs = pd_tc;
      } else { if (tk_rows && tk_pr >= tk_rows && !bk_on) tk_done = 1; return; }   /* (printed: the tally's clock goes on) */
    }
    far(16, tk_step);
    if (tk_defer) { tk_defer = 0; return; }
    if (!tk_fin) continue;
    if (tk_busy == 1) {
      if (tk_full) tk_hid = 0;
      else { pp_c = tk_c1 + 1; if (pp_c >= TCOLS) { pp_c = 0; prep_r++; } }
    } else {
      pd_c = tk_c1 + 1;
      if (pd_c > pd_c1) {
        pd_c = 0;
        if (pd_r0++ >= pd_r1) { pd_wait = 1; tk_busy = 0; return; }   /* (all drawn: it waits for its time) */
      }
    }
    tk_busy = 0;
  }
}

/* ---- each frame of the clear ---- */
static u8 cam_stop;
void clear_step(void) {
  u16 t = T;
  u8 dk = LV(LH_FLAGS) & 1;   /* (the dark stages stay as dark.c left them) */
  if (t == 1) { if (!dk) dim_lv = 0; sg_up = 0; chase = 255; tk_pr = 0; tk_rows = 0; tk_cr = TW + 2; cam_stop = 0; pd_on = 0; q_n = 0; bk_on = 0; pd_wait = 0; tk_new = 2; tk_done = 0; sg_ofs = S.bonus ? SG_PARADEOVER : SG_STAGECLEAR; }
  /* the dim: 9/16 toward the dark from frame 24 (2 frames a step) */
  if (t >= 24 && !dk) { u8 lv = (u8)((t - 24) >> 1); if (lv > 9) lv = 9; if (lv != dim_lv) { dim_lv = lv; dim_pals(0); } else if ((t & 1) && t < 24 + 2 * 9 + 2) dim_pals(1); }
  /* the sign's cells, with the camera still (a few a frame) */
  if (t == 24) {
    /* the ticket's place: 270 px from x 25, its top 75 under the screen's, on the world's tiles */
    u16 th = 44 + tally_n * 12 + (S.bonus ? 0 : 10); th = ((th + 2 + 7) & ~7u) - 2; tk_th = th; tk_rows = (u8)((th + 2) >> 3);
    tk_wc0 = (s16)((camx + 25 + 4) >> 3); tk_x = tk_wc0 * 8 - (s16)camx;
    s16 wy = (s16)camy + 75 - PY; tk_wr0 = (u8)((wy + 4) >> 3); if (tk_wr0 < bg_rtop) tk_wr0 = bg_rtop;
    if (tk_wr0 + tk_rows > bg_rows) tk_wr0 = bg_rows - tk_rows;
    tk_y = (s16)tk_wr0 * 8 - (s16)camy + PY;
    tk_i_req = 0; tk_bl_at = 0; tk_pr = 0; prep_r = 0; pd_c = 0; pp_c = 0; tk_busy = 0; tk_full = 0;
    tk_br1 = 255; far(16, tk_back); tk_hid = 0;
    bg_settle();
    for (u8 j = 0; j < 3; j++) { SEI(); VCE_A(256 + ((u16)(SIGN_PAL + j) << 4)); for (u8 i = 0; i < 16; i++) vce_w(SIGN_VCE[j][i]); CLI(); } }
  if (t == 25) {                         /* (the VRAM for the sign and the ticket: a frame of its own) */
    far(11, sign_alloc); tk_hid = tk_stg != 0xFFFF;
#ifdef NOPOOL
    tk_hid = 0;
#endif
  }
  if (t >= 26 && sg_up < 3 * NS) { for (u8 n = 0; n < 14 && sg_up < 3 * NS; n++, sg_up++) { u8 i = sg_up >> 1; if (sg_up < 2 * NS) cell_up(sg_pair[i] + ((sg_up & 1) << 1), sg_up); else cell_up(sg_one[sg_up - 2 * NS], sg_up); } }
  if (t >= 24) sign_bulbs();
  /* the ticket: printed a tile row a frame from 70 */
  if (t == 70) { SEI(); VCE_A(11 << 4); for (u8 i = 0; i < 16; i++) vce_w(TK_VCE[i]); CLI(); }
  /* shown a row a frame from 70: drawn ahead (clear_idle) or, past what the pool held, printed in place */
  if (t >= 70 && tk_pr < tk_rows) {
    u8 r = tk_pr;
    if (r < prep_r) { tk_vr = r; tk_vc0 = 0; tk_vc1 = TCOLS - 1; far(12, tk_reveal); tk_pr++; }
    else if (!tk_hid) { redraw(0, TCOLS - 1, r, r, 0, 0); tk_pr++; }   /* (else: the row is still being drawn) */
  }
  if (!tk_rows || tk_pr < tk_rows) return;   /* (printing: the tally waits) */
  /* each line added (lines 0..i at clock 96 + 24i): its row (its hole punched, its numbers), asked for ahead */
  u8 ry = rows_y0();
  if (q_n < 3) {
    if (tk_i_req < tally_n) { u8 i = tk_i_req++; u8 yy = ry + i * 12; redraw((LX - 12) >> 3, TCOLS - 1, yy >> 3, (u8)((yy + 8) >> 3), i + 1, 96 + 24 * i); }
    else {                               /* (then A  NEXT RIDE, blinking: on for 16 frames in 32 past t_end() + 20) */
      u16 c = tk_bl_at, e = t_end() + 20; u8 b0 = c > e && (c >> 4) & 1;
      do c++; while ((c > e && (c >> 4) & 1) == b0);
      tk_bl_at = c; u8 r = (u8)((tk_th - 12) >> 3); redraw(LX >> 3, (LX + 96) >> 3, r, (u8)((tk_th - 5) >> 3), tally_n, c);
    }
  }
}

/* ---- the sprites (in front of everything) ---- */
static u32 xs; static u16 tw_q[6]; static s16 tw_x[6], tw_y[6];   /* (the twinkles' places: clear_sprites) */
static u16 xr(void) { xs ^= xs << 13; xs ^= xs >> 17; xs ^= xs << 5; return (u16)(xs >> 16); }   /* (BBCard.rnd: × 65536 of a / 2³²) */
static s8 bob(u16 t, u8 ph) { s16 v = SIN8[(u8)((u16)(t * 1159u) >> 8) + ph]; return (s8)((v + 64) >> 7); }   /* round(sin(t / 9 + ph) · 2) */
void clear_sprites(void) {
  u16 t = T;
  if (t < 24) return;
  s16 sy = t < sizeof SIGN_Y ? SIGN_Y[t] : 26;
  s16 px = SG_STAGECLEAR_PX, pw = SG_STAGECLEAR_PW, ph = SG_STAGECLEAR_PH;
  /* the sheet ghost beside it, the twinkles (in front of the sign) */
  if (t > 46) { u8 k = t - 46 < sizeof SHEET_DX ? SHEET_DX[t - 46] : 0; spr_put((t >> 4) & 1 ? SP_USHEET1 : SP_USHEET0, px - 14 + k, sy + 6 + bob(t, 0), SA_FRONT); }
  if (t > 52) {
    /* (twinkle i at q = t + 17i: frame q % 50 of its 14, its place from q / 50, kept while that stays) */
    static const u8 TWO[6] = { 0, 17, 34, 1, 18, 35 }, TWQ[6] = { 0, 0, 0, 1, 1, 1 };
    u16 td = t / 50; u8 tm = (u8)(t - mulu8((u8)td, 50));
    for (u8 i = 0; i < 6; i++) {
      u8 f = tm + TWO[i]; u16 qd = td + TWQ[i]; if (f >= 50) { f -= 50; qd++; }
      if (f >= 14) continue;
      if (tw_q[i] != qd + 1) {
        tw_q[i] = qd + 1; xs = (u32)(i * 31 + qd); if (!xs) xs = 1;
        tw_x[i] = (s16)(mulu16(xr(), (u16)pw) >> 16); tw_y[i] = (s16)(mulu16(xr(), (u16)(ph + 8)) >> 16);
      }
      s16 x = px + tw_x[i], y = sy - 4 + tw_y[i];
      if (f < 7) spr_put(SP_SPARK2, x - 3, y - 3, SA_FRONT); else spr_put(SP_SPARK1, x - 3, y - 3, SA_FRONT);
    }
  }
  /* the strips: a letter's palette its state (dim until it lights, hot for 3 frames, then lit; a hot sweep after) */
  if (sg_up >= 3 * NS) {
    s16 sw = t > 84 ? (s16)(((t - 84) / 3) % (NS - 2 + 10)) : -1;
    for (u8 i = 0; i < NS; i++) {
      u8 pal = SIGN_PAL;
      if (i && i < NS - 1) { u8 l = i - 1; u16 on = 44 + l * 4; pal = t < on ? SIGN_PAL + 1 : t < on + 3 || sw == l ? SIGN_PAL + 2 : SIGN_PAL; }
      s16 x = px + i * 16;
      if (sy >= 8) spr_raw(sg_pair[i], x, sy, pal, SA_FRONT | 0x1000);
      else if (sy + 16 >= 8) spr_raw(sg_pair[i] + 2, x, sy + 16, pal, SA_FRONT);   /* (its top half would show over the HUD's first row) */
      if (sy + 32 >= 8) spr_raw(sg_one[i], x, sy + 32, pal, SA_FRONT);
    }
    /* the chains: from py - 2 up to the top of the play area (their top cell cut there) */
    for (u8 j = 0; j < 2; j++) {
      s16 cx = j ? px + pw - 19 : px + 18;
      for (s16 top = sy - 16; top + 16 > PY; top -= 16) {
        s16 cut = PY - top; spr_put(cut > 0 ? SP_CHAINC0 + cut : SP_CHAINC0, cx - 1, top, SA_FRONT);
      }
    }
  }
  if (t < 70 || !tk_rows) return;
  /* the ticket's things: the three tickets on its stub, the conductor, the stamp */
  s16 tx = tk_x, ty = tk_y;
  for (u8 i = 0; i < 3; i++) { s16 y = 30 + i * 11; if ((y + 8) >> 3 < tk_pr) spr_put(i == 1 ? SP_TICKET1 : SP_TICKET, tx + 17, ty + y, SA_FRONT); }
  u16 c = tk_tc;                         /* (the tally's clock: it waits for the printing) */
  u16 te = t_end();
  if (tally_n && tally_i >= tally_n && c > te && (tally_k[tally_n - 1] == TR_NOMISS || tally_k[tally_n - 1] == TR_PERFECT)) {
    u8 pf = tally_k[tally_n - 1] == TR_PERFECT, big = c < te + 4;
    u16 id = pf ? (big ? SP_STAMPPF0 : SP_STAMPPF1) : (big ? SP_STAMPNM0 : SP_STAMPNM1);
    s16 ax = pf ? (big ? CA_STAMPPF0_X : CA_STAMPPF1_X) : (big ? CA_STAMPNM0_X : CA_STAMPNM1_X);
    s16 ay = pf ? (big ? CA_STAMPPF0_Y : CA_STAMPPF1_Y) : (big ? CA_STAMPNM0_Y : CA_STAMPNM1_Y);
    spr_put(id, tx + TW - 60 - ax, ty + tk_th - 11 - ay, SA_FRONT);
  }
  if (c > 80) {
    u8 punch = tally_i > 0 && c > 114 && c % 24 < 4 && c - c % 24 <= 90 + 24 * tally_n;
    u8 row = punch ? tally_i - 1 : (tally_i < tally_n ? tally_i : tally_n - 1);
    u8 k = c - 80 < sizeof COND_DX ? (u8)(c - 80) : sizeof COND_DX - 1;
    s16 gx = tx + LX - 20 - COND_DX[k], gy = ty + rows_y0() + row * 12 + 3 - COND_DY[k] + (punch ? 2 : 0);
    s8 b = bob(t, 208);
    spr_put(SP_CCAP, gx - 7, gy - 8 + b - 4, SA_FRONT);
    spr_put(punch ? SP_CPUNCH1 : SP_CPUNCH0, gx - 2, gy - 2, SA_FRONT);
    spr_put(((t + 15) >> 4) & 1 ? SP_USHEET1 : SP_USHEET0, gx - 8, gy - 8 + b, SA_FRONT);
  }
  /* the torn ring round the hole just punched, 6 frames (behind the conductor, over the ticket) */
  if (tally_i) {
    s16 ago = (s16)c - (90 + 24 * tally_i);
    if (ago >= 0 && ago < 6) spr_put(SP_TEAR3 + (ago >> 1), tx + LX - 6 - CA_TEAR3_X, ty + rows_y0() + (tally_i - 1) * 12 + 3 - CA_TEAR3_Y, SA_FRONT);
  }
}

#pragma clang attribute pop
