/* PANCAKE TOWER — the mode select (claude/bitbox-pancake-spec.md §6, bitbox-spec §2「モード選択」).
   Café Fluffy's counter: the modes are dishes on menu cards — SHORT STACK (EASY), HOUSE STACK (NORMAL), SKY TOWER
   (ARCADE) and TRAINING. The chosen card lifts into the light with its stack steaming; Pom skates from card to card
   holding her plate up. Under them the order slip: what the mode is, BEST, the continues and the stars. Choosing: Bruno's
   ORDER UP! stamp and Pom skates off. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.PancakeArt, { PP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'pancake'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'SHORT STACK', l1: 'MORE HEARTS, MORE PATIENCE', l2: 'A STEADIER TOWER', lv: 1, cont: g.MODES.easy.cont, ink: 'mn2', n: 3 },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'HOUSE STACK', l1: 'THE FULL DAY AT THE CAFE', l2: 'FIVE PLACES TO SERVE', lv: 2, cont: g.MODES.normal.cont, ink: 'pk2', n: 6 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', tag: 'SKY TOWER', l1: 'NO CONTINUES', l2: 'FASTER THROWS, SHAKIER TOWERS', lv: 3, cont: g.MODES.arcade.cont, ink: 'rd2', n: 10 },
  { key: 'tut', name: 'TRAINING', tag: 'AFTER CLOSING', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY DOING', lv: 0, ink: 'gd2', n: 1 },
];
// a menu card, baked once per mode and lit/dark
const MCV = new Map();
function cardCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = MCV.get(key); if (c) return c;
  const w = 132, h = 176; c = BB.cv(w, h); const g = c.getContext('2d');
  H.rr(g, 2, 2, w - 4, h - 4, 10, 'wh2'); H.rr(g, 6, 6, w - 12, h - 12, 8, r.ink);
  H.rr(g, 10, 10, w - 20, h - 20, 6, 'wh2');
  // the picture: a plate with the mode's stack, a pat of butter and syrup
  H.rect(g, 14, 14, w - 28, 104, 'sb4'); for (let k = 0; k < 6; k++) H.rect(g, 14 + k * 17, 14, 8, 104, 'sb3');
  const cx = w / 2, by = 104;
  H.ell(g, cx, by + 4, 46, 10, 'mt1'); H.ell(g, cx, by + 2, 46, 9, 'mt3');
  const n = r.n, th = Math.min(9, 70 / n);
  for (let k = 0; k < n; k++) { const L = A.layer(r.key === 'tut' ? 'plain' : ['plain', 'plain', 'choco', 'plain', 'matcha', 'plain'][k % 6], 34, 0.3, th, k); g.drawImage(L, cx - L.ax, by - L.ay - k * th); }
  if (r.key === 'tut') { H.rect(g, cx + 16, by - 52, 4, 44, 'mt3'); H.ell(g, cx + 18, by - 56, 12, 6, 'mt2'); }
  else { const top = by - n * th - 4; H.ell(g, cx - 4, top, 10, 4, 'bt2'); H.rect(g, cx - 10, top - 6, 12, 6, 'bt3'); for (let k = 0; k < 3; k++) H.rect(g, cx - 24 + k * 22, top + 2, 4, 6 + k * 3, 'sy2'); }
  const o = D.use(g);
  try {
    D.text(r.name, w / 2, 124, PP[r.ink === 'wh2' ? 'br2' : 'br1'], { a: 'c', s: 2, sh: false });
    D.text(r.tag, w / 2, 144, PP.br3, { a: 'c', sh: false });
    D.text(r.lv ? '★'.repeat(r.lv) : 'FREE', w / 2, 158, PP.rd2, { a: 'c', sh: false });
  } finally { D.use(o); }
  let d = A.finish(c, Object.values(PP), PP.ink, 1);
  if (!lit) for (let k = 0; k < d.length; k++) { const p = d[k]; if (!p) continue; const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255; d[k] = A.pack([r0 * 0.4 + 18, g0 * 0.36 + 10, b0 * 0.4 + 22]); }
  c = A.toCanvas(d, w, h); MCV.set(key, c); return c;
}

SL.install(G, {
  rec: 'pancake', goLen: 60,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    g.backdrop(0, t, { sway: 0.3 }); K().dim(640, 480, PP.ink, 7);
    // the title on a neon sign
    const tk = outB(k01(t, 0, 16)), ty = -Math.round((1 - tk) * 60);
    D.rect(150, 10 + ty, 340, 52, PP.ink); D.rect(153, 13 + ty, 334, 46, PP.pk1); D.rect(158, 18 + ty, 324, 36, PP.pu0);
    K().big('PICK YOUR STACK', 320, 26 + ty, { s: 3, fill: [PP.white, PP.pk3, PP.pk2], ol: PP.ink, ow: 1, sh: PP.pk0, sd: 1, a: 'c' });
    const sw = 132, gap = 22, x0 = Math.round(320 - (n * sw + (n - 1) * gap) / 2), y0 = 76;
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      let x = x0 + i * (sw + gap), y = y0 + Math.round((1 - e) * 360);
      if (on) y -= Math.round(14 * outB(Math.min(1, st.pop)));
      if (go && !on) y += Math.round(k01(st.gf, 4, 30) * 400);
      const c = cardCv(i, r, on), rot = on ? Math.sin(t * 0.05) * 0.03 : ((i * 7) % 5 - 2) * 0.015;
      gg.save(); gg.translate(x + sw / 2, y + 88); gg.rotate(rot);
      gg.fillStyle = 'rgba(0,0,0,0.45)'; gg.fillRect(-sw / 2 + 6, -88 + 8, sw, 176);
      gg.drawImage(c, -sw / 2, -88);
      if (on) {
        SL.shine(-sw / 2 + 14, -88 + 14, sw - 28, 104, t, PP.white, 120, 5);
        for (let k = 0; k < 3; k++) { const p = ((t + k * 20) % 60) / 60; D.rect(-14 + k * 14 + Math.round(Math.sin(p * 6 + k) * 3), -88 + 40 - Math.round(p * 30), 2, 6, PP.white); }
      }
      if (on && go && st.gf >= 8) {
        const k = k01(st.gf, 8, 14), s = 1.8 - outB(k) * 0.8; gg.save(); gg.rotate(-0.3); gg.scale(s, s); gg.globalAlpha = Math.min(1, k * 2);
        gg.strokeStyle = PP.rd2; gg.lineWidth = 3; gg.strokeRect(-62, -20, 124, 40);
        const o = D.use(gg); try { D.text('ORDER UP!', 0, -8, PP.rd2, { a: 'c', s: 2, sh: false }); } finally { D.use(o); }
        gg.restore();
      }
      gg.restore();
      if (e >= 1 && !r.lv && st.done) D.text('CLEARED', x + sw / 2, y + 182, PP.gd3, { a: 'c', sh: PP.ink });
    });
    // Pom under the chosen card, skating from one to the next
    {
      const cx = x0 + st.cur * (sw + gap) + sw / 2, off = go ? k01(st.gf, 16, 50) : 0, lean = clamp((st.sel - st.cur) * 1.2, -1, 1);
      const c = A.pom({ lean, leg: (Math.abs(st.sel - st.cur) > 0.05 || off > 0) ? (t >> 2) & 3 : 0, pose: off > 0.1 ? 'cheer' : '', ph: (t * 0.03) % 1 });
      const s = 0.5, px = cx + off * off * 600, py = 334;
      gg.drawImage(c, Math.round(px - A.PX * s), Math.round(py - A.PY * s), Math.round(c.width * s), Math.round(c.height * s));
      if (off <= 0.1) { const [hx, hy] = A.handAt(Math.round(lean * 4) / 4); const p = A.plate(17, 0.32); gg.drawImage(p, Math.round(px + (hx - A.PX) * s - p.ax), Math.round(py + (hy - A.PY) * s - p.ay)); }
    }
    // the order slip
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 340 + Math.round((1 - ek) * 200), w = 500, h = 92;
      D.rect(x - 3, y - 3, w + 6, h + 6, PP.ink); D.rect(x, y, w, h, PP.wh2); D.rect(x, y, w, 4, PP.rd2);
      for (let yy = y + 34; yy < y + h - 6; yy += 22) D.rect(x + 12, yy + 16, w - 24, 1, PP.sb3);
      D.text('ORDER SLIP', x + 14, y + 10, PP.br3, { sh: false }); D.text('NO.' + String(st.sel + 1).padStart(3, '0'), x + w - 14, y + 10, PP.rd2, { a: 'r', sh: false });
      K().big(r.name, x + 14, y + 26, { s: 3, fill: [PP[r.ink], PP[r.ink]], ol: PP.ink, ow: 1, a: 'l' });
      D.text(r.l1, x + 240, y + 30, PP.br1, { sh: false }); D.text(r.l2, x + 240, y + 46, PP.br3, { sh: false });
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)).padStart(8, '0'), x + 14, y + 68, PP.pk1, { s: 2, sh: false }); D.text(r.cont ? 'CONTINUE X ' + r.cont : 'NO CONTINUE', x + w - 14, y + 72, PP.rd2, { a: 'r', sh: false }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'FIRST DAY? START HERE!', x + 14, y + 70, st.done ? PP.gr1 : PP.rd2, { s: 2, sh: false });
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 448, PP.gd3, { a: 'c', s: 2, sh: PP.ink });
    if (go) K().dim(640, 480, PP.ink, 16 * k01(st.gf, 40, 60));
    if (S.tutDone > 0) { S.tutDone--; K().big('TRAINING CLEAR!', 320, 230, G.BIG('gold', 5, { a: 'c' })); }
  },
});
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
