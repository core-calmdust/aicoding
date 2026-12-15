/* CART RUSH — the mode select (claude/bitbox-cart-spec.md §6, bitbox-spec §2「モード選択」).
   The lamp room at the pithead: the modes are the miners' brass tally tags hanging on their hooks — DAY SHIFT (EASY),
   NIGHT SHIFT (NORMAL), DEEP SHIFT (HARD) and PRACTICE SPUR (TRAINING). The chosen tag swings off its hook into the
   lamplight and shines; the others hang dark. Pico flutters from tag to tag. Under them the shift card: what the mode
   is, BEST, the continues and the picks. Choosing: the tag is punched ON SHIFT and the helmet lamp sweeps over it.
   Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.CartArt, F = window.CartFaces, R = window.CartRender, { BP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'cart'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'DAY SHIFT', l1: 'MORE TIME ON THE FUSE', l2: 'PICO CALLS EVERY HAZARD', lv: 1, cont: g.MODES.easy.cont, met: ['cu1', 'cu2', 'cu3'], ink: 'cu1' },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'NIGHT SHIFT', l1: 'THE FULL RUN TO THE LODE', l2: 'FIVE SHAFTS', lv: 2, cont: g.MODES.normal.cont, met: ['gd0', 'gd1', 'gd2'], ink: 'gd0' },
  { key: 'hard', board: 'hard', name: 'HARD', tag: 'DEEP SHIFT', l1: 'LESS TIME, NO HINTS', l2: 'FOR OLD HANDS', lv: 3, cont: g.MODES.hard.cont, met: ['fe1', 'fe3', 'fe5'], ink: 'rd1' },
  { key: 'tut', name: 'TRAINING', short: 'LESSON', tag: 'PRACTICE', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN THE RAILS BY RIDING', lv: 0, met: ['em0', 'em1', 'em2'], ink: 'em0' },
];
// a brass tally tag, baked once per mode, lit or dark: a round-topped plate with the hook hole, the number punched in
const SC = new Map();
function tagCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = SC.get(key); if (c) return c;
  const w = 124, h = 176; c = BB.cv(w, h); const g = c.getContext('2d');
  const [m0, m1, m2] = r.met;
  // the plate: a rounded top, bevelled
  g.beginPath(); g.moveTo(6, 40); g.quadraticCurveTo(6, 6, w / 2, 6); g.quadraticCurveTo(w - 6, 6, w - 6, 40); g.lineTo(w - 6, h - 10); g.quadraticCurveTo(w - 6, h - 4, w - 14, h - 4); g.lineTo(14, h - 4); g.quadraticCurveTo(6, h - 4, 6, h - 10); g.closePath(); H.fill(g, m0);
  g.beginPath(); g.moveTo(10, 40); g.quadraticCurveTo(10, 10, w / 2, 10); g.quadraticCurveTo(w - 10, 10, w - 10, 40); g.lineTo(w - 10, h - 12); g.lineTo(10, h - 12); g.closePath(); H.fill(g, m1);
  H.curve(g, [14, 60, 16, 22, w / 2, 14], m2, 3);
  // the hook hole
  H.ell(g, w / 2, 24, 9, 9, m0); H.ell(g, w / 2, 24, 6, 6, 'ink');
  // the picture: a little scene in relief
  const cx = w / 2, cy = 76;
  H.ell(g, cx, cy, 32, 32, m0); H.ell(g, cx, cy, 29, 29, m2); H.ell(g, cx, cy + 2, 27, 27, m1);
  if (r.key === 'easy') { H.ell(g, cx, cy - 4, 12, 12, 'gd3'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; H.line(g, [cx + Math.cos(a) * 15, cy - 4 + Math.sin(a) * 15, cx + Math.cos(a) * 20, cy - 4 + Math.sin(a) * 20], 'gd3', 2.4); } H.rect(g, cx - 22, cy + 12, 44, 4, m0); }
  if (r.key === 'normal') { H.ell(g, cx + 4, cy - 4, 13, 13, 'cream'); H.ell(g, cx + 10, cy - 8, 12, 12, m1); for (const [x, y] of [[cx - 14, cy - 12], [cx - 8, cy + 8], [cx + 14, cy + 10]]) H.star(g, x, y, 3, 'cream'); }
  if (r.key === 'hard') { H.line(g, [cx - 16, cy + 16, cx + 12, cy - 12], 'wd3', 4); g.beginPath(); g.moveTo(cx - 2, cy - 22); g.quadraticCurveTo(cx + 18, cy - 24, cx + 24, cy - 6); g.lineTo(cx + 18, cy - 6); g.quadraticCurveTo(cx + 12, cy - 16, cx, cy - 16); g.closePath(); H.fill(g, 'fe4'); A.gem(g, cx - 12, cy + 2, 7, 'rb', 'round'); }
  if (r.key === 'tut') { for (const sd of [-1, 1]) H.line(g, [cx + sd * 6, cy + 20, cx + sd * 14, cy - 18], 'fe4', 3); for (let k = 0; k < 4; k++) H.rect(g, cx - 18 + k, cy + 14 - k * 9, 36 - k * 2, 3, 'wd3'); H.star(g, cx, cy - 22, 6, 'gd3'); }
  const o = D.use(g);
  try {
    D.text(r.short || r.name, w / 2, 118, BP[r.ink], { a: 'c', s: 2 });   // (the tag is 104 dots inside: TRAINING would run off it)
    D.text(r.tag, w / 2, 140, BP[r.ink], { a: 'c' });
    D.text(r.lv ? 'NO.' + String(r.lv * 7).padStart(2, '0') : 'NO.00', w / 2, 154, BP[m0], { a: 'c' });
  } finally { D.use(o); }
  let d = A.finish(c, A.ALL, BP.ink, 1, false);
  if (!lit) for (let k = 0; k < d.length; k++) { const p = d[k]; if (!p) continue; const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255; d[k] = A.pack([r0 * 0.36 + 6, g0 * 0.34 + 6, b0 * 0.36 + 10]); }
  c = A.toCanvas(d, w, h); SC.set(key, c); return c;
}

SL.install(G, {
  rec: 'cart', goLen: 60,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'hard'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    gg.drawImage(F.scene('office'), 0, 0); K().dim(640, 480, BP.ink, 8);
    // the board the tags hang on
    gg.fillStyle = BP.ink; gg.fillRect(30, 88, 580, 18); gg.fillStyle = BP.wd3; gg.fillRect(32, 90, 576, 14); gg.fillStyle = BP.wd5; gg.fillRect(32, 90, 576, 2);
    // the title on an iron plate
    const tk = outB(k01(t, 0, 16)), ty = -Math.round((1 - tk) * 70);
    gg.fillStyle = BP.ink; gg.fillRect(150, 10 + ty, 340, 52); gg.fillStyle = BP.fe2; gg.fillRect(153, 13 + ty, 334, 46); gg.fillStyle = BP.fe1; gg.fillRect(158, 18 + ty, 324, 36);
    K().big('PICK YOUR SHIFT', 320, 26 + ty, { s: 3, fill: [BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 1, sh: BP.ink, sd: 1, a: 'c' });
    const sw = 124, gap = 22, x0 = Math.round(320 - (n * sw + (n - 1) * gap) / 2), y0 = 96;
    // the helmet lamp's beam on the chosen tag
    { const cx = x0 + st.cur * (sw + gap) + sw / 2; gg.save(); gg.globalCompositeOperation = 'lighter'; gg.globalAlpha = 0.45 + (go ? 0.3 * Math.sin(st.gf * 0.5) : 0); gg.drawImage(R.glowCv(BP.f4, 64), cx - 130, y0 - 30, 260, 260); gg.restore(); }
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      const x = x0 + i * (sw + gap), y = y0 - Math.round((1 - e) * 300);
      let rot = on ? Math.sin(t * 0.07) * 0.06 * Math.exp(-st.pop * 0.5) + Math.sin(t * 0.05) * 0.02 : Math.sin(t * 0.02 + i) * 0.01;
      if (go && !on) rot = Math.sin(st.gf * 0.3 + i) * 0.1 * (1 - k01(st.gf, 20, 50));
      const c = tagCv(i, r, on);
      // the hook
      gg.fillStyle = BP.ink; gg.fillRect(x + sw / 2 - 3, y - 4, 6, 26); gg.fillStyle = BP.fe4; gg.fillRect(x + sw / 2 - 2, y - 3, 4, 24);
      gg.save(); gg.translate(x + sw / 2, y + 16); gg.rotate(rot);
      if (on) gg.translate(0, Math.round(-8 * outB(Math.min(1, st.pop))));
      gg.fillStyle = 'rgba(0,0,0,0.45)'; gg.fillRect(-sw / 2 + 8, -8, sw - 4, 170);
      gg.drawImage(c, -sw / 2, -24);
      if (on) SL.shine(-sw / 2 + 12, -14, sw - 24, 150, t, BP.white, 120, 5);
      if (on && go && st.gf >= 8) { const k = k01(st.gf, 8, 14), s = 1.8 - outB(k) * 0.8; gg.save(); gg.rotate(-0.3); gg.translate(0, 70); gg.scale(s, s); gg.globalAlpha = Math.min(1, k * 2); gg.drawImage(F.stamp('ON SHIFT', BP.rd2, 140, 48), -70, -24); gg.restore(); }
      gg.restore();
      if (e >= 1) { if (r.lv) for (let s2 = 0; s2 < 3; s2++) gg.drawImage(FXg(s2 < r.lv ? 'rb' : 'off'), x + sw / 2 - 30 + s2 * 20, y + 178); else if (st.done) D.text('CLEARED', x + sw / 2, y + 184, BP.em3, { a: 'c', sh: BP.ink }); }
    });
    // Pico over the chosen tag
    {
      const cx = x0 + st.cur * (sw + gap) + sw / 2, fly = go ? k01(st.gf, 16, 50) : 0;
      const by = 74 - Math.round(fly * fly * 200) + Math.round(Math.sin(t * 0.1) * 3);
      gg.drawImage(A.bird(Math.abs(st.sel - st.cur) > 0.05 || fly > 0 ? 'flap' : (t % 120 < 60 ? 'sing' : ''), (t >> 2) & 1), Math.round(cx - 20), Math.round(by - 30));
    }
    // the shift card
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 318 + Math.round((1 - ek) * 200), w = 500, h = 106;
      gg.fillStyle = BP.ink; gg.fillRect(x - 3, y - 3, w + 6, h + 6); gg.fillStyle = BP.cream; gg.fillRect(x, y, w, h);
      gg.fillStyle = BP.cream2; for (let yy = y + 34; yy < y + h - 6; yy += 22) gg.fillRect(x + 12, yy + 16, w - 24, 1);
      for (let k = 0; k < 6; k++) { gg.fillStyle = BP.ink; gg.fillRect(x + w - 30, y + 10 + k * 15, 8, 8); gg.fillStyle = k < (r.lv || 0) * 2 ? BP.wd1 : BP.cream2; gg.fillRect(x + w - 29, y + 11 + k * 15, 6, 6); }
      D.text('SHIFT CARD', x + 14, y + 10, BP.wd2); D.text('NO.' + String(st.sel + 1).padStart(3, '0'), x + w - 44, y + 10, BP.rd2, { a: 'r' });
      K().big(r.name, x + 14, y + 26, { s: 3, fill: [BP[r.ink], BP[r.ink]], a: 'l' });
      D.text(r.l1, x + 170, y + 30, BP.wd1, { s: 1 }); D.text(r.l2, x + 170, y + 46, BP.wd2);
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)).padStart(8, '0'), x + 14, y + 76, BP.wd1, { s: 2 }); D.text('CONTINUE X ' + r.cont, x + w - 44, y + 80, BP.rd2, { a: 'r' }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'FIRST RIDE? START HERE!', x + 14, y + 78, st.done ? BP.em1 : BP.rd2, { s: 2 });
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 448, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
    if (go) K().dim(640, 480, BP.ink, 16 * k01(st.gf, 40, 60));
    if (S.tutDone && t < 150) K().big('TRAINING CLEAR!', 320, 230, { s: 5, fill: [BP.gd4, BP.gd3, BP.gd2], ol: BP.ink, ow: 2, sh: BP.ink, sd: 3, a: 'c' });
  },
});
// small gems for the difficulty marks
const GC = {};
function FXg(k) {
  if (GC[k]) return GC[k];
  const c = BB.cv(18, 18), g = c.getContext('2d');
  if (k === 'off') { H.ell(g, 9, 9, 6, 6, 'fe1'); H.ell(g, 8, 8, 3, 3, 'fe2'); } else A.gem(g, 9, 9, 7, k, 'round');
  return GC[k] = A.toCanvas(A.finish(c, A.ALL, BP.ink, 1, false), 18, 18);
}
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
