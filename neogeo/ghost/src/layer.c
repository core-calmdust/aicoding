/* GHOST TRAIN (NEOGEO) — the stage's layers (tools/ngbg.js): the sky with the far strip (0.15), the moon (still), the
   near strip (0.35) and the course's rails (1.0), each as a row of 16 px sprite columns at the back of the list.
   A scrolling layer is 21 sprites; the column at world column k always goes to sprite slot k mod 21, so as the layer
   scrolls only the column that comes round on the right gets new tiles (spr_put compares each sprite's entries). */
#include "md.h"
#include "spr.h"
#include "gfx.h"
#include "layer.h"

/* one scrolling strip: columns cols[0..nc), repeating every nc (wrap) or not; ox = the strip's scroll in px, y0 = the
   screen y of its row 0 */
static void strip(const LCol *cols, u16 nc, u8 wrap, s32 ox, s16 y0) {
  s32 c0 = ox >> 4; s16 sub = (s16)(ox & 15); u8 s;
  s16 m = (s16)(c0 % 21); if (m < 0) m += 21;   /* the slot of column c0 */
  for (s = 0; s < 21; s++) {
    s16 d = (s16)s - m; s32 k; const LCol *L;
    if (d < 0) d += 21;
    k = c0 + d;
    if (wrap) { s16 kk = (s16)(k % nc); if (kk < 0) kk += nc; L = &cols[kk]; }
    else { if (k < 0 || k >= nc) { spr_col(0, 0, 0, 0); continue; } L = &cols[k]; }
    spr_col(L->e, L->n, (s16)(d * 16 - sub), (s16)(y0 + (L->r0 << 4)));
  }
}
void layers_draw(u8 th, u8 course, s32 cx, s32 cy) {
  const ThemeArt *T = &TH_ART[th]; const RailArt *R = &RAIL_ART[course]; u8 i;
  /* front to back: the rails, the near strip, the moon, the sky and far strip */
  strip(R->c, R->nc, 0, cx - R->x0, (s16)(VY0 - cy));
  strip(T->mid, 40, 1, (cx * 35) / 100, (s16)(VY0 - 12 - (cy * 35 + 50) / 100));
  for (i = 0; i < 20; i++) { const LCol *L = &T->moon[i]; spr_col(L->e, L->n, (s16)(i * 16), (s16)(VY0 - (cy * 5 + 50) / 100 + (L->r0 << 4))); }
  strip(T->farsky, 40, 1, (cx * 15) / 100, (s16)(VY0 - 14 - (cy * 15 + 50) / 100));
}
