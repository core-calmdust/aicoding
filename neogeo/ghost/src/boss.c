
/* GHOST TRAIN (NEOGEO) — the bosses (game.js bossStart … bossDie, drawBoss): MR. MIDNIGHT (the ring), KING CUCKOO
   (the clock), THUNDERHEAD (the storm), THE MANOR. The logic follows game.js line by line in 16.16 fixed point; the
   pictures are parts cut from the browser's own drawing (tools/ngact.js 'boss'), put together here. */
#include "gt.h"
#include "snd.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"

static s8 sin_step(u16 a, u8 n) { return (s8)FRND(FMULI(fsinx(a), n)); }   /* round(sin a · n) */

enum { BS_ENTER, BS_CLOSED, BS_OPEN, BS_DRIFT, BS_CHARGE, BS_SWING, BS_CHIME, BS_WIN, BS_DOOR };
#define B (&S.boss)
static struct { Cart c[3]; u8 i, on, done; u16 f0; } SJ;   /* THUNDERHEAD's look ahead (below) */

static fx lerp(fx a, fx b, fx k) { return a + fmul(b - a, k); }
static u8 fast(void) { return B->hp < (B->max >> 1); }
static void hit_on(fx x, fx y, fx r, fx easyd) {   /* the weak point lit: hp down, the hit flash, the sound, sparks */
  (void)r;
  B->hp -= easy() ? easyd : FXI(1); B->hit = 4;
  if (!(S.frame % 6)) snd_sfx(SFX_BOSSHIT);
  if (!(S.frame & 3)) sparks(x, y, 2, 'l');
}

/* ---------------- start, reset, die ---------------- */
void boss_start(void) {
  u8 e = easy();
  S.hasBoss = 1; memset(B, 0, sizeof *B); B->k = L->boss; B->st = BS_ENTER;
  switch (L->boss) {
  case BS_STORM: B->hp = B->max = FXI(e ? 220 : 300); B->sx = FXI(380); B->sy = FXI(20); break;
  case BS_CLOCK: B->hp = B->max = FXI(e ? 260 : 360); B->sx = FXI(360); B->sy = FXI(30); break;
  case BS_RING: B->hp = B->max = FXI(e ? 180 : 250); B->sx = FXI(360); B->sy = FXI(50); break;
  default: B->hp = B->max = FXI(3); B->core = B->coreMax = FXI(120); B->wx = S.camx - FXI(140); B->sx = -FXI(140);
    B->win[0] = B->win[1] = B->win[2] = 1; B->wo = -1; B->my = NOPOS; break;
  }
  snd_stop(); snd_play(SONG_BOSS); snd_sfx(SFX_ROAR);
  pop_add(POP_BOSS0 + L->boss - 1, S.camx + FXI(160), S.camy + FXI(70), 120, 'p');
}
void boss_reset(void) {
  B->thr = 0; SJ.on = 0;
  if (B->k != BS_MANOR) { B->st = BS_ENTER; B->t = 0; B->sx = FXI(360); B->nstk = 0; }
  else { B->st = B->hp > 0 ? BS_WIN : BS_DOOR; B->t = 0; B->sx = FXI(360); B->fpend = 0; B->fw = 0; }
  B->waitLap = 1;
}
void boss_shift(fx dx) { u8 i; B->wx += dx; for (i = 0; i < B->nstk; i++) B->stk[i].x += dx; if (B->hasfq) B->fq.tx += dx; }
static void boss_die(fx x, fx y) {
  static const u16 PTS[4] = { 10000, 15000, 18000, 20000 };
  static const char CC[] = "pmxCls";
  u8 i; s16 lapN; fx jump;
  B->dead = 1; B->t2 = 0; S.nsh = 0; B->nstk = 0;
  for (i = 0; i < S.ngh; i++) if (S.gh[i].st != GS_CAUGHT) { S.gh[i].st = GS_CAUGHT; S.gh[i].ct = 0; }
  add_score(PTS[B->k - 1], x, y - FXI(20), 'm'); snd_stop(); snd_sfx(SFX_BOSSDIE); S.shake = 30;
  for (i = 0; i < 40 && S.nfx < MAX_FX; i++) {
    Fx *f = &S.fxs[S.nfx++]; u16 a = (u16)udiv32_16((u32)i << 16, 40);   /* i / 40 of a turn */
    f->k = 1; f->x = x; f->y = y; f->c = CC[i % 6]; f->t = 60 + (i % 5) * 10;
    f->vx = fmul(fcosx(a), FXI(1) + (i % 4) * FX(0.6)); f->vy = fmul(fsinx(a), FXI(1) + (i % 3) * FX(0.7)) - FXI(1);
  }
  pop_add(POP_DIE0 + B->k - 1, x, y - FXI(40), 120, 'm');
  /* skip ahead to the last lap so the station comes soon (everything moves together: nothing seen jumps) */
  lapN = (FINT(S.C.x) - L->bossX) / L->lap; if (FINT(S.C.x) < L->bossX) lapN = -1;
  jump = lapN < 5 ? FXI((5 - lapN) * L->lap) : 0;
  if (jump) shift_world(jump);
}

/* ---------------- MR. MIDNIGHT ---------------- */
/* a flight time near tt (frames) for a ball thrown after `wait`, the cart on whole rail from 30 frames before it comes
   down until 12 after, no broken rail near (cpaths[3] holds the cart's path) */
static s16 ring_flight(s16 tt, s16 wait) {
  s16 d, i;
  for (d = 0; d <= 48; d += 2) for (i = 0; i < 2; i++) {
    s16 t = i ? tt - d : tt + d;
    if (t >= 56 && t <= 118 && t + wait < cpaths_n[3] && path_clear(3, t + wait - 30, t + wait + 12, 28)) return t;
  }
  return 0;
}
static void step_ring(void) {
  u8 open = B->st == BS_OPEN, hard = !easy(), fa = fast();
  fx csy = S.C.y - S.camy, tx = FXI(open ? 178 : 220), ty = csy - FXI(open ? 86 : 108), wx, wy;
  if (ty < -FXI(6)) ty = -FXI(6);
  ty += FMULI(fsinx((u16)(B->t * PER(40))), open ? 3 : 8);
  if (B->st == BS_ENTER) { B->sx += fmul(tx - B->sx, FX(0.04)); B->sy = ty; if (B->t > 90) { B->st = BS_CLOSED; B->t = 0; } return; }
  B->sx += fmul(tx + FMULI(fsinx((u16)(B->t * PER(70))), open ? 6 : 24) - B->sx, FX(0.06)); B->sy += fmul(ty - B->sy, FX(0.08));
  wx = S.camx + B->sx; wy = S.camy + B->sy;
  if (B->st == BS_CLOSED) {
    const s16 WIND = 26;
    if (B->t == 40 - WIND || ((fa || hard) && B->t == (fa ? 92 : 125) - WIND) || (fa && hard && B->t == 145 - WIND)) {
      B->wind = WIND; B->nth = B->t < 60 ? 0 : B->t < 130 ? 1 : 2; snd_sfx(SFX_HAT);
    }
    /* (the look ahead for the throw is worked out during the wind-up: it is ready as the wind-up ends) */
    if (B->wind > 0) { if (B->wind == WIND - 1) path_get(3, PO_RINGBALL, 180, NULL); if (--B->wind == 0) B->thr = 1; }
    if (B->thr && path_get(3, PO_RINGBALL, 180, NULL)) {
      static const s16 LX[3] = { 8, 56, 100 };
      u8 n = fa || (hard && B->nth >= 1) ? 3 : 2, i, thrown = 0;
      B->thr = 0;
      for (i = 0; i < n; i++) {
        s16 tt = ring_flight(70 + i * 8, i * 24); const CartPt *at; fx lx, dx, dy, x0 = wx - FXI(30), y0 = wy + FXI(30); Shot *b;
        if (!tt) continue;
        at = &cpaths[3][tt + i * 24]; lx = at->x + FXI(LX[i]); dx = lx - x0; dy = at->y - FXI(16) - y0;
        if (!(b = shot_new(SK_BALL))) break;
        b->x = x0; b->y = y0; b->vx = dx / tt; b->vy = (dy - FMULI(FX(0.015), (s32)tt * tt)) / tt; b->g = FX(0.03);
        b->t = -i * 24; b->c = "pmx"[i]; b->lx = lx; b->ty = at->y; thrown++;
      }
      if (thrown) snd_sfx(SFX_TOSS);
    }
    if (B->t == (fa ? 128 : hard ? 165 : 120) && ((B->cyc & 1) || fa || hard)) B->pend = 1;
    if (B->pend && clear_ahead(PO_RINGPOP, 120, NULL) == 1) {
      u8 n = fa && hard ? 5 : 4, i; fx sp = fmul(spd(), FX(1.1));
      B->pend = 0; S.pack++;
      for (i = 0; i < n; i++) {
        Ghost *g = gh_new(GK_POP); if (!g) break;
        g->x = wx - FXI(10) + FXI(i * 6); g->y = wy + FXI(30); g->by = wy + FXI(40 + i * 6); g->t = -i * 6; g->i = i; g->pack = S.pack; g->n = n; g->sp = sp;
      }
      snd_sfx(SFX_CAPE);
    }
    if (B->t > (fa ? 150 : 190) + (B->pend ? 30 : 0)) { B->st = BS_OPEN; B->t = 0; B->pend = 0; snd_sfx(SFX_HAT); }
  } else if (B->st == BS_OPEN) {
    if (in_beam(wx, wy + FXI(18), FXI(12))) hit_on(wx + fmul(rngf(), FXI(20)) - FXI(10), wy + FXI(18), 0, FX(1.2));
    if (B->hp <= 0) { boss_die(wx, wy + FXI(18)); return; }
    if (B->t > (easy() ? 110 : fa ? 64 : 78)) { B->st = BS_CLOSED; B->t = 0; B->cyc++; }
  }
}


/* ---------------- KING CUCKOO ---------------- */
static void clock_bob(fx *x, fx *y) {   /* the pendulum's bob (the pivot 52 under it, the rod 50) */
  u16 a = (u16)FINT(FMULI(B->pa, 10430));
  *x = S.camx + B->sx + FMULI(fsinx(a), 50); *y = S.camy + B->sy + FXI(52) + FMULI(fcosx(a), 50);
}
static void step_clock(void) {
  u8 fa = fast(), hard = !easy(); fx csy = S.C.y - S.camy, tx = FXI(196), ty = csy - FXI(124), bx, by;
  if (ty < FXI(24)) ty = FXI(24);
  ty += FMULI(fsinx((u16)(B->t * PER(46))), 4);
  if (B->st != BS_CHIME) { B->ph += fa ? 683 : 546; B->pa = fmul(fsinx((u16)B->ph), fa ? FX(0.95) : FX(0.8)); }   /* (2π / 96, / 120) */
  else B->pa = fmul(B->pa, FX(0.9));
  if (B->st == BS_ENTER) { B->sx += fmul(tx - B->sx, FX(0.04)); B->sy = ty; if (B->t > 90) { B->st = BS_SWING; B->t = 0; } return; }
  B->sx += fmul(tx + FMULI(fsinx((u16)(B->t * PER(80))), 14) - B->sx, FX(0.05)); B->sy += fmul(ty - B->sy, FX(0.08));
  clock_bob(&bx, &by);
  if (B->st == BS_SWING) {
    if (in_beam(bx, by, FXI(9))) hit_on(bx + fmul(rngf(), FXI(12)) - FXI(6), by, 0, FX(1.4));
    if (B->hp <= 0) { boss_die(bx, by); return; }
    if (!(B->t % 60)) snd_sfx(SFX_TICK);
    if (B->t > (fa ? 200 : 250)) { B->st = BS_CHIME; B->t = 0; B->cog = fa && hard ? 3 : 2; B->cogT = 0; snd_sfx(SFX_HAT); }
  } else if (B->st == BS_CHIME) {
    if (B->t == 12) { snd_sfx(SFX_CAPE); pop_add(POP_CUCKOO, S.camx + B->sx - FXI(4), S.camy + B->sy - FXI(20), 50, 'l'); }
    if (B->t > 24 && B->cog > 0 && B->t - B->cogT > 26) { if (cog_launch()) { B->cog--; B->cogT = B->t; snd_sfx(SFX_TOSS); } }
    if (B->t > 24 + 26 * 3 + 40 || (B->cog == 0 && B->t - B->cogT > 30)) { B->st = BS_SWING; B->t = 0; B->cyc++; B->cog = 0; }
  }
}


/* ---------------- THUNDERHEAD ---------------- */
/* stormCall's three ways (ride, speed up, brake: game.js run()) after a late reaction, worked out over many frames: the
   ride in cpaths[4], speeding up in [5], braking in [6]. The ways part at step SJ_REACT, not REACT: the paths are handed
   over up to SJ_LATE frames after they were begun, and a path begun d frames ago shows a reaction REACT + SJ_LATE - d
   frames from now, never less than REACT (stricter, if anything). */
#define REACT 22
#define CLR 26
#define SJ_LATE 30
#define SJ_REACT (REACT + SJ_LATE)
#define SJ_N (164 + SJ_LATE)
u8 boss_pj_step(void) {
  static const Inp RI = { 0, 1, 0, 0, 0, 0 }, LE = { 1, 0, 0, 0, 0, 0 }, Z = { 0 };
  if (!SJ.on || SJ.done) return 0;
  if (SJ.i < SJ_REACT) {
    phys_step(&SJ.c[0], &Z, L); SJ.i++;
    pj_put_pt(4, SJ.i, &SJ.c[0]); pj_put_pt(5, SJ.i, &SJ.c[0]); pj_put_pt(6, SJ.i, &SJ.c[0]);
    if (SJ.i == SJ_REACT) SJ.c[1] = SJ.c[2] = SJ.c[0];
  } else {
    SJ.i++;
    phys_step(&SJ.c[0], &Z, L); pj_put_pt(4, SJ.i, &SJ.c[0]);
    phys_step(&SJ.c[1], &RI, L); pj_put_pt(5, SJ.i, &SJ.c[1]);
    phys_step(&SJ.c[2], &LE, L); pj_put_pt(6, SJ.i, &SJ.c[2]);
  }
  if (SJ.i >= SJ_N) SJ.done = 1;
  return 1;
}
static void sj_begin(void) { SJ.c[0] = S.C; SJ.i = 0; SJ.on = 1; SJ.done = 0; SJ.f0 = S.frame; pj_put_pt(4, 0, &S.C); pj_put_pt(5, 0, &S.C); pj_put_pt(6, 0, &S.C); }
static u8 sj_ready(void) {   /* the three ways from now (shifted), or 0 (and begun again if they no longer hold) */
  u16 d = (u16)(S.frame - SJ.f0); u8 s, k; const CartPt *q;
  if (!SJ.on) { sj_begin(); return 0; }
  if (!SJ.done) return 0;
  q = &cpaths[4][d];
  if (d > SJ_LATE || q->air != (S.C.rail < 0) || q->x - S.C.x >= FXI(2) || S.C.x - q->x >= FXI(2) || q->y - S.C.y >= FXI(2) || S.C.y - q->y >= FXI(2)) { sj_begin(); return 0; }
  for (s = 4; s <= 6; s++) { CartPt *p = cpaths[s]; for (k = 0; k + d <= SJ_N; k++) p[k] = p[k + d]; cpaths_n[s] = 165; path_fresh(s); }
  SJ.on = 0; return 1;
}
static u8 storm_hit(u8 s) {   /* a way that runs into a bolt already called (while it falls, with room to spare) */
  u8 i; s16 k;
  for (i = 0; i < B->nstk; i++) { const Strike *t = &B->stk[i]; for (k = t->t - 2 < 0 ? 0 : t->t - 2; k <= t->t + 12 && k < cpaths_n[s]; k++) { fx dx = cpaths[s][k].x - t->x; if (dx < FXI(20) && dx > -FXI(20)) return 1; } }
  return 0;
}
static u8 storm_spot(fx sx, fx *ry) { return !gap_near(sx - FXI(40), sx + FXI(40)) && rail_below(L, sx, S.camy - FXI(60), ry) >= 0; }
static u8 storm_call(u8 pair) {   /* game.js stormCall: adds the strikes; 0 if not now */
  static const u8 TS[7] = { 110, 100, 120, 90, 130, 140, 150 };
  u8 i;
  for (i = 0; i < 7; i++) {
    u8 T = TS[i]; fx x = cpaths[4][T].x, fx_ = cpaths[5][T].x, bx = cpaths[6][T].x, ya, yb; u8 fOk, sOk;
    if (!path_clear(4, 10, T + 14, 30)) continue;
    if (pair) {
      if (fx_ - x < FXI(CLR + 6) || x - bx < FXI(CLR + 6)) continue;
      { fx yx; if (!storm_spot(fx_, &ya) || !storm_spot(bx, &yb) || !storm_spot(x, &yx)) continue; }
      if (B->nstk + 2 > MAX_STK) return 0;
      { Strike *k = &B->stk[B->nstk++]; k->x = fx_; k->y = ya; k->t = k->T = T; k->bolt = 0; }
      { Strike *k = &B->stk[B->nstk++]; k->x = bx; k->y = yb; k->t = k->T = T; k->bolt = 0; }
      return 1;
    }
    fOk = fx_ - x > FXI(CLR) && path_clear(5, 10, T + 14, 30) && !storm_hit(5);
    sOk = x - bx > FXI(CLR) && path_clear(6, 10, T + 14, 30) && !storm_hit(6);
    if (!fOk && !sOk) continue;
    if (!storm_spot(x, &ya)) continue;
    if (B->nstk >= MAX_STK) return 0;
    { Strike *k = &B->stk[B->nstk++]; k->x = x; k->y = ya; k->t = k->T = T; k->bolt = 0; }
    return 1;
  }
  return 0;
}
static void step_storm(void) {
  u8 fa = fast(), hard = !easy(), i, j; fx csy = S.C.y - S.camy, tx = FXI(188), ty = csy - FXI(112), hx, hy;
  if (ty < FXI(16)) ty = FXI(16);
  ty += FMULI(fsinx((u16)(B->t * PER(37))), 5);
  for (i = 0; i < B->nstk; i++) {
    Strike *k = &B->stk[i];
    k->t--; if (k->t == 0) { k->bolt = 10; S.flash = 6; S.shake = 6; snd_sfx(SFX_THUD); }
    if (k->bolt > 0) { k->bolt--; if (!S.C.inv && S.mode == M_PLAY && S.C.x - k->x < FXI(13) && k->x - S.C.x < FXI(13)) { die(WHY_GHOST); return; } }
  }
  for (i = j = 0; i < B->nstk; i++) if (B->stk[i].t > 0 || B->stk[i].bolt > 0) B->stk[j++] = B->stk[i];
  B->nstk = j;
  if (B->st == BS_ENTER) { B->sx += fmul(tx - B->sx, FX(0.04)); B->sy = ty; if (B->t > 90) { B->st = BS_DRIFT; B->t = 0; } return; }
  B->sx += fmul(tx + FMULI(fsinx((u16)(B->t * PER(90))), 22) - B->sx, FX(0.04)); B->sy += fmul(ty - B->sy, FX(0.06));
  if (B->st == BS_DRIFT) {
    if (B->t > (fa ? 45 : 70)) { B->st = BS_CHARGE; B->t = 0; B->n = fa && hard ? 4 : 3; B->callT = -99; snd_sfx(SFX_HAT); }
  } else if (B->st == BS_CHARGE) {
    hx = S.camx + B->sx; hy = S.camy + B->sy + FXI(30);
    if (in_beam(hx, hy, FXI(10))) hit_on(hx + fmul(rngf(), FXI(14)) - FXI(7), hy, 0, FX(1.4));
    if (B->hp <= 0) { B->nstk = 0; boss_die(hx, hy); return; }
    if (B->n > 0) {
      u8 near = 0; for (i = 0; i < B->nstk; i++) if (B->stk[i].t > 45) near = 1;
      if (B->t > 20 && B->t - B->callT > 50 && !near) {
        if (sj_ready() && storm_call(fa && !(B->n & 1) && !B->nstk)) { B->n--; B->callT = B->t; snd_sfx(SFX_SPIT); }
      } else if (!SJ.on) sj_begin();   /* (begin the next look ahead while waiting) */
    }
    if (B->t > 150 && !B->nstk && (B->n == 0 || B->t > 340)) { B->st = BS_DRIFT; B->t = 0; B->cyc++; }
  }
}

/* ---------------- the step ---------------- */
void boss_step(void) {
  const Cart *C = &S.C;
  if (B->waitLap) { if (C->x < FXI(L->bossX)) return; B->waitLap = 0; snd_play(SONG_BOSS); }
  B->t++; if (B->hit > 0) B->hit--;
  if (!B->dead && S.frame % 360 == 200 && S.bat < FXI(70)) {
    Shot *b = shot_new(SK_CELL);
    if (b) { b->sx = FXI(230) + fmul(rngf(), FXI(60)); b->y = S.camy - FXI(10); b->vy = FX(0.8); }
  }
  if (B->dead) { if (++B->t2 == 150 && S.mode == M_PLAY) snd_play(SONG_OF(L->music)); return; }
  switch (B->k) {
  case BS_RING: step_ring(); break;
  case BS_CLOCK: step_clock(); break;
  case BS_STORM: step_storm(); break;
  default: break;
  }
}

/* ---------------- drawing (front to back) ---------------- */
static u8 fade_hide(void) {   /* the fade as it dies (globalAlpha 1 - t2 / 90): an ordered flicker */
  static const u8 ORD[16] = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
  if (!B->dead) return 0;
  if (B->t2 > 90) return 1;
  return ORD[S.frame & 15] < (u8)((B->t2 * 16) / 90);
}
static void boss_bar(u8 k) {   /* (the length only when the HP change: fdiv is dear on the 68000) */
  static fx lh = -1, lm; static s16 n;
  if (B->hp != lh || B->max != lm) { lh = B->hp; lm = B->max; n = FINT(fmul(fdiv(B->hp, B->max), FXI(102)) + FX(0.5)); if (n < 0) n = 0; if (n > 102) n = 102; }
  if (n) spr_frame(F_BB_FILL + n, 0, VY0 + 6, 0);   /* (under the HUD: the port's play starts 8 px higher) */
  spr_frame(F_BB_NAME + k, 0, VY0 + 6, 0);
}
static void draw_ring(void) {
  s16 x = FRND(B->sx), y = FRND(B->sy) + VY0, f = S.frame;
  u8 open = B->st == BS_OPEN, fl = B->hit && (f & 2), wind = B->wind > 0, k;
  if (!B->dead) boss_bar(0);
  if (fade_hide()) return;
  /* the juggling (hat down, while no ball is thrown) and the wind-up */
  if (!open && !B->dead) {
    u8 any = 0, i; for (i = 0; i < S.nsh; i++) if (S.sh[i].k == SK_BALL) { any = 1; break; }
    if (!any) for (k = 0; k < 3; k++) {
      u16 a = (u16)(f * (wind ? PER(3) : PER(7)) + k * 21816U);
      s16 bx = x - 32 + FRND(FMULI(fcosx(a), wind ? 9 : 7)), by = y + (wind ? 20 : 28) + FRND(FMULI(fsinx(a), wind ? 16 : 12));
      spr_frame(F_MN_BALL + k, bx, by, 0);
      if (wind) spr_frame(F_MN_BGLOW + ((f >> 1) & 1), bx, by, 0);
    }
  }
  if (wind && !B->dead) spr_frame(F_MN_WIND + ((f >> 2) & 1), x - 32, y - 6 - ((f >> 2) & 1), 0);
  /* the hat: low over the eyes, or raised (and tilting) */
  if (open) { s16 o = B->t < 10 ? B->t : 10, tl = FRND(FMULI(fsinx((u16)(f * PER(7))), 3)); spr_frame(F_MN_HAT + 3 + tl, x, y - 22 - o, 0); }
  else spr_frame(F_MN_HAT + 3, x, y + 4, 0);
  /* the face */
  if (!open) k = ((f >> 3) & 1) + (fl ? 2 : 0);
  else { s16 s = fsin((u16)(f * PER(6))); if (s < 0) s = -s; k = 4 + (s < 4096 ? 0 : s < 12288 ? 1 : 2) + (fl ? 3 : 0); }
  spr_frame(F_MN_FACE + k, x, y, 0);
  /* the body (its flutter), the aura */
  spr_frame(F_MN_BODY + umod32_16(udiv32_16((u32)f * 4244, 10000), 24), x, y, 0);
  spr_frame(F_MN_AURA + umod32_16(udiv32_16((u32)f * 8, 145), 8), x, y, 0);
}
#define SXB(x) ((s16)FINT((x) - S.camx))
#define SYB(y) ((s16)(FINT((y) - S.camy) + VY0))
static u16 dotf(u8 c) { u8 i; for (i = 0; DOTC[i]; i++) if (DOTC[i] == c) return F_DOT + i; return F_DOT; }
static u8 txpal(u8 c) { u8 i; for (i = 0; TXC[i]; i++) if (TXC[i] == c) return TXPAL0 + i; return TXPAL0; }
/* where to shine: a blinking arrow (and LIGHT IT! the first time round) at the weak point, while it is not being lit */
static void light_it(s16 tx, s16 ty, s16 dy) {
  if (B->dead || B->hit || !((S.frame >> 3) & 1) || S.mode != M_PLAY) return;
  if (dy != 99) spr_frame_pal(F_POPW + POP_LIGHTIT - 1, tx - 12, ty + dy, 0, txpal('m'));
  spr_frame(F_LARROW, tx, ty, 0);
}
static void draw_clock(void) {
  s16 x = FRND(B->sx), y = FRND(B->sy) + VY0, f = S.frame, X, k, bx, by;
  u8 chime = B->st == BS_CHIME, fl = B->hit && (f & 2), live = B->st == BS_SWING && !B->dead, out = 0;
  u16 a = (u16)FINT(FMULI(B->pa, 10430));
  bx = x + FRND(FMULI(fsinx(a), 50)); by = y + 52 + FRND(FMULI(fcosx(a), 50));
  if (!B->dead) boss_bar(1);
  if (live && !B->hit) light_it(bx - 13, by, B->cyc == 0 ? 12 : 99);
  if (fade_hide()) return;
  X = x + (chime ? sin_step((u16)(f * PER(2)), 1) : 0);
  /* the dial's hands, the dial */
  k = (s16)((u32)(u16)(f * (chime ? PER(3) : PER(12)) + 1024) >> 11); spr_frame(F_CK_MH + (k & 31), X, y + 31, 0);
  k = (s16)((u32)(u16)(f * PER(70) + 1024) >> 11); spr_frame(F_CK_HH + (k & 31), X, y + 31, 0);
  spr_frame(F_CK_DIAL + ((fast() || chime) ? 1 : 0) + (fl ? 2 : 0), X, y + 31, 0);
  /* the door, the cuckoo out of it on the hour */
  if (chime) { s16 o = (B->t - 8) * 2, o2 = (24 + 26 * 3 + 40 - B->t) * 2; if (o2 < o) o = o2; if (o > 14) o = 14; out = o > 0 ? o : 0; }
  spr_frame(F_CK_DOOR + (out ? out - 1 + ((f >> 2) & 1) : 0), X, y, 0);
  /* the dancers on the balcony */
  { u16 tw = (u16)(f * (chime ? PER(6) : PER(40))); u8 s;
    for (s = 0; s < 2; s++) spr_frame(F_CK_DNC, X + (s ? 17 : -17) + sin_step(tw + (s ? 32768U : 0), 6), y + 50, 0); }
  if (((f >> 3) % 5) == 0) spr_frame(F_CK_TW, X, y, 0);
  spr_frame(F_CK_HOUSE + (fl ? 1 : 0), X - 0, y, 0);
  /* the pendulum: the bob, its glow, the rod */
  spr_frame(F_CK_BOB + (fl ? 1 : 0) + (live ? 2 : 0) + (B->hit ? 4 : 0), bx, by, 0);
  if (live) { s16 s = fsin((u16)(f * PER(6))); spr_frame(F_CK_BGLOW + (s < -8192 ? 0 : s < 0 ? 1 : s < 8192 ? 2 : 3), bx, by, 0); }
  { s32 q = FINT(FMULI(B->pa, 40) + FX(0.5)) + 40; if (q < 0) q = 0; if (q > 80) q = 80; spr_frame(F_CK_ROD + q, x, y + 52, 0); }
  /* the weights, the glow round it */
  spr_frame(F_CK_WT + 3 + sin_step((u16)(f * PER(30)), 3), x, y, 0);
  spr_frame(F_CK_WT + 10 + sin_step((u16)(f * PER(30) + 20861U), 3), x, y, 0);
  spr_frame(F_CK_RING + ((f >> 3) & 1), x, y, 0);
}
/* the crackle under a mark, dots 2 px apart down to it: one column whose tiles (ngact.js th_ck) are picked for the
   frame into a RAM list (two, by turns: the V-blank sees a new list each frame and rewrites the column). 0: too short */
static u16 ck_buf[2][MAX_STK][2 * 16]; static u8 ck_fl, ck_i;
static u8 storm_crackle(s16 sx, s16 ya, s16 yb, u8 w4, u8 cl, s16 f) {
  s16 Y0 = ya & ~15, Y1 = (yb - 1) & ~15, Y; u16 *e = ck_buf[ck_fl][ck_i], *o = e;
  u8 M = w4 ? 9 : 5, q = (f >> 1) & (w4 ? 1 : 3), p, n = 0;
  if (yb <= ya || Y0 == Y1 || ((Y1 - Y0) >> 4) >= 16 || ck_i >= MAX_STK) return 0;
  ck_i++;
  p = umod32_16((u16)(Y0 * 5 + f), M);
  for (Y = Y0; Y <= Y1; Y += 16, n++) {
    u8 idx = w4 ? (cl * 9 + p) * 2 + q : 36 + p * 4 + q, v = 0;
    const NgFrame *F = &NG_FRAME[F_TH_CK + idx * 2 + (ya & 1)];
    if (Y == Y0 && ya > Y) v = ya - Y; else if (Y == Y1 && yb - Y < 16) v = 15 + (yb - Y);
    o[0] = 0; o[1] = 0;
    if (F->nc) { const NgCol *c = &NG_COL[F->c0]; s16 i = (s16)v - ((F->oy + c->dy) >> 4); if (i >= 0 && i < (s16)c->n) { o[0] = c->e[i * 2]; o[1] = c->e[i * 2 + 1]; } }
    o += 2; if (w4) { p += 8; if (p >= 9) p -= 9; }   /* (Y up 16: 5·16 = 80, 8 mod 9 and 0 mod 5) */
  }
  spr_col(e, n, sx - 8 + spr_dx, Y0 + spr_dy);
  return 1;
}
static void draw_storm(void) {
  s16 x = FRND(B->sx), y = FRND(B->sy) + VY0, f = S.frame, i;
  u8 ch = B->st == BS_CHARGE, fl = B->hit && (f & 2);
  u16 b = spr_count();
  ck_fl ^= 1; ck_i = 0;
  if (!B->dead) boss_bar(2);
  if (!B->dead && !B->hit && ch) light_it(x - 16, y + 30, B->cyc == 0 ? 12 : 99);
  spr_hold(1, b); b = spr_count();
  /* the strikes: a bolt, or the mark counting down to it */
  for (i = 0; i < B->nstk; i++) {
    const Strike *k = &B->stk[i]; s16 sx = SXB(k->x), sy = SYB(k->y);
    if (k->bolt > 0) {
      u8 hot = k->bolt > 5; s16 by = y + 40, bx = x, yy, j = 0, ix = FINT(k->x), den = sy - by > 1 ? sy - by : 1, jm = 0;
      spr_frame(F_TH_IMP + k->bolt - 1, sx, sy, 0);
      for (yy = by; yy < sy; yy += 8, j++) {
        s16 nx = sx + sdiv16(muls16(x - sx, den - (yy + 8 - by)), den) + (yy + 8 < sy ? (s16)umod32_16((u16)(yy * 7 + f * 3), 11) - 5 : 0), dx = nx - bx;
        if (j >= 2 && jm == 0 && yy + 16 < sy) spr_frame(F_TH_FORK + hot * 2 + (((j + ix) & 1) ? 1 : 0), bx, yy, 0);
        if (dx < -16) dx = -16; if (dx > 16) dx = 16;
        spr_frame(F_TH_SEG + hot * 33 + dx + 16, bx, yy, 0); bx = nx; if (j >= 2 && ++jm == 3) jm = 0;
      }
      continue;
    }
    { s16 T = k->T ? k->T : 1, u100 = 100 - sdiv16(muls16(k->t, 100), T), yy, rr; u8 on = (f >> (u100 > 70 ? 1 : 2)) & 1;
      if (B->cyc == 0 && B->n >= 1) spr_frame_pal(F_POPW + POP_SLOWFAST - 1, sx, sy - 40, 0, txpal('l'));
      spr_frame(F_TH_SPOT + on, sx, sy, 0);
      rr = 12 - (s16)udiv16((u16)(u100 * 4 + 50), 100);
      spr_frame(F_TH_RING + (rr - 8) * 12 + (s16)umod32_16(udiv32_16(mulu16((u16)f, 1146), 1000), 6) * 2 + on, sx, sy, 0);
      { s16 dn = sy - y > 1 ? sy - y : 1; u16 cdf = F_TH_CD + (u100 > 60); u8 m3 = umod32_16((u16)(((y + 44) >> 1) + (f >> 1)), 3);
        if (m3 == 0) for (yy = y + 44; yy < sy - 6; yy += 6) spr_frame(cdf, x + sdiv16(muls16(sx - x, yy - y), dn), yy, 0); }   /* ((yy >> 1) goes up 3 a step: all or none) */
      if (u100 > 45 && !storm_crackle(sx, y + 46, sy - 4, u100 > 75, u100 > 75 && on, f)) { u8 w = u100 > 75 ? 4 : 2, m = u100 > 75 ? 1 : 3; u16 df = dotf((u100 > 75 && on) ? 'l' : 'n');
        for (yy = y + 46; yy < sy - 4; yy += 2) if ((((yy >> 1) + (f >> 1)) & m) == 0) spr_frame(df, sx - w + (s16)umod32_16((u16)(yy * 5 + f), w * 2 + 1), yy, 0); }
    }
  }
  spr_hold(2, b); b = spr_count();
  if (fade_hide()) return;
  /* the heart in the rent */
  if (ch || B->dead) {
    s16 s = fsin((u16)(f * PER(5)));
    spr_frame(F_TH_HSP + (s16)(udiv32_16(mulu16((u16)f, 7276), 10000) & 7), x, y + 30, 0);
    spr_frame(F_TH_HEART + (fl ? 2 : ((f >> 2) & 1)), x, y + 30, 0);
    spr_frame(F_TH_HGLOW + (s < -10923 ? 0 : s < 0 ? 1 : s < 10923 ? 2 : 3), x, y + 30, 0);
  }
  spr_hold(3, b);
  /* the face, the lightning in the cloud, the cloud */
  { s16 look = S.C.x - S.camx - FXI(x) >= 0 ? 1 : -1, k;
    if (!ch) k = fl * 3 + (umod32_16((u16)f, 260) < 6 ? 2 : look > 0 ? 1 : 0);
    else { s16 s = fsin((u16)(f * PER(3))); k = 6 + (fl * 2 + (look > 0)) * 4 + (s < -10923 ? 0 : s < 0 ? 1 : s < 10923 ? 2 : 3); }
    spr_frame(F_TH_FACE + k, x, y, 0); }
  b = spr_count();
  if (ch) { u16 q = udiv16((u16)f, 23), r = (u16)f - q * 23; if (r < 3 || umod32_16((u16)f, 37) < 2) spr_frame(F_TH_ZAP + umod32_16(q, 5) * 7 + umod32_16((u16)f, 7), x, y, 0); }
  spr_hold(4, b);
  spr_frame(F_TH_CLOUD + (fl ? 2 : ch ? 1 : 0), x, y, 0);
  /* the rain: the 40 drops baked whole (period 120 frames, ngact.js th_rains): ~10 columns, not 40 one-tile sprites */
  { u16 b5 = spr_count(); spr_frame(F_TH_RAINS + umod32_16((u16)f, 120), x, y, 0); spr_hold(5, b5); }
}
void boss_draw(void) {
  if (B->waitLap) return;
  if (B->dead && B->t2 > 90) return;
  switch (B->k) {
  case BS_RING: draw_ring(); break;
  case BS_CLOCK: draw_clock(); break;
  case BS_STORM: draw_storm(); break;
  default: break;
  }
}
