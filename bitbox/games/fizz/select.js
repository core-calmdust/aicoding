/* FIZZ FORCE — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   A comic-book page: each mode is a panel. The chosen one opens up into a full white panel with speed lines, its name in
   fat letters and a little action scene of that mode (Pip against a couple of slow walkers, a Flatbot squad, tanks and
   drones raining shots); the others shrink into grey halftone strips. At the right Pip shakes his can and says what he
   thinks of the mode in a balloon. Choosing: the can blows — a red KA-POW! starburst says GO! across the panel — and the
   page turns into the stage card. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'fizz'); if (!G) return;
const W = 320, H = 240;
const PX = 10, PW = 196, PHB = 76, PHS = 44, PG = 6, PY0 = 32;   // the panels (big = chosen, small = the others)
const RX = 260;                                                   // Pip's spot at the right

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', ic: 'heart', l1: 'CONTINUE x 2', l2: ['LIFE x 5', '1 ROUND'], lv: 1, say: 'EASY FIZZ!' },
  { key: 'normal', board: 'normal', name: 'NORMAL', ic: 'heart', l1: 'CONTINUE x ' + g.contStock(), l2: ['LIFE x 3'], lv: 2, say: "LET'S FIZZ!" },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', ic: 'skull', l1: 'NO CONTINUE', l2: ['FAST BOTS'], lv: 3, say: 'BRING IT ON!' },
];
const panelY = (i, sel) => PY0 + i * (PHS + PG) + (i > sel ? PHB - PHS : 0);

// the action in the chosen panel (clipped to it): x0..x1 its inner width, gy the floor
function action(i, t, x0, x1, gy) {
  const cyc = per => (t % per) / per, w = x1 - x0;
  D.rect(x0, gy, w, 2, '0'); for (let x = x0; x < x1; x += 10) D.rect(x + ((t >> 1) % 10), gy + 2, 4, 1, '8');
  const px = x0 + 50 + Math.sin(t / 30) * 6, run = ['pip_run0', 'pip_run1', 'pip_run2'][(t >> 3) % 3];
  if (i === 0) {
    // EASY: a slow walker or two toddles in; Pip sprays it into a balloon that pops
    const u = cyc(200), ex = x1 - 14 - u * (x1 - 14 - px - 30);
    D.spr(run, px, gy - 16);
    if (u < 0.75) D.spr((t >> 4) & 1 ? 'walker0' : 'walker1', ex, gy - 16, { flip: true });
    else G.bloatBot(ex + 8, gy - 22, 9, t, K.k(u, 0.85, 1));
    if (u > 0.5 && u < 0.85) for (let k = 0; k < 5; k++) D.rect(px + 16 + k * ((ex - px - 16) / 5), gy - 9 + Math.sin(t / 2 + k) * 2, 3, 2, k & 1 ? 'x' : 'C');
  } else if (i === 1) {
    // NORMAL: a hopper and a drone come at him, he jumps the hopper and sprays the drone
    const ph = t % 70, jy = ph < 26 ? Math.round(Math.sin(ph / 26 * Math.PI) * 18) : 0;
    D.spr(jy ? 'pip_jump' : run, px, gy - 16 - jy);
    D.spr((t >> 3) & 1 ? 'hopper0' : 'hopper1', x1 - 20 - (t * 0.6) % (x1 - px - 36), gy - 16 - Math.abs(Math.sin(t / 8)) * 10, { flip: true });
    D.spr((t >> 3) & 1 ? 'drone0' : 'drone1', x1 - 40 + Math.sin(t / 20) * 20, gy - 44 + Math.sin(t / 9) * 3);
    if (jy > 8) for (let k = 0; k < 4; k++) D.rect(px + 14 + k * 6, gy - 22 - jy - k * 4, 3, 2, 'x');
  } else {
    // ARCADE: a tank rolls in shooting, a bomber overhead, pellets everywhere; Pip dashes
    D.spr('pip_rush', px + Math.sin(t / 6) * 3, gy - 16);
    D.spr((t >> 3) & 1 ? 'tank0' : 'tank1', x1 - 46, gy - 16, { flip: true });
    D.spr((t >> 3) & 1 ? 'bomber0' : 'bomber1', x1 - ((t * 1.5) % (w + 20)), gy - 52);
    for (let k = 0; k < 5; k++) { const q = ((t * 2 + k * 23) % 90) / 90; D.spr('pellet', x1 - 50 - q * (x1 - 70 - px), gy - 12 - k * 3 - Math.sin(q * 3) * 4); }
  }
}

SL.install(G, {
  goLen: 50,
  rows: ROWS,
  pick(g, i) { g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, rows = st.rows, sel = st.sel;
    // ---- the page: dark with halftone dots and rising bubbles (the game's own look)
    D.clear('1'); g.bubblesBg(t);
    for (let y = 0; y < H; y += 6) for (let x = (y % 12 ? 3 : 0); x < W; x += 6) D.px(x, y, '2');
    // ---- title: a yellow caption box and fat letters
    const tk = K.back(K.k(t, 0, 14));
    gg.save(); gg.translate(PX + PW / 2, 16); gg.scale(tk, tk); gg.translate(-(PX + PW / 2), -16);
    K.big('SELECT MODE', PX + PW / 2, 7, Object.assign({}, g.fat(2), { a: 'c', ital: 3 }));
    gg.restore();
    // ---- the panels
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i);
      let y = panelY(i, sel), x = PX - Math.round((1 - e) * 240);
      if (go && !on) x -= Math.round(K.inn(K.k(st.gf, 2, 22)) * 240);
      if (x < -PW) return;
      if (on) {
        const pk = K.back(st.pop), h = PHB;
        gg.save(); gg.translate(x + PW / 2, y + h / 2); gg.scale(0.9 + 0.1 * pk, 0.9 + 0.1 * pk); gg.translate(-(x + PW / 2), -(y + h / 2));
        g.pagePanel(x, y, PW, h, 140, 40);
        gg.save(); gg.beginPath(); gg.rect(x + 3, y + 3, PW - 6, h - 6); gg.clip();
        action(i, t, x + 70, x + PW - 3, y + h - 10);
        gg.restore();
        K.big(r.name, x + 10, y + 7, Object.assign({}, g.fat(2), { ital: 2, a: null }));
        g.caption(x + 6, y + h - 20, r.l1, '0', 'l');
        SL.stars(x + 10, y + 27, r.lv, 3, 'm', '9');
        gg.restore();
      } else {
        g.pagePanel(x, y, PW, PHS, 100, 22, ['9', '3', '8']);
        K.big(r.name, x + 12, y + 9, Object.assign({}, g.fat(2, 'grey'), { ital: 2, a: null }));
        D.text(r.l1, x + 12, y + 29, '7', { sh: '0' });
      }
      if (on && go) {
        // KA-POW! GO!
        const k = K.out(K.k(st.gf, 0, 8)), b = g.cardBurst(0.95);
        gg.save(); gg.translate(x + PW / 2, y + PHB / 2); gg.scale(k * 0.8, k * 0.75); gg.drawImage(b, -130, -55); gg.restore();
        if (k >= 1) { K.big('GO!', x + PW / 2, y + PHB / 2 - 10, g.fat(3)); K.big('KA-POW!', x + PW - 40, y - 4, { s: 1, ital: 2, fill: ['7', 'x', 'y'], ol: '0', a: 'c' }); }
      }
    });
    // ---- Pip at the right with his can, and a balloon
    {
      const ek = K.out(K.k(t, 6, 22)), ox = Math.round((1 - ek) * 120), gy = 176, r = rows[sel];
      D.rect(214 + ox, gy, 98, 3, '0'); D.rect(214 + ox, gy + 3, 98, 1, '2');
      const shake = go ? st.gf < 20 : st.since < 12, sx = RX - 16 + ox + (shake ? ((t >> 1) & 1 ? 2 : -2) : 0);
      D.spr(shake ? 'pip_shake' : ((t >> 5) & 1 ? 'pip_stand' : (t % 64 < 4 ? 'pip_blink' : 'pip_stand')), sx, gy - 32, { s: 2 });
      if (go && st.gf >= 20) D.spr('pip_cheer', sx, gy - 32, { s: 2 });
      // the can in his hand: hot when shaken, spraying on go
      D.spr(shake || go ? 'can_hot' : 'can', sx + 26, gy - 24 + (shake ? ((t >> 2) & 1) * 2 : 0));
      if (go && st.gf > 8) for (let k = 0; k < 10; k++) { const q = ((st.gf * 3 + k * 7) % 30) / 30; D.rect(sx + 30 + Math.cos(-1.2 + k * 0.08) * q * 50, gy - 26 + Math.sin(-1.2 + k * 0.08) * q * 50, 2, 2, k & 1 ? 'x' : 'C'); }
      if (ek >= 1) {
        const line = go ? 'FIZZ UP!' : r.say, bw = D.tw(line) + 16;
        g.balloon(Math.min(312 - bw, RX - bw / 2 + 6), gy - 66, line, 'l', go);
        g.caption(216, gy + 10, 'BEST ' + SL.num(st.best(sel)), '0', 'l');
        r.l2.forEach((l, k) => D.text(l, 263, gy + 32 + k * 10, 'x', { a: 'c', sh: '0' }));
      }
    }
    if (!go) SL.hint(PX + PW / 2, H - 13, 'l', t, 'A / START = GO', '0');
    // ---- the page turn: a white page sweeps in from the right with its shadow
    if (go) { const k = K.inn(K.k(st.gf, 26, 50)), x = Math.round(W - k * (W + 20)); if (k > 0) { D.rect(x, 0, W, H, 'D'); D.rect(x - 4, 0, 4, H, '0'); K.dith(x - 12, 0, 8, H, '0', 8); } }
  },
});
})();
