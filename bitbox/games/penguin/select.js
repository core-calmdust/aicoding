/* PENGUIN SLIDER — the mode select (claude/bitbox-penguin-spec.md §6, bitbox-spec §2「モード選択」).
   The summit's trail signs, as on a ski slope: EASY is the green circle, NORMAL the blue square, HARD the black diamond
   and TRAINING the school's flag. The signs stand in the snow at the top of the canyon; the chosen one lifts and a sheen
   runs over it, Pino waddles from sign to sign. Choosing: he flops onto his belly and slides away down the slope.
   Under the signs the trail board: what the mode is, BEST, the continues. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.PenguinArt, { BP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'penguin'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'GREEN RUN', l1: 'A SLOWER AVALANCHE', l2: 'JUMP HELP ON EVERY COURSE', lv: 1, cont: g.MODES.easy.cont, sym: 'circle', c1: 'gn2', c0: 'gn1' },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'BLUE RUN', l1: 'THE WHOLE CANYON', l2: 'FIVE COURSES TO THE SEA', lv: 2, cont: g.MODES.normal.cont, sym: 'square', c1: 'bu2', c0: 'bu1' },
  { key: 'hard', board: 'hard', name: 'HARD', tag: 'BLACK RUN', l1: 'A FASTER AVALANCHE', l2: 'FOR EXPERT BELLIES', lv: 3, cont: g.MODES.hard.cont, sym: 'diamond', c1: 'ink3', c0: 'ink' },
  { key: 'tut', name: 'TRAINING', tag: 'SLIDING SCHOOL', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN BY SLIDING', lv: 0, sym: 'flag', c1: 'ye2', c0: 'ye1' },
];
// a trail sign: a white enamel plate on a post, the symbol, the name; baked lit and dark
const SC = new Map();
function signCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = SC.get(key); if (c) return c;
  const w = 128, h = 190; c = BB.cv(w, h); const g = c.getContext('2d');
  // the post, then the plate with a rolled rim and two bolts
  H.rect(g, w / 2 - 6, 110, 12, 80, 'wd1'); H.rect(g, w / 2 - 4, 110, 4, 80, 'wd3');
  H.rect(g, 6, 6, w - 12, 128, 'ink2'); H.rect(g, 8, 8, w - 16, 124, 'sn4'); H.rect(g, 12, 12, w - 24, 116, 'white');
  for (const bx of [18, w - 18]) { H.ell(g, bx, 18, 3, 3, 'sn1'); }
  // the symbol
  const cx = w / 2, cy = 58;
  if (r.sym === 'circle') { H.ell(g, cx, cy, 30, 30, r.c0); H.ell(g, cx - 6, cy - 6, 14, 14, r.c1); }
  if (r.sym === 'square') { H.rect(g, cx - 28, cy - 28, 56, 56, r.c0); H.rect(g, cx - 24, cy - 24, 26, 26, r.c1); }
  if (r.sym === 'diamond') { H.poly(g, [cx, cy - 36, cx + 34, cy, cx, cy + 36, cx - 34, cy], r.c0); H.poly(g, [cx, cy - 28, cx + 12, cy - 12, cx, cy - 4, cx - 12, cy - 12], 'ink3'); }
  if (r.sym === 'flag') { H.rect(g, cx - 22, cy - 32, 5, 64, 'wd2'); H.poly(g, [cx - 17, cy - 30, cx + 30, cy - 18, cx - 17, cy - 4], r.c0); H.poly(g, [cx - 17, cy - 30, cx + 14, cy - 22, cx - 17, cy - 16], r.c1); H.ell(g, cx + 8, cy + 18, 12, 10, 'pg1'); H.ell(g, cx + 12, cy + 18, 6, 6, 'bl2'); H.poly(g, [cx + 16, cy + 17, cx + 24, cy + 19, cx + 16, cy + 21], 'or2'); }
  // snow piled on the top edge
  H.blob(g, [2, 10, 20, 0, 60, 2, 100, 0, w - 2, 8, w - 8, 14, 60, 10, 8, 14], 'white');
  const o = D.use(g);
  try {
    D.text(r.name, w / 2, 98, BP[r.c0 === 'ink' ? 'ink' : r.c0], { a: 'c', s: 2 });
    D.text(r.tag, w / 2, 118, BP.sn0, { a: 'c' });
  } finally { D.use(o); }
  let d = A.finish(c, Object.values(BP), BP.ink, 1);
  if (!lit) for (let k = 0; k < d.length; k++) { const p = d[k]; if (!p) continue; const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255; d[k] = A.pack([r0 * 0.36 + 6, g0 * 0.4 + 12, b0 * 0.5 + 34]); }
  c = A.toCanvas(d, w, h); SC.set(key, c); return c;
}

SL.install(G, {
  rec: 'penguin', goLen: 64,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'hard'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    gg.drawImage(g.courseView(0, 6, { up: 7, hor: 190 }), 0, 0); g.shade(0.42);
    // falling snow
    for (let k = 0; k < 30; k++) { const hh = q => ((Math.imul(k * 7 + q, 2654435761) >>> 8) & 1023) / 1024; D.rect((hh(1) * 660 + t * 0.4) % 650 - 5, (hh(2) * 500 + t * (0.6 + hh(3))) % 490 - 5, 2, 2, BP.white); }
    const tk = outB(k01(t, 0, 16));
    K().big('CHOOSE YOUR RUN', 320, 18 - Math.round((1 - tk) * 60), { s: 4, fill: [BP.white, BP.ic6, BP.ic5, BP.ic4], ol: BP.ink, ow: 2, sh: BP.ink, sd: 2, a: 'c', ital: 3 });
    const sw = 128, gap = 22, x0 = Math.round(320 - (n * sw + (n - 1) * gap) / 2), y0 = 92;
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      let x = x0 + i * (sw + gap), y = y0 + Math.round((1 - e) * 360);
      if (on) y -= Math.round(12 * outB(Math.min(1, st.pop)));
      if (go && !on) y += Math.round(k01(st.gf, 4, 30) * 400);
      const c = signCv(i, r, on), rot = on ? Math.sin(t * 0.06) * 0.03 : ((i * 7) % 5 - 2) * 0.025;
      gg.save(); gg.translate(x + sw / 2, y + 190); gg.rotate(rot);
      gg.drawImage(c, -sw / 2, -190);
      if (on) SL.shine(-sw / 2 + 12, -190 + 12, sw - 24, 116, t, BP.white, 110, 5);
      gg.restore();
      // the stars over each sign
      if (e >= 1) { if (r.lv) for (let s2 = 0; s2 < 3; s2++) K().big('★', x + sw / 2 - 26 + s2 * 18, y - 22, { s: 2, fill: s2 < r.lv ? [BP.ye3, BP.ye2] : [BP.sn1], a: 'c', ol: BP.ink, ow: 1 }); else if (st.done) D.text('CLEARED', x + sw / 2, y - 18, BP.ye2, { a: 'c', sh: BP.ink }); }
    });
    // Pino waddles under the chosen sign; when chosen he flops on his belly and slides down off the screen
    {
      const cx = x0 + st.cur * (sw + gap) + sw / 2, gk = go ? k01(st.gf, 10, 60) : 0;
      if (gk <= 0) { const c = A.pinoStand((t * 0.05) % 1); gg.drawImage(c, Math.round(cx - 60 + 30), Math.round(y0 + 246 - 116)); }
      else { const c = A.pino(0, (t * 0.1) % 1, 'tuck', 0, 0), y = y0 + 236 + gk * gk * 300; gg.drawImage(c, Math.round(cx + 34 - A.PX), Math.round(y - A.PY)); for (let k = 1; k < 10; k++) D.rect(cx + 34 + Math.sin(k * 2.1) * 6, y - 20 - k * 8, 3, 3, BP.white); }
    }
    // the trail board
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 344 + Math.round((1 - ek) * 200), w = 500, h = 86;
      gg.fillStyle = BP.ink; gg.fillRect(x - 3, y - 3, w + 6, h + 6); gg.fillStyle = BP.wd2; gg.fillRect(x, y, w, h);
      for (let yy = y + 6; yy < y + h; yy += 20) { gg.fillStyle = BP.wd1; gg.fillRect(x, yy + 14, w, 2); }
      gg.fillStyle = BP.white; gg.fillRect(x, y, w, 4);
      K().big(r.name, x + 16, y + 14, { s: 3, fill: [BP.white, BP.sn4], ol: BP.ink, ow: 1, sh: BP.ink, sd: 1, a: 'l' });
      D.text(r.l1, x + 186, y + 16, BP.cream, { sh: BP.ink }); D.text(r.l2, x + 186, y + 32, BP.cream2, { sh: BP.ink });
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)).padStart(8, '0'), x + 16, y + 60, BP.ye3, { s: 2, sh: BP.ink }); D.text('CONTINUE X ' + r.cont, x + w - 16, y + 64, BP.rd4, { a: 'r', sh: BP.ink }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'FIRST TIME? START HERE!', x + 16, y + 60, BP.ye3, { s: 2, sh: BP.ink });
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 456, BP.ye2, { a: 'c', s: 2, sh: BP.ink });
    if (go) K().dim(640, 480, BP.ink, 16 * k01(st.gf, 44, 64));
    if (S.tutDone > 0) { S.tutDone--; K().big('TRAINING CLEAR!', 320, 230, { s: 5, fill: [BP.ye3, BP.ye2, BP.ye1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 3, a: 'c' }); }
  },
});
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
