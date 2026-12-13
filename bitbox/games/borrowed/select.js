/* BORROWED TIME — the mode select (bitbox-spec §2, こあ2 2026-12-13「難易度選択画面を豪華に」).
   The pawn-shop window on Ash Avenue at night, rain on the glass. A big pocket watch hangs on the left: its glass is
   the little window that plays the chosen mode (EASY: one gunman yawning, Rook takes his time; NORMAL: a gunman and a
   brute go down to the twin revolvers; ARCADE: a Jackdaw leaps while a sniper's laser hunts; TRAINING: Rook knocks tin
   cans off a crate). The hour hand is the cursor — it swings to the chosen price tag on the right (cream paper on a
   string: the mode, the danger in skulls, what a hit costs, the continues, BEST); the others hang dark and small.
   Choosing: the winding key turns in the crown — click, click, click — the hand snaps to twelve, the watch chimes,
   TICK… TOCK… GO! Shared bookkeeping: js/modesel.js (window.BBSel). */
(function () {
'use strict';
const G = window.BorrowedGame; if (!G || !window.BBSel) return;
const { D } = BB, SL = BBSel;
const SW = 320, SH = 240, GROUND = 200;
const spr = (...a) => G._spr(...a), sprRot = (...a) => G._sprRot(...a);
const META = window.BorrowedArt.meta;
const WX = 84, WY = 132, WR = 44;                  // the watch face
const TX = 170, TW = 140, BIG = 62, SMALL = 22, GAP = 6, TY0 = 46;
const CREAM = '#fff2c8', BRASS = '#e8c860', RED = '#ff5a4a', CYAN = '#5af0ff', INK = '#2a1a14';

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'A HIT COSTS 5 SEC', l2: 'CONTINUE x 3', lv: 1 },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'A HIT COSTS 8 SEC', l2: 'CONTINUE x ' + g.contStock(), lv: 2 },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'A HIT COSTS 10 SEC', l2: 'NO CONTINUE', lv: 3 },
  { key: 'train', name: 'TRAINING', l1: 'LEARN THE CLOCK', l2: '5 LESSONS', lv: 0 },
];
const rowY = (i, sel) => TY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);
const handA = cur => (-62 + cur * 40) * Math.PI / 180;    // the hour hand swings from the top tag to the bottom one

// the little play in the watch glass
function scene(i, t, cam) {
  const g = D.g;
  g.save(); g.beginPath(); g.arc(WX, WY, WR - 2, 0, Math.PI * 2); g.clip();
  const n = G._layers.st1near, y0 = WY + 24 - GROUND;            // the street, its ground line low in the glass
  g.drawImage(n, cam, 60, SW, 180, WX - 160, y0 + 60, SW, 180);
  g.fillStyle = 'rgba(30,10,30,0.25)'; g.fillRect(WX - WR, WY - WR, WR * 2, WR * 2);
  const gy = WY + 24, rk = (x, uk) => { const hip = META['r.lo.idle0'].hip; spr('r.lo.idle' + ((t >> 3) % 6), x, gy); spr(uk, x + hip[0], gy + hip[1]); };
  if (i === 0) {
    rk(WX - 22, (t % 120) < 8 ? 'r.up.f.s.1' : 'r.up.f.s.0');
    spr('e.grunt.fidget' + ((t >> 4) % 6), WX + 24, gy, true);
  } else if (i === 1) {
    const k = t % 140;
    rk(WX - 26, k % 30 < 6 ? 'r.up.f.s.1' : 'r.up.f.s.0');
    if (k % 30 < 3) spr('f.flash.0', WX - 4, gy - 22);
    spr(k < 70 ? 'e.grunt.aim' + ((t >> 3) & 1) : 'e.grunt.die' + Math.min(9, (k - 70) >> 2), WX + 18 + (k < 70 ? 0 : Math.min(12, (k - 70) * 0.4)), gy, true);
    spr('e.brute.walk' + ((t >> 3) % 8), WX + 36, gy, true);
  } else if (i === 2) {
    const k = t % 100;
    rk(WX - 26, 'r.up.fu.s.' + (k % 16 < 4 ? 1 : 0));
    spr(k < 50 ? 'e.jack.run' + ((t >> 2) % 6) : 'e.jack.leap' + (k < 70 ? 0 : 1), WX + 30 - (k < 50 ? k * 0.3 : 15 + (k - 50) * 0.6), gy - (k >= 50 && k < 90 ? Math.sin((k - 50) / 40 * Math.PI) * 18 : 0), true);
    g.strokeStyle = 'rgba(255,50,50,0.85)'; g.beginPath(); g.moveTo(WX + 36, WY - 40); g.lineTo(WX - 26 + Math.sin(t / 12) * 3, gy - 22); g.stroke();
  } else {
    const k = t % 90;
    rk(WX - 24, k % 22 < 5 ? 'r.up.f.s.1' : 'r.up.f.s.0');
    spr('p.crate', WX + 22, gy);
    for (let c = 0; c < 2; c++) { const hitK = (k - c * 44 + 90) % 90; if (hitK > 20 && hitK < 60) sprRot('p.can.1', WX + 18 + c * 9 + (hitK - 20) * 0.8, gy - 19 - Math.sin((hitK - 20) / 40 * Math.PI) * 16, (hitK - 20) * 0.3); else spr('p.can.0', WX + 18 + c * 9, gy - 19); }
  }
  G.drawRain(t);
  g.restore();
}

// a price tag on its string
function tag(x, y, w, h, lit, row, st, i, t) {
  const g = D.g;
  // the string up to the rail
  D.rect(x + 10, 30, 1, y - 30, lit ? '#c8b898' : '#5a4a52');
  D.rect(x + 2, y + 2, w, h, 'rgba(0,0,0,0.5)');
  const paper = lit ? '#f0e4c8' : '#4a3a42', edge = lit ? '#c8b088' : '#2a1e26';
  D.rect(x + 6, y, w - 6, h, paper); D.rect(x, y + 6, 6, h - 12, paper);
  for (let k = 0; k < 6; k++) { D.rect(x + 6 - k, y + k, 1, 1, paper); D.rect(x + 6 - k, y + h - 1 - k, 1, 1, paper); }
  D.rect(x + 6, y + h - 1, w - 6, 1, edge); D.rect(x + w - 1, y, 1, h, edge);
  D.rect(x + 8, y + 4, 4, 4, lit ? INK : '#1a1218'); D.rect(x + 9, y + 5, 2, 2, lit ? '#f0e4c8' : '#4a3a42');   // the eyelet
  if (!lit) { D.text(row.name, x + 22, y + 7, '#9a8a9a', { sh: false }); return; }
  const big = D.tw(row.name, 2) <= w - 58; D.text(row.name, x + 20, y + (big ? 6 : 9), INK, { s: big ? 2 : 1, sh: false });
  if (row.lv) for (let k = 0; k < 3; k++) { const on = k < row.lv; SL.icon('skull', x + w - 34 + k * 9, y + 7, on ? 'b' : 'q'); }
  else SL.icon('book', x + w - 16, y + 7, 'b');
  D.text(row.l1, x + 12, y + 26, '#7a1c2a', { sh: false });
  D.text(row.l2, x + 12, y + 37, INK, { sh: false });
  const b = st.best(i); if (b) D.text('BEST ' + D.num(b, 7), x + 12, y + 49, '#6a5a3a', { sh: false });
  else if (row.key === 'train' && st.done) SL.icon('check', x + w - 14, y + 48, 'm');
  SL.shine(x + 6, y, w - 6, h, t, '7', 160, 3);
}

SL.install(G, {
  rec: 'borrowed', goLen: 60, sfx: 'wind',
  rows: ROWS,
  pick(g, i) { g.pickMode(i); },
  back(g) { g.S = g.attractState(); Chip.play('title'); },
  draw(g, st) {
    const S = g.S, t = st.t, gr = D.g;
    const cam = [0, 520, 1150, 90][st.sel];
    g.drawBack(160, t); g.drawNear(160); g.drawNeon(160, t); g.drawLampGlow(160);
    gr.fillStyle = 'rgba(10,4,18,0.62)'; gr.fillRect(0, 0, SW, SH);
    // the shop window's frame and the rail the tags hang from
    D.rect(0, 28, SW, 3, '#3a2430'); D.rect(0, 28, SW, 1, '#7a5a5a');
    D.text('SELECT MODE', 160, 8, CREAM, { a: 'c', s: 2 });
    D.rect(92, 24, 136, 1, '#c02232');
    // the watch on its chain
    gr.strokeStyle = '#a07828'; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(WX, 30); for (let k = 0; k <= 8; k++) gr.lineTo(WX + Math.sin(k * 1.3 + t / 40) * 1.5, 30 + k * 3); gr.stroke();
    spr('ui.watch', WX, WY);
    if (st.since < 12) { /* the glass clouds over while the scene changes */ }
    scene(st.sel, t, cam);
    if (st.since < 12) { gr.fillStyle = 'rgba(230,220,200,' + (0.8 * (1 - st.since / 12)) + ')'; gr.beginPath(); gr.arc(WX, WY, WR - 2, 0, Math.PI * 2); gr.fill(); }
    // the hands: the hour hand is the cursor; on GO it snaps to twelve
    let a = handA(st.cur);
    if (st.go) a = a + (-Math.PI / 2 - a) * Math.min(1, st.gf / 30);
    gr.strokeStyle = '#1a1010'; gr.lineWidth = 3; gr.beginPath(); gr.moveTo(WX, WY); gr.lineTo(WX + Math.cos(a) * 30, WY + Math.sin(a) * 30); gr.stroke();
    gr.strokeStyle = BRASS; gr.lineWidth = 1; gr.beginPath(); gr.moveTo(WX, WY); gr.lineTo(WX + Math.cos(a) * 28, WY + Math.sin(a) * 28); gr.stroke();
    const sa = -Math.PI / 2 + (t % 60) / 60 * Math.PI * 2;
    gr.strokeStyle = '#c02232'; gr.beginPath(); gr.moveTo(WX, WY); gr.lineTo(WX + Math.cos(sa) * 38, WY + Math.sin(sa) * 38); gr.stroke();
    D.rect(WX - 2, WY - 2, 4, 4, '#1a1010');
    // GO: the key turns in the crown
    if (st.go) {
      const k = st.gf;
      sprRot('ui.key', WX, WY - WR - 22, (Math.floor(k / 10) % 2 ? 0.5 : -0.2), false);
      if (k > 34) { gr.fillStyle = 'rgba(255,240,200,' + Math.max(0, 0.5 - (k - 34) / 30) + ')'; gr.fillRect(0, 0, SW, SH); }
      D.text(k < 20 ? 'TICK...' : k < 34 ? 'TOCK...' : 'GO!', WX, 196, k >= 34 ? RED : CYAN, { a: 'c', s: k >= 34 ? 2 : 1 });
      if (k > 44) { gr.fillStyle = 'rgba(0,0,0,' + (k - 44) / 16 + ')'; gr.fillRect(0, 0, SW, SH); }
    }
    // the tags
    st.rows.forEach((row, i) => {
      const lit = i === st.sel, e = st.enter(i), y = rowY(i, st.sel) - (1 - e) * 40;
      const sway = lit ? Math.round(Math.sin(t / 20) * 1) : 0;
      tag(TX + sway + (lit ? 0 : 14), y, lit ? TW : TW - 14, lit ? BIG : SMALL, lit, row, st, i, t);
    });
    if (!st.go) SL.hint(WX, 214, BRASS, t, 'A / START = GO');
  },
});
})();
