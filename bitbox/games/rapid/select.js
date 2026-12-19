/* RAPID RAFTERS — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   The expedition's landing on the river at dusk (the title's river rolls by underneath). SELECT MODE is carved on a plank
   board hung on ropes. Below it the parchment river map, the route inked down it, with Kiki's spyglass lens in the middle
   showing the water ahead for that mode (EASY: slow water, coins bobbing past; NORMAL: snappers and floating logs;
   ARCADE: white water, piranhas jumping, coconuts flying off the bank and the lip of a fall; TRAINING: flag gates to weave
   through, Kiki pointing the way); the stars and the best score are inked on the map beside it. The modes are carved
   planks lashed to the landing's posts: the chosen one swings out wide with gold letters and Kiki perched on its corner,
   the others sit in the shade. Rio's raft bobs in the water at the left beside the chosen plank. Choosing: Rio cheers,
   the raft shoots off down the river in a burst of foam, PADDLE! — and the white water washes over the screen.
   Shared bookkeeping: js/modesel.js. Loaded last (screens.js puts the old select screen in with Object.assign). */
(function () {
'use strict';
const G = window.RapidGame; if (!G || !G.art) return;
const { D } = BB, K = BBCard, SL = BBSel;
const { blitRot, raftCanvas, logCanvas, crocCanvas } = G.art;
const SW = 240, SH = 320;
// the lettering styles of screens.js
const WOOD = { fill: ['G', 'G', 'c', 'c', 'd', 'd', 'e'], ol: 'f', sh: '0', sd: 2, hi: 'b' };
const WATER = { fill: ['7', 'x', 'x', 'y', 'y', 'z'], ol: 'A', ol2: '1', sh: '0', sd: 2, hi: '7' };
const GOLD = { fill: ['l', 'l', 'm', 'm', 'n', 'o'], ol: 'e', ol2: '1', sh: '0', sd: 2, hi: '7' };
const sty = (b, o) => Object.assign({}, b, o);
const MX = 14, MY = 40, MW = 212, MH = 94;                 // the map
const LX = 120, LY = 87, LR = 40;                          // the spyglass lens
const CX = 44, CW = 184, BIG = 46, SMALL = 24, GAP = 6, CY0 = 146;
const RXC = 22;                                            // the raft's x (its middle)

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 3', l2: 'GENTLE WATER', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE REAL RIVER', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'CONTINUE x ' + g.contStock(), l2: 'FASTER FLOOD', lv: 3 },
  { key: 'train', name: 'TRAINING', l1: 'LEARN THE RIVER', l2: SL.tutCount(g) + ' LESSONS', lv: 0 },
];
const rowY = (i, sel) => CY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);
const rowYf = cur => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * (SMALL + GAP); };

// the water ahead through the lens (from above, flowing down)
function ahead(i, t) {
  const x0 = LX - LR, y0 = LY - LR, d = LR * 2, sp = i === 2 ? 2.4 : i === 0 ? 0.6 : 1.3, g = D.g;
  D.rect(x0, y0, d, d, 'z');
  // banks with ferns
  for (let y = y0 - 8; y < y0 + d; y += 4) { const yy = y + ((t * sp) % 4), w = 12 + Math.round(Math.sin((yy - t * sp) / 13) * 4); D.rect(x0, yy, w, 4, 'i'); D.rect(x0 + d - w, yy, w, 4, 'i'); D.rect(x0 + w - 1, yy, 1, 4, 'B'); D.rect(x0 + d - w, yy, 1, 4, 'B'); }
  // foam streaks running down
  for (let k = 0; k < 14; k++) { const fx = x0 + 18 + (k * 37) % (d - 36), fy = y0 + ((k * 23 + t * sp * 1.4) % (d + 20)) - 10; D.rect(fx, fy, 1, 4 + (i === 2 ? 4 : 0), k % 3 ? 'y' : 'x'); }
  const raftX = LX + Math.sin(t / 30) * (i === 2 ? 14 : 8), raftY = LY + 18;
  if (i === 0) {
    for (let k = 0; k < 4; k++) { const cy = y0 + ((k * 26 + t * 0.6) % (d + 10)) - 6, cx = LX - 18 + (k * 17) % 36; D.spr('coin' + ((t >> 3) + k) % 3, cx, cy); }
  } else if (i === 1) {
    blitRot(crocCanvas(((t >> 4) & 1) === 1), LX + 18 + Math.sin(t / 20) * 4, y0 + ((t * 0.9) % (d + 40)) - 20, Math.PI);
    blitRot(logCanvas(false), LX - 16, y0 + ((t * 1.3 + 40) % (d + 30)) - 15, 0.3);
  } else if (i === 2) {
    // the lip of a fall coming up, spray; piranhas leaping; a coconut flying from the bank
    const ly = y0 + ((t * 1.6) % (d + 30)) - 10; D.rect(x0 + 12, ly, d - 24, 2, '7'); for (let k = 0; k < 8; k++) D.px(x0 + 16 + k * 8 + ((t >> 1) & 3), ly - 2 - ((t + k) % 3), 'x');
    for (let k = 0; k < 2; k++) { const ph = (t * 2 + k * 40) % 80, jx = LX - 20 + k * 34, jy = LY - 10 - Math.sin(ph / 80 * Math.PI) * 18; if (ph < 80) D.spr('pir' + ((t >> 3) & 1), jx, jy, { flip: !!k }); }
    const cq = (t % 60) / 60; D.spr('monkey' + ((t >> 4) & 1), x0 + 2, y0 + 20); D.spr('coco', x0 + 12 + cq * 50, y0 + 22 - Math.sin(cq * Math.PI) * 14 + cq * 20);
  } else {
    // flag gates; Kiki shows the line
    for (let k = 0; k < 2; k++) { const gy = y0 + ((k * 44 + t * 0.8) % (d + 10)) - 6, gx = k ? LX + 6 : LX - 26; D.spr('flag' + ((t >> 3) & 1), gx, gy); D.spr('flag' + ((t >> 3) & 1), gx + 20, gy); for (let x = gx + 6; x < gx + 20; x += 3) D.px(x, gy + 3, '7'); }
    D.spr('kiki' + ((t >> 3) & 1), LX + 14 + Math.sin(t / 9) * 4, y0 + 12 + Math.cos(t / 7) * 3);
    if ((t >> 4) & 1) D.text('THIS WAY!', LX, y0 + 2, 'l', { a: 'c', sh: '1' });
  }
  blitRot(raftCanvas(3), raftX, raftY, Math.sin(t / 12) * 0.1); D.spr('rio' + ((t >> 3) & 1), raftX - 6, raftY - 8);
  for (let k = 0; k < 3; k++) D.px(raftX - 8 + k * 8, raftY + 13 + ((t + k) % 3), '7');
}

function lens(t) {
  const g = D.g;
  g.save(); g.beginPath(); g.arc(LX, LY, LR, 0, Math.PI * 2); g.clip();
  ahead(curSel, t);
  if (curSince < 12) K.dim(SW, SH, '0', 16 * (1 - curSince / 12), LY - LR, LY + LR);
  // the glass: a curved glint
  for (let k = 0; k < 10; k++) D.px(LX - 30 + k * 2, LY - 26 + Math.round((k - 5) * (k - 5) * 0.3), '7');
  g.restore();
  K.ring(LX, LY, LR, '1'); K.ring(LX, LY, LR + 1, 'n'); K.ring(LX, LY, LR + 2, 'm'); K.ring(LX, LY, LR + 3, 'o'); K.ring(LX, LY, LR + 4, '1');
}
let curSel = 1, curSince = 999;

SL.install(G, {
  goLen: 56, rec: 'rapid',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel, row = rows[sel];
    g.riverBG(t + 300, 9);
    // ---- the sign on its ropes
    const sw = 168, sh = 30, sx = (SW - sw) / 2 - 10, sy = Math.round(4 - (1 - K.bounce(K.k(t, 0, 24))) * 40), sway = Math.round(Math.sin(t / 30) * 1);
    for (const rx of [sx + 20, sx + sw - 22]) g.rope(rx, -2, rx + sway, sy + 2);
    g.plank(sx + sway, sy, sw, sh, 9); g.lash(sx + 20 + sway, sy, sh); g.lash(sx + sw - 22 + sway, sy, sh);
    K.big('SELECT MODE', sx + sw / 2 + sway, sy + 8, sty(WATER, { s: 2, a: 'c', sp: -2 }));
    // ---- the map, the route, the lens
    g.parchment(MX, MY, MW, MH, MW * K.out(K.k(t, 4, 22)));
    if (t > 22) {
      for (let k = 0; k < 40; k++) { const q = k / 40, x = MX + 14 + q * (MW - 28), y = MY + MH / 2 + Math.sin(q * 9) * 20; if (k & 1) D.px(x, y, 'q'); }
      D.text('X', MX + MW - 18, MY + MH / 2 + Math.sin(9) * 20 - 3, 'q', { sh: false });
      curSel = sel; curSince = st.since; lens(t);
      // beside the lens: the stars (or the book / tick) and the best score, inked
      const lx = MX + 8, rx = MX + MW - 8;
      D.text('MODE', lx + 25, MY + 12, 'e', { a: 'c', sh: false });
      if (row.lv) SL.stars(lx + 13, MY + 24, row.lv, 3, 'n', 'G'); else SL.icon(st.done ? 'check' : 'book', lx + 21, MY + 24, st.done ? 'i' : 'e', 'G');
      if (row.board) { D.text('BEST', rx - 25, MY + 12, 'e', { a: 'c', sh: false }); D.text(D.num(st.best(sel), 7), rx - 25, MY + 26, 'q', { a: 'c', sh: false }); }
      else { D.text('KIKI', rx - 25, MY + 12, 'e', { a: 'c', sh: false }); D.text('TEACHES', rx - 25, MY + 26, 'q', { a: 'c', sh: false }); }
      D.spr('kiki_side', lx + 20, MY + MH - 22 + Math.round(Math.sin(t / 8) * 2));
      D.spr('idol', rx - 34, MY + MH - 20);
    }
    // ---- the planks on the landing's posts
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), y = rowY(i, sel), h = on ? BIG : SMALL;
      let x = CX + Math.round((1 - e) * 200);
      if (go && !on) x += Math.round(K.inn(K.k(gf, 4, 24)) * 200);
      if (x > SW) return;
      // the post behind it
      D.rect(x + 6, y - 4, 5, h + 8, 'e'); D.rect(x + 6, y - 4, 1, h + 8, 'd');
      if (on) {
        const pk = K.back(st.pop), sc = 0.92 + 0.08 * pk, rot = Math.sin(t / 22) * 0.01;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.rotate(rot); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        g.plank(x, y, CW, h, 21 + i); g.lash(x + 9, y, h);
        D.frame(x - 2, y - 2, CW + 4, h + 4, (t >> 3) & 1 ? 'm' : 'n');
        K.big(r.name, x + 18, y + 6, sty(GOLD, { s: 2, sp: -2 }));
        D.text(r.l1, x + 18, y + 25, '7', { sh: 'f' }); D.text(r.l2, x + 18, y + 35, 'a', { sh: 'f' });
        SL.shine(x + 1, y + 1, CW - 2, h - 2, t, 'b', 120, 4);
        gg.restore();
        D.spr('kiki' + ((t >> 3) & 1), x + CW - 20, y - 6 + Math.round(Math.sin(t / 6) * 2));
      } else {
        g.plank(x + 14, y, CW - 28, h, 21 + i); K.dith(x + 14, y, CW - 28, h, '1', 8, 0);
        K.big(r.name, x + CW / 2, y + 5, sty(WOOD, { s: 1, a: 'c' }));
        if (r.lv) for (let k = 0; k < r.lv; k++) D.px(x + 24 + k * 4, y + 9, 'm');
      }
    });
    // ---- Rio's raft beside the chosen plank; on GO it shoots off down the river
    const ry = rowYf(st.cur) + BIG / 2 + (go ? K.inn(K.k(gf, 12, 40)) * 240 : 0), bob = Math.sin(t / 10) * 1.5;
    if (ry < SH + 20) {
      for (let k = 0; k < 6; k++) { const a = t / 6 + k; D.px(RXC - 10 + k * 4, ry + 13 + Math.sin(a) * 1, '7'); }
      blitRot(raftCanvas(3), RXC, ry + bob, Math.sin(t / 14) * 0.08);
      if (go && gf < 12) { gg.save(); gg.translate(RXC - 8, ry - 14); D.spr('rio_cheer', 0, 0); gg.restore(); }
      else D.spr('rio' + ((t >> 3) & 1), RXC - 6, ry - 6 + bob);
      if (go && gf > 12) for (let k = 0; k < 10; k++) { const q = (k * 7 + gf * 3) % 30; D.rect(RXC - 10 + (k * 5) % 20, ry - 14 - q, 2, 2, k & 1 ? 'x' : '7'); }
    }
    if (go) {
      if (gf > 14) K.big('PADDLE!', SW / 2, 288, sty(WATER, { s: 3, a: 'c', sp: -2, fx: i => { const k = K.k(gf, 14 + i * 2, 20 + i * 2); return k <= 0 ? { hide: 1 } : { dy: Math.round(Math.sin(gf / 5 + i) * 2 - (1 - K.out(k)) * 10) }; } }));
      // the white water washes up over everything
      if (gf > 34) { const k = K.inn(K.k(gf, 34, 56)), wy = Math.round(SH - k * (SH + 20)); D.rect(0, wy + 10, SW, SH, 'z'); for (let x = 0; x < SW; x += 6) { const h = 4 + Math.round(Math.sin(x / 9 + gf / 3) * 3); D.rect(x, wy + 10 - h, 6, h, 'y'); D.rect(x, wy + 10 - h, 6, 1, '7'); } }
    } else SL.hint(SW / 2, SH - 12, 'a', t, 'A / START = GO', '1');
  },
});
})();
