/* GHOST TRAIN (NEOGEO) — the play: the cart, the light, the ghosts, the shots, the items and the station (game.js
   stepPlay … stepClear, in 16.16 fixed point; the names follow game.js). The bosses are in boss.c, the screens around
   the play (title, select, story, map, entry) in front.c. Sounds are snd_sfx (snd.h). */
#include "gt.h"
#include "snd.h"
#include "ng.h"

State S;
const Course *L;
u8 L_ci;

/* ghosts: capture frames, points, hit radius (game.js GH) */
const GhDef GH[N_GK] = {
  { 14, 200, 7 }, { 6, 100, 4 }, { 20, 300, 6 }, { 12, 500, 7 }, { 10, 300, 6 },
  { 10, 300, 6 }, { 6, 800, 5 }, { 12, 400, 7 }, { 8, 300, 5 }, { 4, 50, 4 },
};
static const u16 GTIER_P[5] = { 1000, 2000, 3000, 4000, 5000 };
static const u16 ITEM_PTS[4] = { 10, 0, 500, 1000 };

/* ---- per mode and round (game.js easy, spd, capMul, drain) ---- */
u8 easy(void) { return S.gm == GM_EASY; }
fx spd(void) {   /* (ARCADE: × 1.15, game.js arcK) */
  fx v; if (easy()) return FX(0.8); v = S.round >= 6 ? FX(2) : FXI(1) + (S.round - 1) * FX(0.2);
  if (S.gm == GM_ARCADE) v = fmul(v, FX(1.15));
  return (fx)((v >> 8) * dip_rk8);   /* (× the DIP rank: game.js BB.rk(S, 0.08)) */
}
fx cap_mul(void) { return easy() ? FX(0.7) : FXI(1) + (S.round - 1) * FX(0.15); }
static fx drain(void) {
  if (S.bonusRun) return FX(0.5);
  return (fx)(((easy() ? FX(0.21) : fmul(FX(0.3), FXI(1) + (S.round - 1) * FX(0.1))) >> 8) * dip_rk6);   /* (BB.rk(S, 0.06)) */
}
u32 rng(void) {   /* (core.js rng: the same mixer) */
  u32 t; S.seed = ((S.seed ^ (S.seed >> 15)) * 0x2c1b3c6dUL + 0x9e3779b9UL); t = S.seed;
  t = (t ^ (t >> 12)) * 0x297a2d39UL; t ^= t >> 15; return t;
}
fx rngf(void) { return (fx)(rng() >> 16); }

/* ---- the stage ---- */
static void set_speeds(u8 round, u8 ez) {   /* stages.js setSpeeds: × roundScale (1, 1.1, 1.2 …) */
  fx s = ez ? FXI(1) : round <= 1 ? FXI(1) : round == 2 ? FX(1.1) : FX(1.2);
  spd_cruise = fmul(ez ? FX(1.45) : FX(1.6), s); spd_fast = fmul(FX(2.4), s); spd_slow = fmul(FX(1.0), s);
}
u8 tier_n(u8 i) {   /* ghosts needed for tier i (game.js tierN: ceil(total · (i+1)/5), at least 1) */
  u16 n = (u16)L->total * (i + 1); u8 q = n / 5; if (n % 5) q++; return q ? q : 1;
}
void load_stage(u8 fresh) {
  L_ci = S.tut ? C_TUT + S.tut_i : S.bonusRun ? C_BONUS : S.stage;
  L = &COURSE[L_ci];
  set_speeds(S.tut || S.bonusRun ? 1 : S.round, easy());
  if (fresh) {
    memset(S.got, 0, sizeof S.got); memset(S.gotG, 0, sizeof S.gotG);
    S.cp = FXI(-200); S.cpi = 0; S.tickets = 0; S.tkFx = 0; S.caught = 0; S.uniq = 0; S.miss = 0; S.hasBoss = 0; S.boss.dead = 0;
    S.bat = FXI(100); S.tPlay = 0;
#ifdef BOSSTEST
    if (L->boss) S.cp = FXI(L->bossX - 120);
#endif
#ifdef GOALTEST
    S.cp = FXI(L->goal - GOALTEST);
#endif
  }
  if (S.tut) {
    S.bat = FXI(L->tbat); spawn_at(S.cp); S.bat = FXI(L->tbat);
    S.tut_ok = 0; S.tut_okT = 0; S.tut_c = 0; S.tut_bat = 0; S.mode = M_INTRO; S.t = 70; S.stageF = S.frame; return;
  }
  spawn_at(S.cp);
  if (fresh && S.round > 1 && !S.bonusRun && !easy()) pop_add(POP_SPEEDUP, S.C.x + FXI(60), S.C.y - FXI(64), 150, 'p');
  S.mode = M_INTRO; S.t = 0; S.stageF = S.frame;
  snd_stop(); snd_play(SONG_START);
}
void spawn_at(fx x) {
  if (S.hasBoss && S.boss.dead && L->lap) { fx m = L->goal ? FXI(L->goal - 90) : FXI(L->bossX + 5 * L->lap + 16); if (x < m) x = m; }
  phys_new_cart(&S.C, L, x); S.C.inv = 90;
  S.camx = S.C.x - FXI(CARTX); S.wrapx = 0;
  { fx ty = S.C.y - FXI(140); if (ty > FXI(L->H - PH)) ty = FXI(L->H - PH); if (ty < 0) ty = 0; S.camy = ty; }
  S.ngh = 0; S.nfx = 0; S.npop = 0; S.nsh = 0; S.flash = 0; S.shake = 0;
  S.wi = 0; while (S.wi < L->nwave && FXI(L->waves[S.wi].x) < x + FXI(260)) S.wi++;
  S.cogQ = 0; S.shellQ = 0; S.pkW = 0; path_reset();
  S.aim = AIM_N; S.lit = 0; S.chain = 0; S.litT = 0; if (S.bat < FXI(60)) S.bat = FXI(60); S.tchain = 0; S.tchainT = 0; S.dead = 0;
  if (S.hasBoss && !S.boss.dead) boss_reset();
}
void pop_add(u8 msg, fx x, fx y, s16 t, u8 c) {
  Pop *p;
  if (msg == POP_GOTCHA) {   /* (one GOTCHA! at a time: a chain's words lay over each other as a smear and cost a frame's lines) */
    u8 i, j; for (i = j = 0; i < S.npop; i++) if (S.pops[i].msg != POP_GOTCHA) { if (i != j) S.pops[j] = S.pops[i]; j++; } S.npop = j; }
  if (S.npop >= MAX_POP) { memcpy(&S.pops[0], &S.pops[1], sizeof(Pop) * (MAX_POP - 1)); S.npop--; }
  p = &S.pops[S.npop++]; p->msg = msg; p->x = x; p->y = y; p->t = t; p->c = c; p->n = 0;
}
void add_score(u32 n, fx x, fx y, u8 c) {
  S.score += n;
  if (y != NOPOS) { pop_add(POP_NUM, x, y, 50, c ? c : '7'); S.pops[S.npop - 1].n = n; }
  if (S.score >= svc_ext(S.nextLife)) {   /* (the DIP's EXTEND: game.js nextLife × BB.ext) */
    S.lives++; S.nextLife = S.nextLife >= EXTLAST ? 0xFFFFFFFFUL : S.nextLife + (S.nextLife == EXT1 ? EXTN - EXT1 : EXTN); snd_sfx(SFX_ONEUP);
    pop_add(POP_1UP, S.camx + FXI(160), S.camy + FXI(90), 80, 'm');
  }
}
void sparks(fx x, fx y, u8 n, u8 c) {
  u8 i; u16 a0 = (u16)(S.frame * 10430U);   /* (+ the frame, in radians: game.js) */
  for (i = 0; i < n; i++) {
    Fx *f; u16 a = a0 + udiv16((u32)i << 16, n);
    if (S.nfx >= MAX_FX) return;
    f = &S.fxs[S.nfx++]; f->k = 0; f->x = x; f->y = y;
    f->vx = fmul(fcosx(a), FX(1.3)); f->vy = fmul(fsinx(a), FX(1.3)) - FX(0.5); f->t = 18 + (i % 3) * 4; f->c = c;
  }
}
static void step_fx(void) {
  u8 i, j;
  for (i = j = 0; i < S.nfx; i++) {
    Fx *f = &S.fxs[i]; f->x += f->vx; f->y += f->vy;
    if (f->k) { f->vy += FX(0.05); f->vx = fmulk(f->vx, (u16)FX(0.97)); } else f->vy += FX(0.06);
    if (--f->t > 0) { if (i != j) S.fxs[j] = *f; j++; }
  }
  S.nfx = j;
  for (i = j = 0; i < S.npop; i++) { Pop *p = &S.pops[i]; p->t--; if (p->t > 25) p->y -= FX(0.4); if (p->t > 0) { if (i != j) S.pops[j] = *p; j++; } }
  S.npop = j;
  if (S.shake) S.shake--;
  if (S.flash) S.flash--;   /* (every flash fades: game.js PR 6637) */
}

/* ---- the cart's box, the lamp, the beam ---- */
void lamp(fx *x, fx *y) { *x = S.C.x + FXI(3) + FMULI(fcosx(S.aim), 10); *y = S.C.y - FXI(18) + FMULI(fsinx(S.aim), 10); }
fx beam_len(void) { return FXI(40) + fmul(S.bat, FX(0.9)); }
u16 beam_half(void) { return 1820 + (u16)(fmul(S.bat, FX(14.5636)) >> 16); }   /* (10 + bat · 0.08)° */
u8 in_beam(fx x, fx y, fx r) {
  fx ox, oy, dx, dy, d; s16 da; u16 lim;
  if (!S.lit) return 0;
  lamp(&ox, &oy); dx = x - ox; dy = y - oy;
  if (dx > FXI(200) || dx < -FXI(200) || dy > FXI(200) || dy < -FXI(200)) return 0;
  { /* (out of reach, told in whole pixels with two mulu: fhypot and fdiv are dear, most ghosts are out of reach) */
    s16 ix = FINT(dx), iy = FINT(dy), lim = FINT(beam_len() + r) + 2; u16 ax = ix < 0 ? -ix : ix, ay = iy < 0 ? -iy : iy;
    if (lim > 0 && mulu16(ax, ax) + mulu16(ay, ay) > mulu16((u16)lim, (u16)lim)) return 0; }
  d = fhypot(dx, dy);
  if (d > beam_len() + r) return 0;
  if (d < r + FXI(2)) return 1;
  da = (s16)(atan2b(dy, dx) - (u16)S.aim); if (da < 0) da = -da;
  { u16 rr = (u16)(r >> 8), dd = (u16)(d >> 8);   /* r / d for asinb (it reads 8 bits of it): one divu, not fdiv */
    lim = beam_half() + (rr >= dd ? 16384 : asinb((fx)(udiv16((u32)rr << 16, dd)))); }
  return (u16)da <= lim;
}
u8 hits_cart(fx x, fx y, fx r) {
  const Cart *C = &S.C;
  return x + r > C->x - FXI(14) && x - r < C->x + FXI(16) && y + r > C->y - FXI(26) && y - r < C->y - FXI(2);
}
u8 box_cart(fx x0, fx x1, fx y0, fx y1) {   /* the cart's box overlaps x0..x1 × y0..y1 */
  const Cart *C = &S.C;
  return C->x + FXI(16) > x0 && C->x - FXI(14) < x1 && C->y - FXI(2) > y0 && C->y - FXI(26) < y1;
}
/* ---- the look ahead (game.js cartPath): where the cart will be over the next n frames if the player lets it ride,
   the real physics on a copy of the cart. 150-odd steps cost the 68000 more than a frame, so a path is worked out over
   a few frames (PJ_BUDGET steps a frame, path_tick) and handed over shifted to the present: index 0 is now. ---- */
#define PJ_BUDGET 2   /* (a step is ~5 raster lines on the 68000) */
CartPt cpaths[NPATH][CPATH_MAX + 1]; u8 cpaths_n[NPATH];
static struct { Cart c; Inp in; u8 n, i, owner, done; u16 f0; } PJ[4];
static u8 pbad_r[NPATH];
static void pj_put(u8 slot, u8 i, const Cart *c) { CartPt *q = &cpaths[slot][i]; q->x = c->x; q->y = c->y; q->air = c->rail < 0; }
#ifdef PERF
u16 pt_last, pt_one;
#endif
void path_fresh(u8 slot) { pbad_r[slot] = 0; }
void pj_put_pt(u8 slot, u8 i, const Cart *c) { pj_put(slot, i, c); }
void path_reset(void) { u8 i; for (i = 0; i < 4; i++) PJ[i].owner = PO_NONE; }
u8 path_get(u8 slot, u8 owner, u8 n, const Inp *in) {
  typeof(PJ[0]) *j = &PJ[slot]; u16 d = (u16)(S.frame - j->f0);
  if (j->owner == owner && j->done) {
    j->owner = PO_NONE;
    const CartPt *q = &cpaths[slot][d];
    /* (still true: the cart is where the path said it would be now; then shift it to the present) */
    if (n + d <= j->n && q->air == (S.C.rail < 0) && q->x - S.C.x < FXI(2) && S.C.x - q->x < FXI(2) && q->y - S.C.y < FXI(2) && S.C.y - q->y < FXI(2)) {
      if (d) { CartPt *q = cpaths[slot]; u8 k; for (k = 0; k + d <= j->n; k++) q[k] = q[k + d]; }
      cpaths_n[slot] = n + 1; pbad_r[slot] = 0; return 1;
    }
  }
  if (j->owner != PO_NONE && j->owner != owner && !j->done && d < 60) return 0;   /* (busy for someone else) */
  if (j->owner == owner && !j->done) return 0;                                       /* (still working) */
  j->c = S.C; if (in) j->in = *in; else memset(&j->in, 0, sizeof j->in);
  j->n = n + 48 > CPATH_MAX ? CPATH_MAX : n + 48; j->i = 0; j->owner = owner; j->done = 0; j->f0 = S.frame;
  pj_put(slot, 0, &j->c);
  return 0;
}
static u8 pj_step(void) {   /* one step of the first unfinished job; 0 if none */
  u8 s;
  for (s = 0; s < 4; s++) {
    typeof(PJ[0]) *j = &PJ[s];
    if (j->owner == PO_NONE || j->done) continue;
    phys_step(&j->c, &j->in, L); pj_put(s, ++j->i, &j->c);
    if (j->i >= j->n) j->done = 1;
    return 1;
  }
  return boss_pj_step();
}
/* a couple of steps a frame for sure (path_tick), and as many more as the frame has time for once it is drawn
   (path_idle, from the main loop: until the raster nears the V-blank) */
void path_tick(void) { u8 b = PJ_BUDGET; while (b-- && pj_step()) ; }
void path_idle(void) {
  if (S.mode != M_PLAY) return;
  for (;;) { u16 l = REG_LINE; if (l < 0x110 || l > 0x1F0 - 16) return; if (!pj_step()) return; }
}
/* (the count of bad points before each index, kept per slot for one r: a range is then one subtraction) */
static u8 pbad[NPATH][CPATH_MAX + 2];
u8 path_clear(u8 slot, s16 a, s16 b, s16 r) {
  u8 *c = pbad[slot]; const CartPt *p = cpaths[slot]; u8 n = cpaths_n[slot];
  if (pbad_r[slot] != r) {
    u8 k, m = 0; c[0] = 0;
    for (k = 0; k < n; k++) { if (p[k].air || gap_near(p[k].x - FXI(r), p[k].x + FXI(r))) m++; c[k + 1] = m; }
    pbad_r[slot] = r;
  }
  if (a < 0) a = 0;
  if (b >= n) b = n - 1;
  if (b < a) return 1;
  return c[b + 1] == c[a];
}
u8 gap_near(fx x0, fx x1) {   /* a broken rail's gap overlaps x0..x1 */
  u8 i; s16 a = FINT(x0), b = FINT(x1) + 1;
  for (i = 0; i < L->ngap; i++) { const Gap *g = &L->gaps[i]; if (g->x + g->w > a && g->x < b) return 1; }
  return 0;
}
s8 clear_ahead(u8 owner, u8 n, const Inp *in) {   /* no broken rail and no jump in the cart's next n frames (-1: ask again) */
  if (!path_get(0, owner, n, in)) return -1;
  return path_clear(0, 10, n, 28);
}
/* the highest (or with lo, the lowest) rail at x; 0 if none */
static u8 rail_top(fx x, u8 lo, fx *ry) {
  u8 i, f = 0; fx best = 0;
  for (i = 0; i < L->nrail; i++) {
    const Rail *r = &L->rails[i]; fx yy;
    if (x < FXI(r->x0) || x >= FXI(r->x1)) continue;
    yy = rail_y(r, x);
    if (!f || (lo ? yy > best : yy < best)) { best = yy; f = 1; }
  }
  *ry = best; return f;
}

/* ---- ghosts ---- */
Ghost *gh_new(u8 k) {
  Ghost *g;
  if (S.ngh >= MAX_GH) return NULL;
  g = &S.gh[S.ngh++]; memset(g, 0, sizeof *g); g->k = k; g->gi = 255; g->sp = spd(); return g;
}
void spawn_wave(const Wave *w, u8 gi) {
  fx ex = S.camx + FXI(336), cy = S.camy; u8 n0 = S.ngh, i; Ghost *g;
  switch (w->k) {
  case WK_SHEET:
    if (!(g = gh_new(GK_SHEET))) break;
    g->x = ex + FXI(w->dx); g->y = g->by = FXI(w->y); g->fix = w->fix;
    g->ph = w->fix ? (u16)((w->x % 7) * 10430U) : (u16)(fmul(rngf(), FX(6)) * 10430L >> 16);
    break;
  case WK_POP: {
    u8 n = w->n ? w->n : 4; S.pack++;
    for (i = 0; i < n; i++) { if (!(g = gh_new(GK_POP))) break; g->x = ex + FXI(i * 16); g->y = g->by = FXI(w->y); g->t = -i * 8; g->i = i; g->pack = S.pack; g->n = n; }
    break; }
  case WK_PEEK:
    if (!(g = gh_new(GK_PEEK))) break;
    g->x = ex; g->y = FXI(w->y); break;
  case WK_SPLASH: {
    fx sx = S.camx + FXI(250 + w->dx), ry;
    if (!rail_top(sx, 1, &ry)) ry = cy + FXI(160);
    if (!(g = gh_new(GK_SPLASH))) break;
    g->x = sx; g->y = g->by = ry + FXI(40); g->peak = ry - FXI(w->h ? w->h : 62); g->st = GS_WAIT; break; }
  case WK_COMET:
    if (!(g = gh_new(GK_COMET))) break;
    g->x = S.camx + FXI(340); g->y = g->by = FXI(w->y);
    g->vx = -fmul(FX(2.1), g->sp); g->vy = fmul(w->dy100 ? (fx)w->dy100 * 655 + (fx)w->dy100 * 36 / 100 : FX(0.45), g->sp); break;
  case WK_FRAME: {
    fx fx0 = S.camx + FXI(290 + w->dx);
    if (!(g = gh_new(GK_FRAME))) break;
    g->x = g->fx_ = fx0; g->y = g->fy = FXI(w->y); g->st = GS_FRAME; break; }
  case WK_SPIDER: {
    fx sx = S.camx + FXI(300 + w->dx), ry; s8 rb = rail_below(L, sx, cy - FXI(40), &ry);
    if (!(g = gh_new(GK_SPIDER))) break;
    g->x = sx; g->y = cy - FXI(8); g->ty = cy - FXI(30); g->ry = rb >= 0 ? ry : cy + FXI(160); g->st = GS_DROP; g->ph = w->ph; break; }
  case WK_COG: S.cogQ++; S.cogQt = 0; break;
  case WK_SHELL: S.shellQ++; S.shellQt = 0; break;
  case WK_HAND: {
    fx hx = S.camx + FXI(290 + w->dx), ry; s8 rb = rail_below(L, hx, cy - FXI(40), &ry); Shot *b;
    if (rb >= 0 && !gap_near(hx - FXI(50), hx + FXI(50)) && (b = shot_new(SK_HAND))) { b->x = hx; b->y = ry; b->ph = FINT(hx) % 3; }
    break; }
  case WK_BALLOON:
    if (!(g = gh_new(GK_BAL))) break;
    g->sx = FXI(210 + w->dx); g->x = S.camx + g->sx; g->y = cy - FXI(30); g->st = GS_DOWN; break;
  case WK_IMP: {
    fx ix = FXI(w->x + 40), ry;
    if (!rail_top(ix, w->route, &ry)) return;
    if (!(g = gh_new(GK_IMP))) break;
    g->x = ix; g->y = ry; g->st = GS_SIT; break; }
  }
  if (gi != 255) for (i = n0; i < S.ngh; i++) S.gh[i].gi = gi + i - n0;
}
static void imp_land(Ghost *g) {
  fx ry; s8 rb;
  if (g->vy < 0) return;
  rb = rail_below(L, g->x, g->y - FXI(6), &ry);
  if (rb >= 0 && g->y >= ry) { g->y = ry; g->vy = -FX(2.4) - (g->t % 3) * FX(0.3); if (g->x - S.camx < FXI(330)) snd_sfx(SFX_BOING); }
  if (rb < 0 && g->y > S.camy + FXI(PH + 40)) g->gone = 1;
}
static void catch_ghost(Ghost *g) {
  u8 mult = S.chain >= 4 ? 16 : 1 << S.chain;
  g->st = GS_CAUGHT; g->ct = 0; if (S.chain < 255) S.chain++;
  if (S.chain > 1) { u8 i, j; for (i = j = 0; i < S.npop; i++) if (S.pops[i].msg != POP_NUM) { if (i != j) S.pops[j] = S.pops[i]; j++; } S.npop = j; }   /* (a chain's scores: the newest stands for the run) */
  add_score((u32)GH[g->k].pts * mult, g->x, g->y - FXI(12), mult >= 4 ? 'm' : '7');
  pop_add(POP_GOTCHA, g->x, g->y - FXI(22), 40, 'x');
  S.bat += FXI(S.bonusRun ? 7 : 4); if (S.bat > FXI(100)) S.bat = FXI(100);
  S.caught++;
  if (!S.tut && !S.bonusRun && g->gi != 255 && !(S.gotG[g->gi >> 3] & (1 << (g->gi & 7)))) {
    u8 k;
    S.gotG[g->gi >> 3] |= 1 << (g->gi & 7); S.uniq++;
    for (k = 0; k < 5; k++) if (tier_n(k) == S.uniq && (k == 0 || tier_n(k - 1) < S.uniq)) {
      S.tierK = k; S.tierP = GTIER_P[k]; S.tierF = S.frame; snd_sfx(SFX_TIER); sparks(g->x, g->y, 24, 'm'); break;
    }
  }
  if (S.tut && (L->tkind == 255 || L->tkind == wk_of(g->k))) S.tut_c++;
  snd_sfx(SFX_CATCH0 + (S.chain - 1 > 4 ? 4 : S.chain - 1));
  sparks(g->x, g->y, S.chain > 1 ? 5 : 10, 'l');
  if (g->k == GK_POP) {
    u8 p = g->pack & 63;
    if (++S.packCaught[p] == g->n) { add_score(1000, g->x, g->y - FXI(34), 'm'); pop_add(POP_ALLCAUGHT, g->x, g->y - FXI(44), 70, 'm'); snd_sfx(SFX_ITEM); }
  }
}
u8 wk_of(u8 gk) {   /* the wave kind a ghost kind comes from (the tutorial's kind) */
  static const u8 W[N_GK] = { WK_SHEET, WK_POP, WK_IMP, WK_PEEK, WK_BALLOON, WK_SPLASH, WK_COMET, WK_FRAME, WK_SPIDER, 255 };
  return W[gk];
}
/* frames 8 a radian, 13, 18, 22 (the browser's sin(t / k)): the binary angle per frame */
static void step_ghosts(u8 on) {
  Cart *C = &S.C; fx cm = cap_mul(); u8 i, j;
  for (i = 0; i < S.ngh; i++) {
    Ghost *g = &S.gh[i]; const GhDef *D0 = &GH[g->k]; fx gy, sp;
    g->t++;
    if (g->st == GS_CAUGHT) { fx ox, oy; lamp(&ox, &oy); g->x += (ox - g->x) >> 2; g->y += (oy - g->y) >> 2; if (++g->ct > 14) g->gone = 1; continue; }
    if (g->k == GK_SPLASH && g->st == GS_WAIT) {
      if (g->t >= 70 || (g->t >= 24 && g->x - C->x <= fmul(C->vx + FX(0.55), fsqrt(FMULI(g->y - g->peak, 20))))) {
        fx tu;
        g->st = GS_AIR;
        if (C->rail >= 0) { fx p2 = C->y - (g->by - FXI(40) - g->peak); if (p2 < g->peak) g->peak = p2; }
        g->vy = -fsqrt(fmul(g->y - g->peak, FX(0.2)));
        tu = FMULI(-g->vy, 10);
        g->vx = fdiv(C->x + FXI(2) + fmul(C->vx, tu) - g->x, tu); if (g->vx < -FXI(2)) g->vx = -FXI(2); if (g->vx > FX(0.4)) g->vx = FX(0.4);
        snd_sfx(SFX_BOING); sparks(g->x, g->y - FXI(30), 8, 'x');
      }
      continue;
    }
    gy = g->k == GK_IMP ? g->y - FXI(6) : g->y;
    g->lit = on && in_beam(g->x, gy, FXI(D0->r));
    if (g->lit) {
      g->cap += FXI(1); if (g->cap == FXI(1)) snd_sfx(SFX_FREEZE);
      if (g->cap >= FMULI(cm, D0->cap)) { catch_ghost(g); continue; }
      if (g->k == GK_IMP && g->st == GS_HOP) { g->vy += FX(0.3); g->y += g->vy; imp_land(g); }
      if (g->k == GK_BAL && g->st == GS_DOWN) g->st = GS_FLOAT;
      continue;
    }
    g->cap -= FX(0.5); if (g->cap < 0) g->cap = 0;
    if (g->t < 0) continue;
    sp = g->sp;
    switch (g->k) {
    case GK_SHEET:
      g->x -= fmul(FX(0.45), sp);
      if (!g->fix && g->x > C->x) { fx d = C->y - FXI(20) - g->by; if (d) g->by += d > 0 ? fmul(FX(0.12), sp) : -fmul(FX(0.12), sp); }
      g->y = g->by + FMULI(fsinx((u16)(g->t * PER(18)) + (u16)g->ph), 9);
      break;
    case GK_POP:
      g->x -= fmul(FX(0.9), sp); g->y = g->by + FMULI(fsinx((u16)(g->t * PER(13))), 18); break;
    case GK_PEEK: {
      fx dx = C->x + FXI(4) - g->x, dy = C->y - FXI(18) - g->y, d = fhypot(dx, dy);
      if (!d) d = FXI(1);
      if (g->x > C->x - FXI(10)) { fx k = fdiv(fmul(FX(0.55), sp), d); g->x += fmul(dx, k) - FX(0.1); g->y += fmul(dy, k); }   /* (one fdiv: v / d) */
      else g->x -= FX(0.4);
      break; }
    case GK_BAL:
      if (g->st == GS_DOWN) {
        fx ry; s8 rb; fx floor;
        g->x = S.camx + g->sx; g->y += fmul(FX(1.1), sp);
        rb = rail_below(L, g->x, g->y, &ry); floor = rb >= 0 ? ry - FXI(26) : S.camy + FXI(150);
        if (g->y >= floor) { g->st = GS_FLOAT; g->by = g->y; }
      } else { g->x -= fmul(FX(0.35), sp); g->y = g->by + FMULI(fsinx((u16)(g->t * PER(22))), 5); }
      break;
    case GK_SPLASH:
      g->x += g->vx; g->y += g->vy; g->vy += FX(0.1);
      if (g->vy > 0 && g->y > g->by - FXI(30)) { g->gone = 1; sparks(g->x, g->y, 8, 'x'); }
      break;
    case GK_COMET:
      g->x += g->vx; g->y += g->vy; if (g->x < S.camx - FXI(30) || g->y > S.camy + FXI(PH + 20)) g->gone = 1; break;
    case GK_FRAME:
      if (g->st == GS_FRAME) {
        if (g->t >= 50) {
          fx bx = g->x - fmul(FX(42), sp), ry, yd; s8 rb = rail_below(L, bx, g->y, &ry); u8 low = 0;
          g->st = GS_FLY; g->t2 = 0; g->y0 = g->y;
          yd = rb >= 0 ? ry - FXI(44) : g->y + FXI(40);
          if (gap_near(bx - FXI(70), bx + FXI(70))) low = 1;
          else { if (!path_get(1, PO_FRAME, 90, NULL)) { g->st = GS_FRAME; g->t--; break; } low = !path_clear(1, 10, 90, 40); }
          if (low) yd = g->y + fmul(yd - g->y, FX(0.35));
          g->yd = yd > g->y ? yd : g->y; snd_sfx(SFX_SPIT);
        }
      } else {
        g->t2++; g->x -= fmul(FX(1.05), sp);
        if (g->t2 < 80) g->y = g->y0 + FMULI(fsinx((u16)(g->t2 * 410)), 1) / 1 * 0 + fmul(g->yd - g->y0, fsinx((u16)((u32)g->t2 * 32768 / 80)));
        else g->y = g->y0 - FMULI(FX(0.4), g->t2 - 80);
        if (g->x - C->x < FXI(44) && C->x - g->x < FXI(44) && g->y > C->y - FXI(40)) g->y = C->y - FXI(40);
      }
      break;
    case GK_SPIDER: {
      fx hy = g->ry - FXI(62), lo = g->ry - FXI(13);
      if (g->st == GS_DROP) { g->y += FXI(2); if (g->y >= hy) { g->y = hy; g->st = GS_YO; g->t0 = g->t - g->ph; } }
      else {
        s16 c = (s16)umod32_16((u32)(g->t - g->t0), 140);
        if (c < 50) g->y = hy + FMULI(fsinx((u16)(c * PER(8))), 2);
        else if (c < 68) { fx q = (fx)(c - 50) * 65536 / 18; g->y = hy + fmul(lo - hy, fmul(q, q)); }
        else if (c < 104) g->y = lo;
        else g->y = lo + fmul(hy - lo, (fx)(c - 104) * 65536 / 36);
      }
      break; }
    case GK_IMP:
      if (g->st == GS_SIT) { if (g->x - C->x < FXI(150)) { g->st = GS_HOP; g->vy = -FX(2.6); snd_sfx(SFX_BOING); } }
      else { g->x -= fmul(FX(0.7), sp); g->vy += FX(0.18); g->y += g->vy; imp_land(g); }
      break;
    }
    if (!C->inv && S.mode == M_PLAY && hits_cart(g->x, g->k == GK_IMP ? g->y - FXI(6) : g->y, FXI(D0->r - 1))) { die(WHY_GHOST); return; }
  }
  for (i = j = 0; i < S.ngh; i++) {
    Ghost *g = &S.gh[i];
    if (g->gone || g->x <= S.camx - FXI(60) || g->y >= S.camy + FXI(PH + 120)) continue;
    if (i != j) S.gh[j] = *g;
    j++;
  }
  S.ngh = j;
}

/* ---- shots: the bosses' balls and orbs, the stages' cogs, shells, embers and hands, the manor's furniture ---- */
Shot *shot_new(u8 k) {
  Shot *b;
  if (S.nsh >= MAX_SH) return NULL;
  b = &S.sh[S.nsh++]; memset(b, 0, sizeof *b); b->k = k; b->lx = NOPOS; return b;
}
static u8 shot_lit(Shot *b, u8 on, fx x, fx y, fx r, u8 need) {   /* lit long enough: gone */
  if (on && in_beam(x, y, r)) { if (++b->cap >= need) return 1; }
  return 0;
}
static void step_shots(u8 on) {
  Cart *C = &S.C; u8 i, j, n = S.nsh;   /* (embers a shell bursts into join the list: they move from the next frame) */
  for (i = 0; i < n; i++) {
    Shot *b = &S.sh[i];
    if (b->gone) continue;
    b->t++;
    if (b->t <= 0) continue;
    switch (b->k) {
    case SK_CELL:
      b->sx -= FX(0.55); b->x = S.camx + b->sx + FMULI(fsinx((u16)(b->t * PER(12))), 2);
      b->y += b->vy; if (b->y > C->y - FXI(18)) b->y = C->y - FXI(18);
      if (b->x - C->x < FXI(16) && C->x - b->x < FXI(16) && b->y > C->y - FXI(34) && b->y < C->y + FXI(4)) {
        b->gone = 1; S.bat += FXI(35); if (S.bat > FXI(100)) S.bat = FXI(100); snd_sfx(SFX_BATTERY);
        pop_add(POP_POWER, b->x, b->y - FXI(8), 60, 'h'); sparks(b->x, b->y, 10, 'h');
      }
      if (b->sx < -FXI(20)) b->gone = 1;
      continue;
    case SK_FURN: {
      u8 robe = b->kind == 1; s16 W = robe ? 16 : 12, H = robe ? 24 : 12, need = robe ? (easy() ? 10 : 18) : (easy() ? 5 : 10);
      if (!b->land) {
        b->x += b->vx; b->vy += b->g; b->y += b->vy; b->rot += robe ? FX(0.12) : FX(0.25);
        if (b->t >= b->T) { b->land = 1; b->x = b->tx; b->y = b->ty; b->rot = 0; b->bump = 6; if (S.shake < 4) S.shake = 4; snd_sfx(SFX_THUD); sparks(b->x, b->y - FXI(2), 6, '9'); }
      } else if (b->bump > 0) b->bump--;
      if (on && in_beam(b->x, b->y - FXI(H / 2), FXI(W / 2 + 3))) {
        b->cap++; if (!(S.frame % 6)) snd_sfx(SFX_BOSSHIT);
        if (b->cap >= need) { b->gone = 1; add_score(robe ? 500 : 200, b->x, b->y - FXI(H + 6), 0); sparks(b->x, b->y - FXI(H / 2), robe ? 18 : 10, 'F'); snd_sfx(SFX_GLASS); continue; }
      }
      if (b->land && !C->inv && S.mode == M_PLAY && box_cart(b->x - FXI(W / 2), b->x + FXI(W / 2), b->y - FXI(H), b->y)) { die(WHY_GHOST); return; }
      if (b->x < S.camx - FXI(40)) b->gone = 1;
      continue; }
    case SK_HAND:
      if (on && b->t > 30 && b->t < 118 && in_beam(b->x, b->y - FXI(8), FXI(7))) {
        b->cap++; if (!(S.frame % 6)) snd_sfx(SFX_BOSSHIT);
        if (b->cap >= (easy() ? 4 : 8)) { b->t = 118; add_score(200, b->x, b->y - FXI(20), 0); sparks(b->x, b->y - FXI(8), 8, 'C'); snd_sfx(SFX_FIZZ); }
      }
      if (b->t == 50) { snd_sfx(SFX_THUD); if (S.shake < 3) S.shake = 3; sparks(b->x, b->y - FXI(2), 6, '9'); }
      if (b->t >= 52 && b->t <= 118 && !C->inv && S.mode == M_PLAY) {
        s16 hh = (b->t - 50) * 3; if (hh > 16) hh = 16;
        if (box_cart(b->x - FXI(5), b->x + FXI(5), b->y - FXI(hh), b->y)) { die(WHY_GHOST); return; }
      }
      if (b->t > 126 || b->x < S.camx - FXI(30)) b->gone = 1;
      continue;
    case SK_SHELL:
      if (b->t <= 40) { fx q = FXI(1) - (fx)b->t * 65536 / 40; b->y = b->y0 + fmul(b->by - b->y0, FXI(1) - fmul(q, q)); }
      if (b->t == 40) {
        u8 k; S.flash = 3; snd_sfx(SFX_THUD); sparks(b->x, b->by, 16, b->c);
        for (k = 0; k < 7; k++) { Shot *e = shot_new(SK_EMBER); if (!e) break; b = &S.sh[i];
          e->x = b->x; e->y = b->by; e->vx = (k - 3) * FX(0.16) + fmul(rngf() - FX(0.5), FX(0.06)); e->vy = -FX(0.55) + fmul(rngf(), FX(0.1)); e->c = b->c; }
      }
      if (b->t > 150 || b->x < S.camx - FXI(30)) b->gone = 1;
      continue;
    case SK_EMBER: {
      fx ry; s8 rb;
      if (shot_lit(b, on, b->x, b->y, FXI(5), easy() ? 2 : 3)) { b->gone = 1; add_score(50, b->x, b->y - FXI(8), 0); sparks(b->x, b->y, 4, b->c); snd_sfx(SFX_FIZZ); continue; }
      b->x += b->vx; b->vy += FX(0.022); if (b->vy > FX(0.8)) b->vy = FX(0.8); b->y += b->vy;
      rb = rail_below(L, b->x, b->y - FXI(2), &ry); if (rb >= 0 && b->y >= ry - FXI(1)) { b->gone = 1; sparks(b->x, ry - FXI(1), 3, b->c); continue; }
      if (!C->inv && S.mode == M_PLAY && hits_cart(b->x, b->y, FXI(2))) { die(WHY_GHOST); return; }
      if (b->y > S.camy + FXI(PH + 20) || b->x < S.camx - FXI(30)) b->gone = 1;
      continue; }
    case SK_COG: {
      fx ry; s8 rb;
      if (shot_lit(b, on, b->x, b->y - FXI(9), FXI(9), easy() ? 3 : 6)) { b->gone = 1; add_score(100, b->x, b->y - FXI(16), 0); sparks(b->x, b->y - FXI(7), 8, 'n'); snd_sfx(SFX_FIZZ); continue; }
      b->x += b->vx; b->rot += b->vx / 7;
      rb = rail_below(L, b->x, b->y - FXI(12), &ry);
      if (rb >= 0 && ry - b->y < FXI(10)) { b->y = ry; b->vy = 0; } else { b->vy += FX(0.2); b->y += b->vy; }
      if (!C->inv && S.mode == M_PLAY && hits_cart(b->x, b->y - FXI(9), FXI(6))) { die(WHY_GHOST); return; }
      if (b->x < S.camx - FXI(30) || b->y > S.camy + FXI(PH + 30)) b->gone = 1;
      continue; }
    }
    /* balls, orbs, bolts (the bosses') */
    if (shot_lit(b, on, b->x, b->y, b->k == SK_BALL ? FXI(10) : FXI(5), b->k == SK_BALL ? (easy() ? 3 : 6) : 4)) {
      b->gone = 1; add_score(50, b->x, b->y - FXI(8), 0); sparks(b->x, b->y, 6, b->k == SK_BALL ? 'm' : 'B'); snd_sfx(SFX_FIZZ); continue;
    }
    if (b->k == SK_BALL && b->vy > 0) {
      fx ry; s8 rb = rail_below(L, b->x, b->y - FXI(10), &ry);
      if (rb >= 0 && b->y >= ry - FXI(4) && b->y - b->vy <= ry + FXI(2)) { b->y = ry - FXI(4); b->hop++; b->lx = NOPOS; b->vy = -FX(1.7); b->vx = -FX(0.7); b->g = FX(0.12); snd_sfx(SFX_BOING); }
    }
    b->x += b->vx + (b->ride ? C->vx : 0); b->y += b->vy; b->vy += b->g;
    if (!C->inv && S.mode == M_PLAY && hits_cart(b->x, b->y, FXI(3))) { die(WHY_GHOST); return; }
    if (b->y > S.camy + FXI(PH + 30) || b->x < S.camx - FXI(30) || b->x > S.camx + FXI(360)) b->gone = 1;
  }
  for (i = j = 0; i < S.nsh; i++) { if (S.sh[i].gone) continue; if (i != j) S.sh[j] = S.sh[i]; j++; }
  S.nsh = j;
}

/* ---- the stage hazards that wait for a fair moment (game.js cogLaunch, shellLaunch) ---- */
Shot *cog_launch(void) {
  fx sx = S.camx + FXI(SW + 8), ry; u8 t, ok, gi; Shot *b;
  if (!path_get(1, PO_COG, 150, NULL)) return NULL;
  for (t = 50; t < 140 && t < cpaths_n[1]; t++) {
    const CartPt *q = &cpaths[1][t]; fx meet = sx - FMULI(FX(0.9), t);
    if (q->x - meet > FXI(6) || meet - q->x > FXI(6)) continue;
    ok = path_clear(1, t - 30, t + 12, 28);
    if (!ok || gap_near(meet - FXI(20), sx + FXI(10))) continue;
    for (gi = 0; gi < S.ngh; gi++) { Ghost *g = &S.gh[gi]; if (g->k == GK_IMP && g->st != GS_CAUGHT && g->x - meet < FXI(120) && meet - g->x < FXI(120)) break; }
    if (gi < S.ngh) continue;
    if (rail_below(L, sx, S.camy - FXI(40), &ry) < 0) continue;
    if (!(b = shot_new(SK_COG))) return NULL;
    b->x = sx; b->y = ry; b->vx = -FX(0.9); return b;
  }
  return NULL;
}
static Shot *shell_launch(void) {
  u8 T, ok; fx ry; Shot *b;
  if (!path_get(2, PO_SHELL, 170, NULL)) return NULL;
  for (T = 130; T <= 160; T += 5) {
    const CartPt *q;
    ok = T + 20 < cpaths_n[2] && path_clear(2, T - 30, T + 20, 40);
    if (!ok) continue;
    q = &cpaths[2][T]; if (rail_below(L, q->x, q->y - FXI(4), &ry) < 0) continue;
    if (!(b = shot_new(SK_SHELL))) return NULL;
    b->x = q->x; b->y = b->y0 = S.camy + FXI(PH + 10); b->ry = ry; b->by = ry - FXI(84); b->c = "pmxC"[S.frame & 3];
    return b;
  }
  return NULL;
}

/* ---- the play ---- */
void step_cam(void) {
  Cart *C = &S.C; fx tx = C->x - FXI(CARTX) + FMULI(C->vx - FX(1.6), 18), ty;
  S.camx += fmul(tx - S.camx, FX(0.12));
  ty = C->y - FXI(132); if (ty > FXI(L->H - PH)) ty = FXI(L->H - PH); if (ty < 0) ty = 0;
  S.camy += fmul(ty - S.camy, FX(0.08));
  if (S.hasBoss && L->lap && !S.boss.dead && C->x > FXI(L->bossX + 3 * L->lap)) shift_world(-FXI(2 * L->lap));
  else if (S.hasBoss && L->lap && S.boss.dead && C->x > FXI(L->bossX) && C->x < FXI(L->bossX + 5 * L->lap)) {
    s16 n = (L->bossX + 5 * L->lap - FINT(C->x) + L->lap - 1) / L->lap; shift_world(FXI(n * L->lap));
  }
}
void shift_world(fx dx) {
  Cart *C = &S.C; u8 i;
  C->x += dx; S.camx += dx; S.wrapx += dx;   /* (the scenery keeps rolling on: the lap does not show) */
  if (S.camx - S.wrapx > FXI(25600)) S.wrapx += FXI(12800);   /* (kept in a word: 12800 px is a whole number of turns of the far (0.15) and mid (0.35) strips, 640 px each) */
  if (C->rail >= 0) {
    const Rail *r = &L->rails[C->rail]; s16 d = FINT(dx); s8 k = -1; fx ry;
    for (i = 0; i < L->nrail; i++) { const Rail *q = &L->rails[i]; if (q->x0 == r->x0 + d && q->x1 == r->x1 + d && q->y0 == r->y0) { k = i; break; } }
    C->rail = k >= 0 ? k : rail_below(L, C->x, C->y - FXI(4), &ry);
    C->sok = 0;
  }
  for (i = 0; i < S.ngh; i++) S.gh[i].x += dx;
  for (i = 0; i < S.nfx; i++) S.fxs[i].x += dx;
  for (i = 0; i < S.npop; i++) S.pops[i].x += dx;
  for (i = 0; i < S.nsh; i++) { S.sh[i].x += dx; if (S.sh[i].lx != NOPOS) S.sh[i].lx += dx; }
  if (S.hasBoss) boss_shift(dx);
}
static void step_play(void) {
  Cart *C = &S.C; Inp in; u8 ev, on, i; s16 want, d;
  if (!S.tut && !S.bonusRun) S.tPlay++;
#ifdef PERF
  { extern u16 pt_last; u16 l0 = REG_LINE; path_tick(); { u16 l1 = REG_LINE; pt_last = l1 >= l0 ? l1 - l0 : l1 + 264 - l0; } }
#else
  path_tick();
#endif
  in.l = !!JOY_L; in.r = !!JOY_R; in.u = !!JOY_U; in.d = !!JOY_D; in.jp = !!(pad_p & B_JUMP); in.jh = !!(pad_h & B_JUMP);
#ifdef AUTOJUMP
  { static u8 hold; if (C->rail >= 0 && gap_near(C->x + FXI(14), C->x + FXI(22))) { in.jp = 1; hold = 30; } if (hold) { hold--; in.jh = 1; } }   /* (a test bot: jumps the broken rails) */
#endif
  ev = phys_step(C, &in, L);
  if (ev & EV_JUMP) { snd_sfx(SFX_JUMP); sparks(C->x - FXI(10), C->y, 4, '8'); }
  if (ev & EV_LAND) { snd_sfx(SFX_LAND); sparks(C->x - FXI(6), C->y, 5, 'm'); if (S.shake < 2) S.shake = 2; }
  if (ev & EV_FORK) snd_sfx(SFX_FORK);
  if ((ev & EV_CLACK) && C->vx > FX(0.9)) snd_sfx(S.frame & 32 ? SFX_CLACK : SFX_CLACK2);
  if (C->inv > 0) C->inv--;
  if (S.bonusRun) C->inv = 2;
  /* the light */
  want = JOY_U ? AIM_U : JOY_D ? AIM_D : AIM_N;
#ifdef AUTOAIM
  { fx ox, oy, bd = FXI(160); lamp(&ox, &oy); for (i = 0; i < S.ngh; i++) { Ghost *g = &S.gh[i]; fx dx = g->x - ox, dy = g->y - oy;   /* (a test bot: the light on the nearest ghost ahead) */
      if (g->gone || g->st == GS_CAUGHT || dx < 0 || dx > bd) continue; bd = dx; want = (s16)atan2b(dy, dx); }
    if (S.hasBoss && !S.boss.dead && S.boss.k == BS_STORM && S.boss.st == 4 /* BS_CHARGE */) want = (s16)atan2b(S.camy + S.boss.sy + FXI(30) - oy, S.camx + S.boss.sx - ox); }   /* (THUNDERHEAD's heart while it charges) */
#endif
  d = want - S.aim;
  if (d > ANG(0.12)) d = ANG(0.12); if (d < -ANG(0.12)) d = -ANG(0.12); S.aim += d;
  on = (pad_h & B_LIGHT) && S.bat > 0;
  if (pad_p & B_LIGHT) { snd_sfx(S.bat > 0 ? SFX_CLICK : SFX_DUD); S.chain = 0; }
  if (on && !S.lit) S.chain = 0;
  S.lit = on;
  if (on) {
    S.bat -= drain(); if (S.bat <= 0) { S.bat = 0; snd_sfx(SFX_DUD); }
    S.litT++; if (!(S.litT % 20)) snd_sfx(SFX_HUM);
  } else { S.litT = 0; if (S.bat < FXI(25) && !S.bonusRun) { S.bat += FX(0.05); if (S.bat > FXI(25)) S.bat = FXI(25); } }
  if (S.bat < FXI(20) && on && !(S.frame % 40)) snd_sfx(SFX_LOW);
  /* checkpoints */
  while (S.cpi < L->ncp && C->x >= FXI(L->cps[S.cpi])) { S.cp = FXI(L->cps[S.cpi]); S.cpi++; snd_sfx(SFX_CP); pop_add(POP_CHECK, S.cp, C->y - FXI(70), 60, 'C'); }
  /* items */
  for (i = 0; i < L->nitem; i++) {
    const Item *it = &L->items[i]; fx ix = FXI(it->x), iy = FXI(it->y);
    if (S.got[i >> 3] & (1 << (i & 7))) continue;
    if (ix - C->x < FXI(14) && C->x - ix < FXI(14) && iy > C->y - FXI(34) && iy < C->y + FXI(4)) {
      S.got[i >> 3] |= 1 << (i & 7);
      if (it->k == IT_TK) { S.tickets++; S.tchain = S.tchainT > 0 ? (S.tchain < 11 ? S.tchain + 1 : 11) : 0; S.tchainT = 50; snd_sfx(SFX_TK0 + S.tchain); sparks(ix, iy, 3, 's');
        /* every ticket a ride can take: ALL TICKETS, paid at the station (its plaque after a ghost plaque still up) */
        if (all_tk() && !S.tkFx) { u16 tf = S.frame - S.tierF; S.tkFx = 1; S.tkF = S.tierP && tf < 120 ? S.tierF + 120 : S.frame; snd_sfx(SFX_TIER); sparks(ix, iy, 24, 's'); } }
      else if (it->k == IT_BAT) { if (S.tut) S.tut_bat = 1; S.bat += FXI(35); if (S.bat > FXI(100)) S.bat = FXI(100); snd_sfx(SFX_BATTERY); pop_add(POP_POWER, ix, iy - FXI(8), 60, 'h'); sparks(ix, iy, 10, 'h'); }
      else { add_score(ITEM_PTS[it->k], ix, iy - FXI(10), 'm'); snd_sfx(SFX_ITEM); sparks(ix, iy, 10, 'm'); }
    }
  }
  if (S.tchainT > 0) S.tchainT--;
  /* ghost waves */
  while (S.wi < L->nwave && FXI(L->waves[S.wi].x) < S.camx + FXI(340)) { spawn_wave(&L->waves[S.wi], L->waves[S.wi].gi); S.wi++; }
  /* the hazards waiting for a fair moment (looked for every 4th frame: a look rides the cart 150 frames ahead) */
  if (S.cogQ && !(S.frame & 3)) { if (cog_launch()) { S.cogQ--; S.cogQt = 0; snd_sfx(SFX_TOSS); } else if ((S.cogQt += 4) > 240) S.cogQ = 0; }
  if (S.shellQ && (S.frame & 3) == 2) { if (shell_launch()) { S.shellQ--; S.shellQt = 0; snd_sfx(SFX_SPIT); } else if ((S.shellQt += 4) > 240) S.shellQ = 0; }
  /* ARCADE's extra peekaboo every 420 frames; near a BIG JUMP (520 px before its lip to 260 past it = its sign − 320 … + 460) it
     waits, so it does not meet the cart on the run-up or in the air (game.js S.pkW) */
  if (S.gm == GM_ARCADE && !S.hasBoss && !S.bonusRun) {
    if (S.frame % 420 == 210) S.pkW = 1;
    if (S.pkW && L->goal && C->x >= FXI(L->goal - 400)) S.pkW = 0;
    if (S.pkW) { u8 i, near = 0; s16 cx = FINT(C->x); for (i = 0; i < L->ndash; i++) { s16 d = cx - L->dashes[i].x; if (d > -320 && d < 460) near = 1; }
      if (!near) { Wave w; S.pkW = 0; memset(&w, 0, sizeof w); w.k = WK_PEEK; w.y = FINT(S.camy) + 40 + (s16)((rng() >> 16) * 80 >> 16); spawn_wave(&w, 255); } }
  }
  /* the boss */
  if (L->boss && !S.hasBoss && C->x >= FXI(L->bossX)) boss_start();
  if (S.hasBoss) boss_step();
  if (S.mode != M_PLAY) return;
  step_ghosts(on); if (S.mode != M_PLAY) return;
  step_shots(on); if (S.mode != M_PLAY) return;
  step_cam();
  if (C->y > FXI(L->H + 24)) { die(WHY_FALL); return; }
  if (S.tut) { step_tut(); return; }
  if (S.bonusRun) { step_bonus(); return; }
  if (L->goal && C->x >= FXI(L->goal) && (!S.hasBoss || S.boss.dead)) { S.mode = M_CLEAR; S.t = 0; snd_stop(); snd_play(SONG_CLEAR); tally(); }
}

/* ---- the bonus parade, the tutorial ---- */
void step_bonus(void) {
  Cart *C = &S.C;
  if (S.bat <= 0 && !S.lit && !S.bonusOut) { S.bonusOut = 1; pop_add(POP_OUTOFPOWER, C->x + FXI(70), C->y - FXI(60), 100, 'p'); snd_sfx(SFX_DUD); }
  if ((S.bonusOut && ++S.bonusOut > 80) || (L->goal && C->x >= FXI(L->goal))) { S.mode = M_CLEAR; S.t = 0; snd_stop(); snd_play(SONG_CLEAR); tally(); }
}
void step_tut(void) {
  Cart *C = &S.C; u8 at_goal = L->goal && C->x >= FXI(L->goal), met = 0, i;
  switch (L->tgoal) {
  case TG_GOAL: met = at_goal; break;
  case TG_CATCH: met = S.tut_c >= L->tn; break;
  case TG_CHAIN: met = S.chain >= L->tn; break;
  case TG_BAT: met = S.tut_bat; break;
  case TG_UP: for (i = 0; i < L->ntup; i++) { const XY *u = &L->tups[i]; if (C->x > FXI(u->x) && C->x < FXI(u->x + 160) && C->y < FXI(u->y + 12)) met = 1; } break;
  }
  if (!S.tut_ok && met) { S.tut_ok = 1; S.tut_okT = 0; snd_sfx(SFX_ONEUP); pop_add(POP_OK, C->x, C->y - FXI(44), 70, 'm'); sparks(C->x, C->y - FXI(20), 12, 'm'); }
  if (S.tut_ok) {
    if (C->inv < 2) C->inv = 2;
    if (++S.tut_okT > 75) {
      if (S.tut_i + 1 >= N_TUT) { S.mode = M_CLEAR; S.t = 0; snd_stop(); snd_play(SONG_CLEAR); return; }
      S.tut_i++; S.cp = FXI(-200); S.cpi = 0; load_stage(1);
    }
    return;
  }
  if (at_goal) { S.cp = FXI(-200); S.cpi = 0; load_stage(1); pop_add(POP_TRYAGAIN, S.C.x + FXI(60), S.C.y - FXI(50), 90, 'p'); snd_sfx(SFX_DUD); }
}

/* ---- a miss, the station ---- */
void die(u8 why) {
  if (S.mode != M_PLAY || (S.tut && S.tut_ok)) return;
#ifdef NODIE
  if (why != WHY_FALL) return;   /* (a test build: nothing but a fall ends the ride) */
#endif
  S.mode = M_DYING; S.t = 0; S.why = why; S.miss++;
  if (!S.tut) snd_stop();
  snd_sfx(why == WHY_FALL ? SFX_FALL : SFX_SCREAM);
  S.C.dvx = FX(1.2); S.C.dvy = why == WHY_FALL ? 0 : -FX(3.5); S.C.rot = 0;
}
static void step_dying(void) {
  Cart *C = &S.C; u8 i;
  if (S.t == 30 && !S.tut) snd_play(SONG_MISS);
  if (S.tut && S.t > 100) { S.cp = FXI(-200); S.cpi = 0; load_stage(1); return; }
  if (S.why != WHY_FALL) { C->x += C->dvx; C->y += C->dvy; C->dvy += FX(0.18); C->rot += ANG(0.15); }
  for (i = 0; i < S.ngh; i++) S.gh[i].t++;
  if (S.t > 150) {
    S.lives--;
    if (!S.lives) {
      if (S.cont) { S.mode = M_CONTINUE; S.t = 0; S.cs = 0; snd_stop(); return; }
      game_over(); return;
    }
    spawn_at(S.cp); S.mode = M_INTRO; S.t = S.hasBoss && S.boss.dead ? 100 : 60; snd_play(SONG_AGAIN);   /* (game.js: 'again' ends inside the READY) */
  }
}
u8 all_tk(void) { return !S.tut && !S.bonusRun && L->tkMax && S.tickets >= L->tkMax; }
s16 par_sec(void) {   /* the stage's par time in seconds (EASY rides slower) */
  return easy() ? (s16)((u32)L->par * 160 / 145) : L->par;
}
void tally(void) {
  Tally *T = &S.tally; u8 k, nt = 0; u32 tp = 0; s16 left;
  T->n = 0; T->i = 0;
  if (S.bonusRun) {
    u8 n = S.caught - S.caught0;
    T->row[T->n] = TR_GHOSTS; T->cnt[T->n] = n; T->pts[T->n++] = 500;
    if (n >= L->total) { T->row[T->n] = TR_PERFECT; T->cnt[T->n] = 1; T->pts[T->n++] = 20000; }
    return;
  }
  T->row[T->n] = TR_TICKETS; T->cnt[T->n] = S.tickets; T->pts[T->n++] = 100;
  T->row[T->n] = TR_GHOSTS; T->cnt[T->n] = S.caught; T->pts[T->n++] = 50;
  T->row[T->n] = TR_BATTERY; T->cnt[T->n] = FRND(S.bat); T->pts[T->n++] = 10;
  left = par_sec() - (s16)udiv16(S.tPlay, 60);
  if (S.tPlay >= 60000U) left = 0;
  if (left > 0) { T->row[T->n] = TR_TIME; T->cnt[T->n] = left; T->pts[T->n++] = 200; }
  for (k = 0; k < 5; k++) if (S.uniq >= tier_n(k)) { nt++; tp += GTIER_P[k]; }
  if (nt) { T->row[T->n] = TR_GHOSTBONUS; T->cnt[T->n] = 1; T->pts[T->n] = tp; T->stars = nt; T->n++; }
  if (all_tk()) { T->row[T->n] = TR_ALLTK; T->cnt[T->n] = 1; T->pts[T->n++] = TK_ALL; }
  if (!S.miss) { T->row[T->n] = TR_NOMISS; T->cnt[T->n] = 1; T->pts[T->n++] = 5000; }
  /* over par: every second past it takes 100 back (never more than the tally adds), on the line after the battery */
  if (!S.tut) {
    s16 over = (S.tPlay >= 60000U ? 1000 : (s16)udiv16(S.tPlay, 60)) - par_sec();
    if (over > 0) {
      u32 pos = 0, pen = (u32)over * TIME_OVER;
      for (k = 0; k < T->n; k++) pos += T->cnt[k] * T->pts[k];
      if (pen > pos) pen = pos;
      if (pen) {
        for (k = T->n; k > 3; k--) { T->row[k] = T->row[k - 1]; T->cnt[k] = T->cnt[k - 1]; T->pts[k] = T->pts[k - 1]; }
        T->row[3] = TR_TIMEOVER; T->cnt[3] = over; T->pts[3] = pen; T->n++;
      }
    }
  }
}
static void step_clear(void) {
  Tally *T = &S.tally; Inp z;
  memset(&z, 0, sizeof z);
  phys_step(&S.C, &z, L); step_cam();
  if (S.tut) { if (S.t > 260 || (S.t > 90 && (pad_p & B_JUMP))) end_tutorial(1); return; }
  if (S.t > 90 && T->i < T->n && !(S.t % 24)) {
    if (T->row[T->i] == TR_TIMEOVER) S.score = S.score > T->pts[T->i] ? S.score - T->pts[T->i] : 0;
    else add_score(T->cnt[T->i] * T->pts[T->i], 0, NOPOS, 0);
    T->i++; snd_sfx(SFX_TALLY); }
  if (S.t > 90 + 24 * T->n + 120 || (S.t > 120 && T->i >= T->n && (pad_p & B_JUMP))) {
    if (S.bonusRun) { S.bonusRun = 0; S.bonusOut = 0; S.round++; S.stage = 0; load_stage(1); return; }
    if (S.stage + 1 >= N_STAGES) { S.mode = M_ENDING; S.t = 0; S.sp = 0; snd_stop(); snd_play(SONG_FIN); return; }
    S.stage++;
    S.mode = M_MAP; S.t = 0;
  }
}

/* one frame of the game (game.js step) */
void game_step(void) {
  /* START pauses the ride in free play; in coin play it doesn't (the player's menu does: こあ 2026-12-16, svc.c) */
  if (S.mode == M_PLAY) {
    if ((pad_p & B_ST) && svc_start_pause()) { S.paused ^= 1; if (S.paused) { snd_sfx(SFX_PAUSE); snd_pause(1); } else snd_pause(0); }
    if (S.paused) return;
  }
  S.t++;
  switch (S.mode) {
  case M_TITLE: case M_CAST: case M_SCORES: step_attract(); return;
  case M_ENTRY: step_entry(); return;
  case M_SELECT: step_select(); return;
  case M_CONTINUE: step_continue(); return;
  case M_MAP:
    S.frame++;
    if (S.t == 40 && S.stage > 0) snd_sfx(SFX_BATTERY);
    if (S.t > 70 && S.t < 150 && !(S.t % 10)) snd_sfx(SFX_TICK);
    if (S.t == 150) snd_sfx(SFX_CP);
    if (S.t > 330 || (S.t > 40 && (pad_p & (B_JUMP | B_ST)))) load_stage(1);
    return;
  case M_OPENING: case M_ENDING: step_story(); return;
  case M_GAMEOVER:
    if (S.t > (S.fin ? 800 : 300) || (S.t > (S.fin ? 150 : 60) && (pad_p & (B_JUMP | B_ST)))) after_game();
    return;
  }
  S.frame++;
  step_fx();
  if (S.mode == M_INTRO) { step_cam(); if (S.t > 130 + nw_extra()) { S.mode = M_PLAY; S.t = 0; if (!S.tut && !(S.hasBoss && S.boss.dead)) snd_play(SONG_OF(L->music)); } return; }   /* (the boss gone: the jingle rings on into the clear's) */
  if (S.mode == M_DYING) { step_dying(); return; }
  if (S.mode == M_CLEAR) { step_clear(); return; }
  step_play();
}
