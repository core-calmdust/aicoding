/* GHOST TRAIN (PC Engine): the screens outside the game, part 2 (overlay bank 21, its routines fronta2.s): the movies
   (tools/front.js movie: CAST, BEST 10's back) and the ROM's own text over them (BEST 10's rows). As front.c: the data in
   the card's page FRONT_PAGE from bank FRONT_BANK, the RAM the game's o0 / om. claude/pce-ghost-spec.md §6.7. */
#pragma clang section text=".rom_bank21" rodata=".rom_bank21.rodata"
#include "hw.h"
#include "snd.h"
#include "../build/dataaddr.h"
#include "../build/front.h"
extern u8 o0[], om[], cur_page, front_res;
extern volatile u8 vbl_count, spl_ready, spl_n;
extern u8 spl_line[16]; extern u16 spl_bx[16], spl_by[16], spl_col[16];
extern u8 pad, pad_new; void pad_poll(void);
#include "play.h"
#define PROF (*(volatile u8 *)0x1800)
void lzv2(const u8 *src, u8 *dst);   /* fronta2.s */

#define SATB0 0x7E00
#define SATB1 0x7F00
#define FB(b) (FRONT_BANK + (b))
#define AT(o) ((const u8 *)(0x6000 + (o)))
static const u8 *at3(u8 b, u16 o) { map3(FB(b)); return AT(o); }
static void fwait(void) { u8 f = vbl_count; while (f == vbl_count) ; }
static void pal_load(u8 b, u16 o, u16 at, u16 n) {
  const u8 *p = at3(b, o);
  __asm__ volatile("sei");
  VCE_ALO = (u8)at; VCE_AHI = (u8)(at >> 8);
  for (u16 i = 0; i < n; i++) { VCE_DLO = p[0]; VCE_DHI = p[1]; p += 2; }
  __asm__ volatile("cli");
}

/* a movie (tools/front.js movie): its descriptor (bank, offset) copied to om+32; the stream in MPR3, the looks in MPR2 */
typedef struct {
  u16 t, sat;
  u8 pc, pn;              /* the stream's piece; how many */
  u16 po;                 /* its place in the piece (from 0x6000) */
  u8 lkb; u16 lko;        /* the looks */
  u8 n;
} Movie;
#define MV (*(Movie *)o0)
#define MD (om + 32)
static u16 w16(const u8 *p) { return p[0] | (p[1] << 8); }
static const u8 *ref(const u8 *p) { return at3(p[0], p[1] | ((p[2] & 0x1F) << 8)); }
static void mv_load(u8 b, u16 o) {
  vdc_cr = 0; vreg(5, 0);
  vreg(9, 0x0010);                              /* BAT 64 × 32 */
  *(volatile u8 *)(0xFFF0 + FRONT_PAGE) = 0; cur_page = FRONT_PAGE;
  const u8 *d = at3(b, o); for (u8 i = 0; i < 64; i++) MD[i] = d[i];   /* (om+32 .. om+95: om+96 on the canvas's) */
  u8 *q = MD + 3;
  for (u8 i = 0; i < MD[2]; i++, q += 5) lzv2(ref(q + 2), (u8 *)w16(q));
  pal_load(q[0], q[1] | ((q[2] & 0x1F) << 8), 0, 256); q += 3;
  pal_load(q[0], q[1] | ((q[2] & 0x1F) << 8), 256, 256); q += 3;
  MV.lkb = q[0]; MV.lko = q[1] | ((q[2] & 0x1F) << 8); q += 3;
  MV.pn = *q++; MV.pc = 0; MV.po = q[1] | ((q[2] & 0x1F) << 8);
  vaddr(SATB0); for (u16 i = 0; i < 512; i++) vw(0);
  MV.sat = SATB0;
  spl_line[0] = 0; spl_bx[0] = 0; spl_by[0] = 0; spl_col[0] = 0; spl_n = 1; spl_ready = 1;
}
static const u8 *mv_at(void) { const u8 *q = MD + 3 + MD[2] * 5 + 10 + MV.pc * 3; map3(FB(q[0])); return AT(MV.po); }
/* frame t: its sprites into the other table (its BAT words: mv_bat, after the blank) */
static void mv_sprites(void) {
  const u8 *p = mv_at();
  if (*p == 0xFF) { MV.pc++; const u8 *q = MD + 3 + MD[2] * 5 + 10 + MV.pc * 3; MV.po = q[1] | ((q[2] & 0x1F) << 8); p = mv_at(); }
  u8 nb = *p; const u8 *s = p + 1 + nb * 4; u8 ns = *s++;
  map2(FB(MV.lkb)); const u8 *lk = (const u8 *)(0x4000 + MV.lko);
  vaddr(MV.sat); u8 n = 0;
  for (u8 i = 0; i < ns; i++, s += 4) {
    s16 x = (s16)(s[0] | (s[1] << 8)); u8 y = s[2], l = s[3];
    const u8 *e = lk + (lk[l * 2] | (lk[l * 2 + 1] << 8)); u8 k = *e++;
    for (u8 j = 0; j < k && n < 64; j++, e += 5, n++) { vw((u16)(y + e[1] + 64)); vw((u16)(x + e[0] + 32)); vw(e[2] | (e[3] << 8)); vw(0x80 | e[4]); }
  }
  for (; n < 64; n++) { vw(0); vw(0); vw(0); vw(0); }
  vreg(0x13, MV.sat); MV.sat ^= SATB0 ^ SATB1;
}
static void mv_bat(void) {
  const u8 *p = mv_at(); u8 nb = *p++;
  for (u8 i = 0; i < nb; i++, p += 4) { vaddr(p[0] | (p[1] << 8)); vw(p[2] | (p[3] << 8)); }
  MV.po += 2 + nb * 4 + p[0] * 4;
}
/* the canvas (front3.c, bank 23) */
#define CV_TC (*(u16 *)(om + 100))
#define CV_K om[102]
void cv_all(void), cv_stars(void);

static u8 movie(u8 b, u16 o) {
  mv_load(b, o);
  u16 T = w16(MD);
  if (CV_TC) { CV_K = 0; far(23, cv_all); }
  mv_sprites();
  vdc_cr = 0x00CC; vreg(5, vdc_cr);   /* (the blank's interrupt: on with the screen) */
  fwait(); mv_bat();
  for (MV.t = 1; MV.t < T; MV.t++) {
    mv_sprites();
    PROF = 2;
    fwait();
    PROF = 1;
    mv_bat();
    if (CV_TC && !(MV.t & 15)) { CV_K = (u8)((MV.t >> 4) % 7); far(23, cv_stars); }
    if (CV_TC && om[105] < 10 && !(MV.t & 7)) { u16 c = (MV.t >> 3) & 1 ? CV_HL0 : CV_HL1; VCE_ALO = 15 * 16 + 8; VCE_AHI = 0; VCE_DLO = (u8)c; VCE_DHI = (u8)(c >> 8); }   /* (the new entry's row: game.js 'm' / '7') */
    pad_poll();
    if (pad_new & (P_I | P_RUN)) return 1;
  }
  return 0;
}


void cast_run(void) { CV_TC = 0; front_res = movie(MV_CAST_B, MV_CAST_O); }

#define CVS (om + 96)
void rec_rows(void);   /* rec2.c: board om[103] */
void scores_run(void) {
  /* (no tables of constants here: LTO merges equal ones into another bank) */
  u8 k = om[254] % 3; om[254] = k + 1;
  om[103] = k; far(7, rec_rows);
  u8 mb; u16 mo;
  if (k == 0) { mb = MV_SC0_B; mo = MV_SC0_O; CVS[0] = SC_STARS0_B; CVS[1] = (u8)SC_STARS0_O; CVS[2] = SC_STARS0_O >> 8; CV_TC = SC_TC0; }
  else if (k == 1) { mb = MV_SC1_B; mo = MV_SC1_O; CVS[0] = SC_STARS1_B; CVS[1] = (u8)SC_STARS1_O; CVS[2] = SC_STARS1_O >> 8; CV_TC = SC_TC1; }
  else { mb = MV_SC2_B; mo = MV_SC2_O; CVS[0] = SC_STARS2_B; CVS[1] = (u8)SC_STARS2_O; CVS[2] = SC_STARS2_O >> 8; CV_TC = SC_TC2; }
  front_res = movie(mb, mo);
  CV_TC = 0;
}
