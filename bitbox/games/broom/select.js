/* BROOM EXPRESS — the mode select (claude/bitbox-broom-spec.md §6, bitbox-spec §2「モード選択」).
   The Moonlight Post's counter at night: the modes are postage stamps laid on the counter — LETTER (EASY), PARCEL
   (NORMAL), EXPRESS (HARD) and FLIGHT SCHOOL (TRAINING). The chosen stamp lifts and tilts into the lamplight, its
   colours come up and a sheen runs over it; the others lie dark. Pechka hovers over the chosen stamp on her broom and
   flies from stamp to stamp. Under them the order slip: what the mode is, BEST, the continues and the stars. Choosing:
   the postmaster's ACCEPTED stamp thumps onto it and Pechka shoots up out of the picture in a trail of sparkles.
   Shared bookkeeping: js/modesel.js. */
(function () {
'use strict';
const { D } = BB, SL = BBSel, A = window.BroomArt, F = window.BroomFaces, { BP, H } = A;
const K = () => window.BBCard;
const G = BB.GAMES.find(g => g.id === 'broom'); if (!G) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const k01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const outB = x => { const c = 1.70158; x -= 1; return 1 + x * x * ((c + 1) * x + c); };
let TUTN = 0;
const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', tag: 'LETTER', l1: 'MORE TIME ON THE CLOCK', l2: 'A WIDER LOCK-ON', lv: 1, cont: g.MODES.easy.cont, ink: 'gr3', ink2: 'gr1' },
  { key: 'normal', board: 'normal', name: 'NORMAL', tag: 'PARCEL', l1: 'THE FULL NIGHT ROUND', l2: 'FIVE DISTRICTS', lv: 2, cont: g.MODES.normal.cont, ink: 'mg1', ink2: 'mg0' },
  { key: 'hard', board: 'hard', name: 'HARD', tag: 'EXPRESS', l1: 'LESS TIME, MORE IN THE WAY', l2: 'FOR EXPERT COURIERS', lv: 3, cont: g.MODES.hard.cont, ink: 'red', ink2: 'tl1' },
  { key: 'tut', name: 'TRAINING', tag: 'SCHOOL', l1: (TUTN || (TUTN = SL.tutCount(g))) + ' LESSONS', l2: 'LEARN TO FLY BY FLYING', lv: 0, ink: 'gd1', ink2: 'wd2' },
];
// a postage stamp, baked once per mode and lit/dark: perforated white edge, a picture, the value and the name
const SC = new Map();
function stampCv(i, r, lit) {
  const key = i + (lit ? 'L' : 'D'); let c = SC.get(key); if (c) return c;
  const w = 132, h = 168; c = BB.cv(w, h); const g = c.getContext('2d');
  // the perforated paper
  H.rect(g, 4, 4, w - 8, h - 8, 'cream');
  g.globalCompositeOperation = 'destination-out';
  for (let x = 4; x <= w - 4; x += 8) { g.beginPath(); g.arc(x, 4, 3, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x, h - 4, 3, 0, Math.PI * 2); g.fill(); }
  for (let y = 4; y <= h - 4; y += 8) { g.beginPath(); g.arc(4, y, 3, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(w - 4, y, 3, 0, Math.PI * 2); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  // the picture panel: a night sky in the mode's ink
  const px = 14, py = 14, pw = w - 28, ph = 108;
  H.rect(g, px, py, pw, ph, r.ink2); H.rect(g, px, py, pw, 50, 'sky1'); H.rect(g, px, py + 50, pw, 20, 'sky2');
  for (let k = 0; k < 14; k++) H.rect(g, px + (k * 37) % pw, py + (k * 23) % 46, 1, 1, 'star');
  H.ell(g, px + pw - 22, py + 22, 12, 12, 'moon'); H.ell(g, px + pw - 17, py + 18, 10, 10, 'sky1');
  // rooftops along the bottom
  for (let k = 0; k < 5; k++) { const rx = px + k * 22 - 4, rh = 18 + (k * 7) % 14; g.beginPath(); g.moveTo(rx, py + ph); g.lineTo(rx, py + ph - rh); g.lineTo(rx + 11, py + ph - rh - 9); g.lineTo(rx + 22, py + ph - rh); g.lineTo(rx + 22, py + ph); g.closePath(); H.fill(g, 'ink2'); H.rect(g, rx + 8, py + ph - rh + 4, 4, 5, 'win2'); }
  // the mode's picture in the sky
  const cx = px + pw / 2, cy = py + 50;
  if (r.key === 'easy') { H.rect(g, cx - 22, cy - 14, 44, 30, 'cream'); g.beginPath(); g.moveTo(cx - 22, cy - 14); g.lineTo(cx, cy + 4); g.lineTo(cx + 22, cy - 14); g.strokeStyle = BP.cream2; g.lineWidth = 3; g.stroke(); H.ell(g, cx, cy + 3, 5, 5, 'red'); }
  if (r.key === 'normal') { H.rect(g, cx - 22, cy - 16, 44, 34, 'cream2'); H.rect(g, cx - 22, cy - 16, 44, 8, 'cream'); H.rect(g, cx - 3, cy - 16, 6, 34, 'red'); H.rect(g, cx - 22, cy - 2, 44, 5, 'red'); H.ell(g, cx - 6, cy - 19, 7, 4, 'red', -0.4); H.ell(g, cx + 6, cy - 19, 7, 4, 'red', 0.4); }
  if (r.key === 'hard') {
    H.line(g, [cx - 34, cy + 14, cx + 26, cy - 14], 'wd3', 5); for (let k = 0; k < 6; k++) H.line(g, [cx - 34, cy + 14, cx - 48, cy + 8 + k * 4], 'gd1', 2);
    g.beginPath(); g.moveTo(cx + 6, cy - 30); g.lineTo(cx - 6, cy - 4); g.lineTo(cx + 4, cy - 4); g.lineTo(cx - 8, cy + 22); g.lineTo(cx + 18, cy - 10); g.lineTo(cx + 6, cy - 10); g.lineTo(cx + 16, cy - 30); g.closePath(); H.fill(g, 'gd2');
  }
  if (r.key === 'tut') { H.ell(g, cx, cy + 4, 28, 20, 'gr2'); H.ell(g, cx, cy, 26, 17, 'gr3'); for (const [dx, dy] of [[-14, -2], [0, -8], [14, -2]]) { g.beginPath(); g.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2); g.strokeStyle = BP.gd2; g.lineWidth = 2.4; g.stroke(); } H.star(g, cx, cy - 26, 8, 'gd2'); }
  // value and name
  const o = D.use(g);
  try {
    D.text(r.name, w / 2, py + ph + 8, r.ink2 ? BP[r.ink2] : BP.ink, { a: 'c', s: 2 });
    D.text(r.tag, w / 2, py + ph + 28, BP.wd2, { a: 'c' });
    D.text(r.lv ? r.lv * 10 + 'P' : 'FREE', px + 4, py + 4, BP.white, { sh: BP.ink });
  } finally { D.use(o); }
  let d = A.finish(c, Object.values(BP), BP.ink, 1);
  if (!lit) {   // dark: every colour pulled toward the night
    for (let k = 0; k < d.length; k++) { const p = d[k]; if (!p) continue; const r0 = p & 255, g0 = (p >> 8) & 255, b0 = (p >> 16) & 255; d[k] = A.pack([r0 * 0.38 + 8, g0 * 0.38 + 10, b0 * 0.45 + 28]); }
  }
  c = A.toCanvas(d, w, h); SC.set(key, c); return c;
}

SL.install(G, {
  rec: 'broom', goLen: 60,
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'hard'][i]); },
  draw(g, st) {
    const t = st.t, go = st.go, gg = D.g, S = g.S, rows = st.rows, n = rows.length;
    gg.drawImage(F.scene('counter'), 0, 0); K().dim(640, 480, BP.ink, 7);
    // the title on a brass plate
    const tk = outB(k01(t, 0, 16));
    gg.fillStyle = BP.ink; gg.fillRect(150, 10 - Math.round((1 - tk) * 60), 340, 52);
    gg.fillStyle = BP.gd1; gg.fillRect(153, 13 - Math.round((1 - tk) * 60), 334, 46); gg.fillStyle = BP.wd1; gg.fillRect(158, 18 - Math.round((1 - tk) * 60), 324, 36);
    K().big('SELECT SERVICE', 320, 26 - Math.round((1 - tk) * 60), { s: 3, fill: [BP.gd3, BP.gd2, BP.gd1], ol: BP.ink, ow: 1, sh: BP.ink, sd: 1, a: 'c' });
    // the stamps on the counter
    const sw = 132, gap = 22, x0 = Math.round(320 - (n * sw + (n - 1) * gap) / 2), y0 = 112;
    const pos = i => [x0 + i * (sw + gap), y0];
    rows.forEach((r, i) => {
      const on = i === st.sel, e = st.enter(i); if (e <= 0) return;
      let [x, y] = pos(i); y += Math.round((1 - e) * 360);
      if (on) y -= Math.round(14 * outB(Math.min(1, st.pop)));
      if (go && !on) y += Math.round(K().inn ? K().inn(k01(st.gf, 4, 30)) * 400 : k01(st.gf, 4, 30) * 400);
      const c = stampCv(i, r, on), rot = on ? Math.sin(t * 0.05) * 0.03 - 0.04 : ((i * 7) % 5 - 2) * 0.02;
      gg.save(); gg.translate(x + sw / 2, y + 84); gg.rotate(rot);
      gg.fillStyle = 'rgba(0,0,0,0.45)'; gg.fillRect(-sw / 2 + 6, -84 + 8, sw, 168);
      gg.drawImage(c, -sw / 2, -84);
      if (on) SL.shine(-sw / 2 + 14, -84 + 14, sw - 28, 108, t, BP.white, 120, 5);
      // the postmaster's ACCEPTED on the chosen one
      if (on && go && st.gf >= 8) { const k = k01(st.gf, 8, 14), s = 1.8 - outB(k) * 0.8; gg.save(); gg.rotate(-0.3); gg.scale(s, s); gg.globalAlpha = Math.min(1, k * 2); gg.drawImage(F.stamp('ACCEPTED', BP.red, 150, 50), -75, -25); gg.restore(); }
      gg.restore();
      // stars or a book under each
      if (e >= 1) { if (r.lv) for (let s2 = 0; s2 < 3; s2++) K().big('★', x + sw / 2 - 26 + s2 * 18, y + 176, { s: 2, fill: s2 < r.lv ? [BP.gd3, BP.gd2] : [BP.st2], a: 'c' }); else if (st.done) D.text('CLEARED', x + sw / 2, y + 180, BP.gd2, { a: 'c', sh: BP.ink }); }
    });
    // Pechka over the chosen stamp, flying from one to the next (cur slides between them)
    {
      const cx = x0 + st.cur * (sw + gap) + sw / 2, fly = go ? k01(st.gf, 16, 50) : 0;
      const wy = 102 - Math.round(fly * fly * 220) + Math.round(Math.sin(t * 0.08) * 4), tilt = clamp((st.sel - st.cur) * 0.6, -0.4, 0.4);
      const c = A.witch(tilt, fly > 0 ? -1 : -0.3, (t * 0.05) % 1, fly > 0.2 ? 'cheer' : '', 0);
      gg.drawImage(c, Math.round(cx - A.WX * 0.55), Math.round(wy - A.WY * 0.55), Math.round(c.width * 0.55), Math.round(c.height * 0.55));
      if (fly > 0) for (let k = 1; k < 16; k++) D.rect(cx + Math.sin(k * 1.3 + t * 0.4) * 4, wy + 30 + k * 9 * fly, 3, 3, k % 3 ? BP.mg2 : BP.gd3);
    }
    // the order slip
    {
      const r = rows[st.sel], ek = outB(k01(t, 18, 34)), x = 70, y = 320 + Math.round((1 - ek) * 200), w = 500, h = 104;
      gg.fillStyle = BP.ink; gg.fillRect(x - 3, y - 3, w + 6, h + 6); gg.fillStyle = BP.cream; gg.fillRect(x, y, w, h);
      gg.fillStyle = BP.cream2; for (let yy = y + 34; yy < y + h - 6; yy += 22) gg.fillRect(x + 12, yy + 16, w - 24, 1);
      D.text('ORDER SLIP', x + 14, y + 10, BP.wd2); D.text('NO.' + String(st.sel + 1).padStart(3, '0'), x + w - 14, y + 10, BP.red, { a: 'r' });
      K().big(r.name, x + 14, y + 26, { s: 3, fill: [BP[r.ink2], BP[r.ink2]], a: 'l' });
      D.text(r.l1, x + 170, y + 30, BP.wd1, { s: 1 }); D.text(r.l2, x + 170, y + 46, BP.wd2);
      if (r.board) { D.text('BEST ' + String(st.best(st.sel)).padStart(8, '0'), x + 14, y + 74, BP.hat2, { s: 2 }); D.text('CONTINUE X ' + r.cont, x + w - 14, y + 78, BP.red, { a: 'r' }); }
      else D.text(st.done ? 'TRAINING CLEARED' : 'NEW COURIER? START HERE!', x + 14, y + 76, st.done ? BP.gr2 : BP.red, { s: 2 });
    }
    if (!go) D.text('← → CHOOSE    A / START = GO', 320, 448, BP.gd2, { a: 'c', s: 2, sh: BP.ink });
    if (go) K().dim(640, 480, BP.ink, 16 * k01(st.gf, 40, 60));
    if (S.tutDone > 0) { S.tutDone--; K().big('TRAINING CLEAR!', 320, 230, { s: 5, fill: [BP.gd3, BP.gd2, BP.gd1], ol: BP.ink, ow: 2, sh: BP.ink, sd: 3, a: 'c' }); }
  },
});
// the select's clock, drawn on the 320×240 grid and doubled like the hall's own lettering
const draw0 = G.drawSelect;
G.drawSelect = function () { const c = SL.clock; SL.clock = (w, S, o) => BB.lowUI(D.g, 2, () => c.call(SL, 320, S, o), true); try { draw0.call(this); } finally { SL.clock = c; } };
})();
