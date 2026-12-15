/* STORM HERDER — the mode select: two wooden signs on posts at a fork in the farm track, NORMAL to the left, ARCADE to
   the right. The chosen sign swings and glows; Smoke sits between them and turns to look. A small flock waits behind,
   more of them (and a wolf at the treeline) for ARCADE. Choosing: Smoke barks, runs down the chosen track with the sheep
   after, and the storm cloud sweeps across as the wipe into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'storm'); if (!G) return;
const W = 320, H = 240;

const ROWS = () => [
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUES', l2: 'ALLOWED', c: 'h', c2: 'i', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'TOP 10 BOARD', c: 'p', c2: 'q', lv: 3 },
];

function sign(x, y, r, on, t, i, best, k) {
  const sw = on ? Math.round(Math.sin(t / 18) * 1.5) : 0, w = 118, h = 70;
  // the post
  D.rect(x + w / 2 - 3, y + h - 4, 6, 70, 'e'); D.rect(x + w / 2 - 3, y + h - 4, 2, 70, 'E');
  D.g.save(); D.g.translate(x + w / 2, y); D.g.rotate(sw * 0.02); D.g.translate(-(x + w / 2), -y);
  if (on) K.alpha(0.18 + ((t >> 3) & 1) * 0.08, () => D.rect(x - 4, y - 4, w + 8, h + 8, 'l'));
  SL.box(x, y, w, h, on ? 'd' : 'c', on ? 'E' : 'd', 'e', '1');
  for (let j = 0; j < 3; j++) D.rect(x + 3, y + 22 + j * 16, w - 6, 1, on ? 'c' : 'e');
  // a pointing end
  const ax = i ? x + w : x - 1, dir = i ? 1 : -1;
  for (let j = 0; j < 10; j++) D.rect(ax + (dir > 0 ? 0 : -j), y + 10 + j, j, h - 20 - j * 2 > 0 ? 1 : 0, '1');
  K.big(r.name, x + w / 2, y + 6, { s: 2, fill: on ? ['7', 'l', 'm', 'n'] : ['a', '9', '9'], ol: '1', sh: on ? '0' : null, a: 'c' });
  D.text(r.l1, x + w / 2, y + 28, on ? 'D' : 'a', { a: 'c', sh: on ? 'e' : false });
  D.text(r.l2, x + w / 2, y + 38, on ? 'D' : 'a', { a: 'c', sh: on ? 'e' : false });
  SL.stars(x + w / 2 - 12, y + 50, r.lv, 3, on ? 'm' : '9', on ? 'e' : 'd');
  if (best) D.text('BEST ' + D.num(best, 7), x + w / 2, y + 60, on ? 'l' : 'a', { a: 'c', sh: false });
  D.g.restore();
}

SL.install(G, {
  goLen: 60,
  rows: ROWS,
  pick(g, i) { g.newGame(i ? 'arcade' : 'normal'); if (g.onStart) g.onStart(); },
  back(g) { g.S = g.attractState(); },
  draw(g, st) {
    const t = st.t, go = st.go, gf = st.gf, rows = st.rows, sel = st.sel;
    g.drawMeadow(t);
    // the track forking left and right
    for (let y = 150; y < H; y++) { const s = (y - 150) / 90, cx = 160, wd = 10 + s * 30; D.rect(cx - wd / 2, y, wd, 1, 'E'); D.rect(cx - wd / 2 - s * 110, y, wd * 0.8, 1, (y & 3) ? 'E' : 'f'); D.rect(cx + wd / 2 + s * 110 - wd * 0.8, y, wd * 0.8, 1, (y & 3) ? 'E' : 'f'); }
    const tk = K.out(K.k(t, 0, 14));
    K.big('CHOOSE YOUR FARM', W / 2 - 22, 8 - Math.round((1 - tk) * 30), { s: 2, fill: ['7', 'l', 'm', 'n'], ol: 'e', ol2: '1', sh: '0', a: 'c' });
    for (let i = 0; i < 2; i++) {
      const e = st.enter(i), x = i ? 184 : 18, y = 40 + Math.round((1 - K.back(e)) * -120);
      sign(x, y, rows[i], i === sel, t, i, st.best(i), e);
    }
    // the flock waiting behind, a wolf at the edge for ARCADE
    const n = sel ? 5 : 3;
    for (let i = 0; i < n; i++) {
      let sx = 136 + (i % 3) * 18 - (i >> 1) * 4, sy = 184 + (i >> 1) * 10 - (i % 2) * 4;
      if (go) { const f = Math.max(0, gf - 14 - i * 3); sx += (sel ? 1 : -1) * f * 3; sy += f * 0.8; }
      D.spr(((t >> 3) + i) & 1 ? 'sh0' : 'sh1', sx, sy, { flip: sel === 1 });
    }
    if (sel && !go) { const wk = K.out(K.k(st.since, 0, 20)); D.spr((t >> 4) & 1 ? 'wo0' : 'wo1', 300 - Math.round(wk * 20), 150, { flip: true }); }
    // Smoke in the middle, looking at the chosen sign; on go: bark, then run
    let dx = 152, dy = 196, spr = 'dogsit', flip = sel === 0;
    if (go) {
      if (gf < 14) { spr = 'dogb'; if (gf < 10) D.text('WOOF!', dx + 10, 180, 'l', { a: 'c' }); }
      else { const f = gf - 14; dx += (sel ? 1 : -1) * f * 3.4; dy += f * 0.6; spr = (gf >> 2) & 1 ? 'dog0' : 'dog1'; }
    }
    D.spr(spr, dx, dy, { flip });
    if (!go) SL.hint(160, 228, 'l', t, 'A / START = GO', '1');
    // the storm cloud sweeps in as the wipe
    if (go && gf > 30) { const k = K.inn(K.k(gf, 30, 60)); const x = W - k * (W + 80); D.rect(Math.max(0, x + 60), 0, W, H, 'I'); for (let j = 0; j < 12; j++) K.disc(x + 40 + (j % 2) * 16, j * 22, 26, 'I'); }
  },
});
})();
