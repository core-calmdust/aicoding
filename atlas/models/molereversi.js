/* =====================================================================
   モグラたたきリバーシ 3D — the board (a little wooden whack-a-mole cabinet with a reversi field on top), the moles, the
   squeaky hammers. Used by the table play (atlas/games/molereversi.js), the rules course and the showcase.
     Table3D.MODELS.molereversi(live, o) → the board (o: { look 'lawn'|'fair'|'farm'|'snow'|'beach'|'isle' (default: Table3D.BOARDS.molereversi),
                                           n 8|6, block: the scarecrows' squares, snow: the snowmen's squares, chests: the chest squares }):
                                           userData { S, top, FY, holeR, cell(sq) → [x, z], n, look, on(sq) (a square of this size), lid(sq, k),
                                           tick(t) (the fair's bulbs, the falling snow, the melting, the surf), melt(sqs) (雪の庭),
                                           surge() (夏の海辺: the big wave) }
     Table3D.MODELS.molereversi.mole()  → a mole: Group (origin = the hole's centre at the field), userData.helmet(k) (1 black,
                                           2 white, 3 half and half), userData.face(f) ('' | 'bonk' | 'dizzy')
     Table3D.MODELS.molereversi.hammer(c) → a squeaky toy hammer (c: 'red' the player's, 'blue' the computer's); pivot at the grip
     Table3D.MODELS.molereversi.UP / DOWN → the mole's height when up / hidden (relative to the field)
   The field is a felt plate with 64 real holes; each hole is a short dark tube, so a mole rises out of the cabinet (no clipping).
   Every hole has a lawn lid hinged at its far edge (userData.lid): shut, the board shows only faint seams; it opens for a mole.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X || !X.MODELS) return;
  const T = () => window.THREE;
  const CELL = 8.4 / 8, FY = 1.05, HR = .37, TUBE = .76;
  const UP = -.12, DOWN = -.8;   // the mole's origin (its feet) under the field: up shows head and shoulders, down hides it
  // the boards (2026-12-16 ユーザー「盤ごとにルール違いになったりすると面白いかも」): 芝の庭 (the plain rules), 夜の遊園地 (gold
  // moles), 畑 (scarecrows); (2026-12-16 ユーザー「全部で6種になるようにしましょう」) 雪の庭 (snowmen that melt), 夏の海辺 (a big
  // wave every third wave), 宝島 (chest squares) — Table3D.BOARDS.molereversi; the rules of each are the game's (ruleOf etc.)
  const LOOKS = ['lawn', 'fair', 'farm', 'snow', 'beach', 'isle'];
  const lookNow = () => { const B = X.BOARDS && X.BOARDS.molereversi; const v = B ? B.get() : 'lawn'; return LOOKS.includes(v) ? v : 'lawn'; };
  // the layout of an n×n game: 8, or 6 (the オプション 6×6: the engine keeps its 64 squares and shuts the outer ring, so a square's
  // number is the same; only the inner 6×6 is built)
  function lay(n) {
    const S = CELL * n, off = (8 - n) / 2;
    return { n, S, off, O: S / 2 + .58, I: S / 2 + .02,
      cell: sq => [X.cellPos(n, S, (sq & 7) - off), X.cellPos(n, S, (sq >> 3) - off)],
      on: sq => { const r = sq >> 3, k = sq & 7; return r >= off && r < 8 - off && k >= off && k < 8 - off; } };
  }
  const L8 = lay(8), cell = L8.cell, S = L8.S;
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const own = {};   // shared materials / geometries (built once)

  /* ---------- the fields (one picture per board and size) ---------- */
  // 芝の庭: lawn-green felt, mown stripes, a faint seam round every lid, the dark grid
  function fieldTex(n) {
    return X.canvasTex(n === 8 ? 'mrField' : 'mrField' + n, 1024, 1024, (g, W) => {
      g.drawImage(X.felt('mrFelt', '#3f9a46').image, 0, 0, W, W);
      const c = W / n;
      // a soft lighter patch in each square (mown-lawn stripes, alternate rows)
      for (let r = 0; r < n; r++) { g.fillStyle = r % 2 ? 'rgba(255,255,220,.05)' : 'rgba(0,40,0,.05)'; g.fillRect(0, r * c, W, c); }
      // (2026-12-12 ユーザー「穴の感じが集合体恐怖症の人的には気持ち悪い」): no soil rings, no crumbs — every hole has a lid of
      // the same lawn (the lids are geometry: board().userData.lids); only a faint seam round each lid shows on the closed board
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
        const x = (k + .5) * c, y = (r + .5) * c, R = HR / CELL * c;
        g.strokeStyle = 'rgba(20,60,20,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R * 1.01, 0, 7); g.stroke();
      }
      // the grid
      g.strokeStyle = 'rgba(14,50,18,.95)'; g.lineWidth = 7;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, W); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(W, i * c); g.stroke(); }
      g.fillStyle = 'rgba(14,50,18,.95)'; const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.beginPath(); g.arc(a * c, b * c, 9, 0, 7); g.fill(); });
    });
  }
  // 夜の遊園地: midnight-blue velvet with a dusting of tiny stars, gold braid for the grid, little gold stars at the points
  function velvet() {
    return X.canvasTex('mrVelvet', 1024, 1024, (g, W) => {
      const N = X.makeNoise(41), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (Math.random() - .5) * 14 + (N(x / 2.4, y / 2.4, 2) - .5) * 18 + (N(x / 60, y / 60, 3) - .5) * 22, i = (y * W + x) * 4;
        d[i] = 30 + k * .5; d[i + 1] = 36 + k * .55; d[i + 2] = 92 + k; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  const star5 = (g, x, y, r, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const t = (a || 0) + i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * rr, y + Math.sin(t) * rr); } g.closePath(); };
  function fairTex(n) {
    return X.canvasTex('mrFair' + n, 1024, 1024, (g, W) => {
      g.drawImage(velvet().image, 0, 0, W, W);
      const c = W / n;
      // a dusting of stars (seeded: the same every time)
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * W, r = .6 + rnd() * 1.6; g.fillStyle = `rgba(255,${230 + rnd() * 25 | 0},${170 + rnd() * 70 | 0},${.25 + rnd() * .5})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * W; g.fillStyle = 'rgba(255,226,150,.55)'; star5(g, x, y, 4 + rnd() * 4, rnd()); g.fill(); }
      // the seam round each lid: a thin gold ring
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const R = HR / CELL * c; g.strokeStyle = 'rgba(232,190,96,.3)'; g.lineWidth = 3; g.beginPath(); g.arc((k + .5) * c, (r + .5) * c, R * 1.02, 0, 7); g.stroke(); }
      // the grid: gold braid (a dark edge, the gold, a light twist on it)
      const line = (x0, y0, x1, y1) => { g.lineCap = 'butt';
        g.strokeStyle = 'rgba(40,24,6,.75)'; g.lineWidth = 11; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        const gr = x0 === x1 ? g.createLinearGradient(x0 - 4, 0, x0 + 4, 0) : g.createLinearGradient(0, y0 - 4, 0, y0 + 4);
        gr.addColorStop(0, '#8c6220'); gr.addColorStop(.45, '#f5d27a'); gr.addColorStop(1, '#9a6c24'); g.strokeStyle = gr; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(255,246,210,.5)'; g.lineWidth = 1.6; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
      for (let i = 0; i <= n; i++) { line(i * c, 0, i * c, W); line(0, i * c, W, i * c); }
      const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.fillStyle = '#7a5418'; star5(g, a * c, b * c + 1.5, 17); g.fill(); g.fillStyle = '#ffd86a'; star5(g, a * c, b * c, 15); g.fill(); });
    });
  }
  // 畑: tilled soil, a furrow along each row, pebbles and a few sprouts; the grid is jute twine pegged at the points
  function soil() {
    return X.canvasTex('mrSoil', 1024, 1024, (g, W) => {
      const N = X.makeNoise(83), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (Math.random() - .5) * 26 + (N(x / 2, y / 2, 2) - .5) * 34 + (N(x / 26, y / 26, 3) - .5) * 30 + (N(x / 110, y / 110, 2) - .5) * 24, i = (y * W + x) * 4;
        d[i] = 112 + k; d[i + 1] = 76 + k * .8; d[i + 2] = 50 + k * .6; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      let s = 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 140; i++) { const x = rnd() * W, y = rnd() * W, r = 1.5 + rnd() * 3, v = 118 + rnd() * 34 | 0; g.fillStyle = `rgba(${v},${v - 20},${v - 40},.55)`; g.beginPath(); g.ellipse(x, y, r, r * (.6 + rnd() * .4), rnd() * 3, 0, 7); g.fill(); }   // (a few pebbles only: no field of dots — 2026-12-12 集合体恐怖症への配慮)
    });
  }
  function farmTex(n) {
    return X.canvasTex('mrFarm' + n, 1024, 1024, (g, W) => {
      g.drawImage(soil().image, 0, 0, W, W);
      const c = W / n;
      // furrows: a ridge of light soil and a dark trough across every row (the light from the top)
      for (let r = 0; r < n; r++) for (let j = 0; j < 3; j++) {
        const y = (r + .2 + j * .3) * c, gr = g.createLinearGradient(0, y - c * .1, 0, y + c * .1);
        gr.addColorStop(0, 'rgba(255,225,180,0)'); gr.addColorStop(.35, 'rgba(255,225,180,.13)'); gr.addColorStop(.6, 'rgba(30,14,4,.22)'); gr.addColorStop(1, 'rgba(30,14,4,0)');
        g.fillStyle = gr; g.fillRect(0, y - c * .1, W, c * .2);
      }
      // the seam round each lid: a crumbly darker ring
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const R = HR / CELL * c; g.strokeStyle = 'rgba(40,20,6,.2)'; g.lineWidth = 3; g.beginPath(); g.arc((k + .5) * c, (r + .5) * c, R * 1.02, 0, 7); g.stroke(); }
      // sprouts in the corners of some squares
      let s = 29; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
        if (rnd() < .45) continue;
        const x = (k + (rnd() < .5 ? .12 : .88)) * c, y = (r + (rnd() < .5 ? .13 : .87)) * c, h = 8 + rnd() * 6;
        g.strokeStyle = '#3d6a1e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * .5); g.stroke();
        for (const sd of [-1, 1]) { g.fillStyle = sd < 0 ? '#6fb33a' : '#5aa02c'; g.beginPath(); g.ellipse(x + sd * h * .38, y - h * .62, h * .4, h * .2, sd * -.5, 0, 7); g.fill(); }
      }
      // the twine: a shadow, then twisted jute
      const line = (x0, y0, x1, y1) => {
        g.strokeStyle = 'rgba(30,14,4,.45)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x0 + 2, y0 + 3); g.lineTo(x1 + 2, y1 + 3); g.stroke();
        g.strokeStyle = '#cfb27a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(120,88,40,.8)'; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
      };
      for (let i = 0; i <= n; i++) { line(i * c, 0, i * c, W); line(0, i * c, W, i * c); }
      // pegs at the four points
      const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.fillStyle = 'rgba(30,14,4,.5)'; g.beginPath(); g.arc(a * c + 3, b * c + 4, 11, 0, 7); g.fill(); g.fillStyle = '#a8794a'; g.beginPath(); g.arc(a * c, b * c, 10, 0, 7); g.fill(); g.fillStyle = '#c99b66'; g.beginPath(); g.arc(a * c - 2, b * c - 2, 5, 0, 7); g.fill(); });
    });
  }
  // 雪の庭 (2026-12-16 ユーザー「全部で6種になるようにしましょう」): packed snow in the blue hour (a mid blue-grey: the white discs
  // must still stand out), soft drifts, a few glints; the grid is a pressed groove with a lip of fresh snow
  function snowBase() {
    return X.canvasTex('mrSnow', 1024, 1024, (g, W) => {
      const N = X.makeNoise(57), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (Math.random() - .5) * 8 + (N(x / 3, y / 3, 2) - .5) * 14 + (N(x / 70, y / 70, 3) - .5) * 30 + (N(x / 200, y / 200, 2) - .5) * 20, i = (y * W + x) * 4;
        d[i] = 146 + k * .8; d[i + 1] = 170 + k * .9; d[i + 2] = 198 + k; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const x = rnd() * W, y = rnd() * W, r = .8 + rnd() * 1.4; g.fillStyle = `rgba(255,255,255,${.35 + rnd() * .45})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }   // (a few glints only)
    });
  }
  function snowTex(n) {
    return X.canvasTex('mrSnowF' + n, 1024, 1024, (g, W) => {
      g.drawImage(snowBase().image, 0, 0, W, W);
      const c = W / n;
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const R = HR / CELL * c; g.strokeStyle = 'rgba(52,84,124,.22)'; g.lineWidth = 3; g.beginPath(); g.arc((k + .5) * c, (r + .5) * c, R * 1.02, 0, 7); g.stroke(); }
      // the grooves: a blue shadow, the groove, then a lip of snow on the far side (the light from the top)
      const line = (x0, y0, x1, y1, v) => {
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(40,66,104,.35)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(46,78,122,.92)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(250,253,255,.85)'; g.lineWidth = 2.2; const ox = v ? 4 : 0, oy = v ? 0 : 4; g.beginPath(); g.moveTo(x0 + ox, y0 + oy); g.lineTo(x1 + ox, y1 + oy); g.stroke();
      };
      for (let i = 0; i <= n; i++) { line(i * c, 0, i * c, W, 1); line(0, i * c, W, i * c, 0); }
      const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.fillStyle = 'rgba(46,78,122,.95)'; g.beginPath(); g.arc(a * c, b * c, 10, 0, 7); g.fill(); g.fillStyle = '#e8f4ff'; g.beginPath(); g.arc(a * c - 2, b * c - 2, 4, 0, 7); g.fill(); });
    });
  }
  // 夏の海辺: damp sand with wind ripples and a few tiny shells; the grid is a white rope with a blue twist
  function sand() {
    return X.canvasTex('mrSand', 1024, 1024, (g, W) => {
      const N = X.makeNoise(61), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const wob = (N(x / 90, y / 90, 2) - .5) * 60, rip = Math.sin((y + wob) / 9.5) * Math.sin((y + wob) / 9.5);
        const k = (Math.random() - .5) * 22 + (N(x / 1.6, y / 1.6, 1) - .5) * 26 + (N(x / 60, y / 60, 3) - .5) * 22 + (rip - .5) * 9, i = (y * W + x) * 4;
        d[i] = 194 + k; d[i + 1] = 160 + k * .92; d[i + 2] = 106 + k * .75; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  function beachTex(n) {
    return X.canvasTex('mrBeach' + n, 1024, 1024, (g, W) => {
      g.drawImage(sand().image, 0, 0, W, W);
      const c = W / n;
      // a few little shells (seeded) in the corners of some squares
      let s = 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
        if (rnd() < .7) continue;
        const x = (k + (rnd() < .5 ? .14 : .86)) * c, y = (r + (rnd() < .5 ? .14 : .86)) * c, R = 5 + rnd() * 3, a = rnd() * 6;
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = 'rgba(90,60,30,.3)'; g.beginPath(); g.ellipse(1.5, 2, R, R * .8, 0, 0, 7); g.fill();
        const gr = g.createRadialGradient(0, R * .5, 1, 0, 0, R); gr.addColorStop(0, '#fff4ea'); gr.addColorStop(1, rnd() < .5 ? '#f2b8a0' : '#e8d2b8'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, R * .8); for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.1 + i / 8 * .8) ; g.lineTo(Math.cos(t) * R, Math.sin(t) * R * .9 + R * .1); } g.closePath(); g.fill();
        g.strokeStyle = 'rgba(160,110,80,.45)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { const t = Math.PI * (1.1 + i / 6 * .8); g.beginPath(); g.moveTo(0, R * .8); g.lineTo(Math.cos(t) * R * .92, Math.sin(t) * R * .85 + R * .1); g.stroke(); }
        g.restore();
      }
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const R = HR / CELL * c; g.strokeStyle = 'rgba(120,86,46,.22)'; g.lineWidth = 3; g.beginPath(); g.arc((k + .5) * c, (r + .5) * c, R * 1.02, 0, 7); g.stroke(); }
      const line = (x0, y0, x1, y1) => {
        g.lineCap = 'butt';
        g.strokeStyle = 'rgba(90,62,30,.4)'; g.lineWidth = 9; g.beginPath(); g.moveTo(x0 + 2, y0 + 3); g.lineTo(x1 + 2, y1 + 3); g.stroke();
        g.strokeStyle = '#f6f1e4'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(40,112,170,.85)'; g.lineWidth = 2.2; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
      };
      for (let i = 0; i <= n; i++) { line(i * c, 0, i * c, W); line(0, i * c, W, i * c); }
      const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.fillStyle = 'rgba(90,62,30,.4)'; star5(g, a * c + 2, b * c + 3, 14); g.fill(); g.fillStyle = '#ef8a4a'; star5(g, a * c, b * c, 13); g.fill(); g.fillStyle = 'rgba(255,220,180,.8)'; g.beginPath(); g.arc(a * c, b * c, 3, 0, 7); g.fill(); });
    });
  }
  // 宝島: an old treasure map — parchment with stains and singed edges, a faint island, sea waves and a compass rose drawn under
  // the grid in brown ink
  function parch() {
    return X.canvasTex('mrParch', 1024, 1024, (g, W) => {
      const N = X.makeNoise(97), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const k = (Math.random() - .5) * 10 + (N(x / 4, y / 4, 2) - .5) * 14 + (N(x / 50, y / 50, 3) - .5) * 30 + (N(x / 160, y / 160, 2) - .5) * 26, i = (y * W + x) * 4;
        d[i] = 206 + k; d[i + 1] = 174 + k * .95; d[i + 2] = 122 + k * .8; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      let s = 43; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 7; i++) { const x = rnd() * W, y = rnd() * W, r = 40 + rnd() * 90, gr = g.createRadialGradient(x, y, r * .6, x, y, r); gr.addColorStop(0, 'rgba(150,100,40,0)'); gr.addColorStop(.85, 'rgba(150,100,40,.10)'); gr.addColorStop(1, 'rgba(150,100,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }   // (tea stains)
    });
  }
  function isleTex(n) {
    return X.canvasTex('mrIsle' + n, 1024, 1024, (g, W) => {
      g.drawImage(parch().image, 0, 0, W, W);
      const c = W / n, ink = a => `rgba(92,58,28,${a})`;
      // singed edges
      const v = g.createRadialGradient(W / 2, W / 2, W * .42, W / 2, W / 2, W * .74); v.addColorStop(0, 'rgba(110,60,20,0)'); v.addColorStop(1, 'rgba(110,60,20,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, W);
      // a faint island (a wobbly blob) with hatching inland, and wave marks in the sea
      const N = X.makeNoise(5); g.save(); g.beginPath();
      for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = W * (.3 + (N(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 3) - .5) * .22); g[i ? 'lineTo' : 'moveTo'](W * .5 + Math.cos(a) * r * 1.08, W * .52 + Math.sin(a) * r * .86); }
      g.closePath(); g.fillStyle = 'rgba(150,120,60,.10)'; g.fill(); g.strokeStyle = ink(.32); g.lineWidth = 3; g.stroke(); g.clip();
      g.strokeStyle = ink(.08); g.lineWidth = 2; for (let i = -W; i < W * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - W * .5, W); g.stroke(); }
      g.restore();
      let s = 71; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.strokeStyle = ink(.28); g.lineWidth = 2.2;
      for (let i = 0; i < 18; i++) { const x = rnd() * W, y = rnd() * W, cx = W * .5, cy = W * .52; if (Math.hypot((x - cx) / 1.08, (y - cy) / .86) < W * .4) continue; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y - 7, x, y); g.quadraticCurveTo(x + 7, y + 7, x + 14, y); g.stroke(); }
      // a compass rose in a corner square
      { const x = W - c * .5, y = W - c * .5, R = c * .36; g.fillStyle = ink(.32); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? R * .55 : R; g.beginPath(); g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); g.lineTo(x + Math.cos(a + .35) * R * .16, y + Math.sin(a + .35) * R * .16); g.lineTo(x + Math.cos(a - .35) * R * .16, y + Math.sin(a - .35) * R * .16); g.closePath(); g.fill(); }
        g.strokeStyle = ink(.32); g.lineWidth = 2; g.beginPath(); g.arc(x, y, R * .7, 0, 7); g.stroke(); }
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const R = HR / CELL * c; g.strokeStyle = ink(.2); g.lineWidth = 3; g.beginPath(); g.arc((k + .5) * c, (r + .5) * c, R * 1.02, 0, 7); g.stroke(); }
      // the grid: ink lines, slightly uneven (a quill)
      g.lineCap = 'round';
      for (let i = 0; i <= n; i++) for (const vv of [0, 1]) {
        g.strokeStyle = ink(.85); g.lineWidth = 5.5; g.beginPath();
        for (let j = 0; j <= 16; j++) { const t = j / 16 * W, w = (N(i * 7 + vv * 50, j, 1) - .5) * 2.4; if (vv) g[j ? 'lineTo' : 'moveTo'](i * c + w, t); else g[j ? 'lineTo' : 'moveTo'](t, i * c + w); }
        g.stroke();
      }
      const q = n / 4; [[q, q], [n - q, q], [q, n - q], [n - q, n - q]].forEach(([a, b]) => { g.fillStyle = ink(.9); g.beginPath(); g.arc(a * c, b * c, 9, 0, 7); g.fill(); });
    });
  }
  // the chest squares' frame (宝島): gold rope round the square, a gold coin in each corner (cut round the hole: the lid shows)
  function chestTex() {
    return X.canvasTex('mrChestF', 256, 256, (g, W) => {
      g.clearRect(0, 0, W, W);
      const m = 10, gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(.5, '#e2a93a'); gr.addColorStop(1, '#a8701c');
      g.strokeStyle = 'rgba(60,30,6,.5)'; g.lineWidth = 12; g.strokeRect(m + 1, m + 2, W - 2 * m, W - 2 * m);
      g.strokeStyle = gr; g.lineWidth = 9; g.strokeRect(m, m, W - 2 * m, W - 2 * m);
      g.strokeStyle = 'rgba(255,250,220,.7)'; g.lineWidth = 2; g.setLineDash([7, 6]); g.strokeRect(m, m, W - 2 * m, W - 2 * m); g.setLineDash([]);
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const cx = x ? W - 34 : 34, cy = y ? W - 34 : 34;
        g.fillStyle = 'rgba(60,30,6,.45)'; g.beginPath(); g.arc(cx + 2, cy + 3, 19, 0, 7); g.fill();
        const cg = g.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 19); cg.addColorStop(0, '#fff6c8'); cg.addColorStop(.55, '#f0c048'); cg.addColorStop(1, '#a8701c'); g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 18, 0, 7); g.fill();
        g.strokeStyle = 'rgba(120,70,10,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.stroke();
        g.fillStyle = 'rgba(120,70,10,.85)'; star5(g, cx, cy, 7); g.fill();
      }
    });
  }
  const FIELD = { lawn: fieldTex, fair: fairTex, farm: farmTex, snow: snowTex, beach: beachTex, isle: isleTex };

  /* ---------- 遊園地: the bulbs round the cabinet and the arch over the far side; 畑: scarecrows, pumpkins ---------- */
  function bulbsRound(g, L, tick) {
    const TT = T(), R = L.S / 2 + .3, step = .46, pts = [];
    const side = Math.round(2 * R / step);
    for (let s = 0; s < 4; s++) for (let i = 0; i < side; i++) {
      const t = -R + i * 2 * R / side;
      pts.push(s === 0 ? [t, -R] : s === 1 ? [R, t] : s === 2 ? [-t, R] : [-R, -t]);
    }
    const geo = new TT.SphereGeometry(.062, 7, 4), mat = new TT.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const im = new TT.InstancedMesh(geo, mat, pts.length); im.userData.keep = true; im.castShadow = false;
    const M4 = new TT.Matrix4(), C0 = new TT.Color(), WARM = lin(0xfff0b8), DIM = lin(0xb07a2a);
    pts.forEach(([x, z], i) => { M4.makeTranslation(x, FY + .135, z); im.setMatrixAt(i, M4); im.setColorAt(i, WARM); });
    g.add(im);
    // sockets: a gold ring under each bulb
    const sk = new TT.InstancedMesh(new TT.CylinderGeometry(.07, .08, .04, 7, 1, true), X.M({ color: 0xd8a640, metalness: .9, roughness: .3 }), pts.length); sk.userData.keep = true;
    pts.forEach(([x, z], i) => { M4.makeTranslation(x, FY + .09, z); sk.setMatrixAt(i, M4); }); sk.castShadow = false; g.add(sk);
    // the chase: every third bulb dims in turn
    let ph = -1;
    tick.push(t => { const p = Math.floor(t * 4) % 3; if (p === ph) return false; ph = p; for (let i = 0; i < pts.length; i++) { C0.copy(i % 3 === p ? DIM : WARM); im.setColorAt(i, C0); } im.instanceColor.needsUpdate = true; return true; });
  }
  function emblemTex() {
    return X.canvasTex('mrEmblem', 512, 512, (g, W) => {
      const c = W / 2;
      const gr = g.createRadialGradient(c, c * .8, 20, c, c, c); gr.addColorStop(0, '#fff3c8'); gr.addColorStop(1, '#f1c45a'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 8, 0, 7); g.fill();
      g.lineWidth = 16; g.strokeStyle = '#c4202c'; g.beginPath(); g.arc(c, c, c - 20, 0, 7); g.stroke();
      // rays
      g.fillStyle = 'rgba(232,90,60,.22)'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c - 30, a, a + Math.PI / 16); g.fill(); }
      // a mole in its helmet, a hammer
      g.fillStyle = '#9a6a44'; g.beginPath(); g.arc(c, c + 40, 120, Math.PI, 0); g.lineTo(c + 120, c + 150); g.lineTo(c - 120, c + 150); g.fill();
      g.fillStyle = '#e8c9a0'; g.beginPath(); g.ellipse(c, c + 78, 46, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#f28aa0'; g.beginPath(); g.ellipse(c, c + 58, 22, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#1a1414'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(c + sx * 44, c + 22, 12, 15, 0, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(c + sx * 44 + 4, c + 16, 4.5, 0, 7); g.fill(); }
      g.fillStyle = '#1c1d22'; g.beginPath(); g.arc(c, c - 20, 112, Math.PI, Math.PI * 1.5); g.lineTo(c, c - 20); g.fill(); g.fillStyle = '#f4f1e8'; g.beginPath(); g.arc(c, c - 20, 112, Math.PI * 1.5, 0); g.lineTo(c, c - 20); g.fill();
      g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(c, c - 92, 16, 0, 7); g.fill();
      g.strokeStyle = '#5a3a12'; g.lineWidth = 6; g.beginPath(); g.arc(c, c - 20, 112, Math.PI, 0); g.stroke();
      for (const sx of [-1, 1]) { g.fillStyle = '#ffd86a'; star5(g, c + sx * 170, c - 110, 30, sx * .3); g.fill(); g.strokeStyle = '#b8801e'; g.lineWidth = 4; g.stroke(); }
    });
  }
  function arch(g, L, tick) {
    const TT = T(), w = L.S / 2 + .2, z = -L.O + .1, H = 1.1;
    const gold = own.archGold || (own.archGold = X.M({ color: 0xe0b24e, metalness: .85, roughness: .28 }));
    const red = own.archRed || (own.archRed = X.M({ color: 0xc4202c, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }));
    const stripe = own.archStripe || (own.archStripe = X.M({ map: X.canvasTex('mrStripe', 64, 256, (c, W, Hh) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6efe0' : '#c4202c'; c.save(); c.translate(0, i * Hh / 8); c.transform(1, .5, 0, 1, 0, 0); c.fillRect(-W, 0, W * 3, Hh / 8); c.restore(); } }), roughness: .35, clearcoat: .8 }));
    for (const sx of [-1, 1]) {
      const p = X.mesh(new TT.CylinderGeometry(.075, .09, H, 14), stripe, sx * w, FY + H / 2, z); g.add(p);
      const k = X.mesh(new TT.SphereGeometry(.14, 14, 10), gold, sx * w, FY + H + .04, z); g.add(k);
      const ft = X.mesh(new TT.CylinderGeometry(.14, .17, .12, 14), gold, sx * w, FY + .06, z); g.add(ft);
    }
    // the arch: a red band bent over the top, bulbs along it
    const curve = new TT.QuadraticBezierCurve3(new TT.Vector3(-w, FY + H - .25, z), new TT.Vector3(0, FY + H + .75, z), new TT.Vector3(w, FY + H - .25, z));
    const band = X.mesh(new TT.TubeGeometry(curve, 32, .08, 8, false), red, 0, 0, 0); g.add(band);
    const n = 15, geo = new TT.SphereGeometry(.06, 7, 4), mat = new TT.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), im = new TT.InstancedMesh(geo, mat, n); im.userData.keep = true;
    const M4 = new TT.Matrix4(), WARM = lin(0xfff0b8), DIM = lin(0xb07a2a), C0 = new TT.Color();
    for (let i = 0; i < n; i++) { const p = curve.getPoint((i + .5) / n); M4.makeTranslation(p.x, p.y + .1, p.z + .02); im.setMatrixAt(i, M4); im.setColorAt(i, WARM); }
    g.add(im);
    let ph = -1;
    tick.push(t => { const q = Math.floor(t * 5) % n; if (q === ph) return false; ph = q; for (let i = 0; i < n; i++) { C0.copy(Math.abs(i - q) <= 1 ? WARM : DIM).lerp(WARM, .45); im.setColorAt(i, C0); } im.instanceColor.needsUpdate = true; return true; });
    // the emblem: a round sign with the mole on it (no words: every language)
    const em = new TT.Mesh(new TT.CircleGeometry(.62, 40), X.M({ map: emblemTex(), roughness: .45, clearcoat: .5, emissive: lin(0x3a2a10), emissiveIntensity: .35 }));
    em.position.set(0, FY + H + .28, z + .06); em.castShadow = true; g.add(em);
    const rim = X.mesh(new TT.TorusGeometry(.63, .045, 8, 40), gold, 0, FY + H + .28, z + .06); g.add(rim);
    const back = X.mesh(new TT.CircleGeometry(.64, 40), red, 0, FY + H + .28, z + .03); back.rotation.y = Math.PI; g.add(back);
  }
  // a scarecrow (the 畑 board's squares nobody plays): pole, plaid shirt with stuffed sleeves, a burlap head with a stitched
  // smile, a straw hat; it stands on a little mound in the middle of its square
  function crowMats() {
    if (own.crow) return own.crow;
    const TT = T();
    const plaid = X.canvasTex('mrPlaid', 128, 128, (c, W) => { c.fillStyle = '#c23a2c'; c.fillRect(0, 0, W, W); c.fillStyle = 'rgba(30,20,40,.45)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32 + 10, 0, 10, W); c.fillRect(0, i * 32 + 10, W, 10); } c.fillStyle = 'rgba(255,230,200,.35)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32 + 26, 0, 3, W); c.fillRect(0, i * 32 + 26, W, 3); } });
    plaid.wrapS = plaid.wrapT = TT.RepeatWrapping;
    const burlap = X.canvasTex('mrBurlap', 128, 128, (c, W) => { c.fillStyle = '#c9a66b'; c.fillRect(0, 0, W, W); for (let i = 0; i < W; i += 4) { c.fillStyle = 'rgba(90,60,20,.22)'; c.fillRect(i, 0, 1.5, W); c.fillRect(0, i, W, 1.5); } });
    own.crow = {
      pole: X.M({ color: 0x8a6038, roughness: .8 }), shirt: X.M({ map: plaid, roughness: .85 }), head: X.M({ map: burlap, roughness: .95 }),
      straw: X.M({ color: 0xe2bf5a, roughness: .7 }), band: X.M({ color: 0x3a6ab0, roughness: .6 }), ink: X.M({ color: 0x2a1a10, roughness: .5 }),
      mound: X.M({ color: 0xd9b46a, roughness: .9 }), orange: X.M({ color: 0xe8742a, roughness: .5, clearcoat: .4 }), stem: X.M({ color: 0x5a7a2a, roughness: .7 }),
    };
    return own.crow;
  }
  function scarecrow() {
    const TT = T(), m = crowMats(), g = new TT.Group();
    const mound = X.mesh(G('crMound', () => { const s = new TT.SphereGeometry(.36, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(1, .32, 1); return s; }), m.mound, 0, 0, 0); g.add(mound);
    g.add(X.mesh(G('crPole', () => new TT.CylinderGeometry(.03, .036, 1.12, 8)), m.pole, 0, .56, 0));
    const bar = X.mesh(G('crBar', () => new TT.CylinderGeometry(.026, .026, .92, 8)), m.pole, 0, .74, 0); bar.rotation.z = Math.PI / 2; g.add(bar);
    const shirt = X.mesh(G('crShirt', () => { const b = new TT.CylinderGeometry(.15, .2, .42, 12); return b; }), m.shirt, 0, .62, 0); shirt.scale.z = .7; g.add(shirt);
    for (const sx of [-1, 1]) {
      const sl = X.mesh(G('crSleeve', () => new TT.CylinderGeometry(.075, .085, .3, 10)), m.shirt, sx * .27, .74, 0); sl.rotation.z = Math.PI / 2; g.add(sl);
      for (let i = 0; i < 3; i++) { const st = X.mesh(G('crStraw', () => new TT.ConeGeometry(.03, .14, 5)), m.straw, sx * (.44 + .02 * i), .74 + (i - 1) * .04, (i - 1) * .02); st.rotation.z = -sx * (Math.PI / 2 + (i - 1) * .35); g.add(st); }
    }
    for (let i = 0; i < 4; i++) { const st = X.mesh(G('crStraw', () => new TT.ConeGeometry(.03, .14, 5)), m.straw, (i - 1.5) * .07, .38, .05); st.rotation.x = Math.PI; st.rotation.z = (i - 1.5) * .25; g.add(st); }
    const head = X.mesh(G('crHead', () => new TT.SphereGeometry(.17, 14, 9)), m.head, 0, 1.0, 0); head.scale.set(1, 1.05, .95); g.add(head);
    for (const sx of [-1, 1]) { const e = X.mesh(G('crEye', () => new TT.SphereGeometry(.024, 8, 6)), m.ink, sx * .06, 1.03, .155); g.add(e); }
    const smile = X.mesh(G('crSmile', () => new TT.TorusGeometry(.07, .011, 5, 14, Math.PI)), m.ink, 0, .975, .15); smile.rotation.z = Math.PI; smile.rotation.x = -.25; g.add(smile);
    for (const sx of [-1, 1]) { const st = X.mesh(G('crStitch', () => new TT.BoxGeometry(.006, .03, .01)), m.ink, sx * .07, .965, .148); g.add(st); }
    const nose = X.mesh(G('crNose', () => new TT.ConeGeometry(.028, .09, 8)), m.orange, 0, 1.0, .19); nose.rotation.x = Math.PI / 2; g.add(nose);
    const brim = X.mesh(G('crBrim', () => new TT.CylinderGeometry(.27, .28, .022, 16)), m.straw, 0, 1.13, 0); brim.rotation.x = -.12; g.add(brim);
    const crown = X.mesh(G('crCrown', () => new TT.CylinderGeometry(.12, .15, .15, 16)), m.straw, 0, 1.21, -.01); crown.rotation.x = -.12; g.add(crown);
    const band = X.mesh(G('crBand', () => new TT.CylinderGeometry(.152, .152, .04, 16)), m.band, 0, 1.16, -.004); band.rotation.x = -.12; g.add(band);
    if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }
  function pumpkin(s) {
    const TT = T(), m = crowMats(), g = new TT.Group();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = X.mesh(G('pkLobe', () => new TT.SphereGeometry(.16, 10, 7)), m.orange, Math.cos(a) * .08, .13, Math.sin(a) * .08); l.scale.set(.75, .82, .75); g.add(l); }
    const st = X.mesh(G('pkStem', () => new TT.CylinderGeometry(.02, .03, .1, 6)), m.stem, 0, .29, 0); st.rotation.z = .3; g.add(st);
    g.scale.setScalar(s); if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }

  /* ---------- 雪の庭: snowmen (they melt), snowy pines, the snow on the bezel, icicles, falling snow ---------- */
  function snowMats() {
    if (own.snowM) return own.snowM;
    const TT = T();
    own.snowM = {
      snow: X.M({ color: 0xf2f7ff, roughness: .82, sheen: new TT.Color(0x9ab8e0), bumpScale: .01 }),
      coal: X.M({ color: 0x1b1a1e, roughness: .55 }), carrot: X.M({ color: 0xf07a22, roughness: .5, clearcoat: .3 }),
      scarf: X.M({ color: 0xd2343c, roughness: .8, sheen: new TT.Color(0xff8080) }), twig: X.M({ color: 0x5e3e24, roughness: .9 }),
      hat: X.M({ color: 0xc8202c, roughness: .85, sheen: new TT.Color(0xff7a7a) }), pom: X.M({ color: 0xf8f8f8, roughness: 1, sheen: new TT.Color(0xffffff) }),
      scarfG: X.M({ color: 0x2f7d44, roughness: .85, sheen: new TT.Color(0x8ad89a) }),
      // the Christmas things (2026-12-16 ユーザー「クリスマス仕様の盤にして欲しい」)
      orn: [X.M({ color: 0xd0202e, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 }), X.M({ color: 0xe8b64a, metalness: .9, roughness: .22 }), X.M({ color: 0xc8d4e4, metalness: .9, roughness: .2 })],
      star: X.M({ color: 0xffd44a, metalness: .75, roughness: .25, emissive: 0xffb020, emissiveIntensity: .45 }),
      gift: [X.M({ color: 0xc42430, roughness: .55, sheen: new TT.Color(0xff8a8a) }), X.M({ color: 0x2c7a48, roughness: .55, sheen: new TT.Color(0x9af0b0) }), X.M({ color: 0xf2ece0, roughness: .6 })],
      ribbon: [X.M({ color: 0xe8b64a, metalness: .6, roughness: .3 }), X.M({ color: 0xd8242e, roughness: .35, clearcoat: .6 })],
      holly: X.M({ color: 0x1f6a34, roughness: .35, clearcoat: .8, side: TT.DoubleSide }), berry: X.M({ color: 0xd01822, roughness: .2, clearcoat: 1 }),
      pine: X.M({ color: 0x2e5a3c, roughness: .8 }), bark: X.M({ color: 0x6a4428, roughness: .9 }),
      ice: X.M({ color: 0xd8f0ff, roughness: .08, transmission: .6, thickness: .2, ior: 1.31, clearcoat: 1 }),
      puddle: new TT.MeshStandardMaterial({ color: 0x9cc4e8, roughness: .06, metalness: .1, transparent: true, opacity: .7, depthWrite: false }),
    };
    return own.snowM;
  }
  // a snowman (the 雪の庭 board's squares nobody plays — until it melts): three balls of snow, coal eyes and buttons, a carrot,
  // a red scarf, twig arms, a knitted cap
  function snowman() {
    const TT = T(), m = snowMats(), g = new TT.Group(), b = new TT.Group(); g.add(b);
    const ball = (r, y, sx) => { const s = X.mesh(G('smBall', () => new TT.SphereGeometry(1, 13, 8)), m.snow, 0, y, 0); s.scale.set(r * (sx || 1), r * .94, r); b.add(s); };
    ball(.29, .22, 1.04); ball(.215, .58); ball(.165, .86);
    for (const sx of [-1, 1]) { b.add(X.mesh(G('smEye', () => new TT.SphereGeometry(.022, 6, 4)), m.coal, sx * .058, .9, .145)); }
    for (let i = 0; i < 3; i++) b.add(X.mesh(G('smBtn', () => new TT.SphereGeometry(.024, 6, 4)), m.coal, 0, .5 + i * .085, .205 - Math.abs(i - 1) * .006));
    const nose = X.mesh(G('smNose', () => new TT.ConeGeometry(.03, .16, 10)), m.carrot, 0, .86, .22); nose.rotation.x = Math.PI / 2; b.add(nose);
    // the scarf (2026-12-16 ユーザー「雪だるまのマフラーが切れてるのでちゃんと出るように」: the thin ring sank into the two balls at
    // its sides): a fat roll sitting on the neck, clear of both balls all round, a knot in front and two tails
    const sc = X.mesh(G('smScarf2', () => { const t = new TT.TorusGeometry(.148, .052, 6, 16); t.rotateX(Math.PI / 2); t.scale(1, .82, 1); return t; }), m.scarfG, 0, .742, 0); b.add(sc);
    const kn = X.mesh(G('smKnot', () => new TT.SphereGeometry(.05, 7, 5)), m.scarfG, .075, .728, .158); kn.scale.set(1, .85, .8); b.add(kn);
    const tail = X.mesh(G('smTail2', () => { const t = new TT.BoxGeometry(.075, .24, .03); t.translate(0, -.12, 0); return t; }), m.scarfG, .09, .72, .175); tail.rotation.set(-.32, 0, .22); b.add(tail);
    const tail2 = X.mesh(G('smTail2', () => null), m.scarfG, .055, .72, .18); tail2.rotation.set(-.28, 0, -.08); tail2.scale.set(.9, .8, 1); b.add(tail2);
    for (const sx of [-1, 1]) {
      const a = X.mesh(G('smArm', () => new TT.CylinderGeometry(.012, .016, .36, 6)), m.twig, sx * .34, .66, 0); a.rotation.z = sx * -(Math.PI / 2 - .5); b.add(a);
      const f = X.mesh(G('smFing', () => new TT.CylinderGeometry(.008, .01, .1, 5)), m.twig, sx * .47, .78, 0); f.rotation.z = sx * -.3; b.add(f);
    }
    const cap = X.mesh(G('smCap', () => new TT.SphereGeometry(.15, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2)), m.hat, 0, .95, 0); cap.scale.y = 1.15; b.add(cap);
    const cuff = X.mesh(G('smCuff', () => new TT.TorusGeometry(.148, .03, 4, 14)), m.pom, 0, .955, 0); cuff.rotation.x = Math.PI / 2; b.add(cuff);
    b.add(X.mesh(G('smPom', () => new TT.SphereGeometry(.05, 7, 5)), m.pom, 0, 1.13, 0));
    if (X.mergeStatic) { try { X.mergeStatic(b); } catch (e) {} }
    g.userData.keep = true;   // (it melts: not joined with the board)
    return g;
  }
  function pine(s) {
    const TT = T(), m = snowMats(), g = new TT.Group();
    g.add(X.mesh(G('pnTrunk', () => new TT.CylinderGeometry(.04, .05, .2, 8)), m.bark, 0, .1, 0));
    [[.3, .34, .32], [.24, .3, .52], [.17, .26, .7]].forEach(([r, h, y], i) => {
      g.add(X.mesh(G('pnCone' + i, () => new TT.ConeGeometry(r, h, 12)), m.pine, 0, y, 0));
      const cap = X.mesh(G('pnSnow' + i, () => { const c = new TT.ConeGeometry(r * .72, h * .42, 12, 1, true); c.translate(0, h * .29, 0); return c; }), m.snow, 0, y + .004, 0); g.add(cap);
    });
    // a Christmas tree (2026-12-16 ユーザー「クリスマス仕様の盤にして欲しい」): baubles (red, gold, silver) on each tier and a gold star
    const ob = G('xmOrn', () => new TT.SphereGeometry(.034, 6, 4));
    let k = 0;
    [[.3, .34, .32, 5], [.24, .3, .52, 4], [.17, .26, .7, 3]].forEach(([r, h, y, n], i) => {
      for (let j = 0; j < n; j++) {
        const a = (j + i * .5) / n * Math.PI * 2 + s, yy = y - h * .5 + h * (.18 + (j % 2) * .12), rr = r * (1 - (yy - (y - h / 2)) / h) + .012;
        g.add(X.mesh(ob, m.orn[k++ % 3], Math.cos(a) * rr, yy, Math.sin(a) * rr));
      }
    });
    const st = X.mesh(G('xmStar', () => { const sh = new TT.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .034 : .08; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); const e = new TT.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: false }); e.translate(0, 0, -.0125); return e; }), m.star, 0, .9, 0);
    g.add(st);
    g.scale.setScalar(s); if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }
  // a wrapped present: the box, a ribbon both ways round it and a bow on top
  function gift(w, h, d, ci, ri) {
    const TT = T(), m = snowMats(), g = new TT.Group(), bx = G('xmBox', () => { const b = new TT.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); return b; });
    const box = X.mesh(bx, m.gift[ci]); box.scale.set(w, h, d); g.add(box);
    const r1 = X.mesh(bx, m.ribbon[ri]); r1.scale.set(w * .2, h + .006, d + .006); r1.position.y = -.003; g.add(r1);
    const r2 = X.mesh(bx, m.ribbon[ri]); r2.scale.set(w + .006, h + .006, d * .2); r2.position.y = -.003; g.add(r2);
    const lp = G('xmLoop', () => new TT.TorusGeometry(.03, .011, 4, 8)), bs = Math.min(w, d) / .15;
    for (const sx of [-1, 1]) { const l = X.mesh(lp, m.ribbon[ri], sx * .026 * bs, h + .022 * bs, 0); l.scale.setScalar(bs); l.rotation.set(0, 0, sx * .5); l.scale.y *= .8; g.add(l); }
    if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }
  // a holly sprig: two glossy spiked leaves and three berries
  function holly() {
    const TT = T(), m = snowMats(), g = new TT.Group();
    const lf = G('xmLeaf', () => { const sh = new TT.Shape(), L = .2, W = .055; sh.moveTo(0, 0); for (let i = 1; i <= 4; i++) { const x = L * (i - .5) / 4; sh.lineTo(x, W * (i % 2 ? .55 : 1) * Math.sin(Math.PI * x / L) + .012); } sh.lineTo(L, 0); for (let i = 4; i >= 1; i--) { const x = L * (i - .5) / 4; sh.lineTo(x, -(W * (i % 2 ? .55 : 1) * Math.sin(Math.PI * x / L) + .012)); } sh.closePath(); const e = new TT.ShapeGeometry(sh); e.rotateX(-Math.PI / 2); return e; });
    [[.35, .12], [2.75, .1]].forEach(([a, tilt]) => { const l = X.mesh(lf, m.holly); l.rotation.set(0, a, tilt); l.position.y = .01; g.add(l); });
    const bb = G('xmBerry', () => new TT.SphereGeometry(.026, 6, 4));
    [[0, .034, 0], [.03, .026, .024], [-.026, .026, .022]].forEach(([x, y, z]) => g.add(X.mesh(bb, m.berry, x, y, z)));
    if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }
  // a string of coloured fairy lights on the snow of the bezel, twinkling softly (not by the corner trees)
  function xmasLights(g, L, tick) {
    const TT = T(), R = (L.O + L.I) / 2 + .2, pts = [], step = .34, side = Math.round(2 * R / step);
    for (let s = 0; s < 4; s++) for (let i = 1; i < side; i++) {
      const t = -R + i * 2 * R / side; if (Math.abs(t) > R - .5) continue;
      pts.push(s === 0 ? [t, -R] : s === 1 ? [R, t] : s === 2 ? [-t, R] : [-R, -t]);
    }
    const im = new TT.InstancedMesh(new TT.IcosahedronGeometry(.04, 0), new TT.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), pts.length);
    im.userData.keep = true; im.castShadow = false;
    const COL = [0xff4a4a, 0xffd25a, 0x58d878, 0x6aa8ff].map(lin), C0 = new TT.Color(), M4 = new TT.Matrix4();
    pts.forEach(([x, z], i) => { M4.makeTranslation(x, FY + .158, z); im.setMatrixAt(i, M4); im.setColorAt(i, COL[i % 4]); });
    g.add(im);
    let ph = -1;
    tick.push(t => { const p = Math.floor(t * 1.6); if (p === ph) return false; ph = p;
      for (let i = 0; i < pts.length; i++) { const k = (Math.sin(i * 12.9898 + p * 78.233) * 43758.5453) % 1; C0.copy(COL[i % 4]).multiplyScalar(Math.abs(k) < .3 ? .35 : 1); im.setColorAt(i, C0); }
      im.instanceColor.needsUpdate = true; return true; });
  }
  // a lumpy band of snow along the bezel, and icicles off its outer edge
  function snowCap(g, L) {
    const TT = T(), m = snowMats(), O = L.O, I = L.I, r = (O + I) / 2 + .04, rr = .42, pts = [];
    const seg = (a, b, n) => { for (let i = 0; i < n; i++) pts.push(new TT.Vector3(a[0] + (b[0] - a[0]) * i / n, 0, a[1] + (b[1] - a[1]) * i / n)); };
    const c = r - rr, N4 = 40;
    for (let s = 0; s < 4; s++) {
      const rot = (x, z) => s === 0 ? [x, z] : s === 1 ? [-z, x] : s === 2 ? [-x, -z] : [z, -x];
      seg(rot(-c, -r), rot(c, -r), N4);
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new TT.Vector3(...(() => { const p = rot(c + Math.cos(a) * rr, -c + Math.sin(a) * rr); return [p[0], 0, p[1]]; })())); }
    }
    const curve = new TT.CatmullRomCurve3(pts, true), W = (O - I) * .5 + .04;
    const SEG = 120, RS = 6, tg = new TT.TubeGeometry(curve, SEG, 1, RS, true), P = tg.attributes.position, Nz = X.makeNoise(19);
    // the tube's cross-section: a flattened mound (wide, low), lumps along the length
    const tmp = new TT.Vector3(), ctr = new TT.Vector3();
    for (let i = 0; i < P.count; i++) {
      const u = Math.floor(i / (RS + 1)) / SEG; curve.getPointAt(Math.min(1, u), ctr);
      tmp.set(P.getX(i) - ctr.x, P.getY(i), P.getZ(i) - ctr.z);
      const lump = 1 + (Nz(u * 60, 3.3, 2) - .5) * .5, h = Math.max(0, tmp.y) * .09 * lump - Math.max(0, -tmp.y) * .02, k = W * (.92 + (Nz(u * 40, 7.1, 2) - .5) * .18);
      P.setXYZ(i, ctr.x + tmp.x * k, FY + .1 + h, ctr.z + tmp.z * k);
    }
    tg.computeVertexNormals();
    const band = X.mesh(tg, m.snow); band.castShadow = false; band.receiveShadow = true; g.add(band);
    // icicles: a ring of thin cones hanging off the outer edge
    const n = 64, ig = new TT.ConeGeometry(.028, 1, 6); ig.rotateX(Math.PI); ig.translate(0, -.5, 0);
    const im = new TT.InstancedMesh(ig, m.ice, n), M4 = new TT.Matrix4(), Q = new TT.Quaternion(), V = new TT.Vector3(), SC = new TT.Vector3();
    let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const s = i % 4, t = (Math.floor(i / 4) + .2 + rnd() * .6) / (n / 4) * 2 - 1, e = O + .07, len = .08 + rnd() * .16;
      const xz = s === 0 ? [t * (O - .45), e] : s === 1 ? [e, -t * (O - .45)] : s === 2 ? [-t * (O - .45), -e] : [-e, t * (O - .45)];
      V.set(xz[0], FY + .1, xz[1]); SC.set(1, len, 1); M4.compose(V, Q, SC); im.setMatrixAt(i, M4);
    }
    im.castShadow = false; im.userData.keep = true; g.add(im);
  }
  function snowfall(g, L, tick) {
    const TT = T(), n = 150, P = new Float32Array(n * 3), sp = [], B = L.O + .6;
    let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { P[i * 3] = (rnd() * 2 - 1) * B; P[i * 3 + 1] = FY + rnd() * 3.2; P[i * 3 + 2] = (rnd() * 2 - 1) * B; sp.push([.25 + rnd() * .25, rnd() * 6, .2 + rnd() * .4]); }
    const geo = new TT.BufferGeometry(); geo.setAttribute('position', new TT.BufferAttribute(P, 3));
    const tex = own.flake || (own.flake = X.canvasTex('mrFlake', 64, 64, (c, W) => { const gr = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, W); }));
    const pts = new TT.Points(geo, new TT.PointsMaterial({ map: tex, size: .07, transparent: true, opacity: .85, depthWrite: false, sizeAttenuation: true }));
    pts.frustumCulled = false; pts.userData.keep = true; g.add(pts);
    let t0 = -1;
    tick.push(t => {
      const dt = t0 < 0 ? 0 : Math.min(.05, t - t0); t0 = t;
      for (let i = 0; i < n; i++) { const s = sp[i]; let y = P[i * 3 + 1] - s[0] * dt; if (y < FY) y += 3.2; P[i * 3 + 1] = y; P[i * 3] += Math.sin(t * s[2] * 2 + s[1]) * dt * .12; }
      geo.attributes.position.needsUpdate = true; return true;
    });
  }

  /* ---------- 夏の海辺: a beach parasol, a starfish and shells, a sand bucket, a life ring; the big wave's surf over the field ---------- */
  function beachMats() {
    if (own.beachM) return own.beachM;
    const TT = T();
    const stripe = X.canvasTex('mrParasol', 256, 64, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f7f3ea' : '#e8473a'; c.fillRect(i * W / 8, 0, W / 8 + 1, H); } });
    const ring = X.canvasTex('mrBuoy', 256, 32, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f7f3ea' : '#e8473a'; c.fillRect(i * W / 8, 0, W / 8 + 1, H); } });
    own.beachM = {
      canopy: X.M({ map: stripe, roughness: .7, side: TT.DoubleSide, sheen: new TT.Color(0xffffff) }), pole: X.M({ color: 0xf2efe6, roughness: .4 }),
      star: X.M({ color: 0xef7a3c, roughness: .75, bumpScale: .02 }), shell: X.M({ color: 0xf6dccb, roughness: .4, clearcoat: .6 }),
      pail: X.M({ color: 0x2f8ad8, roughness: .35, clearcoat: .7 }), pailIn: X.M({ color: 0xd8b880, roughness: 1 }), handle: X.M({ color: 0xffd23a, roughness: .4 }),
      buoy: X.M({ map: ring, roughness: .45, clearcoat: .5 }), rope: X.M({ color: 0xe8dcc0, roughness: .9 }),
    };
    return own.beachM;
  }
  function parasol() {
    const TT = T(), m = beachMats(), g = new TT.Group();
    const pl = X.mesh(G('psPole', () => new TT.CylinderGeometry(.022, .026, 1.5, 8)), m.pole, 0, .75, 0); g.add(pl);
    const can = X.mesh(G('psCan', () => { const c = new TT.ConeGeometry(.78, .3, 16, 1, true); const P = c.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0) { const a = Math.atan2(P.getZ(i), P.getX(i)); P.setY(i, y + Math.abs(Math.sin(a * 8)) * .04); } } c.computeVertexNormals(); return c; }), m.canopy, 0, 1.42, 0); g.add(can);
    g.add(X.mesh(G('psTop', () => new TT.SphereGeometry(.04, 10, 8)), m.pole, 0, 1.58, 0));
    g.rotation.z = .16; g.rotation.x = -.08;
    return g;
  }
  function starfish(s) {
    const TT = T(), m = beachMats(), sh = new TT.Shape();
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .07 : .2; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const geo = G('sfGeo', () => { const q = new TT.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .025, bevelSize: .03, bevelSegments: 3 }); q.rotateX(-Math.PI / 2); return q; });
    const st = X.mesh(geo, m.star); st.scale.setScalar(s); return st;
  }
  function shell(s) {
    const TT = T(), m = beachMats();
    const sh = X.mesh(G('shGeo', () => { const q = new TT.SphereGeometry(.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); const P = q.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)); P.setY(i, P.getY(i) * (1 + Math.cos(a * 9) * .12)); } q.scale(1, .45, .85); q.computeVertexNormals(); return q; }), m.shell);
    sh.scale.setScalar(s); return sh;
  }
  function pail() {
    const TT = T(), m = beachMats(), g = new TT.Group();
    g.add(X.mesh(G('plBody', () => new TT.CylinderGeometry(.16, .12, .26, 18, 1, true)), m.pail, 0, .13, 0));
    const sandTop = X.mesh(G('plSand', () => new TT.CircleGeometry(.15, 18)), m.pailIn, 0, .22, 0); sandTop.rotation.x = -Math.PI / 2; g.add(sandTop);
    const rim = X.mesh(G('plRim', () => new TT.TorusGeometry(.16, .012, 6, 22)), m.pail, 0, .26, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
    const h = X.mesh(G('plHandle', () => new TT.TorusGeometry(.16, .008, 6, 18, Math.PI)), m.handle, 0, .26, 0); h.rotation.y = .4; g.add(h);
    const sp = X.mesh(G('plSpade', () => new TT.BoxGeometry(.05, .3, .01)), m.handle, .06, .32, .02); sp.rotation.z = -.4; g.add(sp);
    return g;
  }
  // the big wave: a sheet of surf rolls over the field from the far side (userData.surge())
  function surfTex() {
    return X.canvasTex('mrSurf', 512, 512, (c, W) => {
      c.clearRect(0, 0, W, W);
      const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, 'rgba(60,170,210,0)'); gr.addColorStop(.55, 'rgba(70,180,215,.42)'); gr.addColorStop(.82, 'rgba(200,240,250,.7)'); gr.addColorStop(.9, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, W, W);
      const N = X.makeNoise(23); c.globalCompositeOperation = 'destination-out';
      for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) { const v = N(x / 26, y / 18, 3); if (v < .42) { c.fillStyle = `rgba(0,0,0,${(.42 - v) * 1.6})`; c.fillRect(x, y, 2, 2); } }
      c.globalCompositeOperation = 'source-over';
    });
  }
  function surf(g, L, tick) {
    const TT = T(), S = L.S + .3, mat = new TT.MeshBasicMaterial({ map: surfTex(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    const pl = new TT.Mesh(new TT.PlaneGeometry(S, S * .7), mat); pl.rotation.x = -Math.PI / 2; pl.position.y = FY + .5; pl.visible = false; pl.renderOrder = 5; pl.userData.keep = true; g.add(pl);
    let t0 = null, want = false;
    tick.push(t => {
      if (want) { want = false; t0 = t; }
      if (t0 == null) return false;
      const k = (t - t0) / 1.3;
      if (k >= 1) { t0 = null; pl.visible = false; return true; }
      pl.visible = true; pl.position.z = -S * .85 + k * S * 1.2; pl.position.y = FY + .08 + Math.sin(k * Math.PI) * .25; mat.opacity = Math.sin(k * Math.PI) * .95;
      return true;
    });
    g.userData.surge = () => { want = true; };
  }

  /* ---------- 宝島: a treasure chest spilling coins, a little palm, piles of coins ---------- */
  function isleMats() {
    if (own.isleM) return own.isleM;
    const TT = T();
    own.isleM = {
      chest: X.M({ map: X.wood('mrChest', '#7a4a26', '#4e2c14', 512, 512, 1.2), roughness: .6, clearcoat: .3 }),
      brass: X.M({ color: 0xc9953a, metalness: .9, roughness: .32 }), gold: X.M({ color: 0xf2c14a, metalness: 1, roughness: .2, emissive: lin(0x3a2600), emissiveIntensity: .3 }),
      ruby: X.M({ color: 0xd0203a, roughness: .05, metalness: .1, clearcoat: 1, transmission: .3, thickness: .1 }), emerald: X.M({ color: 0x1fa060, roughness: .05, clearcoat: 1, transmission: .3, thickness: .1 }),
      trunk: X.M({ color: 0x8a6438, roughness: .85, bumpScale: .02 }), leaf: X.M({ color: 0x3f9a3a, roughness: .6, side: TT.DoubleSide }), nut: X.M({ color: 0x6a4424, roughness: .6 }),
    };
    return own.isleM;
  }
  function coins(g, list) {
    const TT = T(), m = isleMats(), geo = G('coin', () => new TT.CylinderGeometry(.06, .06, .014, 16)), im = new TT.InstancedMesh(geo, m.gold, list.length), M4 = new TT.Matrix4(), E = new TT.Euler(), Q = new TT.Quaternion(), V = new TT.Vector3(), SC = new TT.Vector3(1, 1, 1);
    list.forEach(([x, y, z, rx, rz], i) => { E.set(rx || 0, 0, rz || 0); Q.setFromEuler(E); V.set(x, y, z); M4.compose(V, Q, SC); im.setMatrixAt(i, M4); });
    im.castShadow = true; g.add(im);
  }
  function chestProp() {
    const TT = T(), m = isleMats(), g = new TT.Group(), W = .62, D = .4, H = .3;
    g.add(X.mesh(X.RB(W, H, D, .03, 2), m.chest, 0, H / 2, 0));
    for (const sx of [-1, 1]) g.add(X.mesh(G('chBand', () => new TT.BoxGeometry(.05, H + .01, D + .02)), m.brass, sx * W * .32, H / 2, 0));
    g.add(X.mesh(G('chLock', () => new TT.BoxGeometry(.1, .11, .03)), m.brass, 0, H * .8, D / 2 + .01));
    // the gold inside: a heap of coins (a squashed dome) and a few loose ones, two gems
    const heap = X.mesh(G('chHeap', () => { const s = new TT.SphereGeometry(.26, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(1.1, .45, .68); return s; }), m.gold, 0, H - .02, 0); g.add(heap);
    g.add(X.mesh(G('gem', () => new TT.OctahedronGeometry(.045)), m.ruby, -.1, H + .1, .04));
    g.add(X.mesh(G('gem', () => new TT.OctahedronGeometry(.045)), m.emerald, .12, H + .08, -.03));
    // the lid, thrown open (a half cylinder, hinged at the back)
    const lid = new TT.Group(); lid.position.set(0, H, -D / 2); lid.rotation.x = -1.95; g.add(lid);
    const lg = X.mesh(G('chLid', () => { const c = new TT.CylinderGeometry(D / 2, D / 2, W, 18, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); c.translate(0, 0, D / 2); return c; }), m.chest, 0, 0, 0); lid.add(lg);
    for (const sx of [-1, 1]) { const b = X.mesh(G('chLidBand', () => { const c = new TT.CylinderGeometry(D / 2 + .008, D / 2 + .008, .05, 18, 1, true, 0, Math.PI); c.rotateZ(Math.PI / 2); c.translate(0, 0, D / 2); return c; }), m.brass, sx * W * .32, 0, 0); lid.add(b); }
    coins(g, [[-.34, .008, .18, 0, 0], [-.26, .008, .26, 0, 0], [-.3, .022, .21, .2, 0], [.36, .008, .12, 0, 0], [.3, .03, .2, 1.2, .3], [.05, .008, .32, 0, 0], [-.08, .008, .3, .1, .1]]);
    return g;
  }
  function palm(s) {
    const TT = T(), m = isleMats(), g = new TT.Group();
    let px = 0, py = 0;
    for (let i = 0; i < 7; i++) { const seg = X.mesh(G('pmSeg', () => new TT.CylinderGeometry(.045, .06, .2, 8)), m.trunk, px, py + .1, 0); seg.rotation.z = -.07 * i; g.add(seg); px += Math.sin(.07 * i) * .2; py += Math.cos(.07 * i) * .19; }
    const leafG = G('pmLeaf', () => { const sh = new TT.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.25, .1, .6, -.05); sh.quadraticCurveTo(.25, -.03, 0, 0); const q = new TT.ShapeGeometry(sh, 8); q.rotateX(-Math.PI / 2); const P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, -x * x * .55); } q.computeVertexNormals(); return q; });
    for (let i = 0; i < 7; i++) { const l = X.mesh(leafG, m.leaf, px, py, 0); l.rotation.y = i / 7 * Math.PI * 2; l.rotation.z = .25; g.add(l); }
    for (let i = 0; i < 3; i++) g.add(X.mesh(G('pmNut', () => new TT.SphereGeometry(.04, 10, 8)), m.nut, px + Math.cos(i * 2.1) * .05, py - .05, Math.sin(i * 2.1) * .05));
    g.scale.setScalar(s); if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }

  // the cabinet ring's normals and UVs (2026-12-16 ユーザー「こういう目立つところは対処してほしい」: the rounded corners showed
  // their facets — an extrusion is unindexed, so its normals were per face — and the grain was cut at each corner, where the side
  // UVs switched from x to z). Normals: averaged over the faces that meet at a point within 50° of each other (the rounded
  // corners and the bevel go smooth, the square hole's corners stay sharp). Side UVs: the distance round the rounded square
  // (the grain runs on round the corners), a whole number of repeats so the end meets the start
  function cabFix(bz, O, rr, H) {
    const TT = T(), P = bz.attributes.position, UV = bz.attributes.uv, n = P.count, fn = new Float32Array(n), keyOf = i => Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4);
    const A = new TT.Vector3(), B = new TT.Vector3(), C = new TT.Vector3(), FN = [], at = new Map();
    for (let f = 0; f < n / 3; f++) {
      A.fromBufferAttribute(P, f * 3); B.fromBufferAttribute(P, f * 3 + 1); C.fromBufferAttribute(P, f * 3 + 2);
      const nn = new TT.Vector3().subVectors(C, B).cross(new TT.Vector3().subVectors(A, B)); const ar = nn.length(); if (ar > 1e-12) nn.divideScalar(ar); FN.push([nn, ar]);
      for (let j = 0; j < 3; j++) { const k = keyOf(f * 3 + j); if (!at.has(k)) at.set(k, []); at.get(k).push(f); }
    }
    const N = new Float32Array(n * 3), cos = Math.cos(50 * Math.PI / 180), acc = new TT.Vector3();
    for (let i = 0; i < n; i++) {
      const me = FN[(i / 3) | 0][0]; acc.set(0, 0, 0);
      for (const f of at.get(keyOf(i))) { const [nn, ar] = FN[f]; if (nn.dot(me) >= cos) acc.addScaledVector(nn, Math.max(ar, 1e-9) > 0 ? 1 : 0); }
      if (acc.lengthSq() < 1e-12) acc.copy(me); acc.normalize(); N[i * 3] = acc.x; N[i * 3 + 1] = acc.y; N[i * 3 + 2] = acc.z;
    }
    bz.setAttribute('normal', new TT.BufferAttribute(N, 3));
    const c = O - rr, seg = 2 * c + Math.PI / 2 * rr, tot = 4 * seg, rep = Math.max(1, Math.round(tot / O));
    const perim = (x, z) => {
      for (let s = 0; s < 4; s++) {
        const u = s === 0 ? x : s === 1 ? z : s === 2 ? -x : -z, v = s === 0 ? z : s === 1 ? -x : s === 2 ? -z : x;
        if (v < 0 && Math.abs(u) <= c && -v >= Math.abs(u)) return s * seg + u + c;
        if (u > c && v < -c) return s * seg + 2 * c + (Math.atan2(v + c, u - c) + Math.PI / 2) * rr;
      }
      return 0;
    };
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (Math.abs(N[i * 3 + 1]) > .7) UV.setXY(i, (x + O) / (2 * O), (z + O) / (2 * O));
      else UV.setXY(i, perim(x, z) / tot * rep, y / H * .6);
    }
    UV.needsUpdate = true;
  }
  // o: { look, n (8 | 6), block: [the squares nobody plays: the 畑 board's scarecrows], snow: [the snowmen's squares (holes under
  // them: they melt)], chests: [the 宝島 board's chest squares] }
  function board(live, o) {
    o = o || {};
    const TT = T(), g = new TT.Group(), look = LOOKS.includes(o.look) ? o.look : lookNow(), L = lay(o.n === 6 ? 6 : 8), { S, O, I } = L, cellL = L.cell;
    const block = new Set(o.block || (!live && look === 'farm' ? [12, 51, 17, 46] : [])), holes = [];
    const snowSq = (o.snow || (!live && look === 'snow' ? [12, 51] : [])).filter(L.on), chestSq = (o.chests || (!live && look === 'isle' ? [11, 52] : [])).filter(L.on); for (let sq = 0; sq < 64; sq++) if (L.on(sq) && !block.has(sq)) holes.push(sq);
    const ticks = [];
    // the cabinet: a rounded square ring (its outside is the cabinet's sides, its top the bezel just above the field)
    const rr = .5, sh = new TT.Shape();
    sh.moveTo(-O + rr, -O); sh.lineTo(O - rr, -O); sh.quadraticCurveTo(O, -O, O, -O + rr); sh.lineTo(O, O - rr); sh.quadraticCurveTo(O, O, O - rr, O); sh.lineTo(-O + rr, O); sh.quadraticCurveTo(-O, O, -O, O - rr); sh.lineTo(-O, -O + rr); sh.quadraticCurveTo(-O, -O, -O + rr, -O);
    const hole = new TT.Path(); hole.moveTo(-I, -I); hole.lineTo(-I, I); hole.lineTo(I, I); hole.lineTo(I, -I); hole.closePath(); sh.holes.push(hole);
    const H = FY + .1, bz = new TT.ExtrudeGeometry(sh, { depth: H - .14, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 5, curveSegments: 10 });
    bz.rotateX(-Math.PI / 2); bz.translate(0, .07, 0);
    cabFix(bz, O, rr, H);
    const woodT = own.wood || (own.wood = X.wood('mrWood', '#c2834a', '#9a6233', 1024, 1024, .8));
    let cab, base;
    if (look === 'fair') {   // candy-apple red lacquer, a gold rim
      cab = own.fairCab || (own.fairCab = X.M({ color: 0xc01f2b, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 }));
      base = own.fairBase || (own.fairBase = X.M({ color: 0x6a1016, roughness: .5 }));
    } else if (look === 'farm') {   // weathered barn boards
      const bt = own.barn || (own.barn = X.wood('mrBarn', '#a88462', '#6e5038', 1024, 1024, 1.4));
      cab = own.farmCab || (own.farmCab = X.M({ map: bt, color: 0xffffff, roughness: .78, bumpScale: .006 }));
      base = own.farmBase || (own.farmBase = X.M({ map: bt, roughness: .85, bumpScale: .004 }));
    } else if (look === 'snow') {   // falu-red painted boards (a cabin in the snow)
      const ft = own.falu || (own.falu = X.wood('mrFalu', '#a8392e', '#7a2219', 1024, 1024, 1.1));
      cab = own.snowCab || (own.snowCab = X.M({ map: ft, color: 0xffffff, roughness: .62, bumpScale: .004 }));
      base = own.snowBaseM || (own.snowBaseM = X.M({ color: 0xeef2f6, roughness: .7 }));
    } else if (look === 'beach') {   // sea-green painted boards, a white skirting
      const st = own.seaW || (own.seaW = X.wood('mrSeaW', '#3aa8b2', '#257c88', 1024, 1024, 1.2));
      cab = own.beachCab || (own.beachCab = X.M({ map: st, color: 0xffffff, roughness: .5, clearcoat: .4, clearcoatRoughness: .3, bumpScale: .004 }));
      base = own.beachBase || (own.beachBase = X.M({ color: 0xf3eee2, roughness: .6 }));
    } else if (look === 'isle') {   // dark ship's timber, a brass rim
      const sw = own.shipW || (own.shipW = X.wood('mrShipW', '#5c3a20', '#35200f', 1024, 1024, 1));
      cab = own.isleCab || (own.isleCab = X.M({ map: sw, color: 0xffffff, roughness: .5, clearcoat: .5, clearcoatRoughness: .3, bumpScale: .004 }));
      base = own.isleBase || (own.isleBase = X.M({ map: sw, roughness: .6, bumpScale: .003 }));
    } else {
      cab = own.cab || (own.cab = X.M({ map: woodT, color: 0xffffff, roughness: .42, clearcoat: .6, clearcoatRoughness: .25, bumpScale: .003 }));
      base = own.base || (own.base = X.M({ map: woodT, roughness: .55, bumpScale: .002 }));
    }
    g.add(X.mesh(bz, cab));
    g.add(X.mesh(X.RB(O * 2 - .2, .12, O * 2 - .2, .05, 2), base, 0, .06, 0));
    if (look === 'fair' || look === 'isle') {   // a gold (遊園地) / brass (宝島) rim along the inner edge of the bezel
      const rim = look === 'isle' ? own.brassRim || (own.brassRim = X.M({ color: 0xb8863a, metalness: .9, roughness: .38 })) : own.rimM || (own.rimM = X.M({ color: 0xe6b54e, metalness: .9, roughness: .26 }));
      const rs = new TT.Shape(), J = I + .12; rs.moveTo(-J, -J); rs.lineTo(J, -J); rs.lineTo(J, J); rs.lineTo(-J, J); rs.closePath();
      const rh = new TT.Path(); rh.moveTo(-I, -I); rh.lineTo(-I, I); rh.lineTo(I, I); rh.lineTo(I, -I); rh.closePath(); rs.holes.push(rh);
      const rg = new TT.ExtrudeGeometry(rs, { depth: .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }); rg.rotateX(-Math.PI / 2); rg.translate(0, FY + .1 + .003, 0);
      const rm = X.mesh(rg, rim); rm.castShadow = false; g.add(rm);
      if (look === 'fair') { bulbsRound(g, L, ticks); arch(g, L, ticks); }
    }
    if (look === 'snow') { snowCap(g, L); if (live) snowfall(g, L, ticks); }
    if (look === 'beach') surf(g, L, ticks);
    // the field plate with a hole for every square that has one: only its top (2026-12-16 ポリゴン数の最適化: the underside and
    // the cut walls were never seen — the tubes reach up to the top and line the cut)
    const ps = new TT.Shape(); ps.moveTo(-I, -I); ps.lineTo(I, -I); ps.lineTo(I, I); ps.lineTo(-I, I); ps.closePath();
    for (const sq of holes) { const [x, z] = cellL(sq), h = new TT.Path(); h.absarc(x, -z, HR, 0, Math.PI * 2, true); ps.holes.push(h); }
    const pg = new TT.ShapeGeometry(ps, 12);
    pg.rotateX(-Math.PI / 2); pg.translate(0, FY, 0);
    { const P = pg.attributes.position, UV = pg.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, (P.getX(i) + S / 2) / S, 1 - (P.getZ(i) + S / 2) / S); }
    const fk = 'field' + look + L.n;
    const felt = own[fk] || (own[fk] = look === 'fair' ? X.M({ map: FIELD.fair(L.n), roughness: .92, bumpScale: .004, sheen: new TT.Color(0x4a4aa0) })
      : look === 'farm' ? X.M({ map: FIELD.farm(L.n), roughness: 1, bumpScale: .012 })
      : look === 'snow' ? X.M({ map: FIELD.snow(L.n), roughness: .78, bumpScale: .008, sheen: new TT.Color(0x9ab8e0) })
      : look === 'beach' ? X.M({ map: FIELD.beach(L.n), roughness: .95, bumpScale: .014 })
      : look === 'isle' ? X.M({ map: FIELD.isle(L.n), roughness: .82, bumpScale: .004 })
      : X.M({ map: FIELD.lawn(L.n), roughness: 1, bumpScale: .006, sheen: new TT.Color(0x1d4a22) }));
    const plate = X.mesh(pg, felt); plate.castShadow = false; g.add(plate);
    // the tubes under the holes: dark soil, darker further down (vertex colours), a bottom. Only the open holes draw theirs
    // (instanced, the count is the number of open lids: a shut lid hides its tube — 2026-12-16 ポリゴン数の最適化)
    const TH = TUBE + .1, tg = new TT.CylinderGeometry(HR, HR * .94, TH, 24, 3, true), tp = tg.attributes.position, col = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) { const k = Math.min(1, (tp.getY(i) + TH / 2) / TUBE), v = .025 + .26 * Math.pow(k, 2.6); col[i * 3] = v * 1.0; col[i * 3 + 1] = v * .66; col[i * 3 + 2] = v * .42; }
    tg.setAttribute('color', new TT.BufferAttribute(col, 3)); tg.translate(0, FY - TH / 2, 0);
    const tm = own.tube || (own.tube = new TT.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: TT.BackSide }));
    const bm = own.bot || (own.bot = new TT.MeshBasicMaterial({ color: 0x0a0604 }));
    const botG = new TT.CircleGeometry(HR, 18); botG.rotateX(-Math.PI / 2); botG.translate(0, FY - .1 - TUBE + .01, 0);
    const inst = (geo, mat) => { const m = new TT.InstancedMesh(geo, mat, 64); m.count = 0; m.userData.keep = true; m.frustumCulled = false; g.add(m); return m; };
    const tubes = inst(tg, tm), bots = inst(botG, bm); tubes.receiveShadow = true;
    // the lids (2026-12-12 集合体恐怖症への配慮): a disc of the field's own cloth over every hole, hinged at its far edge; it flips up
    // and back while a mole is out (userData.lid(sq, k): k 0 shut … 1 open; the game eases k), so the closed board shows no holes.
    // A shut lid is drawn as its top only (its rim and underside sit in the plate); an open one as the whole disc
    const lidUV = geo => { const UV = geo.attributes.uv, P = geo.attributes.position; for (let i = 0; i < UV.count; i++) UV.setXY(i, .5 + P.getX(i) / S, .5 - P.getZ(i) / S); return geo; };
    const lidG0 = G('lidG' + L.n, () => { const q = new TT.CylinderGeometry(HR + .015, HR + .015, .05, 24, 1); q.translate(0, -.025, 0); return lidUV(q); });
    const capG0 = G('capG' + L.n, () => { const q = new TT.CircleGeometry(HR + .015, 24); q.rotateX(-Math.PI / 2); return lidUV(q); });
    // (2026-12-16) the lids wear the field's own picture at their own place (they were cut from the plain cloth, so on the 畑 and
    // the new boards the shut lids stood out as a grid of discs — 集合体恐怖症への配慮): one material with the plate
    // each lid's own place in the picture: an offset per instance (attribute iuv) added to the map's and the bump map's UVs
    const lidM = own['lidI' + fk] || (own['lidI' + fk] = (() => { const m = felt.clone(); m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 iuv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv += iuv;\n#endif\n#ifdef USE_BUMPMAP\nvBumpMapUv += iuv;\n#endif'); }; m.customProgramCacheKey = () => 'mrLidUV'; return m; })());
    const lidG = lidG0.clone(), capG = capG0.clone(), iuvL = new TT.InstancedBufferAttribute(new Float32Array(128), 2), iuvC = new TT.InstancedBufferAttribute(new Float32Array(128), 2);
    lidG.setAttribute('iuv', iuvL); capG.setAttribute('iuv', iuvC);
    const lids = inst(lidG, lidM), caps = inst(capG, lidM); lids.castShadow = true; lids.receiveShadow = caps.receiveShadow = true;
    const lidK = new Float32Array(64), Mx = new TT.Matrix4(), Mr = new TT.Matrix4();
    // (宝島) the chest squares' lids are gilded
    const gild = chestSq.length ? new Set(chestSq) : null, C_W = new TT.Color(1, 1, 1), C_G = lin(0xffcf5a);
    const sync = () => {
      let nc = 0, no = 0;
      for (const sq of holes) {
        const k = lidK[sq], [x, z] = cellL(sq);
        if (!k) { Mx.makeTranslation(x, FY + .001, z); if (gild) caps.setColorAt(nc, gild.has(sq) ? C_G : C_W); iuvC.setXY(nc, x / S, -z / S); caps.setMatrixAt(nc++, Mx); continue; }
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        Mx.makeTranslation(x, FY + .001 + e * .02, z - HR); Mr.makeRotationX(-e * 1.75); Mx.multiply(Mr); Mr.makeTranslation(0, 0, HR); Mx.multiply(Mr);
        if (gild) lids.setColorAt(no, gild.has(sq) ? C_G : C_W); iuvL.setXY(no, x / S, -z / S); lids.setMatrixAt(no, Mx); Mx.makeTranslation(x, 0, z); tubes.setMatrixAt(no, Mx); bots.setMatrixAt(no, Mx); no++;
      }
      caps.count = nc; lids.count = tubes.count = bots.count = no;
      iuvL.needsUpdate = iuvC.needsUpdate = true;
      for (const m of [caps, lids, tubes, bots]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    };
    const lid = (sq, k) => { lidK[sq] = Math.max(0, Math.min(1, k)); sync(); };
    sync();
    g.userData.lid = lid; g.userData.lidK = lidK;
    // 雪の庭: a snowman on the shut lid of each of its squares; melt(sqs) slumps them into a puddle that dries away
    if (look === 'snow') {
      const men = {}, melting = [];
      let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (const sq of snowSq) { const m = snowman(), [x, z] = cellL(sq); m.position.set(x, FY, z); m.rotation.y = (rnd() - .5) * .7; g.add(m); men[sq] = m; }
      g.userData.melt = sqs => { for (const sq of sqs) { const m = men[sq]; if (!m) continue; delete men[sq]; melting.push({ m, t0: null }); } };
      const pg = G('puddle', () => { const c = new TT.CircleGeometry(.4, 24); c.rotateX(-Math.PI / 2); return c; });
      ticks.push(t => {
        if (!melting.length) return false;
        for (let i = melting.length - 1; i >= 0; i--) {
          const x = melting[i]; if (x.t0 == null) { x.t0 = t; x.pd = new TT.Mesh(pg, snowMats().puddle.clone()); x.pd.position.set(x.m.position.x, FY + .004, x.m.position.z); x.pd.scale.setScalar(.2); x.pd.userData.keep = true; g.add(x.pd); }
          const k = (t - x.t0) / 1.6, e = Math.min(1, k), b = x.m.children[0];
          if (k < 1) { b.scale.set(1 + e * .5, Math.max(.04, 1 - e * e * .96 - e * .0), 1 + e * .5); b.position.y = -e * .02; x.m.visible = true; }
          else x.m.visible = false;
          x.pd.scale.setScalar(.2 + Math.min(1, k * 1.2) * .9); x.pd.material.opacity = .7 * Math.max(0, Math.min(1, (2.6 - k) / 1));
          if (k > 2.6) { g.remove(x.m); g.remove(x.pd); x.pd.material.dispose(); melting.splice(i, 1); }
        }
        return true;
      });
    }
    // 宝島: a gold frame on each chest square
    if (chestSq.length) {
      const fm = own.chestF || (own.chestF = new TT.MeshStandardMaterial({ map: chestTex(), transparent: true, roughness: .35, metalness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      const cw = S / L.n * .98, fg = G('chestF' + L.n, () => { const sh = new TT.Shape(); sh.moveTo(-cw / 2, -cw / 2); sh.lineTo(cw / 2, -cw / 2); sh.lineTo(cw / 2, cw / 2); sh.lineTo(-cw / 2, cw / 2); sh.closePath(); const h = new TT.Path(); h.absarc(0, 0, HR + .03, 0, Math.PI * 2, true); sh.holes.push(h); const q = new TT.ShapeGeometry(sh, 16); q.rotateX(-Math.PI / 2); const P = q.attributes.position, UV = q.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, P.getX(i) / cw + .5, .5 - P.getZ(i) / cw); return q; });
      for (const sq of chestSq) { const [x, z] = cellL(sq), f = new TT.Mesh(fg, fm); f.position.set(x, FY + .003, z); f.receiveShadow = true; f.renderOrder = 1; g.add(f); }
    }
    // 畑: the scarecrows on their squares, and two pumpkins on the bezel
    if (look === 'farm') {
      let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (const sq of block) { if (!L.on(sq)) continue; const c = scarecrow(), [x, z] = cellL(sq); c.position.set(x, FY, z); c.rotation.y = (rnd() - .5) * .6; g.add(c); }
      // (2026-12-16 ユーザー「かぼちゃ、せっかくなので四隅に置いて欲しい」) one on each corner of the bezel, inside its rounding
      [[-1, -1, 1.05, .7], [1, -1, .95, 2.1], [-1, 1, .9, -.9], [1, 1, 1, -.4]].forEach(([sx, sz, sc, ry]) => { const p = pumpkin(sc); p.position.set(sx * (O - .3), FY + .1, sz * (O - .3)); p.rotation.y = ry; g.add(p); });
    }
    // (2026-12-16 ユーザー「これも四隅に置いて欲しいのと、クリスマス仕様の盤にして欲しい」) a Christmas tree on each corner, presents
    // at their feet, holly in the middle of each side, fairy lights along the snow
    if (look === 'snow') {
      [[-1, -1, 1.15, .2], [1, -1, .95, 1.3], [-1, 1, 1, -.7], [1, 1, 1.05, 2.4]].forEach(([sx, sz, sc, ry], i) => {
        const p = pine(sc); p.position.set(sx * (O - .3), FY + .12, sz * (O - .3)); p.rotation.y = ry; g.add(p);
        const along = i % 2 ? [0, 1] : [1, 0], gx = sx * (O - .3) - sx * along[0] * .44, gz = sz * (O - .3) - sz * along[1] * .44;
        const g1 = gift(.24, .18, .21, i % 3, i % 2); g1.position.set(gx, FY + .13, gz); g1.rotation.y = ry * .7; g.add(g1);
        const g2 = gift(.15, .12, .15, (i + 1) % 3, (i + 1) % 2); g2.position.set(gx - sx * along[0] * .23 + sx * along[1] * .02, FY + .13, gz - sz * along[1] * .23 + sz * along[0] * .02); g2.rotation.y = -ry; g.add(g2);
      });
      const r = (O + I) / 2 + .06;
      [[0, -r, 0], [r, 0, -Math.PI / 2], [0, r, Math.PI], [-r, 0, Math.PI / 2]].forEach(([x, z, a]) => { const h = holly(); h.scale.setScalar(1.6); h.position.set(x, FY + .17, z); h.rotation.y = a + .4; g.add(h); });
      xmasLights(g, L, ticks);
    }
    if (look === 'beach') {
      const ps = parasol(); ps.position.set(-O + .3, FY + .1, -O + .3); g.add(ps);
      const sf = starfish(1.5); sf.position.set(O - .32, FY + .13, O - .3); sf.rotation.y = .5; g.add(sf);
      const s1 = shell(1.5); s1.position.set(O - .3, FY + .1, -O + .3); s1.rotation.y = .7; g.add(s1); const s2 = shell(1.05); s2.position.set(O - .5, FY + .1, -O + .28); s2.rotation.y = -.4; g.add(s2);
      const pl = pail(); pl.position.set(-O + .3, FY + .1, O - .3); pl.scale.setScalar(1.35); g.add(pl);
    }
    if (look === 'isle') {
      const ch = chestProp(); ch.position.set(O - .38, FY + .1, -O + .36); ch.rotation.y = -.6; ch.scale.setScalar(1.05); g.add(ch);
      const pm = palm(1.25); pm.position.set(-O + .3, FY + .1, -O + .3); g.add(pm);
      coins(g, [[-O + .3, FY + .108, O - .32, 0, 0], [-O + .36, FY + .108, O - .26, 0, 0], [-O + .26, FY + .108, O - .24, 0, 0], [-O + .31, FY + .122, O - .28, .15, 0], [-O + .32, FY + .136, O - .3, 0, .1], [O - .3, FY + .108, O - .3, 0, 0], [O - .36, FY + .108, O - .36, 0, 0]]);
    }
    // a brass name plate on the front with a mole and a hammer (no words: every language). (2026-12-16 ユーザー「側面のここは光る
    // プレート状にしてほしい」) a raised, polished plate on four screws; the mole, the hammer and the discs are embossed (a bump map of
    // the same drawing) and catch the light
    const plDraw = (c, W, Hh, bump) => {
      const cx = W / 2, ink = bump ? '#fff' : null;
      if (bump) { c.fillStyle = '#000'; c.fillRect(0, 0, W, Hh); } else { const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#fbe3a0'); gr.addColorStop(.45, '#d6a64a'); gr.addColorStop(.55, '#c8943a'); gr.addColorStop(1, '#a8782a'); c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
        c.globalAlpha = .07; for (let x = 0; x < W; x += 2) { c.fillStyle = (x / 2) % 3 ? '#fff' : '#5a3a12'; c.fillRect(x, 0, 1, Hh); } c.globalAlpha = 1; }   // (fine brushed lines)
      const shapes = col => {
        c.fillStyle = col; c.beginPath(); c.arc(cx - 30, 74, 30, Math.PI, 0); c.fill(); c.fillRect(cx - 60, 74, 60, 30);   // a mole
        c.save(); c.translate(cx + 40, 60); c.rotate(-.5); c.fillRect(-6, 0, 12, 52); c.fillRect(-26, -18, 52, 26); c.restore();   // a hammer
        for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(70 + i * 22, 64, 8, 0, 7); c.arc(W - 70 - i * 22, 64, 8, 0, 7); c.fill(); }
      };
      c.lineWidth = 5; c.strokeStyle = ink || 'rgba(255,240,200,.75)'; c.strokeRect(14, 14, W - 28, Hh - 28);
      if (bump) { shapes('#fff'); return; }
      c.save(); c.translate(2, 3); shapes('rgba(70,40,6,.55)'); c.restore();   // (the emboss: a shadow below right,
      c.save(); c.translate(-1, -1); shapes('rgba(255,248,220,.9)'); c.restore();   // a glint above left, the raised face)
      shapes('#c89236');
      c.fillStyle = '#4a2e0c'; c.beginPath(); c.arc(cx - 40, 68, 4, 0, 7); c.arc(cx - 20, 68, 4, 0, 7); c.fill();
      for (let i = 0; i < 4; i++) for (const sd of [0, 1]) { const x = sd ? W - 70 - i * 22 : 70 + i * 22, dark = (i + sd) % 2 === 0; c.fillStyle = dark ? '#2a2420' : '#f5f1e6'; c.beginPath(); c.arc(x, 64, 6, 0, 7); c.fill(); }
    };
    const plq = X.canvasTex('mrPlaque2', 512, 128, (c, W, Hh) => plDraw(c, W, Hh, false)), plb = X.canvasTex('mrPlaqueB', 512, 128, (c, W, Hh) => plDraw(c, W, Hh, true));
    const plm = own.plm || (own.plm = X.M({ map: plq, bumpMap: plb, bumpScale: .02, metalness: .85, roughness: .24, clearcoat: .6, clearcoatRoughness: .15 }));
    const brs = own.plBrass || (own.plBrass = X.M({ color: 0xc8963c, metalness: .92, roughness: .26 }));
    const PZ = O + .07;
    g.add(X.mesh(G('plBack', () => X.RB(2.5, .68, .05, .02, 2)), brs, 0, FY * .5, PZ + .025));
    const pl = X.mesh(G('plq', () => new TT.PlaneGeometry(2.4, .6)), plm, 0, FY * .5, PZ + .052); g.add(pl);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const sc = X.mesh(G('plScrew', () => { const q = new TT.SphereGeometry(.035, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); q.rotateX(Math.PI / 2); q.scale(1, 1, .5); return q; }), brs, sx * 1.14, FY * .5 + sy * .24, PZ + .05); g.add(sc); }
    g.userData.S = S; g.userData.top = FY; g.userData.FY = FY; g.userData.holeR = HR; g.userData.cell = cellL; g.userData.n = L.n; g.userData.look = look; g.userData.on = L.on;
    // (遊園地) the bulbs' chase: the game calls tick(seconds) every frame; true when something changed (a redraw)
    g.userData.tick = t => { let ch = false; for (const f of ticks) if (f(t)) ch = true; return ch; };
    if (live) return g;
    // the showcase: the opening discs and three moles out (one of each helmet); 畑 with its scarecrows
    showcase(g, cellL, lid);
    return g;
  }
  function showcase(g, cellL, lid) {
    const RM = X.rvMats(), pos = { 27: 0, 28: 1, 35: 1, 36: 0, 19: 1, 26: 1, 37: 0, 44: 1, 20: 0, 29: 1 };
    for (const k in pos) { const [x, z] = cellL(+k), d = X.rvDisc(RM); if (!pos[k]) d.rotation.x = Math.PI; d.position.set(x, FY + X.rvDisc.H / 2, z); g.add(d); const c = X.contact(X.rvDisc.R); c.position.set(x, FY + .002, z); g.add(c); }
    [[18, 1], [43, 2], [21, 3], [42, 1]].forEach(([sq, k], i) => { lid(sq, 1); const m = mole(); m.userData.helmet(k); const [x, z] = cellL(sq); m.position.set(x, FY + UP - (i === 3 ? .25 : 0), z); g.add(m); });
  }

  /* ---------- the mole: round head and body, pink nose, shiny eyes, little paws on the rim; a helmet in its colours ---------- */
  function mats() {
    if (own.fur) return own;
    const TT = T();
    const furT = X.canvasTex('mrFur', 256, 256, (c, W) => { const N = X.makeNoise(77), img = c.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = (N(x / 3, y / 1.2, 2) - .5) * 40 + (N(x / 30, y / 30, 3) - .5) * 26, i = (y * W + x) * 4; d[i] = 150 + v; d[i + 1] = 104 + v * .8; d[i + 2] = 72 + v * .6; d[i + 3] = 255; }
      c.putImageData(img, 0, 0); });
    own.fur = X.M({ map: furT, roughness: .92, bumpScale: .01, sheen: new TT.Color(0x6a4a30) });
    own.belly = X.M({ color: 0xe8c9a0, roughness: .9 });
    own.pink = X.M({ color: 0xf28aa0, roughness: .45 });
    own.paw = X.M({ color: 0xf0b8b0, roughness: .7 });
    own.eye = X.M({ color: 0x141014, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 });
    own.shine = new TT.MeshBasicMaterial({ color: 0xffffff });
    own.blush = new TT.MeshBasicMaterial({ color: 0xff8f9c, transparent: true, opacity: .45, depthWrite: false });
    own.hB = X.M({ color: 0x1c1d22, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
    own.hW = X.M({ color: 0xf4f1e8, roughness: .26, clearcoat: 1, clearcoatRoughness: .08 });
    own.lamp = new TT.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false });
    own.hG = X.M({ color: 0xf2c14a, metalness: .85, roughness: .18, clearcoat: 1, clearcoatRoughness: .05, emissive: lin(0x5a3a00), emissiveIntensity: .35 });   // (遊園地: the gold mole)
    own.star = new TT.MeshBasicMaterial({ color: 0xffd34a, toneMapped: false, transparent: true, depthWrite: false });
    return own;
  }
  const geo = {};
  function G(k, f) { return geo[k] || (geo[k] = f()); }
  function mole() {
    const TT = T(), m = mats(), g = new TT.Group(), sc = new TT.Group(), body = new TT.Group(); sc.scale.setScalar(1.12); g.add(sc); sc.add(body);   // (sc: the mole fills its hole — 2026-12-10)
    const furG = G('fur', () => { const s = new TT.SphereGeometry(.3, 18, 12); return s; });
    const b = X.mesh(furG, m.fur, 0, .3, 0); b.scale.set(1, 1.42, .95); body.add(b);
    const bel = X.mesh(G('bel', () => new TT.SphereGeometry(.2, 12, 8)), m.belly, 0, .22, .17); bel.scale.set(1, 1.3, .55); body.add(bel);
    // the face (on the round head, nothing flat): eyes, highlights, a pink nose on a little snout, blush
    const snout = X.mesh(G('snout', () => new TT.SphereGeometry(.11, 10, 6)), m.belly, 0, .43, .25); snout.scale.set(1.1, .8, .9); body.add(snout);
    const nose = X.mesh(G('nose', () => new TT.SphereGeometry(.055, 8, 6)), m.pink, 0, .46, .345); body.add(nose);
    const eyes = new TT.Group(); body.add(eyes);
    for (const sx of [-1, 1]) {
      const e = X.mesh(G('eye', () => new TT.SphereGeometry(.042, 8, 6)), m.eye, sx * .1, .55, .255); e.scale.set(1, 1.2, .7); eyes.add(e);
      const h = new TT.Mesh(G('shine', () => new TT.SphereGeometry(.013, 6, 4)), m.shine); h.position.set(sx * .1 + .012, .567, .283); eyes.add(h);
      const bl = new TT.Mesh(G('blush', () => new TT.CircleGeometry(.045, 10)), m.blush); bl.position.set(sx * .175, .45, .238); bl.rotation.y = sx * .55; body.add(bl);
    }
    // ×_× eyes for a bonk (two crossed bars, shown instead of the eyes)
    const xx = new TT.Group(); xx.visible = false; body.add(xx);
    for (const sx of [-1, 1]) for (const a of [.8, -.8]) { const bar = new TT.Mesh(G('xbar', () => new TT.BoxGeometry(.075, .016, .012)), m.eye); bar.position.set(sx * .1, .55, .268); bar.rotation.z = a; xx.add(bar); }
    // paws resting on the rim of the hole
    for (const sx of [-1, 1]) { const p = X.mesh(G('paw', () => new TT.SphereGeometry(.07, 8, 5)), m.paw, sx * .19, .1, .27); p.scale.set(1.15, .6, 1); body.add(p); }
    // the helmet: a shiny dome with a brim and a little lamp; black, white, or split (left black, right white)
    const helm = new TT.Group(); helm.position.set(0, .62, -.01); body.add(helm);
    const halfG = G('dome', () => new TT.SphereGeometry(.245, 10, 6, 0, Math.PI, 0, Math.PI / 2));
    const hl = new TT.Mesh(halfG, m.hB), hr = new TT.Mesh(halfG, m.hW); hl.rotation.y = Math.PI / 2; hr.rotation.y = -Math.PI / 2;   // (two halves: −x and +x)
    hl.castShadow = hr.castShadow = true; helm.add(hl, hr);
    const brimG = G('brim', () => { const t = new TT.TorusGeometry(.245, .03, 4, 22); t.rotateX(Math.PI / 2); return t; });
    const brim = new TT.Mesh(brimG, m.hB); helm.add(brim);
    const lamp = new TT.Mesh(G('lamp', () => new TT.CylinderGeometry(.045, .05, .03, 12)), m.lamp); lamp.rotation.x = Math.PI / 2 - .5; lamp.position.set(0, .12, .2); helm.add(lamp);
    helm.scale.set(1, .82, 1);
    // dizzy stars over the head (the stun)
    const stars = new TT.Group(); stars.visible = false; stars.position.y = .95; sc.add(stars);
    const starG = G('star', () => { const s = new TT.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .035 : .085; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new TT.ShapeGeometry(s); });
    for (let i = 0; i < 3; i++) { const st = new TT.Mesh(starG, m.star); st.userData.a = i / 3 * Math.PI * 2; stars.add(st); }
    // the gold mole (遊園地): a gold helmet while it is open to both sides; if only one side can still take it, that side's colour
    // with a gold brim. Sparkles circle it
    const sparks = new TT.Group(); sparks.visible = false; sparks.position.y = .72; sc.add(sparks);
    for (let i = 0; i < 4; i++) { const st = new TT.Mesh(starG, m.star); st.userData.a = i / 4 * Math.PI * 2; st.scale.setScalar(.75); sparks.add(st); }
    g.userData.helmet = k => {
      g.userData.k = k; const au = g.userData.isGold;
      hl.material = au && k === 3 ? m.hG : k === 2 ? m.hW : m.hB; hr.material = au && k === 3 ? m.hG : k === 1 ? m.hB : m.hW; brim.material = au ? m.hG : k === 2 ? m.hW : m.hB;
    };
    g.userData.gold = on => { g.userData.isGold = !!on; sparks.visible = !!on; g.userData.helmet(g.userData.k || 3); };
    g.userData.goldSpin = t => { sparks.children.forEach(s => { const a = s.userData.a + t * 2.6; s.position.set(Math.cos(a) * .3, Math.sin(t * 5 + s.userData.a) * .05, Math.sin(a) * .3); s.lookAt(s.position.x * 3, 3, s.position.z * 3 + 4); s.scale.setScalar(.6 + .25 * Math.sin(t * 7 + s.userData.a * 2)); }); };
    g.userData.face = f => { eyes.visible = f !== 'bonk'; xx.visible = f === 'bonk'; stars.visible = f === 'dizzy'; };
    g.userData.spinStars = t => { stars.children.forEach(s => { const a = s.userData.a + t * 4; s.position.set(Math.cos(a) * .22, Math.sin(t * 6 + s.userData.a) * .03, Math.sin(a) * .22); s.lookAt(s.position.x * 3, 3, s.position.z * 3 + 4); }); };
    // fewer draw calls (2026-12-10 スマホで重い): the pairs that never change join into one mesh each (the eyes among themselves;
    // the eyes, the ×_× eyes and the helmet stay apart: they are shown, hidden or recoloured)
    if (X.mergeStatic) { try { X.mergeStatic(eyes); eyes.userData.keep = xx.userData.keep = helm.userData.keep = true; X.mergeStatic(body); } catch (e) {} }
    g.userData.body = body;
    g.userData.helmet(3);
    return g;
  }

  /* ---------- the squeaky toy hammer: a bellows head on a stick; the group's origin is the grip, the head along −z ---------- */
  function hammer(c) {
    const TT = T(), g = new TT.Group(), red = c !== 'blue';
    const key = 'ham' + (red ? 'R' : 'B');
    const head = own[key] || (own[key] = X.M({ color: red ? 0xf0483c : 0x3c7ff0, roughness: .35, clearcoat: .6, clearcoatRoughness: .2 }));
    const cap = own.hamCap || (own.hamCap = X.M({ color: 0xfff6e0, roughness: .4 }));
    const stick = own.hamStick || (own.hamStick = X.M({ color: 0xffd23a, roughness: .4 }));
    const L = 1.25;
    const st = X.mesh(G('hst', () => new TT.CylinderGeometry(.05, .06, L, 10)), stick); st.rotation.x = Math.PI / 2; st.position.z = -L / 2; g.add(st);
    const hd = new TT.Group(); hd.position.z = -L; g.add(hd);
    // the bellows: a fat drum with ribs, white caps both ends (the head lies across the stick: along x)
    const drum = X.mesh(G('hdr', () => { const pts = []; for (let i = 0; i <= 12; i++) { const y = -.26 + .52 * i / 12; pts.push(new TT.Vector2(.19 + (i % 2 ? -.025 : 0) + (i === 0 || i === 12 ? -.03 : 0), y)); } return new TT.LatheGeometry(pts, 20); }), head);
    drum.rotation.z = Math.PI / 2; hd.add(drum);
    for (const sx of [-1, 1]) { const cp = X.mesh(G('hcap', () => new TT.CylinderGeometry(.17, .17, .06, 20)), cap); cp.rotation.z = Math.PI / 2; cp.position.x = sx * .28; hd.add(cp); }
    g.userData.head = hd; g.userData.L = L;
    return g;
  }

  const model = (live, o) => board(live, o);
  model.mole = mole; model.hammer = hammer; model.UP = UP; model.DOWN = DOWN; model.dims = { S, CELL, FY, HR }; model.LOOKS = LOOKS; model.lay = lay;
  X.MODELS.molereversi = model;
})();
