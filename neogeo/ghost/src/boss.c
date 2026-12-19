
/* GHOST TRAIN (NEOGEO) — the bosses (game.js bossStart … bossDie, drawBoss): MR. MIDNIGHT (the ring), KING CUCKOO
   (the clock), THUNDERHEAD (the storm), THE MANOR. The logic follows game.js line by line in 16.16 fixed point; the
   pictures are parts cut from the browser's own drawing (tools/ngact.js 'boss'), put together here. */
#include "gt.h"
#include "snd.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"

static s8 sin_step(u16 a, u8 n) { return (s8)FRND(FMULI(fsinx(a), n)); }   /* round(sin a · n) */

#define STORM_OPEN 48
#define STORM_OPEN_EASY 64   /* THUNDERHEAD: frames the heart is bare after each call (game.js STORM_OPEN) */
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
  case BS_STORM: B->hp = B->max = FXI(e ? 280 : boss_hp(400)); B->sx = FXI(380); B->sy = FXI(20); B->open = 0; break;
  case BS_CLOCK: B->hp = B->max = FXI(e ? 260 : boss_hp(360)); B->sx = FXI(360); B->sy = FXI(30); break;
  case BS_RING: B->hp = B->max = FXI(e ? 120 : boss_hp(210));   /* (EASY 150 → 120, こあ 2026-12-19) */ B->sx = FXI(360); B->sy = FXI(50); break;
  default: B->hp = B->max = FXI(3); B->core = B->coreMax = FXI(e ? 120 : boss_hp(120)); B->wx = S.camx - FXI(140); B->sx = -FXI(140);
    B->win[0] = B->win[1] = B->win[2] = 1; B->wo = -1; B->my = NOPOS;
#ifdef MANORDOOR
    B->hp = 0; B->win[0] = B->win[1] = B->win[2] = 0;   /* (debug: straight to the door) */
#endif
    break;
  }
  snd_stop(); snd_play(SONG_BOSS); snd_sfx(SFX_ROAR);
  pop_add(POP_BOSS0 + L->boss - 1, S.camx + FXI(160), S.camy + FXI(70), 120, 'p');
}
/* a miss in a boss fight (こあ 2026-12-17, every machine alike; game.js bossReset / BOSS_HEAL): EASY and NORMAL keep
   what the light took off and the boss heals a tenth of its full HP (THE MANOR: its eye's core, and each unbroken
   window's crack; broken windows stay broken); ARCADE brings it back whole (every window too) */
#define HEAL(v) ((v) / 10)
void boss_reset(void) {
  u8 i;
  if (S.gm == GM_ARCADE) {
    B->hp = B->max;
    if (B->k == BS_MANOR) { B->core = B->coreMax; for (i = 0; i < 3; i++) { B->win[i] = 1; B->wcap[i] = 0; } }
  } else if (B->k != BS_MANOR) { B->hp += HEAL(B->max); if (B->hp > B->max) B->hp = B->max; }
  else {
    B->core += HEAL(B->coreMax); if (B->core > B->coreMax) B->core = B->coreMax;
    for (i = 0; i < 3; i++) if (B->win[i]) { B->wcap[i] -= HEAL(750); if (B->wcap[i] < 0) B->wcap[i] = 0; }
  }
  if (B->k == BS_MANOR) { B->wo = -1; B->open = 0; }
  B->thr = 0; SJ.on = 0;
  if (B->k != BS_MANOR) { B->st = BS_ENTER; B->t = 0; B->sx = FXI(360); B->nstk = 0; if (B->k == BS_STORM) B->open = 0; }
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
      u8 n = hard && (fa || B->nth >= 1) ? 3 : 2, i, thrown = 0;   /* (EASY: two, angry too) */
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
    if (B->t > (easy() ? 130 : fa ? 72 : 88)) { B->st = BS_CLOSED; B->t = 0; B->cyc++; }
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
  /* while it drifts it rides high; to charge it comes down over the cart, at its side whatever the pace, so the heart is
     in reach of the light on a low battery or with a direction held (game.js stepStorm, PR 6675) */
  u8 fa = fast(), hard = !easy(), i, j, ch = B->st == BS_CHARGE; fx csy = S.C.y - S.camy, tx = ch ? S.C.x - S.camx + FXI(60) : FXI(188), ty, hx, hy;
  if (ch) ty = csy - FXI(90); else { ty = csy - FXI(112); if (ty < FXI(16)) ty = FXI(16); }
  ty += FMULI(fsinx((u16)(B->t * PER(37))), ch ? 3 : 5);
  for (i = 0; i < B->nstk; i++) {
    Strike *k = &B->stk[i];
    k->t--; if (k->t == 0) { k->bolt = 10; S.flash = 6; S.shake = 6; snd_sfx(SFX_THUD); }
    if (k->bolt > 0) { k->bolt--; if (!S.C.inv && S.mode == M_PLAY && S.C.x - k->x < FXI(13) && k->x - S.C.x < FXI(13)) { die(WHY_GHOST); return; } }
  }
  for (i = j = 0; i < B->nstk; i++) if (B->stk[i].t > 0 || B->stk[i].bolt > 0) B->stk[j++] = B->stk[i];
  B->nstk = j;
  if (B->st == BS_ENTER) { B->sx += fmul(tx - B->sx, FX(0.04)); B->sy = ty; if (B->t > 90) { B->st = BS_DRIFT; B->t = 0; } return; }
  B->sx += fmul(tx + FMULI(fsinx((u16)(B->t * PER(90))), ch ? 8 : 22) - B->sx, ch ? FX(0.07) : FX(0.04)); B->sy += fmul(ty - B->sy, FX(0.06));
  if (B->st == BS_DRIFT) {
    if (B->t > (fa ? 45 : 70)) { B->st = BS_CHARGE; B->t = 0; B->n = fa && hard ? 4 : 3; B->callT = -99; snd_sfx(SFX_HAT); }
  } else if (B->st == BS_CHARGE) {
    /* the heart is bare only STORM_OPEN frames after each bolt it calls (game.js, こあ 2026-12-19) */
    hx = S.camx + B->sx; hy = S.camy + B->sy + FXI(30);
    if (B->open > 0) B->open--;
    if (B->open > 0 && in_beam(hx, hy, FXI(10))) hit_on(hx + fmul(rngf(), FXI(14)) - FXI(7), hy, 0, FX(1.4));
    if (B->hp <= 0) { B->nstk = 0; boss_die(hx, hy); return; }
    if (B->n > 0) {
      u8 near = 0; for (i = 0; i < B->nstk; i++) if (B->stk[i].t > 45) near = 1;
      if (B->t > 20 && B->t - B->callT > 50 && !near) {
        if (sj_ready() && storm_call(fa && !(B->n & 1) && !B->nstk)) { B->n--; B->callT = B->t; B->open = easy() ? STORM_OPEN_EASY : STORM_OPEN; snd_sfx(SFX_SPIT); }
      } else if (!SJ.on) sj_begin();   /* (begin the next look ahead while waiting) */
    }
    if (B->t > 150 && !B->nstk && (B->n == 0 || B->t > 340)) { B->st = BS_DRIFT; B->t = 0; B->cyc++; B->open = 0; }
  }
}

/* ---------------- the step ---------------- */
/* ---------------- THE MANOR ---------------- */
static const s8 MWX[3] = { 20, 76, 48 }, MWY[3] = { 34, 34, 14 };   /* the windows (game.js manorWin) */
static s16 manor_y(void) { return FRND((B->my == NOPOS ? FXI(30) : B->my) + B->sy); }
#define FURN_FL 44
/* a piece of furniture to throw after `wait` frames (game.js furnLaunch): it lands FURN_FL frames after the throw, on the
   rail where the cart is about T frames from now, at least 70 px past where the cart is as it lands; whole rail 80 px
   before the spot and 50 after, the cart on the rail from T - 40 to T + 8, no other piece within 90 px. Into B->fq */
static u8 furn_launch(u8 kind, s16 wait) {
  static const u8 TS[6] = { 100, 90, 112, 82, 124, 136 };
  fx hx = S.camx + B->sx + FXI(48), hy = S.camy + FXI(manor_y() + 40), x, ry; u8 i, j, n;
  if (!path_get(3, PO_FURN, 170, NULL)) return 0;
  n = cpaths_n[3];
  if (wait + FURN_FL >= n) return 0;
  for (i = 0; i < 6; i++) {
    u8 T = TS[i];
    if (T + 8 >= n) continue;
    x = FXI(FRND(cpaths[3][T].x + FXI(34)));
    if (x - cpaths[3][wait + FURN_FL].x < FXI(70)) continue;
    if (gap_near(x - FXI(80), x + FXI(49))) continue;
    if (!path_clear(3, T - 40, T + 8, 0)) continue;
    for (j = 0; j < S.nsh; j++) { const Shot *b = &S.sh[j]; if (b->k == SK_FURN && b->tx - x < FXI(90) && x - b->tx < FXI(90)) break; }
    if (j < S.nsh) continue;
    if (rail_below(L, x, S.camy - FXI(60), &ry) < 0) continue;
    memset(&B->fq, 0, sizeof B->fq);
    B->fq.k = SK_FURN; B->fq.kind = kind; B->fq.x = hx; B->fq.y = hy; B->fq.g = FX(0.12); B->fq.T = FURN_FL; B->fq.tx = x; B->fq.ty = ry;
    B->hasfq = 1;
    return 1;
  }
  return 0;
}
static void step_manor(void) {
  const Cart *C = &S.C; fx my = C->y - S.camy - FXI(92), hx, hy;
  u8 door = B->st == BS_DOOR, i;
  B->my = B->my == NOPOS ? my : B->my + fmul(my - B->my, FX(0.05));
  if (B->st == BS_ENTER) {
    /* it comes up from behind and leaps clean over the cart, to land on the track ahead */
    fx k = B->t >= 110 ? FXI(1) : (fx)udiv32_16((u32)B->t << 16, 110), e = fmul(fmul(k, k), FXI(3) - 2 * k);
    B->sx = -FXI(140) + FMULI(e, 286); B->sy = -FMULI(fsinx((u16)(k >> 1)), 76); B->wx = S.camx + B->sx;
    if (B->t == 50) snd_sfx(SFX_ROAR);
    if (B->t >= 110) { B->st = B->hp > 0 ? BS_WIN : BS_DOOR; B->t = 0; S.shake = 14; snd_sfx(SFX_THUD); }   /* (hp 0: MANORDOOR) */
    return;
  }
  { fx s = fsinx((u16)(B->t * PER(50))); B->sx += fmul((door ? FXI(124) + 4 * s : FXI(146) + 10 * s) - B->sx, FX(0.05)); }
  if (door) B->sy = 3 * fsinx((u16)(B->t * PER(23)));
  else { fx s = fsinx((u16)(B->t * PER(7))); B->sy = -3 * (s < 0 ? -s : s); }
  B->wx = S.camx + B->sx;
  hx = S.camx + B->sx; hy = S.camy + FXI(manor_y());
  if (!door) {
    /* the windows open one at a time: light the ghost face in an open one until it shatters */
    if (B->wo < 0 && B->t % 70 == 30 && B->t >= B->next) {
      u8 left[3], nl = 0; for (i = 0; i < 3; i++) if (B->win[i]) left[nl++] = i;
      if (nl) { B->wo = left[(B->t / 70) % nl]; B->open = 0; snd_sfx(SFX_CREAK); }
    }
    if (B->wo >= 0) {
      fx wx = hx + FXI(MWX[B->wo]), wy = hy + FXI(MWY[B->wo]);
      B->open++;
      if (B->open >= 50 && B->open < 60) (void)clear_ahead(PO_MSHEET, 90, NULL);   /* (the look ahead ready by 60) */
      if (B->open > 12 && in_beam(wx, wy, FXI(10))) { B->wcap[B->wo] += easy() ? 14 : 10; B->hit = 3; if (!(S.frame % 6)) snd_sfx(SFX_BOSSHIT); }
      if (B->wcap[B->wo] >= 750) {
        B->next = B->t + 90; B->win[B->wo] = 0; sparks(wx, wy, 16, '6'); snd_sfx(SFX_GLASS); add_score(2000, wx, wy - FXI(10), 'm');
        B->wo = -1; B->hp -= FXI(1); S.shake = 8;
        if (B->hp <= 0) { B->st = BS_DOOR; B->t = 0; snd_sfx(SFX_ROAR); }
      } else if (B->open == 60 && clear_ahead(PO_MSHEET, 90, NULL) == 1) {
        Ghost *g = gh_new(GK_SHEET);
        if (g) { g->x = wx; g->y = g->by = wy; g->sp = fmul(spd(), FX(1.4)); }
        snd_sfx(SFX_SPIT);
      } else if (B->open > 160) B->wo = -1;
    }
    /* the furniture: a throw every THROW frames (sooner as the windows go); the house winds up (FW frames: it rears back,
       its door gapes), then throws the piece when furn_launch finds a fair place for it */
    { static const u8 THROW[3] = { 170, 140, 120 };
      s16 broke = 3 - FINT(B->hp), TH = THROW[broke < 0 ? 0 : broke > 2 ? 2 : broke];
      if (B->t % TH == TH - 40) B->fpend = 1;
      if (B->fpend && !B->fw && B->t % 3 == 0) {
        u8 kind = broke > 0 && !easy() && B->fn % 3 == 2;
        if (furn_launch(kind, 20)) { B->fpend = 0; B->fw = 20; snd_sfx(SFX_CREAK); }
      }
      if (B->fw > 0 && --B->fw == 0 && B->hasfq) {
        Shot *b = shot_new(SK_FURN);
        hx = S.camx + B->sx + FXI(48); hy = S.camy + FXI(manor_y() + 40);
        if (b) {
          *b = B->fq; b->x = hx; b->y = hy;
          b->vx = (b->tx - hx) / FURN_FL; b->vy = (b->ty - hy - FX(0.06 * FURN_FL * FURN_FL)) / FURN_FL;
        }
        B->hasfq = 0; B->fn++; snd_sfx(SFX_TOSS);
      }
    }
  } else {
    /* the door: a great eye at the heart of the house. It blinks red for DWIND frames, then spits three orbs one after
       another, slowly, straight at the lamp: a light kept on the eye burns them on the way */
    u8 open = B->t > 40;
    if (open && B->t % 100 == 60) B->pend = 1;
    if (B->pend && !B->dwind && !B->dq && clear_ahead(PO_MDOOR, 24 + 130, NULL) == 1) { B->pend = 0; B->dwind = 24; snd_sfx(SFX_HAT); }
    if (B->dwind > 0 && --B->dwind == 0) { B->dq = 3; B->dqt = 0; }
    if (B->dq > 0 && B->dqt++ % 18 == 0) {
      fx ox, oy, ex = hx + FXI(48), ey = hy + FXI(70), d; Shot *b;
      lamp(&ox, &oy); d = fhypot(ox - ex, oy - ey); if (!d) d = FXI(1);
      if ((b = shot_new(SK_ORB))) { b->x = ex; b->y = ey; b->vx = fmul(fdiv(ox - ex, d), FX(1.1)); b->vy = fmul(fdiv(oy - ey, d), FX(1.1)); b->ride = 1; }
      B->dq--; snd_sfx(SFX_SPIT);
    }
    if (open && in_beam(hx + FXI(48), hy + FXI(70), FXI(15))) {
      B->core -= easy() ? FX(1.4) : FXI(1); B->hit = 4; if (!(S.frame % 6)) snd_sfx(SFX_BOSSHIT);
      if (!(S.frame & 3)) sparks(hx + FXI(48) + fmul(rngf(), FXI(16)) - FXI(8), hy + FXI(70), 2, 'l');
    }
    if (B->core <= 0) boss_die(hx + FXI(48), hy + FXI(60));
  }
}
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
  default: step_manor(); break;
  }
}

/* ---------------- drawing (front to back) ---------------- */
static u8 fade_hide_n(s16 den) {   /* the fade as it dies (globalAlpha 1 - t2 / den): an ordered flicker */
  static const u8 ORD[16] = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
  if (!B->dead) return 0;
  if (B->t2 >= den) return 1;
  return ORD[S.frame & 15] < (u8)((B->t2 * 16) / den);
}
#define fade_hide() fade_hide_n(90)
static void boss_bar(u8 k, fx v, fx m) {   /* (the length only when the HP change: fdiv is dear on the 68000) */
  static fx lh = -1, lm; static s16 n;
  if (v != lh || m != lm) { lh = v; lm = m; n = FINT(fmul(fdiv(v, m), FXI(102)) + FX(0.5)); if (n < 0) n = 0; if (n > 102) n = 102; }
  if (n) spr_frame(F_BB_FILL + n, 0, VY0 + 6, 0);   /* (under the HUD: the port's play starts 8 px higher) */
  spr_frame(F_BB_NAME + k, 0, VY0 + 6, 0);
}
static void draw_ring(void) {
  s16 x = FRND(B->sx), y = FRND(B->sy) + VY0, f = S.frame;
  u8 open = B->st == BS_OPEN, fl = B->hit && (f & 2), wind = B->wind > 0, k;
  if (!B->dead) boss_bar(0, B->hp, B->max);
  if (fade_hide()) return;
  /* the juggling (hat down, while no ball is thrown) and the wind-up; once he throws, the balls still waiting their
     turn (t < 0) stay in his hand (they were drawn nowhere until they flew, こあ 2026-12-19「弾が消えることがある」) */
  if (!B->dead) {
    u8 any = 0, wait = 0, i; for (i = 0; i < S.nsh; i++) if (S.sh[i].k == SK_BALL) { any = 1; if (S.sh[i].t < 0) { u8 c = S.sh[i].c; wait |= 1 << (c == 'm' ? 1 : c == 'x' ? 2 : 0); } }
    if (any || !open) for (k = 0; k < 3; k++) {
      u16 a;
      s16 bx, by;
      if (any && !(wait & (1 << k))) continue;
      a = (u16)(f * (wind ? PER(3) : PER(7)) + k * 21816U);
      bx = x - 32 + FRND(FMULI(fcosx(a), wind ? 9 : 7)); by = y + (wind ? 20 : 28) + FRND(FMULI(fsinx(a), wind ? 16 : 12));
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
u16 dotf(u8 c);
void num_pop(u32 n, s16 x, s16 y, u8 pal);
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
  if (!B->dead) boss_bar(1, B->hp, B->max);
  if (live && !B->hit) light_it(bx - 13, by, B->cyc < 2 ? 12 : 99);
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
  { const NgFrame *F = &NG_FRAME[F_TH_CK + (w4 ? (cl * 9 + umod32_16((u16)(Y0 * 5 + f), M)) * 2 + q : 36 + umod32_16((u16)(Y0 * 5 + f), M) * 4 + q) * 2 + (ya & 1)];
    spr_col(e, n, sx - 8 + F->ox + (F->nc ? NG_COL[F->c0].dx : 0) + spr_dx, Y0 + spr_dy); }   /* (the strip cropped to its drawn pixels: F->ox) */
  return 1;
}
/* the mark's warning column (game.js drawBoss, PR 6675): the red veil from under the cloud (ya) down to the spot (yb),
   26 px wide, as two strips of th_wc tiles (16 px each side of sx) listed in RAM like the crackle's. lev: its strength */
static u16 wc_buf[2][256]; static u16 wc_n;
static void storm_warn(s16 sx, s16 ya, s16 yb, u8 lev) {
  s16 Y0 = ya & ~15, Y1 = (yb - 1) & ~15, Y; u8 side, n;
  if (yb <= ya || ((Y1 - Y0) >> 4) >= 16) return;
  for (side = 0; side < 2; side++) {
    const NgFrame *F = &NG_FRAME[F_TH_WC + lev * 2 + side]; const NgCol *c; u16 *e = wc_buf[ck_fl] + wc_n, *o = e;
    if (!F->nc || wc_n + 2 * 16 > 256) return;
    c = &NG_COL[F->c0]; n = 0;
    for (Y = Y0; Y <= Y1; Y += 16, n++) {
      u8 v = 0; s16 i;
      if (Y == Y0 && ya > Y) v = ya - Y; else if (Y == Y1 && yb - Y < 16) v = 15 + (yb - Y);
      if (Y == Y0 && Y == Y1) v = ya > Y ? ya - Y : 15 + (yb - Y);   /* (one row: cut at the top; the bottom shows a row or two more) */
      i = (s16)v - ((F->oy + c->dy) >> 4); o[0] = 0; o[1] = 0;
      if (i >= 0 && i < (s16)c->n) { o[0] = c->e[i * 2]; o[1] = c->e[i * 2 + 1]; }
      o += 2;
    }
    wc_n += n * 2;
    spr_col(e, n, sx - 16 + side * 16 + F->ox + c->dx + spr_dx, Y0 + spr_dy);   /* (F->ox: the strip cropped to its drawn pixels) */
  }
}
static void draw_storm(void) {
  s16 x = FRND(B->sx), y = FRND(B->sy) + VY0, f = S.frame, i;
  u8 ch = B->st == BS_CHARGE, fl = B->hit && (f & 2);
  u16 b = spr_count();
  ck_fl ^= 1; ck_i = 0; wc_n = 0;
  if (!B->dead) boss_bar(2, B->hp, B->max);
  if (!B->dead && !B->hit && ch && B->open > 6) light_it(x - 16, y + 30, B->cyc < 2 ? 12 : 99);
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
      if (B->cyc < 2) spr_frame_pal(F_POPW + POP_SLOWFAST - 1, sx, sy - 48, 0, txpal('l'));   /* (the first two rounds, every bolt) */
      spr_frame(F_TH_SPOT + on, sx, sy, 0);
      rr = 12 - (s16)udiv16((u16)(u100 * 4 + 50), 100);
      spr_frame(F_TH_RING + (rr - 8) * 12 + (s16)umod32_16(udiv32_16(mulu16((u16)f, 1146), 1000), 6) * 2 + on, sx, sy, 0);
      { s16 dn = sy - y > 1 ? sy - y : 1; u16 cdf = F_TH_CD + (u100 > 60); u8 m3 = umod32_16((u16)(((y + 44) >> 1) + (f >> 1)), 3);
        if (m3 == 0) for (yy = y + 44; yy < sy - 6; yy += 6) spr_frame(cdf, x + sdiv16(muls16(sx - x, yy - y), dn), yy, 0); }   /* ((yy >> 1) goes up 3 a step: all or none) */
      if (u100 > 45 && !storm_crackle(sx, y + 46, sy - 4, u100 > 75, u100 > 75 && on, f)) { u8 w = u100 > 75 ? 4 : 2, m = u100 > 75 ? 1 : 3; u16 df = dotf((u100 > 75 && on) ? 'l' : 'n');
        for (yy = y + 46; yy < sy - 4; yy += 2) if ((((yy >> 1) + (f >> 1)) & m) == 0) spr_frame(df, sx - w + (s16)umod32_16((u16)(yy * 5 + f), w * 2 + 1), yy, 0); }
      /* what the mark means at a glance: the count down to the fall, the cart's outline where it will be, the column the bolt
         will fill reddening as it nears (behind the rest: drawn first in game.js) */
      num_pop(k->t > 40 ? (u16)udiv16((u16)(k->t + 39), 40) : 1, sx, sy - 34, txpal(u100 > 70 ? 'p' : 'l'));
      if (on || u100 < 70) spr_frame(F_TH_WOUT, sx, sy, 0);
      { s16 a = 60 + (s16)udiv32_16(mulu16((u16)u100, (u16)u100) * 22, 10000) + (u100 > 75 && on ? 80 : 0);   /* (×1000: 0.06 + 0.22 u² + 0.08) */
        storm_warn(sx, y + 40, sy, (u8)udiv16((u16)(a - 60 + 15), 30)); }
    }
  }
  spr_hold(2, b); b = spr_count();
  if (fade_hide()) return;
  /* the heart in the rent: bared after each call, blinking as it closes over the last 8 frames */
  if (B->dead || (ch && B->open > 0 && (B->open > 8 || (f & 2)))) {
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
static void draw_manor(void) {
  s16 x = FRND(B->sx), y = manor_y() + VY0, f = S.frame, dx = x + 38, dy = y + 54, sink = 0, k;
  u8 fl = B->hit && (f & 2), run = B->st == BS_WIN || B->st == BS_ENTER, i;
  s16 wq = 6, wr = 0;   /* the wobble as it runs: the roof's (by 0.25) and its rounding */
  if (run) { fx s = fsinx((u16)(f * PER(4))); wq = 6 + FRND(6 * s); wr = FRND(fmul(s, FX(1.5))); }
  if (B->dead) sink = B->t2 >= 80 ? 30 : (s16)udiv16((u16)(B->t2 * 30 + 40), 80);
  if (!B->dead) { if (B->st == BS_DOOR) boss_bar(3, B->core, B->coreMax); else boss_bar(3, B->hp, B->max); }
  /* where to shine: the open window, or the eye in the door */
  if (B->st == BS_WIN && B->wo >= 0 && B->open > 12) light_it(x + MWX[B->wo] - 12, y + MWY[B->wo], -18);
  if (B->st == BS_DOOR && B->t > 40) light_it(dx - 4, dy + 16, -18);
  if (fade_hide_n(80)) return;
  /* the wheels, and while it runs the sparks and dust thrown up behind them */
  { u16 ph = (u16)(((u32)(u16)f * (run ? 869 : 522)) >> 8) & 15; s16 wy = y + 90;
    for (k = 0; k < 2; k++) {
      s16 wx = x + (k ? 78 : 18);
      if (run && !B->dead) { u8 j; for (j = 0; j < 3; j++) { s16 t = (s16)(((s32)(u16)f + j * 5 + wx) % 15); spr_frame(dotf(t < 5 ? 'l' : '9'), wx - 10 - t, wy + 2 - (t >> 2), 0); } }
      spr_frame(F_MH_WHEEL + ph, wx, wy, 0);
    } }
  /* the door: an eye in the end; in the chase a mouth with teeth, gaping as it winds up a throw (the piece showing in it) */
  if (B->st == BS_DOOR && B->t > 40) {
    s16 cx = FINT(S.C.x - S.camx), lk = cx > dx ? 2 : cx < dx ? 0 : 1; u8 ring = B->dwind > 0 && ((f >> 2) & 1);
    spr_frame(F_MH_EYE + (ring * 3 + lk) * 2 + (fl ? 1 : 0), x, y, 0);
  } else {
    s16 q;   /* (m - 2) × 2 */
    if (B->fw > 0) { s16 m = (20 - B->fw) * 2 + 4; q = ((m > 16 ? 16 : m) - 2) * 2; }
    else if (B->st == BS_ENTER) q = 16;
    else { s16 s = fsin((u16)(f * PER(11))); if (s < 0) s = -s; q = (s16)(((s32)s * 6 + 8192) >> 14); }   /* (fsin: Q14) */
    spr_frame(F_MH_TEETH + q, x, y, 0);
    if (B->fw > 0 && B->hasfq) spr_frame(F_FURN + B->fq.kind * 32, x + 48, y + 70 + (B->fw + 1) / 3, 0);
    spr_frame(F_MH_MBG + q, x, y, 0);
  }
  spr_frame(F_MH_DFRAME, x, y, 0);
  /* the windows: shut (one pane lit by turns), open (the sheet ghost, its bar), broken */
  for (i = 0; i < 3; i++) {
    u8 st;
    if (!B->win[i]) st = 2;
    else if (B->wo == i && B->st == BS_WIN) {
      st = B->hit ? 4 : 3;
      spr_frame(F_MH_WBAR + (s16)udiv16((u16)(B->wcap[i] * 16 + 375), 750), x + MWX[i], y + MWY[i], 0);
    } else st = umod32_16((u16)f >> 4, 3) == i ? 1 : 0;
    spr_frame(F_MH_WIN + i * 5 + st, x, y, 0);
  }
  /* smoke from the chimney, thicker while it runs */
  if (!B->dead) for (k = 0; k < 4; k++) spr_frame(F_MH_SMOKE + (run ? 48 : 0) + umod32_16((u16)(f + k * 12), 48), x, y, 0);
  /* the roof's trim and the vane, the siding in front of the roof, the roof, the walls behind (the walls sink as it dies) */
  { s16 s = fsin((u16)(f * PER(23))), sw = s >= 12288 ? 2 : s >= 4096 ? 1 : s < -12288 ? -2 : s < -4096 ? -1 : 0;
    spr_frame(F_MH_VANE + sw + 2, x, y + wr, 0); }
  spr_frame(F_MH_RTOP + wq, x, y, 0);
  spr_frame(F_MH_WFRONT + (fl ? 1 : 0), x, y + sink, 0);
  spr_frame(F_MH_ROOF + wq, x, y, 0);
  spr_frame(F_MH_WBACK + (fl ? 1 : 0), x, y + sink, 0);
}
void boss_draw(void) {
  if (B->waitLap) return;
  if (B->dead && B->t2 > 90) return;
  switch (B->k) {
  case BS_RING: draw_ring(); break;
  case BS_CLOCK: draw_clock(); break;
  case BS_STORM: draw_storm(); break;
  default: draw_manor(); break;
  }
}
