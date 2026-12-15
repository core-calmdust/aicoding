/* METEOR SURF — the mode select. The wave rolls behind (the attract's ride); Nova stands big on her board at the left,
   posed for the mode under the cursor (EASY: a wave and a smile · NORMAL: crouched, ready · ARCADE: low and fierce,
   the board's lamp burning · TRAINING: Tsubu bouncing, a wink); on the right the four modes are panels of glass, the
   chosen one swung out wide with its lines, its stars and its best score, a sheen running over it. Choosing: she
   crouches, the board lights, she shoots off up the screen on a comet's tail and the screen flashes white.
   Shared bookkeeping: js/modesel.js. Loaded after screens.js. */
(function () {
'use strict';
const G = window.MeteorGame; if (!G || !G.person) return;
const { D } = BB, SL = BBSel, R = window.MeteorRender, A = window.MeteorActor;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = q => { q = clamp(q, 0, 1); return 1 - (1 - q) ** 3; };

const ROWS = g => [
  { key: 'easy', board: 'easy', name: 'EASY', l1: 'MORE TIME', l2: 'CONTINUE x 3', lv: 1, c: '#7effa8' },
  { key: 'normal', board: 'normal', name: 'NORMAL', l1: 'THE REAL WAVE', l2: 'CONTINUE x 2', lv: 2, c: '#7ef6ff' },
  { key: 'arcade', board: 'arcade', name: 'ARCADE', l1: 'LESS TIME', l2: 'CONTINUE x 2', lv: 3, c: '#ff8ac8' },
  { key: 'train', name: 'TRAINING', l1: 'LEARN TO SURF', l2: SL.tutCount(g) + ' LESSONS', lv: 0, c: '#ffe14d' },
];
const POSE = [
  { crouch: 0.2, armF: 1.6, armB: 0.6, mouth: 0, look: 0.55 },
  { crouch: 0.5, armF: 0.7, armB: 0.8, mouth: 0, look: 0.7 },
  { crouch: 0.85, armF: 0.4, armB: 1.3, mouth: 1, look: 0.85, lean: 0.3 },
  { crouch: 0.3, armF: 1.0, armB: 0.5, mouth: 2, look: 0.5, wink: 1 },
];
const CX = 336, CW = 286, BIG = 124, SMALL = 48, GAP = 10, CY0 = 112;
const rowY = (i, sel) => CY0 + i * (SMALL + GAP) + (i > sel ? BIG - SMALL : 0);

let hiCtx = null;
function draw(g, st) {
  const S = g.S, t = st.t, lo = D.use(hiCtx), x = D.g;
  try {
    // the wave and Nova over it
    if (!S.P || !g.ensure()) { x.fillStyle = '#05030f'; x.fillRect(0, 0, SW, SH); }
    else {
      const V = g.view(); R.begin(V, g.L.look, {}); R.pipe();
      R.ZB.fill(1e9); A.begin('#ffb0f0', 0.55);
      const i = st.sel, go = st.gf, P = Object.assign({}, POSE[i]);
      let dy = Math.sin(t * 0.05) * 0.015, sx = 170 - (1 - ease(t / 24)) * 300;
      if (go) { const q = go / 56; P.crouch = q < 0.3 ? 0.95 : 0.2; P.armF = 1.4; P.armB = 1.4; P.mouth = 1; dy += q < 0.3 ? -0.02 : (q - 0.3) * (q - 0.3) * 3.2; }
      G.person('nova', sx, dy, -0.75 + Math.sin(t * 0.02) * 0.15 + st.pop * 0.25 - 0.25, t, 1.15, P);
      R.present(hiCtx, g.bloomK());
      if (go && go / 56 > 0.3) { const q = (go / 56 - 0.3) / 0.7; const yy = 300 - q * q * 520; x.save(); x.globalCompositeOperation = 'lighter'; const gr = x.createLinearGradient(0, yy, 0, 480); gr.addColorStop(0, 'rgba(255,140,220,0.9)'); gr.addColorStop(1, 'rgba(255,140,220,0)'); x.fillStyle = gr; x.fillRect(sx - 18, yy, 36, 480 - yy); x.restore(); }
    }
    // a darker glass over the right for the panels
    const gr = x.createLinearGradient(300, 0, 640, 0); gr.addColorStop(0, 'rgba(4,2,20,0)'); gr.addColorStop(0.3, 'rgba(4,2,20,0.55)'); gr.addColorStop(1, 'rgba(4,2,20,0.75)'); x.fillStyle = gr; x.fillRect(300, 0, 340, SH);
    G.ftext('SELECT MODE', 452, 74, 3, G.STY.pink, { k: ease(t / 18) });
    st.rows.forEach((r, i) => {
      const on = i === st.sel, k = st.enter(i); if (k <= 0) return;
      const y = rowY(i, st.sel) + (on ? 0 : 0), h = on ? BIG : SMALL, xx = CX + (1 - k) * 300 + (on ? -16 * ease(st.pop) : 0), w = CW + (on ? 16 * ease(st.pop) : 0);
      x.save(); x.globalAlpha = on ? 0.92 : 0.6;
      x.fillStyle = on ? '#140a3c' : '#0a0624'; x.fillRect(xx, y, w, h);
      x.restore();
      D.rect(xx, y, w, 2, on ? r.c : '#3a3a70'); D.rect(xx, y + h - 2, w, 2, on ? '#ffffff' : '#20204a'); D.rect(xx, y, 3, h, on ? r.c : '#3a3a70');
      if (on) SL.shine(xx, y, w, h, t, 'rgba(255,255,255,0.10)', 120, 14);
      G.ftext(r.name, xx + 18, y + (on ? 12 : 12), on ? 4 : 3, on ? G.sty('white', { fill: ['#ffffff', r.c] }) : G.sty('white', { fill: ['#c8c8e8', '#8a8ab0'] }), { a: 'l' });
      if (r.lv) for (let s = 0; s < 3; s++) G.star4(D.g, xx + w - 70 + s * 22, y + (on ? 28 : 26), on ? 9 : 7, s < r.lv ? '#ffe14d' : '#3a3a70', s < r.lv ? 1 : 0.6);
      else if (st.done) D.text('DONE', xx + w - 16, y + 22, '#7effa8', { a: 'r', s: 2, sh: '#000000' });
      if (on) {
        D.text(r.l1, xx + 20, y + 56, '#ffffff', { s: 2, sh: '#000000' });
        D.text(r.l2, xx + 20, y + 80, r.c, { s: 2, sh: '#000000' });
        const b = st.best(i); if (b) D.text('BEST ' + D.num(b, 8), xx + 20, y + 104, '#ffd27a', { s: 1, sh: '#000000' });
      }
    });
    if (!st.go) { const ph = (t >> 4) & 1; D.text('UP DOWN: CHOOSE   A / START: GO', 486, 446, ph ? '#ffffff' : '#c8c8ff', { a: 'c', s: 1, sh: '#000000' }); }
    if (st.go) { const q = st.go; if (q > 0.8) { x.fillStyle = `rgba(255,255,255,${(q - 0.8) / 0.2})`; x.fillRect(0, 0, SW, SH); } }
  } finally { D.use(lo); }
}

SL.install(G, {
  goLen: 56, rec: 'meteor', sfx: 'select',
  rows: ROWS,
  pick(g, i) { if (i === 3) { g.startTutorial(); return; } g.newGame(['easy', 'normal', 'arcade'][i]); if (g.onStart) g.onStart(); },
  draw,
});
// the select runs over the attract's ride; its own pictures are drawn at full size, the time box (js/modesel.js) in the
// series' doubled dots: the clock is drawn into the half-size picture laid over (BB.lowUI) with the game as 320 wide
const step0 = G.stepSelect, draw0 = G.drawSelect;
G.stepSelect = function () { const S = this.S; if (!S.P) { this.rideStart(0); } else this.ride(); S.mode = 'select'; step0.call(this); };
G.drawSelect = function (ctx) {
  hiCtx = ctx;
  const w = this.w; this.w = 320;
  try { BB.lowUI(ctx, 2, () => draw0.call(this), true); } finally { this.w = w; }
};
})();
