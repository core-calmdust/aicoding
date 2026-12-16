/* GHOST TRAIN (PC Engine): the score, the sparks, the floating words, the miss (game.js addScore, sparks, die).
   Overlay bank 8, called through the stubs in svc.c. */
#include "play.h"
#include "snd.h"
#include "spr.h"
#pragma clang section text=".rom_bank8" rodata=".rom_bank8.rodata"
#define TABSEC __attribute__((section(".rom_bank8.rodata")))
#include "fxmath.h"
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#define EXT1 50000UL
#define EXTN 200000UL
static void pop_add_(s32 x, s32 y, u8 t, u8 c, const char *s);
extern s32 a_x, a_y; extern u16 a_n; extern u8 a_t, a_c; extern const char *a_s;
/* ---------------- score, words, sparks ---------------- */
static void add_score_(u16 n, s32 x, s32 y, u8 c) {
  S.score += n;
  if (x != 0x7FFFFFFF) { char b[8]; u8 i = 7; b[7] = 0; u16 v = n; do { b[--i] = '0' + v % 10; v /= 10; } while (v); pop_add_(x, y, 50, c, b + i); }
  if (S.score >= S.next_life) {
    S.lives++; S.next_life += S.next_life == EXT1 ? EXTN - EXT1 : EXTN; sfx(SFX_ONEUP);
    pop_add_(cam_x + ((s32)160 << FX), cam_y + ((s32)90 << FX), 80, HC_M, "1UP!");
  }
}
/* ---------------- sparks and words ---------------- */
static void sparks_(s32 x, s32 y, u8 n, u8 c) {
  u8 a0 = (u8)(frame * 41);   /* (the browser turns by the frame number in radians) */
  u16 st = n ? 256 / n : 0, ac = 0; u8 m3 = 0;
  for (u8 i = 0, j = 0; i < n && j < MAXFX; j++) {
    Spark *f = &fx[j]; if (f->t) continue;
    u8 a = a0 + (u8)ac;
    f->x = PX(x); f->xf = (u8)(x >> 8); f->y = PX(y); f->yf = (u8)(y >> 8); f->vx = (s16)(muls16(cos8(a), 333) >> 8); f->vy = (s16)(muls16(sin8(a), 333) >> 8) - 128;
    f->t = 18 + m3 * 4; f->c = c; i++; ac += st; if (++m3 == 3) m3 = 0;
  }
}
static void pop_add_(s32 x, s32 y, u8 t, u8 c, const char *s) {
  u8 best = 0; u8 bt = 255;
  for (u8 i = 0; i < MAXPOP; i++) { if (!pops[i].t) { best = i; break; } if (pops[i].t < bt) { bt = pops[i].t; best = i; } }
  for (u8 k = 0; k < 6; k++) spr_forget(0x8000 | ((u16)best << 3) | k);   /* (its old words' cells) */
  Pop *p = &pops[best]; p->x = x; p->y = y; p->t = t; p->c = c;
  u8 n = 0; while (s[n] && n < 10) { p->s[n] = s[n]; n++; } p->s[n] = 0; p->n = n;
}

static void die_(u8 why) {
  if (S.mode != M_PLAY || (S.tut && S.tut_ok)) return;
#ifdef NODIE   /* (a test build: nothing hurts, a fall puts the cart down past the broken rail) */
  if (!why) { s16 x = PX(C.x); const LGap *g = GAPS; for (u8 i = (u8)LV(LH_NGAPS); i; i--, g++) if ((s16)g->x - 40 < x && (s16)(g->x + g->w) + 40 > x) x = (s16)(g->x + g->w) + 16;
    cart_new(&C, x + 8); }
  return;
#endif
  S.mode = M_DYING; S.t = 0; S.why = why; S.miss++;
  if (!S.tut) music_stop();
  sfx(why == 0 ? SFX_FALL : SFX_SCREAM);
  S.dvx = V(1.2); S.dvy = why == 0 ? 0 : -V(3.5); S.rot = 0;
}


void svc_score(void) { add_score_(a_n, a_x, a_y, a_c); }
void svc_sparks(void) { sparks_(a_x, a_y, (u8)a_n, a_c); }
void svc_pop(void) { pop_add_(a_x, a_y, a_t, a_c, a_s); }
void svc_die(void) { die_((u8)a_n); }
#pragma clang attribute pop
