/* GHOST TAXI — the mode select (claude/bitbox-taxi-spec.md §6, bitbox-spec §2「モード選択」).
   The Ghost Cab Office at night: the modes are four roof signs on the counter — SHORT HAUL (EASY), NIGHT SHIFT
   (NORMAL), GRAVEYARD SHIFT (HARD) and DRIVING SCHOOL (TRAINING). The chosen sign lifts and lights up (its lamp on,
   a sheen across it); the others stand dark. Hinoko floats over the chosen sign and drifts from sign to sign. Under
   them the dispatch slip: what the mode is, BEST, the continues and the stars. Choosing: Moira's DISPATCHED stamp
   thumps onto the slip and Hinoko shoots up out of the picture. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.TaxiArt, F = window.TaxiFaces, R = window.TaxiRender, { TP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'taxi'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'SHORT HAUL', l1: 'MORE TIME ON THE CLOCK', l2: 'SLOWER CANDLES, LESS TRAFFIC', lv: 1, cont: g.MODES.easy.cont, lamp: 'gh2', dark: 'gh0' },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'NIGHT SHIFT', l1: 'THE WHOLE NIGHT', l2: 'FIVE DISTRICTS', lv: 2, cont: g.MODES.normal.cont, lamp: 'cb4', dark: 'cb1' },
  { key: 'hard', board: 'hard', name: 'HARD', tag: 'GRAVEYARD SHIFT', l1: 'LESS TIME, MORE IN THE WAY', l2: 'FOR EXPERT DRIVERS', lv: 3, cont: g.MODES.hard.cont, lamp: 'rd4', dark: 'rd1' },
  { key: 'tut', name: 'TRAINING', tag: 'DRIVING SCHOOL', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY DRIVING', lv: 0, lamp: 'vi4', dark: 'vi1' },
];
// a roof sign, baked once per mode and lit/dark: the lamp box with the mode's picture, the chequered base
const SC = new Map();
function signCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = SC.get(key); if (c) return c;
  const w = 132, h = 168; c = BB.cv(w, h); const g = c.getContext('2d');
  const L = lit ? TP[r.lamp] : TP[r.dark];
  // the lamp box: trapezoid, the glass, a dark frame
  H.poly(g, [10, 120, 18, 12, w - 18, 12, w - 10, 120], 'ink:2'); H.poly(g, [16, 114, 22, 18, w - 22, 18, w - 16, 114], L);
  H.poly(g, [16, 114, 22, 18, 40, 18, 34, 114], lit ? 'white' : r.dark === 'gh0' ? 'ghost:4' : 'ink:1');
  // the picture on the glass
  const cx = w / 2, cy = 70;
  g.globalAlpha = lit ? 1 : 0.55;
  if (r.key === 'easy') { H.ell(g, cx, cy + 24, 40, 8, 'ink:1'); H.poly(g, [cx - 30, cy + 20, cx - 6, cy - 20, cx + 6, cy - 20, cx + 30, cy + 20], 'stone:3'); H.rect(g, cx - 1, cy - 14, 2, 8, 'gold:1'); H.rect(g, cx - 2, cy + 2, 4, 10, 'gold:1'); H.ell(g, cx + 16, cy - 26, 8, 8, 'moon:1'); }
  if (r.key === 'normal') { H.ell(g, cx + 18, cy - 24, 12, 12, 'moon:1'); H.ell(g, cx + 22, cy - 27, 10, 10, L); H.rect(g, cx - 26, cy, 52, 14, 'ink:1'); H.poly(g, [cx - 18, cy, cx - 10, cy - 12, cx + 12, cy - 12, cx + 20, cy], 'ink:1'); H.ell(g, cx - 14, cy + 16, 6, 6, 'ink:2'); H.ell(g, cx + 14, cy + 16, 6, 6, 'ink:2'); H.rect(g, cx - 4, cy - 18, 8, 6, 'ghost:3'); }
  if (r.key === 'hard') { for (const [dx, hh] of [[-26, 30], [0, 40], [24, 28]]) { H.rect(g, cx + dx - 8, cy + 20 - hh, 16, hh, 'stone:2'); H.ell(g, cx + dx, cy + 20 - hh, 8, 7, 'stone:2'); H.rect(g, cx + dx - 1, cy + 24 - hh, 2, 10, 'ink:1'); H.rect(g, cx + dx - 4, cy + 27 - hh, 8, 2, 'ink:1'); } H.ell(g, cx, cy + 24, 44, 6, 'ink:1'); H.ell(g, cx - 34, cy - 26, 6, 8, 'ghost:2'); }
  if (r.key === 'tut') { H.poly(g, [cx - 14, cy + 22, cx - 4, cy - 24, cx + 4, cy - 24, cx + 14, cy + 22], 'lamp:3'); H.rect(g, cx - 10, cy - 6, 20, 6, 'white'); H.rect(g, cx - 12, cy + 8, 24, 6, 'white'); H.rect(g, cx - 18, cy + 20, 36, 6, 'ink:1'); H.rect(g, cx + 20, cy - 24, 22, 22, 'white'); H.rect(g, cx + 22, cy - 22, 18, 18, 'red:2'); H.rect(g, cx + 28, cy - 18, 4, 12, 'white'); H.rect(g, cx + 28, cy - 10, 10, 4, 'white'); }
  g.globalAlpha = 1;
  // the chequered base and the mounting
  for (let k = 0; k < 14; k++) for (let rr = 0; rr < 2; rr++) H.rect(g, 8 + k * 8.4, 120 + rr * 7, 8.4, 7, (k + rr) & 1 ? 'ink:2' : lit ? 'white' : 'stone:3');
  H.rect(g, 20, 134, w - 40, 6, 'chrome:3'); H.rect(g, 30, 140, 8, 10, 'chrome:4'); H.rect(g, w - 38, 140, 8, 10, 'chrome:4');
  const o = D.use(g);
  try { D.text(r.name, w / 2, 150, lit ? TP.white : TP.st4, { a: 'c', s: 2, sh: TP.ink }); }
  finally { D.use(o); }
  c = A.toCanvas(A.finish(c, A.ALL, TP.ink, 1), w, h); SC.set(key, c); return c;
}

SL.install(G, {
  rec: 'taxi', goLen: 60,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'hard'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    gg.drawImage(F.scene('office'), 0, 0); K().dim(640, 480, TP.ink, 7);
    const tk = outB(k01(t, 0, 16));
    gg.fillStyle = TP.ink; gg.fillRect(150, 10 - Math.round((1 - tk) * 60), 340, 52);
    gg.fillStyle = TP.cb2; gg.fillRect(153, 13 - Math.round((1 - tk) * 60), 334, 46); gg.fillStyle = TP.ink2; gg.fillRect(158, 18 - Math.round((1 - tk) * 60), 324, 36);
    K().big('SELECT SHIFT', 320, 26 - Math.round((1 - tk) * 60), { s: 3, fill: [TP.cb5, TP.cb4, TP.cb3], ol: TP.ink, ow: 1, sh: TP.ink, sd: 1, a: 'c' });
    const sw = 132, gap = 22, x0 = Math.round(320 - (n * sw + (n - 1) * gap) / 2), y0 = 112;
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      let x = x0 + i * (sw + gap), y = y0 + Math.round((1 - e) * 360);
      if (on) y -= Math.round(14 * outB(Math.min(1, st.pop)));
      if (go && !on) y += Math.round(k01(st.gf, 4, 30) ** 3 * 400);
      const c = signCv(i, r, on);
      if (on) { gg.save(); gg.globalCompositeOperation = 'lighter'; gg.globalAlpha = 0.45 + 0.1 * Math.sin(t * 0.15); gg.drawImage(R.glowCv(TP[r.lamp], 64), x - 30, y - 30, sw + 60, 170); gg.restore(); }
      gg.fillStyle = 'rgba(0,0,0,0.45)'; gg.fillRect(x + 8, y + 8, sw - 4, 160);
      gg.drawImage(c, x, y);
      if (on) SL.shine(x + 16, y + 18, sw - 32, 96, t, TP.white, 120, 5);
      if (e >= 1) { if (r.lv) for (let s2 = 0; s2 < 3; s2++) K().big('★', x + sw / 2 - 26 + s2 * 18, y + 176, { s: 2, fill: s2 < r.lv ? [TP.gd3, TP.gd2] : [TP.st2], a: 'c' }); else if (st.done) D.text('CLEARED', x + sw / 2, y + 180, TP.gd2, { a: 'c', sh: TP.ink }); }
    });
    // Hinoko over the chosen sign
    {
      const cx = x0 + st.cur * (sw + gap) + sw / 2, fly = go ? k01(st.gf, 16, 50) : 0, wy = 84 - Math.round(fly * fly * 220) + Math.round(Math.sin(t * 0.08) * 4);
      gg.save(); gg.globalCompositeOperation = 'lighter'; gg.globalAlpha = 0.5; gg.drawImage(R.glowCv(TP.lp3, 64), cx - 40, wy - 34, 80, 80); gg.restore();
      gg.imageSmoothingEnabled = false; gg.drawImage(F.hinoko((t >> 3) & 1), cx - 22, wy - 26, 44, 48);
      if (fly > 0) for (let k = 1; k < 16; k++) D.rect(cx + Math.sin(k * 1.3 + t * 0.4) * 4, wy + 26 + k * 9 * fly, 3, 3, k % 3 ? TP.lp3 : TP.gd3);
    }
    // the dispatch slip
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 320 + Math.round((1 - ek) * 200), w = 500, h = 104;
      gg.fillStyle = TP.ink; gg.fillRect(x - 3, y - 3, w + 6, h + 6); gg.fillStyle = TP.cream; gg.fillRect(x, y, w, h);
      gg.fillStyle = TP.cream2; for (let yy = y + 34; yy < y + h - 6; yy += 22) gg.fillRect(x + 12, yy + 16, w - 24, 1);
      for (let k = 0; k < w / 10; k++) { gg.fillStyle = k & 1 ? TP.ink : TP.cb3; gg.fillRect(x + k * 10, y, 10, 4); }
      D.text('DISPATCH SLIP', x + 14, y + 12, TP.wd2, { sh: false }); D.text(r.tag, x + w - 14, y + 12, TP.rd3, { a: 'r', sh: false });
      K().big(r.name, x + 14, y + 28, { s: 3, fill: [TP[r.dark], TP[r.dark]], a: 'l' });
      { const lx = x + Math.max(170, 14 + r.name.length * 24 + 18); D.text(r.l1, lx, y + 32, TP.wd1, { sh: false }); D.text(r.l2, lx, y + 48, TP.wd2, { sh: false }); }
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)).padStart(8, '0'), x + 14, y + 76, TP.vi2, { s: 2, sh: false }); D.text('CONTINUE X ' + r.cont, x + w - 14, y + 80, TP.rd3, { a: 'r', sh: false }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'NEW DRIVER? START HERE!', x + 14, y + 78, st.done ? TP.gr1 : TP.rd3, { s: 2, sh: false });
      if (go && st.gf >= 8) { const k = k01(st.gf, 8, 14), s = 1.8 - outB(k) * 0.8; gg.save(); gg.translate(x + w - 120, y + 60); gg.rotate(-0.2); gg.scale(s, s); gg.globalAlpha = Math.min(1, k * 2); gg.drawImage(F.stamp('DISPATCHED', TP.rd3, 190, 50), -95, -25); gg.restore(); }
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 448, TP.cb4, { a: 'c', s: 2, sh: TP.ink });
    if (go) K().dim(640, 480, TP.ink, 16 * k01(st.gf, 40, 60));
    if (S.tutDone > 0) { S.tutDone--; K().big('TRAINING CLEAR!', 320, 230, { s: 5, fill: [TP.cb5, TP.cb4, TP.cb3], ol: TP.ink, ow: 2, sh: TP.ink, sd: 3, a: 'c' }); }
  },
});
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
