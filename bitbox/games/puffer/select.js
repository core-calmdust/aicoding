/* PUFFER RISE — the mode select. The trench at dusk; SELECT MODE in the logo's letters. The round window at the top
   (a porthole into the deep) plays that mode's dive: EASY — Popo drifts up among the bubbles, five hearts of air;
   NORMAL — a jellyfish, Popo puffs and pokes it (POKE!); ARCADE — the dark, a lure glows and Popo just gets away.
   The modes are rock ledges one above the other: the chosen ledge is lit with coral and sand, its name big with the
   stars and the best score; the others are dark ledges with their names. Popo swims at the left to the chosen ledge.
   Choosing: she puffs up to full and shoots up out of the screen in a stream of bubbles — RISE! Shared bookkeeping:
   js/modesel.js. Loaded last. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = BB.GAMES.find(g => g.id === 'puffer'); if (!G) return;
const SW = 240, SH = 320;
const BX = 16, BY = 34, BW = 208, BH = 96;                  // the porthole
const CX = 44, CW = 184, BIG = 54, SMALL = 26, CY0 = 146;   // the ledges
const LOGO = s => ({ s, fill: ['l', 'm', 'n'], ol: '1', ow: 1, ol2: 'z', sh: '0', a: 'c' });
const NAME = s => ({ s, fill: ['D', 'x', 'y'], ol: '1', sh: '0', sd: 1 });

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 3', l2: 'AIR x 5  CALM SEA', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'AIR x 4  REAL DIVE', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'AIR x 3  DARK SEA', lv: 3 },
];
const rowY = (i, sel) => CY0 + i * (SMALL + 4) + (i > sel ? BIG - SMALL : 0);
const rowYf = cur => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * (SMALL + 4); };

// ---- the trench at dusk, baked once
let BACK = null;
function back() {
  if (BACK) return BACK;
  const c = BB.cv(SW, SH), prev = D.use(c.getContext('2d'));
  const cols = ['z', 'A', 'I', '1'];
  for (let y = 0; y < SH; y += 8) { const f = y / SH * 3, i = Math.min(3, Math.floor(f)), j = Math.min(3, i + 1); D.rect(0, y, SW, 8, cols[i]); if (j !== i) K.alpha(f - i, () => D.rect(0, y, SW, 8, cols[j])); }
  for (let r = 0; r < 5; r++) { const x0 = 10 + r * 50; for (let y = 0; y < 160; y += 2) K.alpha(Math.max(0, 4 - y / 40) / 16, () => D.rect(x0 + y * 0.3, y, 10, 2, 'x')); }
  // the trench walls either side
  for (let y = 0; y < SH; y += 2) { const l = 6 + Math.round(4 * Math.sin(y / 17) + 3 * Math.sin(y / 7)), r = 8 + Math.round(4 * Math.sin(y / 13 + 2)); D.rect(0, y, l, 2, '2'); D.px(l, y, '3'); D.rect(SW - r, y, r, 2, '2'); D.px(SW - r - 1, y, '3'); }
  for (let i = 0; i < 30; i++) D.px((i * 67) % 240, (i * 131) % 320, i % 3 ? '9' : '6');
  D.use(prev); return (BACK = c);
}

// the porthole: that mode's dive, in a round-cornered window with a brass rim
function dive(i, t, g) {
  const x0 = BX, y0 = BY, fy = y0 + BH - 10, cx = x0 + BW / 2;
  const deep = i === 2, cols = deep ? ['I', '1'] : i === 1 ? ['A', 'I'] : ['y', 'z'];
  for (let y = 0; y < BH; y += 8) { D.rect(x0, y0 + y, BW, 8, cols[0]); K.alpha(y / BH, () => D.rect(x0, y0 + y, BW, 8, cols[1])); }
  for (let x = 0; x < BW; x += 2) { const h = 4 + Math.round(3 * Math.sin((x + i * 30) / 11)); D.rect(x0 + x, fy - h, 2, BH - (fy - y0) + h, '2'); D.px(x0 + x, fy - h, '3'); }
  for (let k = 0; k < 4; k++) { const sx = x0 + 20 + k * 52, h = 16 + (k * 7) % 12; for (let y = 0; y < h; y++) D.px(sx + Math.round(Math.sin(y / 5 + t / 30 + k) * 2), fy - 4 - y, y % 4 ? 'i' : 'h'); }
  if (i === 0) {
    // calm: Popo drifts up and down among the bubbles; five hearts of air
    const q = (t % 240) / 240, sz = 0.35 + 0.35 * Math.sin(q * Math.PI * 2), py = y0 + 54 - Math.sin(q * Math.PI * 2) * 14;
    G.drawPopo(cx - 30 + Math.sin(q * Math.PI * 2) * 20, py, Math.max(0, sz), 1, { fin: t });
    for (let k = 0; k < 6; k++) { const qq = ((t + k * 40) % 200) / 200; K.ring(x0 + 30 + k * 30, fy - 6 - qq * 70, 1 + (k % 3), 'x'); }
    for (let k = 0; k < 5; k++) D.spr('air', x0 + 6 + k * 9, y0 + 6);
    D.spr('pearl', cx + 40, fy - 10 + K.bob(t, 40, 1));
  } else if (i === 1) {
    // a jellyfish drifts in, Popo puffs and pokes it
    const ph = t % 150, jx = cx + 30, jy = y0 + 30 + K.bob(t, 60, 4);
    const sz = ph < 40 ? 0.2 : ph < 70 ? K.out((ph - 40) / 30) : 1 - K.k(ph, 110, 150) * 0.8;
    const px = cx - 50 + Math.min(1, ph / 80) * 56, py = y0 + 62 - Math.min(1, Math.max(0, ph - 40) / 40) * 20;
    if (ph < 84 || ph > 140) D.spr((t >> 4) & 1 ? 'jel1' : 'jel0', jx - 6, jy - 8 + (ph > 140 ? 0 : 0));
    else { K.alpha(1 - K.k(ph, 84, 110), () => D.spr('jel1', jx - 6, jy - 8 - (ph - 84) * 0.5, { tint: { s: '7', t: '6' } })); }
    G.drawPopo(px, py, sz, 1, { fin: t });
    if (ph >= 82 && ph < 120) K.pop('POKE!', jx, jy - 18, 'l', ph - 82, 38, { rise: 6 });
    if (ph >= 82 && ph < 100) K.pop('200', jx + 18, jy, 'D', ph - 82, 18);
    for (let k = 0; k < 4; k++) D.spr('air', x0 + 6 + k * 9, y0 + 6);
  } else {
    // ARCADE: the dark, the lure; it pulls — Popo lets the water out just in time and sinks away
    const ph = t % 180, lx = cx + 40 + Math.sin(t / 20) * 4, ly = y0 + 34 + Math.cos(t / 17) * 3;
    K.alpha(0.5 * K.pulse(t, 24, 0.4), () => K.disc(lx, ly, 10, 'm')); K.disc(lx, ly, 3, 'l'); D.px(lx - 1, ly - 1, '7');
    for (let k = 1; k < 7; k++) D.px(lx + k * 3, ly + 4 + k * 2 - Math.sin(k / 7 * Math.PI) * 4, '9');
    const pull = K.k(ph, 20, 100), sinkK = K.inn(K.k(ph, 100, 150));
    const px = cx - 60 + pull * 60, py = y0 + 46 + sinkK * 30;
    G.drawPopo(px, py, ph < 100 ? 0.9 : 0.9 - K.out(K.k(ph, 100, 116)) * 0.85, 1, { fin: t, eye: ph > 80 && ph < 110 ? 'x' : 'o' });
    if (ph > 80 && ph < 110) K.pop('!!', px + 4, py - 18, 'p', ph - 80, 30);
    if (ph > 100 && ph < 130) for (let k = 0; k < 3; k++) K.ring(px - 4 + k * 4, py - 10 - (ph - 100) * 0.8 - k * 4, 1 + k % 2, 'x');
    // the jaw in the shadow
    K.alpha(0.35, () => { for (let k = 0; k < 6; k++) D.rect(x0 + BW - 44 + k * 6, y0 + 52, 3, 5, 'E'); D.rect(x0 + BW - 48, y0 + 50, 44, 2, '2'); });
    for (let k = 0; k < 3; k++) D.spr('air', x0 + 6 + k * 9, y0 + 6);
  }
  D.text(['DIVE 1 - EASY', 'DIVE 2 - NORMAL', 'DIVE 3 - ARCADE'][i], x0 + BW - 4, y0 + 4, 'D', { a: 'r', sh: '1' });
}

SL.install(G, {
  goLen: 64, rec: 'puffer',
  rows: ROWS,
  pick(g, i) { g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel;
    gg.drawImage(back(), 0, 0);
    // ---- title
    const tk = K.back(K.k(t, 0, 16));
    gg.save(); gg.translate(104, 16); gg.scale(tk, tk); gg.translate(-104, -16);
    K.big('SELECT MODE', 104, 8, LOGO(2));   // (left of the clock in the top right corner)
    gg.restore();
    // ---- the porthole: brass rim, the dive inside (a wipe of bubbles when the choice changes)
    SL.box(BX - 4, BY - 4, BW + 8, BH + 8, 'n', 'l', 'o', '1');
    for (const [x, y] of [[BX - 2, BY - 2], [BX + BW - 1, BY - 2], [BX - 2, BY + BH - 1], [BX + BW - 1, BY + BH - 1]]) { D.rect(x, y, 3, 3, 'e'); D.px(x + 1, y + 1, 'l'); }
    gg.save(); gg.beginPath(); gg.rect(BX, BY, BW, BH); gg.clip();
    dive(sel, t, gg);
    if (st.since < 16) { const k = st.since / 16; for (let i = 0; i < 18; i++) K.alpha(1 - k, () => K.disc(BX + (i * 37) % BW, BY + BH - k * (BH + 20) + (i * 13) % 30, 2 + (i % 4), 'x')); }
    K.alpha(0.15, () => D.rect(BX, BY, BW, 6, '7'));
    gg.restore();
    // ---- the ledges
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), h = on ? BIG : SMALL;
      let y = rowY(i, sel);
      const x = CX + Math.round((1 - e) * 210);
      if (on) {
        const pk = K.back(st.pop), sc = 0.94 + 0.06 * pk;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        // a lit ledge: the rock face, sand along its top, coral growing up from it
        SL.box(x, y, CW, h, 'A', 'z', '1', '1');
        K.alpha(0.5, () => D.rect(x, y + h - 14, CW, 14, '2'));
        D.rect(x, y, CW, 3, 'E'); D.rect(x, y, CW, 1, 'D');
        for (let k = 0; k < 6; k++) { const cx = x + 8 + k * 30, c = ['t', 'C', 'u', 'w', 'n', 't'][k], hh = 3 + (k % 3); D.rect(cx, y - hh, 2, hh, c); D.px(cx - 1, y - hh, c); D.px(cx + 2, y - hh + 1, c); }
        K.big(r.name, x + 8, y + 8, Object.assign(NAME(2), { sp: -2 }));
        D.text(r.l1, x + 8, y + 27, '7', { sh: '1' }); D.text(r.l2, x + 8, y + 38, 'x', { sh: '1' });
        SL.stars(x + CW - 32, y + 8, r.lv, 3, 'l', '2');
        const b = st.best(i); if (b) { D.text(D.num(b, 7), x + CW - 8, y + 19, 'l', { a: 'r', sh: '1' }); SL.icon('crown', x + CW - 74, y + 19, 'm', 'n'); }
        SL.shine(x, y, CW, h, t, 'x', 120, 4);
        gg.restore();
      } else {
        SL.box(x, y, CW, h, '2', '3', '1', '1');
        D.rect(x, y, CW, 2, '9');
        D.text(r.name, x + CW / 2, y + 9, '8', { a: 'c', sh: '1' });
        for (let k = 0; k < r.lv; k++) D.px(x + 12 + k * 4, y + 12, 'm');
      }
    });
    // ---- Popo at the left: swims to the chosen ledge; on GO she puffs to full and shoots up, RISE!
    const fy = rowYf(st.cur) + BIG / 2, sw = st.since < 12 ? Math.sin(st.since / 12 * Math.PI) * 6 : 0;
    const puff = go ? K.out(K.k(gf, 0, 16)) : 0.25 + 0.1 * Math.sin(t / 20), up = go ? K.inn(K.k(gf, 16, 46)) : 0;
    const px = 24 + sw, py = Math.round(fy + K.bob(t, 50, 2) - up * (fy + 60));
    G.drawPopo(px, py, puff, 1, { fin: go ? gf * 3 : t, eye: go && gf < 16 ? 'c' : 'o' });
    if (go) {
      if (gf < 14) K.pop('PUFF!', px + 22, py - 18, 'm', gf, 14);
      for (let k = 0; k < 14; k++) { const q = K.k(gf, 16 + k * 2, 50 + k * 2); if (q > 0 && q < 1) K.alpha(1 - q, () => K.ring(px - 6 + (k % 5) * 3, py + 20 + q * 60 - k * 4, 1 + (k % 3), 'x')); }
      if (gf > 22) K.big('RISE!', SW / 2, 108, Object.assign({ s: 4, fill: ['D', 'x', 'y'], ol: '1', ow: 2, sh: '0', sd: 2, a: 'c' }, { fx: i => { const k = K.k(gf - 22, i * 2, i * 2 + 8); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: (1 - K.bounce(k)) * 24 } : null; } }));   // each letter bobs up from below, as she does
      if (gf > 48) K.alpha(K.k(gf, 48, 64), () => D.rect(0, 0, SW, SH, '1'));
    } else SL.hint(SW / 2, SH - 12, 'l', t, 'A / START = GO', '1');
  },
});
})();
