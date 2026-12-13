/* PETTANTAN! (Mega Drive) — level grid and Tsukimi's movement: a fixed-point port of bitbox/games/mochi/physics.js.
   Comments name the browser constants; FX = 1/256 px. The playfield wraps left/right (320 px). */
#include "phys.h"

#define T8 2048   /* one 8 px row in FX */

static void set_g(Level *L, s16 c, s16 r, u8 v) { if (c >= 0 && c < LW && r >= 0 && r < LH) L->g[r * LW + c] = v; }

u8 lv_serial;   /* bumped per level built: caches over the level's lists rebuild on a change */
void lv_make(Level *L, const s16 *op) {
  u16 i; s16 c, r;
  lv_serial++;
  for (i = 0; i < LW * LH; i++) L->g[i] = T_E;
  L->nspring = L->ncloud = L->ndango = L->nladder = L->npole = L->nmallet = L->nspawn = L->nfan = L->nitem = 0;
  L->blinkOn = 1;
  L->start.x = op[0] * 8 + 4; L->start.y = op[1] * 8; L->perch.x = op[2] * 8; L->perch.y = op[3] * 8;
  op += 4;
  for (;;) {
    s16 k = *op++;
    if (k == OP_END) break;
    if (k == OP_FLOOR) { s16 rr = op[0], c0 = op[1], c1 = op[2], kind = op[3]; op += 4; for (c = c0; c <= c1; c++) set_g(L, c, rr, (u8)kind); }
    else if (k == OP_BLOCK) { s16 c0 = op[0], r0 = op[1], c1 = op[2], r1 = op[3]; op += 4; for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) set_g(L, c, r, T_SOLID); }
    else if (k == OP_LADDER) {
      s16 cc = op[0], rt = op[1], rb = op[2]; op += 3;
      set_g(L, cc, rt, T_LTOP); for (r = rt + 1; r < rb; r++) set_g(L, cc, r, T_LAD);
      if (L->nladder < MAX_LADDERS) { Ladder *d = &L->ladder[L->nladder++]; d->c = cc; d->cx = cc * 8 + 4; d->top = rt * 8; d->bot = rb * 8; }
    }
    else if (k == OP_POLE) {
      s16 cc = op[0], r0 = op[1], r1 = op[2]; op += 3;
      for (r = r0; r <= r1; r++) if (!L->g[r * LW + cc]) set_g(L, cc, r, T_POLE);
      if (L->npole < MAX_POLES) { Pole *p = &L->pole[L->npole++]; p->c = cc; p->r0 = r0; p->r1 = r1; }
    }
    else if (k == OP_SPIKE) { s16 rr = op[0], c0 = op[1], c1 = op[2]; op += 3; for (c = c0; c <= c1; c++) set_g(L, c, rr, T_SPIKE); }
    else if (k == OP_SPRING) { if (L->nspring < MAX_SPRINGS) { Spring *s = &L->spring[L->nspring++]; s->x = op[0] * 8; s->y = op[1] * 8; s->hit = 0; } op += 2; }
    else if (k == OP_CLOUD) {
      if (L->ncloud < MAX_CLOUDS) { Cloud *cl = &L->cloud[L->ncloud++]; cl->x0 = op[0]; cl->y0 = op[1]; cl->x1 = op[2]; cl->y1 = op[3]; cl->w = op[4]; cl->period = op[5]; cl->x = FX(cl->x0); cl->y = FX(cl->y0); cl->dx = cl->dy = 0; }
      op += 6;
    }
    else if (k == OP_DANGO) { s16 rr = op[0], n = op[1]; op += 2; while (n--) { if (L->ndango < MAX_DANGO) { L->dango[L->ndango].x = *op * 8 + 4; L->dango[L->ndango].y = rr * 8; L->ndango++; } op++; } }
    else if (k == OP_ITEM) { L->item.x = op[0] * 8 + 4; L->item.y = op[1] * 8; L->nitem = 1; op += 2; }
    else if (k == OP_FAN) { if (L->nfan < MAX_FANS) { L->fan[L->nfan].x = op[0] * 8 + 4; L->fan[L->nfan].y = op[1] * 8; L->nfan++; } op += 2; }
    else if (k == OP_ENEMY) { if (L->nspawn < MAX_SPAWNS) { Spawn *s = &L->spawn[L->nspawn++]; s->type = op[0]; s->x = op[1] * 8 + 4; s->y = op[2] * 8; s->dir = op[3] ? op[3] : 1; } op += 4; }
    else if (k == OP_MALLET) { if (L->nmallet < MAX_MALLETS) { Mallet *m = &L->mallet[L->nmallet++]; m->x = op[0] * 8; m->y = op[1] * 8; m->phase = op[2]; } op += 3; }
    else break;
  }
}

u8 tile_at_far(const Level *L, s16 c, s16 r) {
  if (r < 0) return T_E;
  if (r >= LH) return T_SOLID;
  if ((u16)c >= LW) { if (c >= LW && c < 2 * LW) c -= LW; else if (c < 0 && c >= -LW) c += LW; else { c %= LW; if (c < 0) c += LW; } }
  return L->g[r * LW + c];
}
s32 wrapX_far(s32 x) { if (x >= WRAPW && x < 2 * WRAPW) return x - WRAPW; if (x < 0 && x >= -WRAPW) return x + WRAPW; x %= WRAPW; if (x < 0) x += WRAPW; return x; }
static s16 col(s32 xfx) { return (s16)(xfx >> 11); }   /* floor(x / 8) for FX x */

/* a row's offset in the grid (r * 40 is a muls.w, ~70 cycles), and which tiles carry feet: 1 always, 2 while blinking on */
const u16 ROW40[LH] = { 0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400, 440, 480, 520, 560, 600, 640, 680, 720, 760, 800, 840, 880, 920, 960, 1000, 1040, 1080 };
const u8 TOPV[16] = { [T_SOLID] = 1, [T_PLAT] = 1, [T_LTOP] = 1, [T_CONVL] = 1, [T_CONVR] = 1, [T_STICKY] = 1, [T_BLINK] = 2 };
static u8 cloud_under(const Level *L, s32 x, s32 y, s8 *cl) {
  u8 i;
  for (i = 0; i < L->ncloud; i++) {
    const Cloud *c = &L->cloud[i];
    if (y == c->y && x + FX(K_FOOT) > c->x && x - FX(K_FOOT) < c->x + FX(c->w)) { if (cl) *cl = i; return T_PLAT; }
  }
  return 0;
}
/* the slow half of support_in (phys.h): a row outside the grid, feet across the wrap, or no tile under them */
u8 support_far(const Level *L, s32 x, s32 y, s8 *cl) {
  if (cl) *cl = -1;
  if ((y & (T8 - 1)) == 0) {
    s16 r = (s16)(y >> 11); u8 v;
    v = tile_at(L, col(x), r); if (is_top(v, L)) return v;
    v = tile_at(L, col(x - FX(K_FOOT)), r); if (is_top(v, L)) return v;
    v = tile_at(L, col(x + FX(K_FOOT)), r); if (is_top(v, L)) return v;
  }
  return cloud_under(L, x, y, cl);
}
u8 support(const Level *L, s32 x, s32 y, s8 *cl) { return support_in(L, x, y, cl); }
/* how far the floor under (x, y) goes toward dir: the first 4 px step k (FX, from 4 up to 300) with nothing underfoot
   at wrapX(x + dir * k), the same steps as support() one by one, with the row found once */
s32 floor_reach(const Level *L, s32 x, s32 y, s8 dir) {
  s32 k;
  if ((y & (T8 - 1)) == 0 && (u16)(y >> 11) < LH) {
    /* on a tile row: the columns under the feet at x+-k are those of its whole pixel px (floor((px-3)/8), px/8,
       floor((px+3)/8): the 1/256 part never moves a column), so the walk is px += 4 with the row's top tiles in a table.
       It walked up to 75 steps of 3 wrapped column lookups and 32-bit shifts each, twice per re-plan: chasers re-planning
       together made the busiest frames (こあ「NEOGEOで遊ぶとメガドラのフレーム落ちが気になる」). */
    const u8 *g = L->g + ROW40[(u16)(y >> 11)]; u8 m = L->blinkOn ? 3 : 1, top[LW + 2]; s16 c, px, step = dir < 0 ? -4 : 4; s32 xx = wrapX(x + (dir < 0 ? -FX(4) : FX(4)));
    u8 sub = (u8)xx;
    for (c = 0; c < LW; c++) top[c + 1] = TOPV[g[c]] & m;
    top[0] = top[LW]; top[LW + 1] = top[1];   /* columns -1 and 40 wrap (feet over the edge) */
    px = (s16)(xx >> 8);
    for (k = FX(4); k < FX(300); k += FX(4)) {
      if (top[((px - 3) >> 3) + 1] || top[(px >> 3) + 1] || top[((px + 3) >> 3) + 1]) goto next;
      if (L->ncloud && cloud_under(L, ((s32)px << 8) | sub, y, 0)) goto next;
      break;
    next:
      px += step; if (px < 0) px += 320; else if (px >= 320) px -= 320;
    }
    return k;
  }
  for (k = FX(4); k < FX(300); k += FX(4)) if (!support(L, wrapX(x + (dir < 0 ? -k : k)), y, 0)) break;
  return k;
}
s8 ladder_at(const Level *L, s32 x, s32 y) {
  s16 c = col(wrapX(x)); s32 cx = FX(c * 8 + 4); u8 v;
  if (ABS(x - cx) > FX(6)) return -1;
  v = tile_at(L, c, (s16)((y - FX(2)) >> 11)); if (is_ladder(v)) return c;
  v = tile_at(L, c, (s16)((y - FX(10)) >> 11)); if (is_ladder(v)) return c;
  return -1;
}
s8 ladder_below(const Level *L, s32 x, s32 y) {
  s16 c; s32 cx;
  if (y & (T8 - 1)) return -1;
  c = col(wrapX(x)); cx = FX(c * 8 + 4); if (ABS(x - cx) > FX(6)) return -1;
  return tile_at(L, c, (s16)(y >> 11)) == T_LTOP ? c : -1;
}
void ladder_span(const Level *L, u8 c, s32 y, s32 *top, s32 *bot) {
  s16 r = (s16)((y - FX(1)) >> 11), rb;   /* the row 1 px above y, as the browser's floor((y - 1) / 8): with y - 1 (1/256 px) an enemy going down a ladder whose y fell in the last pixel above the floor read the row below as its ladder and never got off (こあ「敵がハシゴのない所を落ちていく」) */
  if (!is_ladder(tile_at(L, c, r)) && is_ladder(tile_at(L, c, r + 1))) r++;
  while (r > 0 && tile_at(L, c, r) == T_LAD) r--;
  *top = (s32)r * T8; rb = r + 1; while (rb < LH && tile_at(L, c, rb) == T_LAD) rb++;
  *bot = (s32)rb * T8;
}
s8 pole_at(const Level *L, s32 x, s32 y) {
  u8 i;
  for (i = 0; i < L->npole; i++) { const Pole *p = &L->pole[i]; s32 cx = FX(p->c * 8 + 4); if (ABS(x - cx) <= FX(5) && y - FX(4) >= (s32)p->r0 * T8 && y - FX(10) <= (s32)(p->r1 + 1) * T8) return i; }
  return -1;
}
u8 can_take(const Level *L, const Player *P, s32 x, s32 y, s16 rx, s16 h) {
  u8 v; u8 onFloor;
  if (!(ABS(wdx(P->x, x)) < FX(rx) && P->y - FX(K_BODY) < y && P->y > y - FX(h))) return 0;
  v = (y & (T8 - 1)) == 0 ? tile_at(L, col(wrapX(x)), (s16)(y >> 11)) : T_E;
  onFloor = v != T_E && v != T_LAD && v != T_POLE && v != T_SPIKE;
  return !onFloor || P->y <= y + FX(1);
}
void player_new(Player *P, const Level *L) {
  P->x = FX(L->start.x); P->y = FX(L->start.y); P->vx = P->vy = 0; P->st = ST_GROUND; P->face = 1; P->coy = P->buf = 0; P->dropY = -1;
  P->pole = -1; P->lad_c = 0; P->lad_cx = 0; P->hop = 0; P->spr = 0; P->skid = 0; P->grabCool = 0; P->airT = 0;
}

static u8 hits_solid(const Level *L, s32 x, s32 top, s32 bot) {
  s32 yy;
  for (yy = top; yy <= bot; yy += FX(4)) if (is_solid(tile_at(L, col(x), (s16)(yy >> 11)))) return 1;
  return is_solid(tile_at(L, col(x), (s16)(bot >> 11)));
}

u8 player_step(Player *P, const Input *in, Level *L) {
  u8 ev = 0; s8 dx = (in->r ? 1 : 0) - (in->l ? 1 : 0); s8 cl;
  u8 s0; u8 sticky; s32 maxV, acc, want, carry = 0, carryY = 0, nx, top, bot, y0, ny;
  if (in->jp) P->buf = K_BUFFER; else if (P->buf > 0) P->buf--;
  if (dx) P->face = dx;
  /* ---- ladders ---- */
  if (P->st == ST_LAD) {
    s32 st, sb; s8 dy = (in->d ? 1 : 0) - (in->u ? 1 : 0);
    ladder_span(L, P->lad_c, P->y, &st, &sb);
    P->vx = 0; P->vy = 0; P->y += dy * K_CLIMB; P->x = FX(P->lad_cx);
    if (dy) ev |= EV_CLIMB;
    if (P->y <= st) { P->y = st; P->st = ST_GROUND; P->buf = 0; }
    else if (P->y >= sb) { P->y = sb; P->st = ST_GROUND; }
    else if (P->buf > 0 && dx) { P->buf = 0; P->st = ST_AIR; P->hop = 1; P->vy = -K_POLE_HOP; P->vx = dx * K_WALK; ev |= EV_JUMP; }
    return ev;
  }
  if (P->st == ST_POLE) {
    const Pole *p = &L->pole[P->pole]; s32 cx = FX(p->c * 8 + 4), ptop = FX(p->r0 * 8 + 12), pbot = FX((p->r1 + 1) * 8);
    s8 dy = (in->d ? 1 : 0) - (in->u ? 1 : 0); u8 sup;
    P->x = cx; P->vx = 0; P->vy = 0;
    P->y += dy * K_CLIMB; if (P->y < ptop) P->y = ptop; if (P->y > pbot) P->y = pbot;
    if (dy && P->y > ptop && P->y < pbot) ev |= EV_CLIMB;
    sup = support_in(L, P->x, P->y, &cl);
    if (P->buf > 0 || (dx && !in->u && !in->d)) {
      P->buf = 0; P->st = ST_AIR; P->hop = 1; P->vy = dx ? -K_POLE_HOP : 154; P->vx = dx * K_WALK; P->grabCool = 14; if (dx) ev |= EV_JUMP;
    } else if (dy > 0 && P->y >= pbot && sup) { P->st = ST_GROUND; /* y is already the support's y */ }
    return ev;
  }
  s0 = P->st == ST_GROUND ? support_in(L, P->x, P->y, &cl) : 0;
  sticky = s0 == T_STICKY;
  /* enter a ladder */
  if (P->st == ST_GROUND && (in->u || in->d)) {
    s8 la = in->u ? ladder_at(L, P->x, P->y) : ladder_below(L, P->x, P->y);
    if (la >= 0) {
      s32 st, sb; u8 ok = 1;
      if (in->u) { ladder_span(L, la, P->y, &st, &sb); ok = st < P->y; }
      if (ok) { P->st = ST_LAD; P->lad_c = la; P->lad_cx = la * 8 + 4; P->x = FX(P->lad_cx); P->vx = 0; if (in->d) P->y += FX(1); return ev; }
    }
  }
  /* grab a pole */
  if (P->grabCool > 0) P->grabCool--;
  if (in->u && !(P->grabCool > 0)) {
    s8 p = pole_at(L, P->x, P->y);
    if (p >= 0) { P->st = ST_POLE; P->pole = p; P->x = FX(L->pole[p].c * 8 + 4); P->vx = 0; P->vy = 0; ev |= EV_GRAB; return ev; }
  }
  /* horizontal */
  maxV = sticky ? K_WALK_STICKY : (P->st == ST_AIR && !P->hop) ? K_AIR_RUN : K_WALK;
  acc = P->st == ST_GROUND ? (dx ? (dx * P->vx < 0 ? K_SKID : K_ACC) : K_DEC) : (dx ? K_AIR_ACC : K_AIR_DRAG);
  want = dx * maxV;
  if (P->st == ST_GROUND && dx && dx * P->vx < -154) P->skid = 6; else if (P->skid > 0) P->skid--;
  if (P->vx < want) { P->vx += acc; if (P->vx > want) P->vx = want; } else if (P->vx > want) { P->vx -= acc; if (P->vx < want) P->vx = want; }
  if (P->st == ST_GROUND && dx && dx * P->vx >= 0 && dx * P->vx < K_START) P->vx = dx * MIN(K_START, maxV);
  /* jump / drop through */
  if (P->st == ST_GROUND) P->coy = K_COYOTE; else if (P->coy > 0) P->coy--;
  if (P->buf > 0 && P->coy > 0) {
    u8 s = P->st == ST_GROUND ? s0 : 0; s8 scl = P->st == ST_GROUND ? cl : -1;
    if (in->d && s && s != T_SOLID && scl < 0 && ladder_below(L, P->x, P->y) < 0) { P->dropY = P->y; P->st = ST_AIR; P->hop = 1; P->vy = 154; P->y += FX(1); P->buf = 0; P->coy = 0; ev |= EV_DROP; }
    else {
      P->vy = -(sticky ? K_JUMP_STICKY : K_JUMP); P->st = ST_AIR; P->buf = 0; P->coy = 0; P->airT = 0; P->hop = sticky;
      if (dx && !sticky) { s32 v = dx * P->vx; if (v < 0) v = 0; P->vx = dx * MIN(K_AIR_RUN, v); }
      ev |= EV_JUMP;
    }
  }
  /* carry: conveyors, clouds */
  if (P->st == ST_GROUND && s0) {
    if (s0 == T_CONVL) carry = -K_CONV; else if (s0 == T_CONVR) carry = K_CONV;
    if (cl >= 0) { carry = L->cloud[cl].dx; carryY = L->cloud[cl].dy; }
  }
  /* gravity */
  if (P->st == ST_AIR) {
    P->airT++;
    if (P->spr) { s32 gs = P->vy < 0 ? (P->vy > -230 ? K_G_SPR_APEX : K_G_SPR_UP) : (P->vy < 179 ? K_G_SPR_APEX : K_G_SPR_DOWN); P->vy += gs; if (P->vy > K_SPR_MAXFALL) P->vy = K_SPR_MAXFALL; }
    else {
      s32 gg = P->vy < 0 ? (in->jh ? (P->vy > -230 ? K_G_APEX : K_G_UP) : K_G_CUT) : (in->jh && P->vy < 179 ? K_G_APEX : K_G_DOWN);
      P->vy += gg; if (P->vy > K_MAXFALL) P->vy = K_MAXFALL;
    }
  } else P->spr = 0;
  /* move x against solid walls */
  nx = P->x + P->vx + carry;
  top = P->y - FX(K_BODY); bot = P->y - FX(1);
  if (P->vx + carry > 0 && hits_solid(L, nx + FX(K_HALFW), top, bot)) { nx = (((nx + FX(K_HALFW)) >> 11) << 11) - FX(K_HALFW) - 3; P->vx = 0; }
  else if (P->vx + carry < 0 && hits_solid(L, nx - FX(K_HALFW), top, bot)) { nx = (((nx - FX(K_HALFW)) >> 11) << 11) + FX(8) + FX(K_HALFW); P->vx = 0; }
  P->x = wrapX(nx);
  if (P->st == ST_GROUND) {
    u8 s;
    P->y += carryY;
    s = support_in(L, P->x, P->y, &cl);
    if (!s) { P->st = ST_AIR; P->hop = 1; P->vy = carryY > 0 ? carryY : 0; P->airT = 0; }
    return ev;
  }
  /* move y */
  y0 = P->y; ny = P->y + P->vy;
  if (P->vy < 0) {   /* head against solid */
    s32 hy = ny - FX(K_BODY);
    if (is_solid(tile_at(L, col(P->x - FX(K_HALFW - 1)), (s16)(hy >> 11))) || is_solid(tile_at(L, col(P->x + FX(K_HALFW - 1)), (s16)(hy >> 11)))) { ny = ((hy >> 11) << 11) + FX(8) + FX(K_BODY); P->vy = 0; }
  }
  if (P->vy > 0) {
    u8 i; s16 r;
    for (i = 0; i < L->nspring; i++) {   /* springs */
      Spring *s = &L->spring[i]; s32 sy = FX(s->y - 6);
      if (y0 <= sy && ny >= sy && P->x + FX(K_FOOT) > FX(s->x + 2) && P->x - FX(K_FOOT) < FX(s->x + 16 - 2)) {
        P->vy = -K_SPRING; P->hop = 1; P->spr = 1; P->airT = 0; ev |= EV_SPRING; s->hit = 12; P->y = sy; return ev;
      }
    }
    for (r = (s16)(y0 >> 11) + 1; (s32)r * T8 <= ny; r++) {   /* every row top crossed */
      s32 ty = (s32)r * T8;
      if (ty < y0) continue; if (ty == P->dropY) continue;
      if (is_top(tile_at(L, col(P->x), r), L) || is_top(tile_at(L, col(P->x - FX(K_FOOT)), r), L) || is_top(tile_at(L, col(P->x + FX(K_FOOT)), r), L)) {
        ny = ty; P->vy = 0; P->st = ST_GROUND; P->dropY = -1; ev |= P->airT > 10 ? EV_LAND : EV_STEP; break;
      }
    }
    if (P->st != ST_GROUND) for (i = 0; i < L->ncloud; i++) {
      const Cloud *c = &L->cloud[i];
      if (y0 <= c->y && ny >= c->y && P->x + FX(K_FOOT) > c->x && P->x - FX(K_FOOT) < c->x + FX(c->w)) { ny = c->y; P->vy = 0; P->st = ST_GROUND; P->dropY = -1; ev |= EV_LAND; break; }
    }
    if (P->dropY >= 0 && ny > P->dropY + FX(10)) P->dropY = -1;
  }
  P->y = ny;
  if (P->y > FX(240)) ev |= EV_PIT;
  return ev;
}

/* sin(2 pi i / 256) * 16384 */
const s16 SIN256[256] = {0,402,804,1205,1606,2006,2404,2801,3196,3590,3981,4370,4756,5139,5520,5897,6270,6639,7005,7366,7723,8076,8423,8765,9102,9434,9760,10080,10394,10702,11003,11297,11585,11866,12140,12406,12665,12916,13160,13395,13623,13842,14053,14256,14449,14635,14811,14978,15137,15286,15426,15557,15679,15791,15893,15986,16069,16143,16207,16261,16305,16340,16364,16379,16384,16379,16364,16340,16305,16261,16207,16143,16069,15986,15893,15791,15679,15557,15426,15286,15137,14978,14811,14635,14449,14256,14053,13842,13623,13395,13160,12916,12665,12406,12140,11866,11585,11297,11003,10702,10394,10080,9760,9434,9102,8765,8423,8076,7723,7366,7005,6639,6270,5897,5520,5139,4756,4370,3981,3590,3196,2801,2404,2006,1606,1205,804,402,0,-402,-804,-1205,-1606,-2006,-2404,-2801,-3196,-3590,-3981,-4370,-4756,-5139,-5520,-5897,-6270,-6639,-7005,-7366,-7723,-8076,-8423,-8765,-9102,-9434,-9760,-10080,-10394,-10702,-11003,-11297,-11585,-11866,-12140,-12406,-12665,-12916,-13160,-13395,-13623,-13842,-14053,-14256,-14449,-14635,-14811,-14978,-15137,-15286,-15426,-15557,-15679,-15791,-15893,-15986,-16069,-16143,-16207,-16261,-16305,-16340,-16364,-16379,-16384,-16379,-16364,-16340,-16305,-16261,-16207,-16143,-16069,-15986,-15893,-15791,-15679,-15557,-15426,-15286,-15137,-14978,-14811,-14635,-14449,-14256,-14053,-13842,-13623,-13395,-13160,-12916,-12665,-12406,-12140,-11866,-11585,-11297,-11003,-10702,-10394,-10080,-9760,-9434,-9102,-8765,-8423,-8076,-7723,-7366,-7005,-6639,-6270,-5897,-5520,-5139,-4756,-4370,-3981,-3590,-3196,-2801,-2404,-2006,-1606,-1205,-804,-402};
s32 fx_cos01(u32 t, u32 period) {   /* (1 - cos(2 pi t / period)) / 2, as 0..65536 */
  u32 a = period < 65536 ? udiv16((u32)umod32_16(t, (u16)period) << 8, (u16)period) : (t % period) * 256 / period;   /* divu.w: no library divide per cloud */
  return ((s32)16384 - SIN256[(a + 64) & 255]) * 2;
}
void clouds_step(Level *L, u32 t) {
  u8 i;
  for (i = 0; i < L->ncloud; i++) {
    Cloud *c = &L->cloud[i]; s32 k = fx_cos01(t, c->period);
    u16 kh = (u16)(k >> 1);   /* k is even and <= 65536: the products as one mulu.w (gcc's 32-bit multiply is a library call) */
    s32 nx = FX(c->x0) + ((mul_s16u16(c->x1 - c->x0, kh) * 2) >> 8);
    s32 ny = FX(c->y0 + ((mul_s16u16(c->y1 - c->y0, kh) * 2 + 32768) >> 16));
    c->dx = nx - c->x; c->dy = ny - c->y; c->x = nx; c->y = ny;
  }
}
