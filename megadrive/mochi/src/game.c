/* PETTANTAN! (Mega Drive) — play logic: a port of game.js step() and friends (stages, enemies, the tengu, daruma,
   the fan, items, the bonus stage MOCHI BOUNCE, the tutorial). Numbers are the browser's, in FX (×256). */
#include "game.h"
#include "leaves.h"
#include "gfx.h"

State S;
Level L;
const StageDef *DEF;

#define KASA_REST 30
#define POW_T 720
#define BONUS_DANGO_PTS 100
#define BONUS_PERFECT 10000
static const u16 ITEM_PTS[5] = { 500, 800, 1000, 2000, 5000 };
static const u8 EXTRA[5] = { EN_TANUKI, EN_ONI, EN_WISP, EN_CROW, EN_TANUKI };

u16 rnd16(void) { return (u16)(rnd32(&S.seed) >> 8); }
#define RNDF() ((s32)rnd16())            /* 0..65535 = 0..1 */
#define CH(p) ((p) < 32768)              /* rng() < 0.5 */

/* the NEOGEO's soft DIP (neogeo/mochi/src/svc.c, its md.h defines NG_DIP; こあ2 2026-12-15, as the arcade's test mode):
   the rank scales the yokai's pace, and the lives, extends and continues are set there. The Mega Drive has none. */
#ifndef NG_DIP
#define DIP_PACE(v) (v)
#define DIP_LIVES 3
#define DIP_CONT(c) (c)
#define DIP_EXT(n) (n)
#define DIP_PAY() 1
#define DIP_CONT_USE() (S.cont--)
#define DIP_START_PAUSE() 1
#endif
/* ---- helpers ---- */
static s32 spd(void) { if (S.gm == GM_EASY) return DIP_PACE(184); { s32 v = S.round <= 5 ? 256 + (S.round - 1) * 72 : 538 + (S.round - 5) * 13; return DIP_PACE(v > 666 ? 666 : v); } }   /* from round 6 +0.05 a round to 2.6 (こあ 2026-12-16) */
static s32 oniHaste(void) { return DIP_PACE(S.gm == GM_EASY ? 205 : 256 + (S.round - 1) * 51); }
s16 powT(void) { return S.gm == GM_EASY ? POW_T * 3 / 2 : POW_T; }
static s16 hasted(s32 n) { return (s16)((n * 256 + oniHaste() / 2) / oniHaste()); }
/* decimal digits: divu.w (one instruction) while the quotient fits 16 bits, the library division above that */
static void utoa(u32 v, char *o, u8 pad) {
  char b[12]; u8 n = 0;
  do {
    if (v < 655360UL) { u32 x = v; __asm__("divu.w #10,%0" : "+d"(x)); b[n++] = '0' + (u8)(x >> 16); v = x & 0xFFFF; }
    else { u32 q = v / 10; b[n++] = '0' + (u8)(v - q * 10); v = q; }
  } while (v);
  while (n < pad) b[n++] = '0'; while (n) *o++ = b[--n]; *o = 0;
}
void game_num(u32 v, char *o, u8 pad) { utoa(v, o, pad); }

#define HURRY_AT 1000      /* the stage timer: HURRY! at 1000 left, TIME OVER at 0 */
#define TIME_REFILL 2000   /* the life after a TIME OVER */
static void pop(s32 x, s32 y, const char *s, u8 col, s16 t) {
  u8 i; Pop *p = 0;
  for (i = 0; i < MAX_POPS; i++) if (S.pops[i].t <= 0) { p = &S.pops[i]; break; }
  if (!p) { p = &S.pops[0]; for (i = 1; i < MAX_POPS; i++) if (S.pops[i].t < p->t) p = &S.pops[i]; }
  p->x = x; p->y = y; p->t = t; p->col = col; for (i = 0; i < 7 && s[i]; i++) p->s[i] = s[i]; p->s[i] = 0;
}
/* pop colours: 0 white '7', 1 yellow 'm', 2 pink 'p', 3 cyan 'x' */
static void add_score(u32 n, s32 x, s32 y, u8 col) {
  S.score += n;
  if (x != -1) { char b[8]; utoa(n, b, 1); pop(x, y, b, col, 50); }
  if (S.score >= DIP_EXT(S.nextLife)) { S.lives++; S.nextLife = S.nextLife >= 190000 ? 1000000000UL : S.nextLife + (S.nextLife == 20000 ? 30000 : S.nextLife == 50000 ? 40000 : 50000);   /* five at most (こあ 2026-12-16) */ snd_sfx(SFX_ONEUP); pop(FX(160), FX(120), "1UP!", 1, 80); }
}
static u8 fx_hint;   /* where the last free slot was: bursts (sparkles, puffs) take the slots after it without rescanning */
u8 fx_hi;   /* the slots past this are all free: step_fx and draw_fx stop there */
static Fx *fx_new(void) { u8 i, k = fx_hint; for (i = 0; i < MAX_FX; i++) { Fx *f = &S.fx[k]; if (++k >= MAX_FX) k = 0; if (f->t <= 0) { u8 n = k ? k : MAX_FX; if (n > fx_hi) fx_hi = n; fx_hint = k; return f; }   /* n: f's index + 1 (k has moved past it) */ } return 0; }
static void dust(s32 x, s32 y, u8 n) { u8 i; for (i = 0; i < n; i++) { Fx *f = fx_new(); if (!f) return; f->k = FK_DUST; f->x = x + (i * 2 - n) * 384; f->y = y - 256; f->vx = (i * 2 - n) * 32; f->vy = -77 - (rnd16() * 77 >> 16); f->t = 16; } }
static void sparkle(s32 x, s32 y, u8 n) {   /* n sparks at the angles i * 256 / n, stepped (a divide per spark was ~140 cycles) */
  u8 i, rem = 0, a = 0; u16 q = udiv16(256, n), r = 256 - q * n;
  for (i = 0; i < n; i++) { Fx *f = fx_new(); if (!f) return; f->k = FK_SPARK; f->x = x; f->y = y; f->vx = (s32)ICOS(a) * 307 >> 14; f->vy = (s32)ISIN(a) * 307 >> 14; f->t = 20;
    a += q; rem += r; if (rem >= n) { rem -= n; a++; } }
}
static void puff(s32 x, s32 y) { u8 i; for (i = 0; i < 6; i++) { Fx *f = fx_new(); if (!f) return; f->k = FK_DUST; f->x = x + (i - 3) * 512; f->y = y; f->vx = (i - 3) * 77; f->vy = -154; f->t = 22; } }
static void splash(s32 x) { u8 i; for (i = 0; i < 14; i++) { Fx *f = fx_new(); u16 a = (u16)(128 * (15 + 70 * i / 13) / 100); if (!f) return; f->k = FK_SOUP; f->x = x; f->y = FX(204); f->vx = (s32)ICOS(a) * (256 + (i % 3) * 128) >> 14; f->vy = -((s32)ISIN(a) * (563 + (i % 4) * 102) >> 14); f->t = 30; } }
static void blow(void) {
  Player *P = &S.P; s8 d = P->face; u8 i;
  for (i = 0; i < MAX_WINDS; i++) if (S.winds[i].t >= 30 || S.winds[i].t < 0) break;
  if (i == MAX_WINDS) i = 0;
  S.winds[i].x = PX(P->x); S.winds[i].y = PX(P->y); S.winds[i].dir = d; S.winds[i].t = 0; S.winds[i].seed = (u8)((S.frame * 7) % 5);
  /* the leaves fly a fixed path (tools/leaves.js): x, y stay where they were blown from, vx points
     at the path's entry for t = 0 (draw_fx reads it t entries back) */
  for (i = 0; i < LEAF_N; i++) { Fx *f = fx_new(); if (!f) break; f->k = FK_LEAF; f->x = P->x; f->y = P->y; f->t = LEAF_T0[i]; f->vx = (s32)LEAF_PATH[d < 0][i][LEAF_T0[i]]; f->c = i; }   /* its colour: fx_at[8 + i] (draw.c) */
  if (P->st == ST_GROUND) for (i = 0; i < 4; i++) { Fx *f = fx_new(); if (!f) break; f->k = FK_DUST; f->x = P->x + d * FX(4 + i * 3); f->y = P->y - 256; f->vx = d * (307 + i * 102); f->vy = -51 - i * 26; f->t = 14; }
}
static void step_fx(void) {
  u8 i;
  { u8 hi = 0;
  for (i = 0; i < fx_hi; i++) {
    Fx *f = &S.fx[i]; if (f->t <= 0) continue;
    hi = i + 1; f->t--;
    if (f->k == FK_LEAF) continue;   /* its path is a table (draw_fx) */
    f->x += f->vx; f->y += f->vy; f->vy += f->k == FK_DUST ? -3 : 10;
  }
  fx_hi = hi; fx_hint = 0; }   /* new pieces fill the lowest free slots: fx_hi stays near the live count (both loops stop there) */
  for (i = 0; i < MAX_WINDS; i++) if (S.winds[i].t >= 0 && S.winds[i].t < 30) S.winds[i].t++;
  for (i = 0; i < MAX_POPS; i++) { Pop *p = &S.pops[i]; if (p->t > 0) { p->t--; if (p->t > 30) p->y -= 102; } }
  if (S.shake) S.shake--;
}

/* ---- stage setup ---- */
static void reset_actors(void) {
  u8 i, k, seen[6] = { 0 }; s32 hs = oniHaste();
  Player *P = &S.P;
  player_new(P, &L); S.inv = 100; S.fanT = 0;
  memset(S.en, 0, sizeof S.en); memset(S.dar, 0, sizeof S.dar); S.nen = 0;
  for (i = 0; i < L.nspawn; i++) {
    const Spawn *s = &L.spawn[i]; Actor *e;
    if (S.gm == GM_EASY && s->type != EN_ONI && s->type != EN_CROW) { seen[s->type]++; if (!(seen[s->type] & 1)) continue; }
    e = &S.en[S.nen++]; e->used = 1; e->type = s->type; e->x = FX(s->x); e->y = FX(s->y); e->dir = s->dir; e->hx = s->x; e->hy = s->y;
    e->st = (s->type == EN_CROW || s->type == EN_ONI) ? ES_WAIT : ES_WALK;
    e->wait = s->type == EN_CROW ? 240 : s->type == EN_ONI ? (S.tut ? (DEF->oniWait ? DEF->oniWait : 60) : hasted(480 + i * 300)) : 0;
  }
  if (S.gm == GM_ARCADE) for (k = 0; k < (S.round >= 3 ? 2 : 1); k++) {
    Actor *e = &S.en[S.nen++]; e->used = 1; e->type = EN_KASA; e->x = FX(L.perch.x); e->y = FX(L.perch.y); e->dir = k ? 1 : -1; e->st = ES_WAIT;
    e->hx = L.perch.x; e->hy = L.perch.y; e->wait = hasted(360 + k * 600);
  }
  { u8 n = S.round > 1 ? S.round - 1 : 0; s8 oni = -1; for (i = 0; i < L.nspawn; i++) if (L.spawn[i].type == EN_ONI) { oni = i; break; }
    if (n > 5) n = 5;
    for (k = 0; k < n && S.nen < MAX_EN; k++) {
      u8 type = EXTRA[k]; Actor *e = &S.en[S.nen++]; s16 hx = L.perch.x, hy = L.perch.y;
      if (type == EN_ONI && oni >= 0) { hx = L.spawn[oni].x; hy = L.spawn[oni].y; }
      e->used = 1; e->type = type; e->x = FX(hx); e->y = FX(hy); e->hx = hx; e->hy = hy; e->dir = (k & 1) ? 1 : -1; e->st = ES_WAIT;
      e->wait = hasted(type == EN_ONI ? 900 + k * 240 : type == EN_CROW ? 420 : 300 + k * 200);
    }
  }
  for (i = 0; i < S.nen; i++) S.en[i].relset = 0;
  memset(S.fx, 0, sizeof S.fx); fx_hi = 0; memset(S.pops, 0, sizeof S.pops); for (i = 0; i < MAX_WINDS; i++) S.winds[i].t = -1;
  S.item_on = 0; S.chain = 0; S.chainT = 0; S.kick = 0; S.kickT = 0; S.pow = 0; S.gcd = 0; S.gust_on = 0;
  S.tg_st = 0; S.tg_t = 0; S.tg_next = 120; S.onibi_on = 0; S.clearT = 0;
  (void)hs;
}
extern void draw_level_changed(void);
void load_stage(u8 fresh) {
  u8 i, def;
#ifdef NG_DIP
  if (S.tut && ht_lesson()) return;   /* the NEOGEO's HOW TO PLAY: its lessons each start the same (neogeo/mochi/src/howto.c) */
#endif
  def = S.tut ? STAGE_TUT + S.tut_i : S.stage;
  DEF = &STAGE_DEFS[def];
  lv_make(&L, DEF->ops);
  if (fresh) {
    memset(S.got, 0, sizeof S.got); S.bonus = DEF->bonus + (S.round - 1) * 1000; S.itemsShown = 0; S.moon_on = 0; S.hurry = 0; S.tmode = 0;
    for (i = 0; i < MAX_FANS; i++) S.fanGot[i] = 0;
  }
  S.mode = M_INTRO; S.t = 0; S.stageF = S.frame;
  reset_actors();
  play_screen(def);   /* LEVEL_GFX: S1-S5, B, T1-T10 — the same order as STAGE_DEFS */
  if (S.tut) { S.mode = M_READY; S.t = 40; S.tut_ok = 0; S.tut_hop = 0; S.tut_kick = 0; return; }
  snd_stop(); snd_play(MU_START);
}

void new_game(u8 gm) {
  sav_add_play(gm);
  memset(&S.got, 0, sizeof S.got);
  S.stage = 0; S.round = 1; S.score = 0; S.lives = DIP_LIVES; S.nextLife = 20000; S.gm = gm; S.tut = 0; S.bon = 0;
  S.cont = DIP_CONT(gm == GM_EASY ? 2 : (u8)MIN(2, 1 + sav_plays() / 3));   /* ARCADE as NORMAL (こあ2 2026-12-15) */ S.conts = 0; S.frame = 0;
  S.mode = M_OPENING; S.t = 0; S.sp = 0;
#ifdef STAGETEST
  S.round = STAGETEST / 10;   /* test builds: STAGETEST=rs starts round r, stage s+1 (story.c) */
#endif
  scr_story_enter();
  snd_stop(); snd_play(MU_OP1);   /* the opening's first phrase (story.c starts each panel's) */
}
void start_tutorial(void) {
  S.stage = 0; S.round = 1; S.score = 0; S.lives = 3; S.nextLife = 1000000000UL; S.gm = GM_NORMAL; S.cont = 0; S.conts = 0; S.frame = 0;
  S.tut = 1; S.tut_i = 0; S.bon = 0;
  load_stage(1); snd_stop(); snd_play(DEF->music);
}

/* ---- the tengu ---- */
static void step_tengu(u8 left) {
  S.tg_t++;
  if (left == 0 && S.tg_st != 2 && S.tg_st != 3 && S.tg_st != 4) { S.tg_st = 2; S.tg_t = 0; snd_sfx(SFX_WARN); }
  if (S.tg_st == 0) { if (S.tg_t >= S.tg_next && !S.tut) { S.tg_st = 1; S.tg_t = 0; } }
  else if (S.tg_st == 1) {
    if (S.tg_t == 24) {
      u8 i; s8 side = CH(rnd16()) ? -1 : 1;
      for (i = 0; i < MAX_DAR; i++) if (!S.dar[i].used) break;
      if (i < MAX_DAR) {
        Actor *d = &S.dar[i]; memset(d, 0, sizeof *d); d->used = 1; d->type = EN_DARUMA;
        d->x = FX(L.perch.x + 12 + side * 6); d->y = FX(L.perch.y); d->vx = side * 256; d->vy = -410; d->st = ES_AIR;
        d->spd = (s32)(243 + S.stage * 15) * spd() >> 8; d->relset = 0;
      }
      snd_sfx(SFX_THROW);
    }
    if (S.tg_t > 40) {
      s32 n = (s32)DEF->throwEvery * 371 / spd();      /* ×1.45 */
      n = n * (192 + (rnd16() >> 9)) >> 8;            /* ×(0.75 + rng*0.5) */
      if (S.hurry) n = n * 179 >> 8;
      S.tg_st = 0; S.tg_t = 0; S.tg_next = (u16)MIN(n, 60000);
    }
  } else if (S.tg_st == 2) {
    if (S.tg_t == 50) { S.moon_on = 1; S.moon_x = L.perch.x + 4; S.moon_y = L.perch.y - 16; S.moon_t = 0; snd_sfx(SFX_DOOR); }
    if (S.tg_t > 60) { S.tg_st = 3; S.tg_t = 0; }
  } else if (S.tg_st == 3) { if (S.tg_t > 90) S.tg_st = 4; }
}

/* ---- enemies ---- */
static void stun(Actor *e, u16 n) { if (e->st != ES_STUN) e->pre = e->st; e->st = ES_STUN; e->t = 0; e->stunT = n; snd_sfx(SFX_STUN); }
static void kick_off(Actor *e) {
  u32 pts;
  S.kick = S.kickT > 0 ? MIN(5, S.kick + 1) : 1; S.kickT = 180;
  pts = 200UL << (S.kick - 1);
  add_score(pts, e->x, e->y - FX(20), S.kick >= 3 ? 1 : 3);
  if (S.tut) S.tut_kick = 1;
  e->st = ES_KICKED; e->t = 0; e->vy = -819; e->vx = wdx(e->x, S.P.x) < 0 ? -358 : 358; snd_sfx(SFX_KICK); sparkle(e->x, e->y - FX(8), 6);
  if (e->type == EN_DARUMA) e->dead = 0;
}
static void die(void) {
#ifdef NODIE
  return;
#endif
  S.mode = M_DYING; S.t = 0; if (!S.tut) snd_stop(); snd_sfx(SFX_DIE); S.P.vy = -768; S.shake = 14; }

static u8 sup(s32 x, s32 y) { return support_in(&L, x, y, 0); }
static u8 solid_at(s32 x, s32 y) { return is_solid(tile_at(&L, (s16)(wrapX(x) >> 11), (s16)(y >> 11))); }
static u8 solid_px(s32 x, s32 y) { s16 c = (s16)(x >> 11); if (x < 0) c = (s16)((x - 2047) >> 11); return is_solid(tile_at(&L, c, (s16)(y >> 11))); }
static s16 floor8(s32 y) { return (s16)(y >> 11); }   /* floor(y/8) for FX y ≥ 0 */

/* where a chaser wants to go (game.js route) */
static void route(Actor *e) {
  Player *P = &S.P; s32 py = (P->st == ST_GROUND || P->st == ST_LAD || P->st == ST_POLE) ? P->y : P->y + FX(8);
  u8 up, i; s32 bd = 0x7FFFFFFF; s8 dir;
  e->has_tgt = 0;
  if (ABS(py - e->y) < FX(6)) { e->has_tgt = 1; e->tgt_x = PX(P->x); e->tgt_lad = -1; e->tgt_dir = 0; return; }
  up = py < e->y;
  /* the floor's reach each way from e (the first 4 px step with nothing underfoot), walked once rather than once per
     ladder and side: a chaser's re-plan walked up to 75 steps for each, a burst of ~2 frames on the busy stages
     (こあ「5面が重い」); the same answers as the browser's walk per ladder */
  { s32 reach[2] = { -1, -1 };
  for (i = 0; i < L.nladder; i++) {
    const Ladder *l = &L.ladder[i];
    if (up ? FX(l->bot) != e->y : FX(l->top) != e->y) continue;
    for (dir = -1; dir <= 1; dir += 2) {
      s32 d = dir < 0 ? -wdx(FX(l->cx), e->x) : wdx(FX(l->cx), e->x), cost, *rc = &reach[dir > 0]; u8 ok;
      if (d < 0) d += FX(320); if (d > FX(300)) continue;
      if (*rc < 0) *rc = floor_reach(&L, e->x, e->y, dir);
      ok = *rc >= d;
      cost = d + (ABS(wdx(FX(l->cx), P->x)) * 90 >> 8);
      if (ok && cost < bd) { bd = cost; e->has_tgt = 1; e->tgt_x = l->cx; e->tgt_lad = i; e->tgt_dir = dir; }
    }
  } }
}
static void step_enemy(Actor *e, s32 sp0) {
  Player *P = &S.P; s32 sp;
  e->t++;
  if (S.kickT > 0) S.kickT--;
  if (e->st == ES_KICKED) { e->vy += 46; e->x += e->vx; e->y += e->vy; if (e->y > FX(270)) { e->st = ES_WAIT; e->wait = 300; } return; }
  if (e->st == ES_WAIT) {
    if (e->wait) e->wait--;
    if (!e->wait) {
      if (e->type == EN_CROW) { e->st = ES_FLY; e->dir = CH(rnd16()) ? 1 : -1; e->x = e->dir > 0 ? FX(-12) : FX(332); e->y = FX(40) + ((RNDF() * 70) >> 8); e->t = 0; }   /* 40 + rnd * 70 px (RNDF is 0..1 in 16 bits, FX is px * 256): without the shift the crow came in thousands of px below the screen and was never seen */
      else if (e->type == EN_ONI) { e->st = ES_SPAWN; e->t = 0; e->x = FX(e->hx); e->y = FX(e->hy); snd_sfx(SFX_DOOR); }
      else { e->st = ES_SPAWN; e->t = 0; e->x = FX(L.perch.x + 12); e->y = FX(L.perch.y); e->dir = CH(rnd16()) ? -1 : 1; }
    }
    return;
  }
  if (e->st == ES_SPAWN) { if (e->t > 60) { e->st = ES_WALK; e->dir = wdx(P->x, e->x) < 0 ? -1 : 1; } return; }
  if (e->st == ES_STUN && e->pre != ES_CLIMB && !sup(e->x, e->y)) {
    s32 y0 = e->y; s16 r;
    e->vy = MIN(1024, e->vy + 77); e->y += e->vy;
    for (r = floor8(y0) + 1; FX(r * 8) <= e->y; r++) if (sup(e->x, FX(r * 8))) { e->y = FX(r * 8); e->vy = 0; break; }
    if (e->y > FX(230)) { e->y = FX(216); e->vy = 0; }
  }
  if (e->st == ES_STUN) {
    if (e->stunT) e->stunT--;
    if (!e->stunT) {
      e->st = e->pre == ES_CLIMB ? ES_CLIMB : ES_WALK; e->pre = 0; e->tgtT = 0;
      if (e->type == EN_KASA && !sup(e->x, e->y)) { e->st = ES_FALL; e->vy = 0; e->vx = 0; }
    }
    return;
  }
  if (e->type == EN_CROW) {
    if (e->st != ES_FLY) { e->st = ES_WAIT; e->wait = 200; return; }
    e->x += e->dir < 0 ? -sp0 : sp0; e->y += (s32)ISIN((u8)(e->t * 474 >> 8)) * 179 >> 14;
    if (e->t > 60 && ABS(e->x - P->x) < FX(50) && P->y - FX(10) > e->y && !e->swoop) e->swoop = 1;
    if (e->swoop) { e->y += 154; if (e->y > P->y + FX(30)) e->swoop = 0; }
    if (e->x < FX(-20) || e->x > FX(340)) { e->st = ES_WAIT; e->wait = 200 + (rnd16() * 160 >> 16); e->swoop = 0; }
    return;
  }
  sp = muls16(e->type == EN_ONI ? 102 : e->type == EN_WISP ? 184 : 218, (s16)sp0) >> 8; if (S.hurry) sp = (s32)(s16)sp * 307 >> 8;   /* muls.w */
  if (e->st == ES_CLIMB) {
    s32 top, bot; ladder_span(&L, e->lad_c, e->y + (e->cdir > 0 ? 256 : 0), &top, &bot);
    { s32 cs = muls16((s16)sp, e->type == EN_ONI ? 230 : 205) >> 8; e->y += e->cdir < 0 ? -cs : cs; }
    if (e->cdir < 0 && e->y <= top) { e->y = top; e->st = ES_WALK; e->cool = 24; e->tgtT = 0; }
    else if (e->cdir > 0 && e->y >= bot) { e->y = bot; e->st = ES_WALK; e->cool = 24; e->tgtT = 0; }
    return;
  }
  if ((e->st == ES_WALK || e->st == ES_CROUCH) && !sup(e->x, e->y)) { e->st = ES_FALL; e->vy = 0; e->vx = 0; }
  if (e->st == ES_FALL) {
    s32 ny; s16 r;
    e->vy = MIN(1024, e->vy + 77); ny = e->y + e->vy; r = floor8(ny);
    if (ny >= FX(r * 8) && floor8(e->y) < r && sup(e->x, FX(r * 8))) { e->y = FX(r * 8); e->st = e->roll > 0 ? ES_ROLL : ES_WALK; e->vy = 0; }
    else e->y = ny;
    if (e->y > FX(230)) { e->y = FX(216); e->st = ES_WALK; }
    e->x = wrapX(e->x + e->vx); return;
  }
  if (e->type == EN_KASA) {
    if (e->st == ES_HOP) {
      s32 y0 = e->y; s16 r;
      e->vy = MIN(1024, e->vy + 77); e->y += e->vy; e->x = wrapX(e->x + e->vx);
      if (solid_px(e->x + SGN(e->vx) * FX(5), e->y - FX(4))) e->vx = -e->vx;
      if (e->vy > 0) for (r = floor8(y0) + 1; FX(r * 8) <= e->y; r++) if (sup(e->x, FX(r * 8))) { e->y = FX(r * 8); e->st = ES_WALK; e->vy = 0; e->t = 0; break; }
      if (e->y > FX(230)) { e->y = FX(216); e->st = ES_WALK; e->t = 0; }
      return;
    }
    if (e->t >= udiv16((u32)(KASA_REST * 256 + MIN(410, sp0) / 2), (u16)MIN(410, sp0))) {
      u8 big; s32 dx = wdx(P->x, e->x);
      e->hops++; big = e->hops % 3 == 0;
      if (rnd16() < 49152) e->dir = dx < 0 ? -1 : 1;
      e->st = ES_HOP; e->t = 0; e->vx = e->dir * ((big ? 256 : 333) * MIN(358, sp0) >> 8);
      e->vy = big && P->y < e->y - FX(8) ? -1638 : big ? -973 : -614;
    }
    return;
  }
  if (e->type == EN_TANUKI) {
    if (e->st == ES_CROUCH) { if (e->t > 22) { e->st = ES_ROLL; e->t = 0; e->roll = 80; snd_sfx(SFX_THROW); } return; }
    if (e->st == ES_ROLL) {
      e->roll--; e->x = wrapX(e->x + (e->dir < 0 ? -(sp0 * 2) : sp0 * 2));   /* 512 * sp0 >> 8 */
      if (solid_px(e->x + e->dir * FX(5), e->y - FX(4))) e->dir = -e->dir;
      if (!sup(e->x, e->y)) { e->st = ES_FALL; e->vy = 0; e->vx = e->dir * 307; return; }
      if (e->roll <= 0) { e->st = ES_WALK; e->t = 0; }
      return;
    }
    if (e->t > 50 && ABS(P->y - e->y) < FX(2) && ABS(wdx(P->x, e->x)) < FX(80) && SGN(wdx(P->x, e->x)) == e->dir && P->st == ST_GROUND) { e->st = ES_CROUCH; e->t = 0; return; }
  }
  if (e->cool) e->cool--;
  if (e->type == EN_WISP || e->type == EN_ONI) {
    if (e->tgtT <= 0) {
      e->tgtT = e->type == EN_ONI ? 40 : 60;
      if ((S.mode == M_PLAY && S.t < 360) || (e->type == EN_WISP && rnd16() < 36045)) e->has_tgt = 0; else route(e);
      if (e->has_tgt) e->dir = e->tgt_dir ? e->tgt_dir : (wdx(FX(e->tgt_x), e->x) < 0 ? -1 : 1);
    } else e->tgtT--;
    if (e->has_tgt && e->tgt_lad >= 0 && !e->cool && ABS(wdx(FX(e->tgt_x), e->x)) <= sp + 128) {
      const Ladder *l = &L.ladder[e->tgt_lad];
      e->st = ES_CLIMB; e->lad_c = l->c; e->lad_cx = l->cx; e->x = FX(l->cx); e->cdir = FX(l->bot) == e->y ? -1 : 1; if (e->cdir > 0) e->y += 256;
      e->has_tgt = 0; e->tgtT = 0; return;
    }
    if (e->has_tgt && e->tgt_lad < 0 && ABS(wdx(FX(e->tgt_x), e->x)) < FX(2)) e->tgtT = 0;
  }
  {
    s32 nx = wrapX(e->x + (e->dir < 0 ? -sp : sp));
    u8 ahead = sup(wrapX(nx + e->dir * FX(4)), e->y);
    if (!ahead || solid_px(nx + e->dir * FX(5), e->y - FX(4))) { e->dir = -e->dir; e->tgtT = MIN(e->tgtT > 0 ? e->tgtT : 0, 20); }
    else e->x = nx;
  }
}
static void step_daruma(Actor *d) {
  d->t++;
  if (d->st == ES_KICKED) { d->vy += 46; d->x += d->vx; d->y += d->vy; if (d->y > FX(270)) d->dead = 1; return; }
  if (d->st == ES_STUN) { if (d->stunT) d->stunT--; if (!d->stunT) d->st = ES_ROLL; return; }
  if (d->st == ES_LAD) {
    s32 top, bot; ladder_span(&L, d->lad_c, d->y + 256, &top, &bot); d->y += 410;
    if (d->y >= bot) { d->y = bot; d->st = ES_ROLL; d->vx = CH(rnd16()) ? -256 : 256; }
    return;
  }
  if (d->st == ES_AIR) {
    s32 y0 = d->y; s16 r;
    d->vy = MIN(1024, d->vy + 64); d->x = wrapX(d->x + ((s32)(s16)(muls16((s16)d->vx, (s16)d->spd) >> 8) * 179 / 256)); d->y += d->vy;
    if (d->vy > 0) for (r = floor8(y0) + 1; FX(r * 8) <= d->y; r++) if (sup(d->x, FX(r * 8))) { d->y = FX(r * 8); if (d->vy > 563) { d->vy = -358; snd_sfx(SFX_BONK); } else { d->vy = 0; d->st = ES_ROLL; } break; }
    if (d->y > FX(236)) d->dead = 1;
    d->rot += d->vx * 51 >> 8; return;
  }
  if (d->st == ES_WOB && !sup(d->x, d->y)) { d->st = ES_AIR; d->vy = 0; if (!d->vx) d->vx = 256; }
  if (d->st == ES_WOB) {
    if (++d->wt >= WOB_T) { d->st = ES_ROLL; d->run = 0; if (rnd16() < 39322) d->vx = wdx(S.P.x, d->x) < 0 ? -256 : 256; }
    return;
  }
  d->run++;
  if (!d->runFor) d->runFor = 70 + (rnd16() * 50 >> 16);
  if (!d->hot && d->run > d->runFor && sup(d->x, d->y) && ladder_below(&L, d->x, (d->y + 128) & ~255) < 0) { d->st = ES_WOB; d->wt = 0; d->runFor = 70 + (rnd16() * 50 >> 16); d->rot = 0; snd_sfx(SFX_LAND); return; }
  { s32 m = muls16((s16)d->vx, (s16)d->spd) >> 8; d->x += m; d->rot += (s32)(s16)m * 46 >> 8; }   /* |vx|, spd < 32768: muls.w */
  if (d->x < FX(6) || d->x > FX(314)) { if (d->y >= FX(216)) { d->dead = 1; puff(MAX(FX(6), MIN(FX(314), d->x)), d->y - FX(8)); return; } }
  d->x = wrapX(d->x);
  if (solid_px(d->x + SGN(d->vx) * FX(6), d->y - FX(4))) d->vx = -d->vx;
  {
    s32 ry = (d->y + 128) & ~255; s8 la = ladder_below(&L, d->x, ry);
    if (la >= 0) {
      s32 cx = FX(la * 8 + 4); s16 key = la * 100 + PX(d->y);
      if (ABS(d->x - cx) < d->spd && d->lastLad != key && !d->back) { d->lastLad = key; if (rnd16() < 14418) { d->st = ES_LAD; d->lad_c = la; d->lad_cx = la * 8 + 4; d->x = cx; d->y += 256; return; } }
    }
  }
  if (!sup(d->x, d->y)) { d->st = ES_AIR; d->vy = 0; d->back = 0; }
}
static void step_enemies(s32 ox) {
  /* the passes walk the actors with a pointer (an index into the 70-byte actors cost a multiply each time), and the
     ones after the step are one pass: the jump-over check, rel and the contact all want the same wdx(P->x, e->x) */
  Player *P = &S.P; s32 sp = spd(); u8 j, n, died; Actor *e, *end;
  /* gust */
  if (S.gust_on && S.gust_t >= 2 && S.gust_t <= 12) {
    s32 gc = FX(S.gust_x), gx0 = S.gust_dir > 0 ? FX(S.gust_x + 2) : FX(S.gust_x - 46), gx1 = gx0 + FX(44), gy0 = FX(S.gust_y - 18), gy1 = FX(S.gust_y + 2);
    for (j = 0, e = S.en, end = S.en + S.nen; j < 2; j++, e = S.dar, end = S.dar + MAX_DAR) for (; e < end; e++) {
      s32 ex, top; u8 st = e->st;
      if (!e->used || (j && e->dead)) continue;
      if (st == ES_KICKED || st == ES_STUN || st == ES_WAIT || st == ES_SPAWN) continue;
      if (e->y <= gy0) continue;
      ex = gc + wdx(e->x, gc); if (ex + FX(6) <= gx0 || ex - FX(6) >= gx1) continue;
      top = e->type == EN_ONI ? FX(30) : FX(12); if (e->y - top >= gy1) continue;
      if (e->type == EN_CROW) { kick_off(e); continue; }
      if (st == ES_FALL) continue;
      if (e->type == EN_ONI) { stun(e, 170); sparkle(e->x, e->y - FX(28), 4); continue; }
      if (j) { if (st == ES_WOB) e->st = ES_ROLL; e->vx = -e->vx; e->spd = e->spd * 410 >> 8; e->back = 1; e->hot = 1; sparkle(e->x, e->y - FX(8), 3); continue; }
      stun(e, 200); sparkle(e->x, e->y - FX(12), 4);
    }
  }
  for (e = S.en, end = S.en + S.nen; e < end; e++) {
    if (e->st == ES_WAIT && e->wait > 1) { e->t++; if (S.kickT > 0) S.kickT--; e->wait--; continue; }   /* step_enemy's waiting branch, without its call */
    step_enemy(e, sp); }
  for (e = S.dar, end = S.dar + MAX_DAR; e < end; e++) if (e->used) { step_daruma(e); if (e->dead) e->used = 0; }
  if (S.onibi_on) {
    s32 dx = (P->x - S.ob_x) >> 4, dy = (P->y - FX(8) - S.ob_y) >> 4, len = 0, v = (s32)(s16)sp * 107 >> 8, q;
    { u32 sq = (u32)(muls16((s16)dx, (s16)dx) + muls16((s16)dy, (s16)dy)), r = 0, b = 1UL << 30; while (b > sq) b >>= 2; while (b) { if (sq >= r + b) { sq -= r + b; r = (r >> 1) + b; } else r >>= 1; b >>= 2; } len = (s32)r; }
    S.ob_t++;
    if (len) {   /* |v|, |dx|, |dy| and len fit 16 bits: muls.w and divs.w (gcc's 32-bit ones are library calls) */
      q = sdiv16(muls16((s16)v, (s16)dx), (s16)len); S.ob_x += q; if (S.ob_stun > 0) S.ob_x -= q;
      q = sdiv16(muls16((s16)v, (s16)dy), (s16)len); S.ob_y += q; if (S.ob_stun > 0) S.ob_y -= q; }
    if (S.ob_stun > 0) S.ob_stun--;
  }
  /* a hot daruma knocks out what it hits */
  for (e = S.dar, end = S.dar + MAX_DAR; e < end; e++) { Actor *d = e, *f, *fe; if (!d->used || !d->hot) continue;
    for (f = S.en, fe = S.en + S.nen; f < fe; f++) {
      if (f->st == ES_KICKED || f->st == ES_WAIT || f->st == ES_SPAWN) continue;
      if (ABS(wdx(f->x, d->x)) < FX(12) && ABS(f->y - d->y) < FX(12)) { if (f->type == EN_ONI || f->type == EN_KASA) { if (f->st != ES_STUN && f->st != ES_FALL) stun(f, f->type == EN_ONI ? 170 : 200); d->vx = -d->vx; } else kick_off(f); }   /* neither can be beaten */
    } }
  /* jump-over scoring, rel (where each was from her, for the next frame's jump-over) and the contact, in one pass */
  { u8 air = P->st == ST_AIR, hit = !S.inv; s32 px = P->x, py = P->y;
    n = 0; died = 0;
    for (j = 0, e = S.en, end = S.en + S.nen; j < 2; j++, e = S.dar, end = S.dar + MAX_DAR) for (; e < end; e++) {
      s32 b, ab; u8 st;
      if (!e->used) continue;
      st = e->st; b = wdx(px, e->x);
      if (air && st != ES_KICKED && st != ES_WAIT && e->type != EN_ONI) {
        s32 a = e->relset ? e->rel : wdx(ox, e->x); u8 crossed;
        crossed = ((a <= 0 && b >= 0) || (a >= 0 && b <= 0)) && a != b && ABS(a) < FX(40);
        if (crossed && py < e->y - FX(12) && py > e->y - FX(48) && !e->over) { e->over = 30; n++; }
        if (S.tut && crossed && py < e->y - FX(6) && py > e->y - FX(64)) S.tut_hop = 1;
      }
      if (e->over) e->over--;
      e->rel = b; e->relset = 1;
      if (!hit || st == ES_KICKED || st == ES_WAIT || st == ES_SPAWN) continue;
      ab = ABS(b);
      if (e->type == EN_ONI) {
        if (ab < 2176 && py > e->y - FX(33) && py - FX(12) < e->y && st != ES_STUN) { die(); died = 1; hit = 0; }
        continue;
      }
      if (!(ab < 1664 && ABS(e->y - py) < 1920)) continue;
      if (st == ES_STUN || e->hot) { if (e->type != EN_KASA) kick_off(e); continue; }   /* a stunned kasa-obake is harmless but can't be kicked, like the oni */
      die(); died = 1; hit = 0;
    }
    if (n) { add_score(n == 1 ? 100 : n == 2 ? 300 : 600, P->x, P->y - FX(24), 3); snd_sfx(SFX_ITEM); }
  }
  if (S.inv || died) return;
  if (S.onibi_on && ABS(wdx(S.ob_x, P->x)) < FX(7) && ABS(S.ob_y - (P->y - FX(7))) < FX(8) && !(S.ob_stun > 0)) { die(); return; }
  if (S.onibi_on && S.gust_on && S.gust_t > 2 && S.gust_t < 12 && ABS(S.ob_x - FX(S.gust_x + S.gust_dir * 22)) < FX(24) && ABS(S.ob_y - FX(S.gust_y - 8)) < FX(14)) S.ob_stun = 120;
}

u8 mallet_cycle(const Mallet *m);
u8 mallet_cycle(const Mallet *m) {   /* (frame + phase * 4) % 96: frame % 96 once a frame (each umod32_16 is two divu; it is asked ~3 times a mallet) */
  static u32 mf = 0xFFFFFFFFUL; static u8 m96; u16 c;
  if (S.frame != mf) { mf = S.frame; m96 = (u8)umod32_16(S.frame, 96); }
  c = m96 + m->phase * 4; while (c >= 96) c -= 96;
  return (u8)c;
}
static u8 mallet_down(const Mallet *m) { u8 c = mallet_cycle(m); return c >= 70 && c < 84; }

/* ---- the tutorial ---- */
static void step_tut(u8 left) {
  u8 g = DEF->goal;
  if (!S.tut_ok && S.mode == M_PLAY && ((g == GOAL_DANGO && left == 0) || (g == GOAL_HOP && S.tut_hop) || (g == GOAL_KICK && S.tut_kick))) {
    S.tut_ok = 1; S.tut_okT = 0; snd_sfx(SFX_ONEUP); pop(S.P.x, S.P.y - FX(26), "OK!", 1, 70); sparkle(S.P.x, S.P.y - FX(8), 10);
  }
  if (S.tut_ok) S.inv = MAX(S.inv, 2);
  if (S.tut_ok && ++S.tut_okT > 75) { S.tut_i++; load_stage(1); }
}
static void end_tutorial(u8 done) {
#ifdef NG_DIP
  if (ht_tut_end()) return;   /* HOW TO PLAY: the cast next, nothing saved */
#endif
  if (done) sav_set_tut();
#ifdef NG_DIP
  if (svc_coinop()) { scr_title_enter(); return; }   /* coin-op: the tutorial is one credit's play, seen once (こあ2 2026-12-15) */
#endif
  scr_select_enter(); if (done) S.sel = 1; snd_stop(); snd_play(MU_TITLE); }

/* ---- step ---- */
static void step_dying(void) {
  Player *P = &S.P;
  if (S.t > 40) { P->vy = MIN(1024, P->vy + 51); P->y += P->vy; }
  if (S.t == 50 && !S.tut) snd_play(MU_MISS);
  if (S.tut && S.t > 130) { load_stage(1); return; }
  if (S.t > 200) {
    if (S.bonus <= 0) { S.tmode = 1; S.bonus = TIME_REFILL; S.hurry = 0; }   /* a TIME OVER (only the timer leaves it at 0): a little TIME for the next life */
    S.lives--;
    if (S.lives == 0) {
      S.cyes = S.crush = 0xFF; S.cend = 0xFFFF; S.crushed = 0; S.thrown = 0;
      if (S.cont > 0) { S.mode = M_CONTINUE; S.t = 0; S.cs = 0; snd_stop(); } else { S.mode = M_GAMEOVER; S.t = 0; snd_play(MU_OVER); } return; }
    reset_actors(); S.mode = M_READY; S.t = 0;
  }
  step_fx();
}
static void step_clear(void) {
  if (S.tut) { if (S.t == 30) snd_play(MU_CLEAR); if (S.t > 260) { end_tutorial(1); return; } step_fx(); return; }
  if (S.t == 30) snd_play(MU_CLEAR);
  if (S.t == 26) snd_sfx(SFX_SCROLL);   /* the IOU unrolling (from 24; at 24 itself the sound's start tipped the busy first frame over) */
  if (S.t > 230 && S.bonus > 0) { s16 k = MIN(S.bonus, 100); S.bonus -= k; add_score(k, -1, 0, 0); if (S.t % 3 == 0) snd_sfx(SFX_BEAD); }
  if (S.t > 230 && S.bonus <= 0 && !S.clearT) S.clearT = S.t;
  if (S.clearT && S.t == S.clearT + 6) snd_sfx(SFX_STAMP);    /* the PAID seal comes down on this stage's debt */
  if (S.clearT && S.t == S.clearT + 10) snd_sfx(SFX_BRUSH);   /* the stroke through the stage's name */
  if (S.clearT && S.t > S.clearT + 90) {
    if (S.stage == N_STAGES - 1) { S.mode = M_ENDING; S.t = 0; S.ec = 1; scr_story_enter(); snd_play(MU_PALACE); return; }
    S.stage++; load_stage(1);
  }
  step_fx();
}
/* the sounds of the scenes between stages (こあ2 2026-12-13「PAIDのスタンプを押すときなどに効果音が欲しい」): on the frames the
   arcade's screens.js animates them (its game.js introSfx / crushSfx / overSfx), the same on the Mega Drive and the NEOGEO */
static void intro_sfx(u16 t) {   /* the stage card: Kurobane swoops in and pulls the notice open, it rolls up, he flies off
                                    (the King's seal lands silently: the stamp sound is the PAID seal's alone, こあ2 2026-12-15) */
  if (S.tut) return;
  if (t == 2 || t == 140) snd_sfx(SFX_WHOOSH);
  else if (t == 20 || t == 132) snd_sfx(SFX_SCROLL);
}
static void crush_sfx(u16 u) {   /* the avalanche: the alarm, the bills pouring down, the PAST DUE notice landing on top */
  if (u == 24) snd_sfx(SFX_WARN);
  else if (u > 30 && u < 100 && umod32_16(u, 7) == 0) snd_sfx(SFX_FLUTTER);
  else if (u == 110) snd_sfx(SFX_BONK);
}
static void over_sfx(void) {   /* GAME OVER: the King's HA HA HA and his seal (v 40..46); THE END: the fireworks (every 22 frames from 24, bursting 16 later), the END seal */
  u16 t = S.t; s16 v;
  if (S.fin) {
    if (t >= 24 && umod32_16(t - 24, 22) == 0) snd_sfx(SFX_LAUNCH);
    else if (t >= 40 && umod32_16(t - 40, 22) == 0) snd_sfx(SFX_BOOM);
    if (t == 86) snd_sfx(SFX_STAMP);
    return;
  }
  v = S.crushed ? (s16)t : (s16)t - 170;
  if (!S.crushed) crush_sfx(t);
  if (v == 30 || v == 52 || v == 74 || v == 96 || v == 118 || v == 140) snd_sfx(SFX_LAUGH);   /* (compares: a divide here every frame tipped a busy GAME OVER frame over) */
  if (v == 46) snd_sfx(SFX_SLAM);
}
static void step_continue(void) {
  s16 n = 9 - S.t / 60;
  /* YES: Tsukimi pays a coin into the censer, the bills burn, then play goes on (the arcade's stepContinue) */
  if (S.cyes != 0xFF) {
    S.cyes++;
    if (S.cyes == 12) snd_sfx(SFX_PAID);   /* PAID! lands, the coin rings in the censer */
    if (S.cyes == 22) snd_sfx(SFX_BURN);   /* the bills catch fire */
    if (S.cyes > 56) { S.cyes = 0xFF; S.cend = 0xFFFF; reset_actors(); S.mode = M_READY; S.t = 0; snd_play(STAGE_DEFS[S.stage].music); }
    return;
  }
  /* the count ran out or NO: Kurobane cries PAY UP! and the bills come down on her, then GAME OVER */
  if (S.crush != 0xFF) {
    S.crush++;
    crush_sfx(S.crush);
    if (S.crush == 110) snd_play(MU_OVER);
    if (S.crush >= 170) { S.thrown = (u8)MIN(9, S.cend / 60); S.crush = 0xFF; S.cend = 0xFFFF; S.crushed = 1; S.mode = M_GAMEOVER; S.t = 0; }
    return;
  }
  if (S.t > 20 && (pad_p & (B_LF | B_RT | B_UP | B_DN))) { S.cs ^= 1; snd_sfx(SFX_MOVE); }
  if (S.t > 30 && (pad_p & (B_B | B_C | B_ST))) {
    if (S.cs == 0) { if (!DIP_PAY()) return; DIP_CONT_USE(); S.conts++; S.lives = DIP_LIVES; S.score = 0; S.nextLife = 20000; S.cyes = 0; S.cend = S.t; snd_sfx(SFX_COIN); return; }
    snd_sfx(SFX_SELECT); S.cont = 0; S.crush = 0; S.cend = S.t; snd_stop(); snd_sfx(SFX_THROW); return;
  }
  /* countdown over: the incense is out (こあ2 2026-12-13「線香が落ち切ったら上から大量の請求書が降ってきて潰される」) */
  if (n < 0) { S.cont = 0; S.crush = 0; S.cend = S.t; snd_stop(); snd_sfx(SFX_THROW); return; }
  if (S.t % 60 == 0 && S.t > 0) snd_sfx(SFX_FLICK);   /* Kurobane flicks a bill at her */
}
/* The site's touch lever (arcade/retro/app.js, the left half of a phone's screen) reads this from work RAM: 'T' 'N', then
   1 where up or down does something (a ladder to climb or step down, a pole, or already on one), then a count of play
   frames (a stale mark is not taken once the count stops). It turns up / down more readily there, as BITBOX ARCADE's
   touchNear (こあ2 2026-12-15「スマホコンソール…ぺったんのハシゴに上りづらい」) */
volatile u8 touch_near[4];
static void mark_near(const Player *P) {
  u8 v = 0;
  if (P->st == ST_LAD || P->st == ST_POLE) v = 1;
  else if (P->st != ST_GROUND) v = pole_at(&L, P->x, P->y) >= 0;
  else {
    s8 la = ladder_at(&L, P->x, P->y);
    if (la >= 0) { s32 t, b; ladder_span(&L, la, P->y, &t, &b); v = t < P->y; }
    if (!v) v = ladder_below(&L, P->x, P->y) >= 0 || pole_at(&L, P->x, P->y) >= 0;
  }
  touch_near[0] = 'T'; touch_near[1] = 'N'; touch_near[2] = v; touch_near[3]++;
}
static void step_play(void) {
  Player *P = &S.P; Input in; u8 ev, i, left, total, taken; s32 ox;
  in.l = !!(pad_h & B_LF); in.r = !!(pad_h & B_RT); in.u = !!(pad_h & B_UP); in.d = !!(pad_h & B_DN);
  in.jp = !!(pad_p & (B_B | B_C)); in.jh = !!(pad_h & (B_B | B_C));
  ox = P->x;
  TM(6, ev = player_step(P, &in, &L));
  mark_near(P);
  if (ev & EV_JUMP) { snd_sfx(SFX_JUMP); dust(P->x, P->y, 3); }
  if (ev & EV_LAND) { snd_sfx(SFX_LAND); dust(P->x, P->y, 4); }
  if (ev & EV_SPRING) snd_sfx(SFX_SPRING);
  if ((ev & EV_CLIMB) && umod32_16(S.frame, 10) == 0) snd_sfx(SFX_CLIMB);
  if (S.inv) S.inv--;
  if (P->skid == 5 && P->st == ST_GROUND) dust(P->x - P->face * FX(4), P->y, 3);
  for (i = 0; i < L.nfan; i++) {
    if (S.fanGot[i]) continue;
    if (can_take(&L, P, FX(L.fan[i].x), FX(L.fan[i].y), 9, 18)) { S.fanGot[i] = 1; S.pow = powT(); S.gcd = 0; snd_sfx(SFX_ONEUP); sparkle(FX(L.fan[i].x), FX(L.fan[i].y - 8), 10); pop(FX(L.fan[i].x), FX(L.fan[i].y - 20), "FAN!", 3, 60); }
  }
#ifdef FANTEST
  if (S.pow < 200) S.pow = powT();   /* test builds: the fan never runs out */
#endif
  if (S.pow > 0) { S.pow--; if (S.pow < 120 && S.pow % 30 == 0) snd_sfx(SFX_TICK); if (S.pow == 0) snd_sfx(SFX_BONK); }
  if (S.gcd) S.gcd--;
  if ((pad_p & B_A) && S.pow > 0 && !S.gust_on && !S.gcd && P->st != ST_LAD && P->st != ST_POLE) {
    S.gust_on = 1; S.gust_x = PX(P->x); S.gust_y = PX(P->y); S.gust_dir = P->face; S.gust_t = 0; S.gcd = 22; snd_sfx(SFX_FAN); S.fanT = 16; blow();
  }
  if (S.fanT) S.fanT--;
  if (S.gust_on) { S.gust_t++; if (S.gust_t > 16) S.gust_on = 0; }
  /* dango */
  /* the level's dango come in runs of one row: only the runs near the player's height are tried (a loop over all
     48 cost ~8 lines of the 68000 every frame); left counts the got[] bytes four at a time (each is 0 or 1) */
  { static u8 rser = 0xFF, nrun, rs[MAX_DANGO + 1]; static s16 ry[MAX_DANGO]; extern u8 lv_serial;
    s16 ppy = PX(P->y), ppx = PX(P->x); u8 r;
    if (rser != lv_serial) { rser = lv_serial; nrun = 0; for (i = 0; i < L.ndango; i++) if (!i || L.dango[i].y != L.dango[i - 1].y) { ry[nrun] = L.dango[i].y; rs[nrun++] = i; } rs[nrun] = L.ndango; }
    { const u32 *g = (const u32 *)S.got; u32 sum = 0; u8 k; for (k = 0; k < MAX_DANGO / 4; k++) sum += g[k];
      sum += sum >> 16; sum += sum >> 8; left = L.ndango - (u8)sum; }
  for (r = 0; r < nrun; r++) { s16 dy = ry[r] - ppy; if (dy > 32 || dy < -32) continue;   /* far outside can_take's reach */
  for (i = rs[r]; i < rs[r + 1]; i++) {
    if (S.got[i]) continue;
    { s16 dx = ppx - L.dango[i].x; if (dx > 160) dx -= 320; else if (dx < -160) dx += 320; if (dx > 8 || dx < -8) continue; }   /* can_take wants |dx| < 7 */
    if (can_take(&L, P, FX(L.dango[i].x), FX(L.dango[i].y), 7, 14)) {
      S.got[i] = 1; left--; { extern void dango_hide(u8 i); dango_hide(i); }
      S.chain = S.chainT > 0 ? MIN(99, S.chain + 1) : 1; S.chainT = 70;   /* no cap in play (a stage has at most 34) */
      snd_sfx(SFX_DANGO0 + MIN(11, S.chain - 1));
      add_score(S.chain <= 10 ? 50 * S.chain : 500 + 10 * (S.chain - 10),   /* 50 a step to x10, then 10 a step (こあ 2026-12-16) */
         FX(L.dango[i].x), FX(L.dango[i].y - 16), S.chain >= 5 ? 1 : 0);
      sparkle(FX(L.dango[i].x), FX(L.dango[i].y - 7), 6);
    }
  } } }
  if (S.chainT) S.chainT--;
  total = L.ndango; taken = total - left;
  if (S.itemsShown < 2 && L.nitem && taken >= udiv16(mulu16(total, S.itemsShown + 1), 3)) { S.itemsShown++; S.item_on = 1; S.item_x = L.item.x; S.item_y = L.item.y; S.item_t = 600; S.item_kind = MIN(4, S.stage); snd_sfx(SFX_DOOR); }
  if (S.item_on) {
    if (--S.item_t <= 0) S.item_on = 0;
    else if (can_take(&L, P, FX(S.item_x), FX(S.item_y), 12, 16)) { add_score(ITEM_PTS[S.item_kind], FX(S.item_x), FX(S.item_y - 20), 1); snd_sfx(SFX_ITEM); sparkle(FX(S.item_x), FX(S.item_y - 8), 10); S.item_on = 0; }
  }
  if (!S.tut || DEF->goal == GOAL_MOON) step_tengu(left);
  if (S.moon_on) {
    S.moon_t++;
    if (S.moon_t > 30 && P->x + FX(4) > FX(S.moon_x) && P->x - FX(4) < FX(S.moon_x + 16) && P->y - FX(13) < FX(S.moon_y + 16) && P->y > FX(S.moon_y)) {
      S.mode = M_CLEAR; S.t = 0; if (S.tmode) S.bonus = 0; snd_stop(); snd_sfx(SFX_MOON); add_score(1000, FX(S.moon_x + 8), FX(S.moon_y - 8), 1); return;
    }
  }
  if (umod32_16(S.frame, 100) == 0 && S.bonus > 0 && !S.tut) {
    S.bonus -= 100;
    /* (こあ2 2026-12-13「タイムオーバーで一機失う」): HURRY! comes as the warning at HURRY_AT left; at 0 it is TIME OVER, a
       miss (draw: the TIME OVER banner while dying with no time), and the next life gets TIME_REFILL of TIME (step_dying) */
    if (S.bonus <= HURRY_AT && !S.hurry) { S.hurry = 1; snd_tempo(294); snd_sfx(SFX_WARN); pop(FX(160), FX(100), "HURRY!", 2, 120); S.onibi_on = 1; S.ob_x = FX(160); S.ob_y = FX(-10); S.ob_stun = 0; S.ob_t = 0; }
    if (S.bonus <= 0) { S.bonus = 0; die(); return; }
  }
  TM(7, step_enemies(ox));
  if (S.mode != M_PLAY) return;
  TM(8, step_fx());
  if (!S.inv) {
    u8 dead = 0;
    if (tile_at(&L, (s16)(P->x >> 11), (s16)((P->y - 256) >> 11)) == T_SPIKE) dead = 1;
    for (i = 0; i < L.nmallet; i++) { const Mallet *m = &L.mallet[i]; s16 px = PX(P->x), py = PX(P->y);
      if (mallet_down(m) && px + 3 > m->x + 2 && px - 3 < m->x + 22 && py - 1 > m->y - 22 && py - 11 < m->y) dead = 1; }
    if (P->y > FX(236)) dead = 1;
    if (dead) { die(); return; }
  }
  if (S.tut) step_tut(left);
}

/* ---- the bonus stage ---- */
static s8 pad_at(s32 x) { u8 i; for (i = 0; i < 3; i++) { s16 x0 = BONUS_PADS[i][0], x1 = BONUS_PADS[i][1]; if (x > FX(x0 <= 8 ? 0 : x0 + 2) && x < FX(x1 >= 312 ? 320 : x1 - 2)) return i; } return -1; }
void start_bonus(void) {
  u8 i;
  S.bon = 1; DEF = &STAGE_DEFS[STAGE_BONUS]; lv_make(&L, DEF->ops);
  S.b_t = S.gm == GM_EASY ? BONUS_TIME * 3 / 2 : BONUS_TIME; S.b_n = 0; S.b_res = 0; S.b_lv = 0; S.b_aT = -99; S.b_sink = 0; S.b_on = 0xFF;
  S.b_ph = 0; S.b_inc = BONUS_SWAY_INC[MIN(S.round, N_SWAY_INC - 1)]; memset(S.b_off, 0, sizeof S.b_off);
  memset(S.b_got, 0, sizeof S.b_got); for (i = 0; i < 3; i++) { S.pad_d[i] = 0; S.pad_v[i] = 0; }
  memset(&S.P, 0, sizeof S.P); S.P.x = FX(160); S.P.y = FX(BONUS_TOP); S.P.face = 1; S.P.st = 9; /* sink */ S.inv = 0; S.fanT = 0;
  memset(S.fx, 0, sizeof S.fx); fx_hi = 0; memset(S.pops, 0, sizeof S.pops); for (i = 0; i < MAX_WINDS; i++) S.winds[i].t = -1;
  S.chain = 0; S.chainT = 0; S.pow = 0; S.nen = 0; memset(S.dar, 0, sizeof S.dar); S.moon_on = 0; S.onibi_on = 0; S.item_on = 0;
  S.mode = M_BINTRO; S.t = 0;
  play_screen(STAGE_BONUS);
  snd_stop(); snd_play(MU_START);
}
static void end_bonus(u8 res) {
  S.b_res = res; S.mode = M_BEND; S.t = 0; snd_stop();
  if (res == 1) { snd_play(MU_CLEAR); add_score(BONUS_PERFECT, -1, 0, 0); }
  else if (res == 2) { snd_sfx(SFX_DIE); splash(S.P.x); }
  else snd_play(MU_MISS);
}
static void bonus_move(u8 live) {
  Player *P = &S.P;
  if (P->st == ST_SINK) {
    s32 depth;
    S.b_sink++;
    { u16 k = S.b_sink >= 9 ? 128 : (u16)(S.b_sink * 128 / 9); depth = (s32)ISIN((u8)k) * 8 * 256 >> 14; }
    if (S.b_on != 0xFF) { S.pad_d[S.b_on] = depth; S.pad_v[S.b_on] = 0; }
    P->y = FX(BONUS_TOP) + depth;
    if (live && (pad_p & (B_B | B_C))) S.b_aT = S.frame;
    if (S.b_sink >= 9) {
      u8 good = live && (s32)S.frame - S.b_aT <= (S.gm == GM_EASY ? 16 : 10);
      if (good) { S.b_lv = MIN(3, S.b_lv + 1); snd_sfx(SFX_SPRING); sparkle(P->x, P->y - FX(4), 8); pop(P->x, P->y - FX(18), S.b_lv == 3 ? "MAX!" : "NICE!", S.b_lv == 3 ? 1 : 3, 40); }
      else { S.b_lv = (live && (pad_h & B_DN)) ? 0 : (S.b_lv ? S.b_lv - 1 : 0); snd_sfx(SFX_JUMP); }
      S.b_aT = -99; P->st = ST_AIR; P->vy = -BONUS_BOUNCE[S.b_lv]; P->y = FX(BONUS_TOP);
      if (S.b_on != 0xFF) S.pad_v[S.b_on] = -640;
      dust(P->x, P->y, 4);
    }
    return;
  }
  {
    s8 dir = live ? ((pad_h & B_RT) ? 1 : 0) - ((pad_h & B_LF) ? 1 : 0) : 0; u8 wasAbove;
    if (dir) { P->vx = MAX(-384, MIN(384, P->vx + dir * 31)); P->face = dir; } else P->vx = P->vx * 246 >> 8;
    P->x += P->vx; if (P->x < FX(6)) { P->x = FX(6); P->vx = ABS(P->vx) >> 1; } if (P->x > FX(314)) { P->x = FX(314); P->vx = -(ABS(P->vx) >> 1); }
    wasAbove = P->y <= FX(BONUS_TOP); P->vy = MIN(1280, P->vy + 38); P->y += P->vy;
    if (P->vy > 0 && wasAbove && P->y >= FX(BONUS_TOP)) {
      s8 pd = pad_at(P->x);
      if (pd >= 0) { P->st = ST_SINK; S.b_on = pd; S.b_sink = 0; P->y = FX(BONUS_TOP); P->vx = P->vx * 154 >> 8; snd_sfx(SFX_LAND); return; }
    }
#ifdef NODIE
    if (live && P->y > FX(206)) { P->y = FX(BONUS_TOP - 40); P->vy = -1024; return; }   /* test builds: back up instead of the splash */
#endif
    if (live && P->y > FX(206)) end_bonus(2);
  }
}
/* where dango i is now: from round 2 each row sways (the browser's BONUS.sway; the same integer sums) */
s16 bonus_dx(u8 i) { return BONUS_DANGO[i][0] + S.b_off[BONUS_DANGO_ROW[i]]; }
static void step_bonus(void) {
  Player *P = &S.P; u8 i;
  S.frame++;
  if (S.b_inc) { s8 sn; S.b_ph += S.b_inc; sn = (s8)(((s32)SIN256[S.b_ph >> 8] * 127 + 8192) >> 14); for (i = 0; i < N_SWAY_ROWS; i++) S.b_off[i] = (s8)(((s16)BONUS_SWAY_AMP[i] * sn + 64) >> 7); }
  for (i = 0; i < 3; i++) if (!(P->st == ST_SINK && i == S.b_on)) { S.pad_v[i] += (-72 * S.pad_d[i] - 41 * S.pad_v[i]) >> 8; S.pad_d[i] += S.pad_v[i]; }
  if (S.mode == M_BINTRO) { if (S.t == 150) snd_play(MU_BONUS); if (S.t > 170) { S.mode = M_BPLAY; S.t = 0; S.b_on = pad_at(P->x); S.b_sink = 0; } step_fx(); return; }
  if (S.mode == M_BEND) {
    if (S.b_res == 2) P->y += 64;
    else if (P->st == ST_AIR) bonus_move(0);
    if (S.t > 260 || (S.t > 90 && (pad_p & (B_B | B_C | B_ST)))) {
      if (S.gm == GM_EASY) { S.bon = 0; S.fin = 1; S.mode = M_GAMEOVER; S.t = 0; full_screen(); snd_play(MU_ALLCLEAR); return; }
      S.bon = 0; S.round++; S.stage = 0; load_stage(1); return;
    }
    step_fx(); return;
  }
  if (pad_p & (B_B | B_C)) S.b_aT = S.frame;
  bonus_move(1);
  if (S.mode != M_BPLAY) return;
  for (i = 0; i < N_BONUS_DANGO; i++) {
    s32 dx = FX(bonus_dx(i)), dy = FX(BONUS_DANGO[i][1]);
    if (S.b_got[i] || ABS(P->x - dx) > FX(9) || P->y - FX(14) > dy || P->y < dy - FX(14)) continue;
    S.b_got[i] = 1; S.b_n++;
    snd_sfx(SFX_DANGO0 + (S.b_n - 1) % 12);
    add_score(BONUS_DANGO_PTS, dx, dy - FX(16), S.b_n % 10 == 0 ? 1 : 0); sparkle(dx, dy - FX(7), 6);
  }
  step_fx();
  if (S.b_n == N_BONUS_DANGO) { end_bonus(1); return; }
  if (--S.b_t <= 0) { end_bonus(3); return; }
  if (S.b_t <= 300 && S.b_t % 60 == 0) snd_sfx(SFX_TICK);
}

/* ---- the frame ---- */
extern void draw_play(void);
extern void scr_entry_draw(void);
extern void scr_select_draw(void);
extern void scr_gameover_draw(void);
static void step(void) {
  S.t++;
  switch (S.mode) {
    case M_TITLE: case M_CAST: case M_SCORES: scr_attract_step(); return;
    case M_ENTRY: scr_entry_step(); return;
    case M_SELECT: scr_select_step(); return;
    case M_CONTINUE: step_continue(); return;
    case M_GAMEOVER:
      over_sfx();   /* (without a continue the bills come down first: the arcade's screens.js) */
      if (S.t > (S.fin ? 900 : S.crushed ? 300 : 470) || (S.t > (S.fin ? 150 : 60) && (pad_p & (B_B | B_C | B_ST)))) after_game(); return;
    case M_OPENING: case M_ENDING: case M_ESERVE: case M_ETEAR: scr_story_step(); return;
  }
  if (S.bon) { step_bonus(); return; }
  S.frame++;
  TM(5, clouds_step(&L, S.frame));
  { u8 bp = umod32_16(S.frame, 240), i; L.blinkOn = bp < 190;
    for (i = 0; i < L.nmallet; i++) if (mallet_cycle(&L.mallet[i]) == 72) { S.shake = MAX(S.shake, 3); snd_sfx(SFX_BONK); } }
  if (S.mode == M_INTRO) { intro_sfx(S.t); if (S.t > 150) { S.mode = M_READY; S.t = 0; } return; }
  if (S.mode == M_READY) { if (S.t == 1) { snd_play(DEF->music); if (S.hurry) snd_tempo(294); } if (S.t > 70) { S.mode = M_PLAY; S.t = 0; } step_fx(); return; }
  if (S.mode == M_DYING) { step_dying(); return; }
  if (S.mode == M_CLEAR) { step_clear(); return; }
  step_play();
}
void game_frame(void) {
  u8 m;
  /* pause (START during play) */
  if ((S.mode == M_PLAY || S.mode == M_BPLAY) && (pad_p & B_ST) && DIP_START_PAUSE()) { S.paused ^= 1; snd_pause(S.paused); snd_sfx(SFX_PAUSE); }
  if (S.paused) { draw_play(); return; }
#ifdef BTPROF
  { extern void bp_mark(u8 k); bp_mark(0); }
#endif
  TM(0, step());
#ifdef BTPROF
  { extern void bp_mark(u8 k); bp_mark(1); }
#endif
  m = S.mode;
  if (m == M_TITLE || m == M_CAST || m == M_SCORES) scr_attract_draw();
  else if (m == M_SELECT) scr_select_draw();
  else if (m == M_ENTRY) scr_entry_draw();
  else if (m == M_OPENING || m == M_ENDING || m == M_ESERVE || m == M_ETEAR) scr_story_draw();
  else if (m == M_GAMEOVER && S.fin) scr_gameover_draw();
  else TM(1, draw_play());
#ifdef BTPROF
  { extern void bp_mark(u8 k); bp_mark(7); }
#endif
}
void game_init(void) {
  memset(&S, 0, sizeof S);
  S.seed = 0x12345678UL ^ vframe;
  sav_init();
  S.ja = sav_lang();
#ifdef JATEST
  S.ja = JATEST;
#endif
#ifdef BENCH
  { extern void bench(void); bench(); }
#endif
  scr_title_enter();
}
