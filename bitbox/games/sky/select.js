/* SKY PINBALL — the mode select (claude/bitbox-sky-spec.md §6, bitbox-spec §2「モード選択」).
   Four hot-air balloons over the sea of clouds, one for each mode: BREEZE (EASY), TRADE WIND (NORMAL), GALE (HARD) and
   FLIGHT SCHOOL (TRAINING). The chosen one rises into the sunlight, its burner flaring, the others sink back into the
   haze; Puff floats beside it. Under them the flight ticket: what the mode is, BEST, the continues and the stars.
   Choosing: the balloon lets go of its sandbags and shoots up out of the picture. Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.SkyArt, F = window.SkyFaces, { SP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'sky'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'BREEZE', l1: 'PUFF GUARDS THE MIDDLE', l2: 'TWO LOCKS FOR MULTIBALL', lv: 1, cont: g.MODES.easy.cont, c: ['mn1', 'mn2', 'mn3'] },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'TRADE WIND', l1: 'THE FULL VOYAGE', l2: 'FIVE ISLANDS', lv: 2, cont: g.MODES.normal.cont, c: ['bl1', 'cy1', 'cy3'] },
  { key: 'hard', board: 'hard', name: 'HARD', tag: 'GALE', l1: 'MORE GOALS, SHORT SAVES', l2: 'FOR SKY ACES', lv: 3, cont: g.MODES.hard.cont, c: ['red0', 'red1', 'red3'] },
  { key: 'tut', name: 'TRAINING', tag: 'FLIGHT SCHOOL', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN THE TABLE', lv: 0, c: ['ye0', 'ye1', 'ye3'] },
];
const BC = new Map();
// a hot-air balloon, its stripes in the mode's colours, a wicker basket; lit or in the haze
function balloonCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = BC.get(key); if (c) return c;
  const w = 120, h = 170;
  c = A.bake(w, h, g => {
    const X = w / 2, Y = 62;
    H.ell(g, X, Y, 52, 58, r.c[1]);
    g.save(); g.beginPath(); g.ellipse(X, Y, 52, 58, 0, 0, Math.PI * 2); g.clip();
    for (let k = -2; k <= 2; k++) H.ell(g, X + k * 21, Y, 7, 58, k & 1 ? 'cream' : r.c[2]);
    H.ell(g, X + 14, Y + 20, 50, 46, r.c[0]); for (let k = -2; k <= 2; k++) H.ell(g, X + k * 21 + 4, Y + 20, 5, 44, k & 1 ? 'cream2' : r.c[1]);
    H.ell(g, X - 18, Y - 28, 16, 12, 'white');
    g.restore();
    g.beginPath(); g.moveTo(X - 38, Y + 40); g.lineTo(X - 14, Y + 74); g.lineTo(X + 14, Y + 74); g.lineTo(X + 38, Y + 40); g.closePath(); H.fill(g, r.c[1]);
    for (const dx of [-12, 12]) H.lineP(g, [[X + dx, Y + 74], [X + dx * 0.8, Y + 92]], 'wd1', 1.5);
    H.rect(g, X - 14, Y + 92, 28, 18, 'wd3'); for (let k = 0; k < 4; k++) H.rect(g, X - 14, Y + 94 + k * 4, 28, 1, 'wd2'); H.rect(g, X - 15, Y + 90, 30, 3, 'wd4');
    // the sandbags
    for (const dx of [-14, 14]) { H.lineP(g, [[X + dx, Y + 100], [X + dx * 1.4, Y + 104]], 'wd1', 1); H.ell(g, X + dx * 1.4, Y + 108, 4, 4, 'cream3'); }
  }, { ow: 1 });
  if (!lit) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
    for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { d[k] = d[k] * 0.45 + 60; d[k + 1] = d[k + 1] * 0.45 + 80; d[k + 2] = d[k + 2] * 0.5 + 120; }
    g.putImageData(im, 0, 0);
  }
  BC.set(key, c); return c;
}
SL.install(G, {
  rec: 'sky', goLen: 64,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'hard'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    gg.drawImage(F.scene('sky'), 0, 0);
    const tk = outB(k01(t, 0, 16));
    K().dith(0, 0, 640, 60, SP.ink, 6);
    K().big('CHOOSE YOUR WIND', 320, 16 - Math.round((1 - tk) * 60), { s: 3, fill: [SP.ye4, SP.ye3, SP.ye2], ol: SP.ink, ow: 1, sh: SP.ink, sd: 1, a: 'c' });
    const bw = 120, gap = 22, x0 = Math.round(320 - (n * bw + (n - 1) * gap) / 2);
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      let x = x0 + i * (bw + gap), y = 120 + Math.round((1 - e) * 360) + Math.round(Math.sin(t / 30 + i * 1.7) * 4);
      if (on) y -= Math.round(22 * outB(Math.min(1, st.pop)));
      if (go && on) y -= Math.round(Math.pow(k01(st.gf, 10, 60), 2) * 420);
      if (go && !on) y += Math.round(k01(st.gf, 4, 30) * 300);
      const c = balloonCv(i, r, on);
      gg.drawImage(c, x, y);
      if (on) {
        SL.shine(x + 14, y + 8, 92, 100, t, SP.white, 120, 5);
        // the burner's flame
        const fl = 4 + ((t >> 1) & 3) + (go ? 6 : 0); gg.fillStyle = SP.or2; gg.fillRect(x + 57, y + 146 - fl, 6, fl); gg.fillStyle = SP.ye3; gg.fillRect(x + 58, y + 148 - fl, 4, fl - 2);
      }
      if (e >= 1 && !go) { if (r.lv) for (let s2 = 0; s2 < 3; s2++) K().big('★', x + bw / 2 - 18 + s2 * 18, y + 176, { s: 2, fill: s2 < r.lv ? [SP.ye3, SP.ye2] : [SP.st2], a: 'c' }); else if (st.done) D.text('CLEARED', x + bw / 2, y + 180, SP.ye2, { a: 'c', sh: SP.ink }); }
    });
    // Puff beside the chosen balloon
    { const cx = x0 + st.cur * (bw + gap) + bw + 4, py = 140 + Math.round(Math.sin(t / 12) * 5); const p = F.puff(go ? 'happy' : (t % 120 < 6 ? 'shut' : '')); gg.drawImage(p, Math.round(cx - 20), py, 55, 45); }
    // the ticket
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 334 + Math.round((1 - ek) * 200), w = 500, h = 96;
      gg.fillStyle = SP.ink; gg.fillRect(x - 3, y - 3, w + 6, h + 6); gg.fillStyle = SP.cream; gg.fillRect(x, y, w, h);
      gg.fillStyle = SP[r.c[1]]; gg.fillRect(x, y, 10, h); for (let yy = y + 4; yy < y + h; yy += 8) { gg.fillStyle = SP.cream; gg.fillRect(x + 10, yy, 3, 3); }
      D.text('FLIGHT TICKET', x + 24, y + 8, SP.wd2); D.text(r.tag, x + w - 14, y + 8, SP[r.c[0]], { a: 'r' });
      K().big(r.name, x + 24, y + 24, { s: 3, fill: [SP[r.c[0]], SP[r.c[0]]], a: 'l' });
      D.text(r.l1, x + 190, y + 28, SP.wd1); D.text(r.l2, x + 190, y + 44, SP.wd2);
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)), x + 24, y + 70, SP.pu2, { s: 2 }); D.text('CONTINUE X ' + r.cont, x + w - 14, y + 74, SP.red1, { a: 'r' }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'NEW PILOT? START HERE!', x + 24, y + 70, st.done ? SP.gr2 : SP.red1, { s: 2 });
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 452, SP.ye2, { a: 'c', s: 2, sh: SP.ink });
    if (go) K().dim(640, 480, SP.ink, 16 * k01(st.gf, 44, 64));
    if (S.tutDone > 0) { S.tutDone--; K().big('TRAINING CLEAR!', 320, 230, { s: 5, fill: [SP.ye4, SP.ye3, SP.ye2], ol: SP.ink, ow: 2, sh: SP.ink, sd: 3, a: 'c' }); }
  },
});
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
