/* PETTANTAN! (Mega Drive): prove every dango, item spot, fan and the perch of every stage and lesson can be reached,
   using the ROM's own physics (src/phys.c compiled for the host). A port of tools/bitbox-reach.js: breadth-first search
   over standing / climbing positions, each action simulated frame by frame; moving clouds tried frozen along their path.
     cc -O2 -DHOST -Isrc -Idata -o /tmp/reach tools/reach.c src/phys.c data/stages.c && /tmp/reach [stage]   */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "phys.h"
#include "stages.h"

#define NV 5
static Level LV[NV], base;
static u8 got[MAX_DANGO], gotI, gotF[MAX_FANS], perch;
typedef struct { u8 v; Player P; } Node;
static Node *Q; static int qh, qt, qcap;
#define HS (1 << 22)
static u32 *hset;
static u32 hkey(int v, const Player *P) {
  s8 cl = -1; int vv = v;
  if (P->st == ST_GROUND) { support(&LV[v], P->x, P->y, &cl); if (cl < 0) vv = 7; }
  return (u32)vv | ((u32)P->st << 3) | ((u32)((P->x + 256) >> 9) << 5) | ((u32)(((P->y + 256) >> 9) & 0x3FF) << 15) | 0x80000000u;
}
static int seen_add(u32 k) {
  u32 h = (k * 2654435761u) & (HS - 1);
  while (hset[h]) { if (hset[h] == k) return 0; h = (h + 1) & (HS - 1); }
  hset[h] = k; return 1;
}
static void push(int v, const Player *P) {
  if (!seen_add(hkey(v, P))) return;
  if (qt >= qcap) { qcap *= 2; Q = realloc(Q, sizeof(Node) * qcap); }
  Q[qt].v = v; Q[qt].P = *P; qt++;
}
static void mark(const Player *P) {
  int i;
  for (i = 0; i < base.ndango; i++) if (can_take(&base, P, FX(base.dango[i].x), FX(base.dango[i].y), 7, 14)) got[i] = 1;
  if (base.nitem && can_take(&base, P, FX(base.item.x), FX(base.item.y), 12, 16)) gotI = 1;
  for (i = 0; i < base.nfan; i++) if (can_take(&base, P, FX(base.fan[i].x), FX(base.fan[i].y), 9, 18)) gotF[i] = 1;
  { s32 px = FX(base.perch.x), py = FX(base.perch.y); if (P->x + FX(4) > px && P->x - FX(4) < px + FX(24) && P->y - FX(13) < py && P->y > py - FX(24)) perch = 1; }
}
typedef Input (*InpFn)(int f, const Player *P, int a, int b, int c, int d, int e);
typedef int (*StopFn)(const Player *P, int f);
static int settled(const Player *P, int f) { return (P->st == ST_GROUND && P->vx == 0) || P->st == ST_POLE; }
static int sim(int v, const Player *P0, Player *out, InpFn fn, int a, int b, int c, int d, int e, int maxF, StopFn stop) {
  Player P = *P0; int f;
  for (f = 0; f < maxF; f++) {
    Input in = fn(f, &P, a, b, c, d, e);
    player_step(&P, &in, &LV[v]); mark(&P);
    if (P.y > FX(260)) return 0;
    if (f > 0 && stop(&P, f)) break;
  }
  *out = P; return 1;
}
static Input i_walk(int f, const Player *P, int d, int hold, int c, int dd, int e) { Input in = {0}; in.l = d < 0 && f < hold; in.r = d > 0 && f < hold; return in; }
static Input i_jump(int f, const Player *P, int d, int jh, int up, int late, int e) { Input in = {0}; int go = (f < 2 || P->st != ST_GROUND) && (late ? f >= late : 1); in.l = d < 0 && go; in.r = d > 0 && go; in.u = up && f > 6; in.jp = f == 0; in.jh = f < jh; return in; }
static Input i_dir(int f, const Player *P, int u, int dn, int c, int d, int e) { Input in = {0}; in.u = u; in.d = dn; return in; }
static Input i_hop(int f, const Player *P, int d, int jh, int c, int dd, int e) { Input in = {0}; in.jp = f == 0; in.l = d < 0 && (f < 2 || P->st != ST_GROUND); in.r = d > 0 && (f < 2 || P->st != ST_GROUND); in.jh = f < jh; return in; }
static Input i_drop(int f, const Player *P, int a, int b, int c, int d, int e) { Input in = {0}; in.d = 1; in.jp = f == 0; return in; }
static int s_jump(const Player *P, int f) { return f > 2 && settled(P, f); }
static int s_notlad(const Player *P, int f) { return P->st != ST_LAD && f > 1; }
static int s_never(const Player *P, int f) { return 0; }
static int s_notpole(const Player *P, int f) { return P->st != ST_POLE; }
static int s_ground(const Player *P, int f) { return P->st == ST_GROUND; }
static int s_jumpnp(const Player *P, int f) { return f > 2 && settled(P, f) && P->st != ST_POLE; }

int main(int argc, char **argv) {
  int only = argc > 1 ? atoi(argv[1]) : 0, si, bad = 0;
  hset = calloc(HS, 4); qcap = 1 << 16; Q = malloc(sizeof(Node) * qcap);
  for (si = 0; si < N_STAGEDEFS; si++) {
    const StageDef *def = &STAGE_DEFS[si]; int v, i, nv, n = 0, ok, miss = 0;
    if (si == STAGE_BONUS) continue;
    if (only && only != si + 1) continue;
    lv_make(&base, def->ops);
    nv = base.ncloud ? NV : 1;
    for (v = 0; v < nv; v++) {
      lv_make(&LV[v], def->ops); LV[v].blinkOn = 1;
      for (i = 0; i < LV[v].ncloud; i++) { Cloud *c = &LV[v].cloud[i]; int k4 = v; /* k = v/4 */
        c->x = FX(c->x0) + (((s32)(c->x1 - c->x0) * 256 * k4) / 4); c->y = FX(c->y0 + (((c->y1 - c->y0) * k4 * 2 + 4) / 8)); c->dx = c->dy = 0; }
    }
    memset(hset, 0, HS * 4); memset(got, 0, sizeof got); memset(gotF, 0, sizeof gotF); gotI = 0; perch = 0; qh = qt = 0;
    for (v = 0; v < nv; v++) { Player P; player_new(&P, &LV[v]); push(v, &P); }
    while (qh < qt && n < 400000) {
      Node nd = Q[qh++]; int v0 = nd.v, vs0, vs1; Player P = nd.P, R, R2, R3; s8 cl = -1; u8 sup = 0;
      n++; mark(&P);
      if (P.st == ST_GROUND) sup = support(&LV[v0], P.x, P.y, &cl);
      if (P.st == ST_GROUND && !(sup && cl >= 0)) { vs0 = 0; vs1 = nv; } else { vs0 = v0; vs1 = v0 + 1; }
      if (sup && cl >= 0) {   /* ride the cloud: the same spot on it at the other points of its path */
        s32 ox = P.x - LV[v0].cloud[cl].x;
        for (v = 0; v < nv; v++) if (v != v0) { Player P2 = P; P2.x = LV[v].cloud[cl].x + ox; P2.y = LV[v].cloud[cl].y; push(v, &P2); }
      }
      for (v = vs0; v < vs1; v++) {
        if (P.st == ST_GROUND) {
          int d, hold, jh, run, up, late, dir;
          static const int HOLD[2] = { 2, 6 }, JH[3] = { 3, 9, 40 };
          for (d = -1; d <= 1; d += 2) for (hold = 0; hold < 2; hold++) if (sim(v, &P, &R, i_walk, d, HOLD[hold], 0, 0, 0, 200, settled)) push(v, &R);
          for (d = -1; d <= 1; d++) for (jh = 0; jh < 3; jh++) for (run = 0; run <= (d ? 1 : 0); run++) for (up = 0; up <= (base.npole ? 1 : 0); up++) for (late = 0; late <= (d ? 12 : 0); late += 12) {
            Player P1 = P; if (run) P1.vx = d * K_WALK;
            if (sim(v, &P1, &R, i_jump, d, JH[jh], up, late, 0, 240, s_jump)) push(v, &R);
          }
          for (dir = 0; dir < 2; dir++) {
            if (sim(v, &P, &R, i_dir, dir == 0, dir == 1, 0, 0, 0, 300, s_notlad) && R.st == ST_GROUND) push(v, &R);
            if (sim(v, &P, &R2, i_dir, dir == 0, dir == 1, 0, 0, 0, 12, s_never) && R2.st == ST_LAD) {
              for (d = -1; d <= 1; d += 2) if (sim(v, &R2, &R3, i_hop, d, 999, 0, 0, 0, 200, s_jump)) push(v, &R3);
            }
          }
          if (sim(v, &P, &R, i_drop, 0, 0, 0, 0, 0, 200, s_jump)) push(v, &R);
          if (sim(v, &P, &R, i_dir, 1, 0, 0, 0, 0, 2, s_never) && R.st == ST_POLE) push(v, &R);
        } else if (P.st == ST_POLE) {
          int dir, d, jh; static const int JH2[2] = { 4, 40 };
          for (dir = 0; dir < 2; dir++) if (sim(v, &P, &R, i_dir, dir == 0, dir == 1, 0, 0, 0, 8, s_notpole)) push(v, &R);
          for (d = -1; d <= 1; d += 2) for (jh = 0; jh < 2; jh++) if (sim(v, &P, &R, i_hop, d, JH2[jh], 0, 0, 0, 240, s_jumpnp)) push(v, &R);
          if (sim(v, &P, &R, i_dir, 0, 1, 0, 0, 0, 200, s_ground)) push(v, &R);
        }
      }
    }
    printf("%-2d %-15s ", si + 1, def->name);
    for (i = 0; i < base.ndango; i++) if (!got[i]) { miss++; printf(" dango(%d,%d)", (base.dango[i].x - 4) / 8, base.dango[i].y / 8); }
    if (base.nitem && !gotI) { miss++; printf(" item"); }
    for (i = 0; i < base.nfan; i++) if (!gotF[i]) { miss++; printf(" fan%d", i); }
    ok = !miss && (perch || (def->goal && def->goal != GOAL_MOON));
    if (!ok) { bad++; if (!perch) printf(" perch"); }
    printf("  %s  states %d\n", ok ? "OK" : "NG", qt);
  }
  return bad ? 1 : 0;
}
