/* FLARE DIVE — the mode select (こあ2 2026-12-13「難易度選択画面がやや殺風景なので豪華にテコ入れを」).
   At the top of the shaft, in the dark. SELECT MODE burns in flame letters; through a gap in the rock below it the shaft
   shows that mode's dive, lit only by what gives light (EASY: Flint drifting down past lit lanterns, a bat asleep;
   NORMAL: a flare thrown into a cloud of moths, a lantern catching; ARCADE: an eel lunging from its pool, a crab, a
   dangler coming down and red eyes in the dark; TUTORIAL: GLIM showing how a thrown flare lights a lantern). The modes
   are the carved slabs of the stage card hung one under the other on ropes: the chosen one is warm stone, lit by Flint's
   flare, its name in flame letters with its stars and the best score; the others stay cold and dark. Flint hangs on a
   rope at the left with his flare and GLIM, and slides to the chosen slab. Choosing: he cheers, lets go and dives with
   the flare streaking, HERE WE GO! — and the dark closes over. Shared bookkeeping: js/modesel.js. Loaded last. */
(function () {
'use strict';
const { D } = BB, K = BBCard, SL = BBSel;
const G = window.FlareGame; if (!G || !G._art) return;
const A = G._art, SW = 240, SH = 320;
const BX = 18, BY = 34, BW = 204, BH = 96;               // the gap in the rock (the preview)
const CX = 48, CW = 180, BIG = 50, SMALL = 22, GAP = 7, CY0 = 146;
const RX = 24;                                            // Flint's rope

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'CONTINUE x 3', l2: 'SLOWER FOES', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'CONTINUE x ' + g.contStock(), l2: 'THE WHOLE ABYSS', lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'NO CONTINUE', l2: 'FASTER FOES', lv: 3 },
  { key: 'tut', name: 'TUTORIAL', l1: SL.tutCount(g) + ' LESSONS', l2: 'LEARN TO DIVE', lv: 0 },
];
const rowY = (i, sel) => CY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);
const rowYf = cur => { const i = Math.floor(cur), f = cur - i; return rowY(i, i) + f * (SMALL + GAP); };
const WARM = ['l', 'm', 'n', 'o', 'e'], GLIMC = ['l', 'C', 'i'];

// the shaft through the gap, per mode: only the lit things show
function dive(i, t) {
  const x0 = BX, y0 = BY, cx = BX + BW / 2, g = D.g;
  D.rect(x0, y0, BW, BH, '0');
  const H = 640, wall = A.shaftArt(H), sp = i === 2 ? 2.2 : i === 0 ? 0.6 : 1.2, off = Math.floor((t * sp) % H);
  g.globalAlpha = 0.35; g.drawImage(wall, 0, y0 - off); g.drawImage(wall, 0, y0 + H - off); g.globalAlpha = 1;
  // lanterns on the walls scrolling up
  const lant = (lx, ly, on) => { if (on) A.drawGlow(lx + 3, ly + 2, 12, ['n', 'o', 'f']); D.spr(on ? 'lantern_on' : 'lantern_off', lx, ly - 4); };
  if (i === 0) {
    for (let k = 0; k < 4; k++) { const ly = y0 + ((k * 40 - t * sp) % 160 + 160) % 160 - 20; lant(k & 1 ? x0 + BW - 30 : x0 + 22, ly, true); }
    const fy = y0 + 40 + Math.sin(t / 40) * 6; A.drawGlow(cx, fy + 8, 26, WARM.slice(1));
    D.spr('fl_fall', cx - 7, fy); D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', cx + 6, fy + 6);
    D.spr('bat_hang', x0 + BW - 46, y0 + 10); if ((t >> 5) & 1) D.text('z', x0 + BW - 34, y0 + 6 - ((t >> 3) & 3), '9', { sh: false });
    A.drawGlow(cx - 22, fy - 6, 8, GLIMC); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', cx - 25 + Math.sin(t / 9) * 3, fy - 9);
  } else if (i === 1) {
    // a flare arcs out into the moths; the lantern catches
    const ph = t % 120, fx = cx + 30 + Math.min(1, ph / 40) * 30, fyy = y0 + 30 + (ph < 40 ? -Math.sin(ph / 40 * Math.PI) * 18 : 0) + Math.min(1, ph / 40) * 20;
    A.drawGlow(fx, fyy, 22, WARM.slice(1)); D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', fx - 2, fyy - 4);
    for (let k = 0; k < 5; k++) { const a = t / 10 + k * 1.3, r = ph > 40 ? 8 + (ph - 40) * 0.3 : 10; D.spr((t >> 1) & 1 ? 'moth0' : 'moth1', fx + Math.cos(a) * r - 3, fyy - 4 + Math.sin(a) * r * 0.7); }
    lant(x0 + 26, y0 + 50, ph > 70); if (ph > 70 && ph < 90) D.text('LIT!', x0 + 30, y0 + 30, 'l', { a: 'c', sh: '0' });
    const fy = y0 + 46; A.drawGlow(cx - 30, fy + 8, 16, WARM.slice(2)); D.spr(ph < 12 ? 'fl_throw' : 'fl_fall', cx - 37, fy);
    D.spr((t >> 2) & 1 ? 'bat0' : 'bat1', x0 + BW - 40 - Math.sin(t / 15) * 20, y0 + 70 + Math.cos(t / 12) * 6);
  } else if (i === 2) {
    // ARCADE: the eel lunges, a crab, a dangler, eyes in the dark
    for (let k = 0; k < 6; k++) { if (((t >> 2) + k * 7) % 23 < 2) continue; const ex = x0 + 20 + (k * 53) % (BW - 40), ey = y0 + 12 + (k * 29) % 30; D.rect(ex, ey, 3, 2, 'p'); D.rect(ex + 6, ey, 3, 2, 'p'); }
    const fy = y0 + 44 + Math.sin(t / 7) * 3; A.drawGlow(cx, fy + 8, 30, WARM.slice(1));
    D.spr((t >> 3) & 1 ? 'fl_dive' : 'fl_fall', cx - 7, fy); D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', cx + 6, fy + 8);
    const lp = (t % 70) / 70, ex = x0 + BW - 8 - Math.sin(lp * Math.PI) * 60; D.rect(ex + 6, y0 + 70, x0 + BW - ex, 4, 'A'); D.spr((t >> 2) & 1 ? 'eel0' : 'eel1', ex - 4, y0 + 66, { flip: true });
    D.spr((t >> 3) & 1 ? 'crab0' : 'crab1', x0 + 18 + Math.sin(t / 10) * 6, y0 + BH - 14);
    const dy = y0 + 4 + Math.abs(Math.sin(t / 25)) * 30; D.rect(x0 + 56, y0, 1, dy - y0, '9'); D.spr((t >> 3) & 1 ? 'dangler' : 'dangler1', x0 + 52, dy);
    D.spr((t >> 2) & 1 ? 'ember0' : 'ember1', x0 + BW - 60 + Math.sin(t / 6) * 10, y0 + 20 + Math.cos(t / 8) * 6);
  } else {
    // TUTORIAL: GLIM points, Flint throws, the lantern lights, OK!
    const ph = t % 150, fy = y0 + 52;
    lant(x0 + BW - 40, y0 + 46, ph > 70);
    A.drawGlow(x0 + 52, fy + 8, 14, WARM.slice(2)); D.spr(ph > 30 && ph < 44 ? 'fl_throw' : ph > 80 ? 'fl_cheer' : 'fl_stand', x0 + 40, fy);
    if (ph > 34 && ph < 72) { const q = (ph - 34) / 38, fx = x0 + 54 + q * (BW - 94 - 14), fyy = fy - Math.sin(q * Math.PI) * 30 + q * -4; A.drawGlow(fx, fyy, 12, WARM.slice(1)); D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', fx - 2, fyy - 4); }
    D.rect(x0 + 10, fy + 16, BW - 20, 2, '3');
    const gx = x0 + 70 + Math.sin(t / 10) * 4, gy = y0 + 12; A.drawGlow(gx + 3, gy + 3, 10, GLIMC); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', gx, gy);
    D.text(ph < 34 ? 'THROW IT!' : ph > 80 ? 'OK!' : '', gx + 14, gy - 2, ph > 80 ? 'C' : 'l', { sh: '0' });
  }
}

// the gap's rock edge (jagged, over the picture's edges)
function rockFrame() {
  const r = K.rnd(5);
  for (let x = BX - 6; x < BX + BW + 6; x += 4) { const a = Math.floor(r() * 5), b = Math.floor(r() * 5); D.rect(x, BY - 6, 4, 6 + a - 2, '2'); D.rect(x, BY + BH - b + 2, 4, b + 4, '2'); D.px(x + 1, BY + a - 2, '3'); }
  for (let y = BY - 6; y < BY + BH + 6; y += 4) { const a = Math.floor(r() * 5), b = Math.floor(r() * 5); D.rect(BX - 6, y, 6 + a - 2, 4, '2'); D.rect(BX + BW - b + 2, y, b + 4, 4, '2'); }
}

SL.install(G, {
  goLen: 56, rec: 'flare',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); if (g.onStart) g.onStart(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw(g, st) {
    const t = st.t, go = st.go, gf = st.gf, gg = D.g, rows = st.rows, sel = st.sel;
    D.clear('0');
    // the shaft wall, faint, creeping up
    const H = 640, wall = A.shaftArt(H), off = Math.floor((t * 0.25) % H);
    gg.globalAlpha = 0.22; gg.drawImage(wall, 0, -off); gg.drawImage(wall, 0, H - off); gg.globalAlpha = 1;
    // ---- title
    const tk = K.out(K.k(t, 0, 16));
    K.big('SELECT MODE', SW / 2, 8 - Math.round((1 - tk) * 30), Object.assign(A.FLAME(2), { a: 'c', fx: i => ({ dy: Math.round(Math.sin(t / 9 + i) * 0.6) }) }));
    // ---- the gap and the dive
    gg.save(); gg.beginPath(); gg.rect(BX, BY, BW, BH); gg.clip();
    dive(sel, t);
    if (st.since < 12) K.dim(SW, SH, '0', 16 * (1 - st.since / 12), BY, BY + BH);
    gg.restore();
    rockFrame();
    // ---- Flint's place: where the flare is (its warm light falls on the chosen slab)
    let fy = rowYf(st.cur) + BIG / 2 - 18;
    const fall = go ? K.inn(K.k(gf, 14, 44)) * 220 : 0, fx = RX - 14 + (go ? K.k(gf, 14, 30) * 10 : 0);
    const ly = fy + 16 + fall;
    if (ly < SH + 40) A.drawGlow(fx + 26, ly, 46 + Math.round(Math.sin(t / 5) * 2), ['f', 'f', 'e', '1']);
    // ---- the slabs on their ropes
    rows.forEach((r, i) => {
      const on = i === sel, e = st.enter(i), y = rowY(i, sel), h = on ? BIG : SMALL;
      let x = CX + Math.round((1 - e) * 200);
      if (go && !on) x += Math.round(K.inn(K.k(gf, 4, 26)) * 200);
      if (x > SW) return;
      // ropes up to the one above (the first to the rock)
      const top = i === 0 ? BY + BH + 6 : rowY(i - 1, sel) + (i - 1 === sel ? BIG : SMALL);
      for (const rx of [x + 16, x + CW - 17]) for (let yy = top; yy < y; yy++) { D.px(rx, yy, (yy >> 1) & 1 ? 'F' : 'd'); D.px(rx + 1, yy, (yy >> 1) & 1 ? 'd' : 'f'); }
      if (on) {
        const pk = K.back(st.pop), sc = 0.92 + 0.08 * pk;
        gg.save(); gg.translate(x + CW / 2, y + h / 2); gg.scale(sc, sc); gg.translate(-(x + CW / 2), -(y + h / 2));
        gg.drawImage(A.slab(CW, h, 'warm'), x, y);
        const flick = go && (gf >> 1) & 1;
        K.big(r.name, x + 10, y + 7, Object.assign(A.FLAME(2), { sp: -2, hi: flick ? 'l' : '7' }));
        D.text(r.l1, x + 10, y + 27, 'D', { sh: 'f' }); D.text(r.l2, x + 10, y + 37, 'G', { sh: 'f' });
        if (r.lv) SL.stars(x + CW - 34, y + 7, r.lv, 3, 'm', 'f');
        else SL.icon(st.done ? 'check' : 'book', x + CW - 17, y + 7, st.done ? 'C' : 'm', 'f');
        const b = r.board ? st.best(i) : 0; if (b) { D.text(D.num(b, 7), x + CW - 9, y + 18, 'l', { a: 'r', sh: 'f' }); SL.icon('crown', x + CW - 75, y + 18, 'm', 'n'); }
        A.embers(x + CW / 2, y + 2, t, 6, 40);
        gg.restore();
      } else {
        gg.drawImage(A.slab(CW - 24, h, 'cold'), x + 12, y);
        K.big(r.name, x + CW / 2, y + 7, Object.assign(A.STONE(1), { a: 'c' }));
        if (r.lv) for (let k = 0; k < r.lv; k++) D.px(x + 22 + k * 4, y + 10, '5');
      }
    });
    // ---- Flint on his rope with the flare, GLIM about him
    if (ly < SH + 30) {
      const sx = go ? fx : RX - 14, sy = Math.round(fy + fall), moving = st.since < 10;
      if (!go || gf < 14) { for (let yy = BY + BH + 6; yy < sy; yy++) D.px(RX, yy, (yy >> 1) & 1 ? 'F' : 'd'); }
      const pose = go ? (gf < 14 ? 'fl_cheer' : 'fl_dive') : moving ? 'fl_fall' : 'fl_stand';
      D.spr(pose, sx, sy, { s: 2 });
      D.spr((t >> 2) & 1 ? 'flare0' : 'flare1', sx + 24, sy + 12, { s: 2 });
      A.embers(sx + 28, sy + 10, t, 6, 8);
      if (go && gf > 14) for (let j = 0; j < 4; j++) D.rect(sx + 8 + j * 5, sy - 16 - j * 6, 2, 12, j & 1 ? 'n' : 'm');
      const gx = sx + 30 + Math.sin(t / 9) * 5, gy = sy - 10 + Math.cos(t / 7) * 4; A.drawGlow(gx + 3, gy + 3, 9, GLIMC); D.spr((t >> 2) & 1 ? 'glim0' : 'glim1', Math.round(gx), Math.round(gy));
    }
    if (go) {
      if (gf > 16) K.big('HERE WE GO!', SW / 2, 292, Object.assign(A.FLAME(2), { a: 'c', fx: i => { const k = K.k(gf, 16 + i * 2, 22 + i * 2); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -(1 - k) * 8 } : null; } }));
      if (gf > 36) K.dim(SW, Math.round(SH * K.out(K.k(gf, 36, 56))), '0', 16);
    } else SL.hint(SW / 2, SH - 14, 'n', t, 'A / START = GO', '0');
  },
});
})();
