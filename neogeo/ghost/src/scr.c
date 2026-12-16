/* GHOST TRAIN (NEOGEO) — the screens around the ride, as the browser version draws them (game.js drawIntro …), taken
   frame by frame by tools/ngscr.js: each frame is a list of pictures (put where the browser drew them), texts that change
   with the game (written here) and letters in a style (the round's digit). Lists are front first (spr.h). */
#include "gt.h"
#include "spr.h"
#include "gfx.h"

/* a screen picture's columns into the sprite list */
void scr_pic(u16 id, s16 x, s16 y) {
  const ScFrame *F = &SC_FR[id]; const u16 *ci = F->c; u16 k;
  x += F->dx + spr_dx; y += spr_dy;
  for (k = F->nc; k; k--, ci++, x += 16) {
    u16 i = *ci; const ScCol *c; s16 sy; SprCol *o;
    if (!i || x <= -16 || x >= 320) continue;
    c = &SC_COL[i]; sy = y + c->dy;
    if (sy >= 224 || sy + (s16)(c->n << 4) <= 0) continue;
    if (spr_ncol >= MAX_COLS) return;
    o = &spr_cols[spr_ncol++]; o->e = c->e; o->x = x; o->y = sy; o->n = (u8)c->n; o->fl = 0; o->pal = 0;
  }
}

/* the texts the screens leave to the NEOGEO (tag: SCT_*), at the browser's place: x the left, centre or right (al 0/1/2) */
static void scr_text(u8 tag, s16 x, s16 y, u8 ink, u8 al) {
  (void)al;
  switch (tag) {
  case SCT_ROUND: { u8 r = S.round < 2 ? 2 : S.round > 9 ? 9 : S.round; spr_frame_pal(F_ROUND + r - 2, x, y, 0, TXPAL0 + ink); break; }
  }
}

/* frame t of a screen variant; gl: its letters (SCG_*), dg the digit they show.
   Returns the frame's dim (0..16) */
static u8 scr_put(const ScVar *v, s16 t, const u16 (*gl)[10][3], u8 dg) {
  const u16 *l; s16 i = t - v->t0; u16 n;
  if (i < 0) return 0;
  if (i >= (s16)v->nt) return 0;
  l = v->dl + v->at[i]; n = *l++;
  for (; n; n--) {
    const s16 *e = v->tri + mulu16(*l++, 3); u16 w = (u16)e[0];
    if (w & 0x8000) scr_text(w & 255, e[1], e[2], (w >> 8) & 15, (w >> 12) & 3);
    else if (w & 0x4000) { const u16 *g = gl[w & 255][dg]; scr_pic(g[0], e[1] + (s16)g[1], e[2] + (s16)g[2]); }
    else scr_pic(w, e[1], e[2]);
  }
  return v->dim ? v->dim[i] : 0;
}

/* the stage card over the ride (game.js drawIntro): the stage's take, fresh or after a miss, round 1 or later */
void scr_intro(void) {
  const ScVar *v; u8 again;
  if (S.tut) return;
  if (S.bonusRun) v = &SCV_INTRO[SCV_INTRO_BONUS];
  else { again = S.miss != 0; v = &SCV_INTRO[S.stage * 4 + (again ? 2 : 0) + (S.round > 1)]; }
  scr_put(v, S.t, SCG_INTRO, S.round > 9 ? 9 : S.round);
}
