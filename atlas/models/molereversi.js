/* =====================================================================
   モグラたたきリバーシ 3D — the board (a little wooden whack-a-mole cabinet with a reversi field on top), the moles, the
   squeaky hammers. Used by the table play (atlas/games/molereversi.js), the rules course and the showcase.
     Table3D.MODELS.molereversi(live, o) → the board (o: { look 'lawn'|'fair'|'farm' (default: Table3D.BOARDS.molereversi), n 8|6,
                                           block: the scarecrows' squares }): userData { S, top, FY, holeR, cell(sq) → [x, z], n, look,
                                           on(sq) (a square of this size), lid(sq, k), tick(t) (the fair's bulbs) }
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
  // moles), 畑 (scarecrows) — Table3D.BOARDS.molereversi; the rules of each are the game's (atlas/games/molereversi.js LOOK_RULE)
  const LOOKS = ['lawn', 'fair', 'farm'];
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
  const FIELD = { lawn: fieldTex, fair: fairTex, farm: farmTex };

  /* ---------- 遊園地: the bulbs round the cabinet and the arch over the far side; 畑: scarecrows, pumpkins ---------- */
  function bulbsRound(g, L, tick) {
    const TT = T(), R = L.S / 2 + .3, step = .46, pts = [];
    const side = Math.round(2 * R / step);
    for (let s = 0; s < 4; s++) for (let i = 0; i < side; i++) {
      const t = -R + i * 2 * R / side;
      pts.push(s === 0 ? [t, -R] : s === 1 ? [R, t] : s === 2 ? [-t, R] : [-R, -t]);
    }
    const geo = new TT.SphereGeometry(.062, 10, 7), mat = new TT.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const im = new TT.InstancedMesh(geo, mat, pts.length); im.userData.keep = true; im.castShadow = false;
    const M4 = new TT.Matrix4(), C0 = new TT.Color(), WARM = lin(0xfff0b8), DIM = lin(0xb07a2a);
    pts.forEach(([x, z], i) => { M4.makeTranslation(x, FY + .135, z); im.setMatrixAt(i, M4); im.setColorAt(i, WARM); });
    g.add(im);
    // sockets: a gold ring under each bulb
    const sk = new TT.InstancedMesh(new TT.CylinderGeometry(.07, .08, .04, 10), X.M({ color: 0xd8a640, metalness: .9, roughness: .3 }), pts.length); sk.userData.keep = true;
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
    const n = 15, geo = new TT.SphereGeometry(.06, 10, 7), mat = new TT.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), im = new TT.InstancedMesh(geo, mat, n); im.userData.keep = true;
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
    const mound = X.mesh(G('crMound', () => { const s = new TT.SphereGeometry(.36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); s.scale(1, .32, 1); return s; }), m.mound, 0, 0, 0); g.add(mound);
    g.add(X.mesh(G('crPole', () => new TT.CylinderGeometry(.03, .036, 1.12, 8)), m.pole, 0, .56, 0));
    const bar = X.mesh(G('crBar', () => new TT.CylinderGeometry(.026, .026, .92, 8)), m.pole, 0, .74, 0); bar.rotation.z = Math.PI / 2; g.add(bar);
    const shirt = X.mesh(G('crShirt', () => { const b = new TT.CylinderGeometry(.15, .2, .42, 12); return b; }), m.shirt, 0, .62, 0); shirt.scale.z = .7; g.add(shirt);
    for (const sx of [-1, 1]) {
      const sl = X.mesh(G('crSleeve', () => new TT.CylinderGeometry(.075, .085, .3, 10)), m.shirt, sx * .27, .74, 0); sl.rotation.z = Math.PI / 2; g.add(sl);
      for (let i = 0; i < 3; i++) { const st = X.mesh(G('crStraw', () => new TT.ConeGeometry(.03, .14, 5)), m.straw, sx * (.44 + .02 * i), .74 + (i - 1) * .04, (i - 1) * .02); st.rotation.z = -sx * (Math.PI / 2 + (i - 1) * .35); g.add(st); }
    }
    for (let i = 0; i < 4; i++) { const st = X.mesh(G('crStraw', () => new TT.ConeGeometry(.03, .14, 5)), m.straw, (i - 1.5) * .07, .38, .05); st.rotation.x = Math.PI; st.rotation.z = (i - 1.5) * .25; g.add(st); }
    const head = X.mesh(G('crHead', () => new TT.SphereGeometry(.17, 18, 12)), m.head, 0, 1.0, 0); head.scale.set(1, 1.05, .95); g.add(head);
    for (const sx of [-1, 1]) { const e = X.mesh(G('crEye', () => new TT.SphereGeometry(.024, 8, 6)), m.ink, sx * .06, 1.03, .155); g.add(e); }
    const smile = X.mesh(G('crSmile', () => new TT.TorusGeometry(.07, .011, 5, 14, Math.PI)), m.ink, 0, .975, .15); smile.rotation.z = Math.PI; smile.rotation.x = -.25; g.add(smile);
    for (const sx of [-1, 1]) { const st = X.mesh(G('crStitch', () => new TT.BoxGeometry(.006, .03, .01)), m.ink, sx * .07, .965, .148); g.add(st); }
    const nose = X.mesh(G('crNose', () => new TT.ConeGeometry(.028, .09, 8)), m.orange, 0, 1.0, .19); nose.rotation.x = Math.PI / 2; g.add(nose);
    const brim = X.mesh(G('crBrim', () => new TT.CylinderGeometry(.27, .28, .022, 22)), m.straw, 0, 1.13, 0); brim.rotation.x = -.12; g.add(brim);
    const crown = X.mesh(G('crCrown', () => new TT.CylinderGeometry(.12, .15, .15, 16)), m.straw, 0, 1.21, -.01); crown.rotation.x = -.12; g.add(crown);
    const band = X.mesh(G('crBand', () => new TT.CylinderGeometry(.152, .152, .04, 16)), m.band, 0, 1.16, -.004); band.rotation.x = -.12; g.add(band);
    if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }
  function pumpkin(s) {
    const TT = T(), m = crowMats(), g = new TT.Group();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = X.mesh(G('pkLobe', () => new TT.SphereGeometry(.16, 12, 9)), m.orange, Math.cos(a) * .08, .13, Math.sin(a) * .08); l.scale.set(.75, .82, .75); g.add(l); }
    const st = X.mesh(G('pkStem', () => new TT.CylinderGeometry(.02, .03, .1, 6)), m.stem, 0, .29, 0); st.rotation.z = .3; g.add(st);
    g.scale.setScalar(s); if (X.mergeStatic) { try { X.mergeStatic(g); } catch (e) {} }
    return g;
  }

  // o: { look, n (8 | 6), block: [the squares nobody plays: the 畑 board's scarecrows] }
  function board(live, o) {
    o = o || {};
    const TT = T(), g = new TT.Group(), look = LOOKS.includes(o.look) ? o.look : lookNow(), L = lay(o.n === 6 ? 6 : 8), { S, O, I } = L, cellL = L.cell;
    const block = new Set(o.block || (!live && look === 'farm' ? [12, 51, 17, 46] : [])), holes = []; for (let sq = 0; sq < 64; sq++) if (L.on(sq) && !block.has(sq)) holes.push(sq);
    const ticks = [];
    // the cabinet: a rounded square ring (its outside is the cabinet's sides, its top the bezel just above the field)
    const rr = .5, sh = new TT.Shape();
    sh.moveTo(-O + rr, -O); sh.lineTo(O - rr, -O); sh.quadraticCurveTo(O, -O, O, -O + rr); sh.lineTo(O, O - rr); sh.quadraticCurveTo(O, O, O - rr, O); sh.lineTo(-O + rr, O); sh.quadraticCurveTo(-O, O, -O, O - rr); sh.lineTo(-O, -O + rr); sh.quadraticCurveTo(-O, -O, -O + rr, -O);
    const hole = new TT.Path(); hole.moveTo(-I, -I); hole.lineTo(-I, I); hole.lineTo(I, I); hole.lineTo(I, -I); hole.closePath(); sh.holes.push(hole);
    const H = FY + .1, bz = new TT.ExtrudeGeometry(sh, { depth: H - .14, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 5, curveSegments: 10 });
    bz.rotateX(-Math.PI / 2); bz.translate(0, .07, 0);
    {   // UVs: the top from above, the sides wrapped round (the grain runs level round the cabinet)
      const P = bz.attributes.position, N = bz.attributes.normal, UV = bz.attributes.uv; bz.computeVertexNormals();
      for (let i = 0; i < UV.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = Math.abs(N.getY(i));
        if (ny > .7) UV.setXY(i, (x + O) / (2 * O), (z + O) / (2 * O));
        else { const a = Math.abs(N.getX(i)) > Math.abs(N.getZ(i)) ? z * Math.sign(N.getX(i)) : x * -Math.sign(N.getZ(i)); UV.setXY(i, (a + O) / (2 * O) * 2, y / H * .6); }
      }
    }
    const woodT = own.wood || (own.wood = X.wood('mrWood', '#c2834a', '#9a6233', 1024, 1024, .8));
    let cab, base;
    if (look === 'fair') {   // candy-apple red lacquer, a gold rim
      cab = own.fairCab || (own.fairCab = X.M({ color: 0xc01f2b, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 }));
      base = own.fairBase || (own.fairBase = X.M({ color: 0x6a1016, roughness: .5 }));
    } else if (look === 'farm') {   // weathered barn boards
      const bt = own.barn || (own.barn = X.wood('mrBarn', '#a88462', '#6e5038', 1024, 1024, 1.4));
      cab = own.farmCab || (own.farmCab = X.M({ map: bt, color: 0xffffff, roughness: .78, bumpScale: .006 }));
      base = own.farmBase || (own.farmBase = X.M({ map: bt, roughness: .85, bumpScale: .004 }));
    } else {
      cab = own.cab || (own.cab = X.M({ map: woodT, color: 0xffffff, roughness: .42, clearcoat: .6, clearcoatRoughness: .25, bumpScale: .003 }));
      base = own.base || (own.base = X.M({ map: woodT, roughness: .55, bumpScale: .002 }));
    }
    g.add(X.mesh(bz, cab));
    g.add(X.mesh(X.RB(O * 2 - .2, .12, O * 2 - .2, .05, 2), base, 0, .06, 0));
    if (look === 'fair') {   // a gold rim along the inner edge of the bezel
      const rim = own.rimM || (own.rimM = X.M({ color: 0xe6b54e, metalness: .9, roughness: .26 }));
      const rs = new TT.Shape(), J = I + .12; rs.moveTo(-J, -J); rs.lineTo(J, -J); rs.lineTo(J, J); rs.lineTo(-J, J); rs.closePath();
      const rh = new TT.Path(); rh.moveTo(-I, -I); rh.lineTo(-I, I); rh.lineTo(I, I); rh.lineTo(I, -I); rh.closePath(); rs.holes.push(rh);
      const rg = new TT.ExtrudeGeometry(rs, { depth: .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }); rg.rotateX(-Math.PI / 2); rg.translate(0, FY + .1 + .003, 0);
      const rm = X.mesh(rg, rim); rm.castShadow = false; g.add(rm);
      bulbsRound(g, L, ticks); arch(g, L, ticks);
    }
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
    const lidUV = geo => { const UV = geo.attributes.uv, P = geo.attributes.position; for (let i = 0; i < UV.count; i++) UV.setXY(i, .5 + P.getX(i) / 8.4, .5 + P.getZ(i) / 8.4); return geo; };
    const lidG = G('lidG', () => { const q = new TT.CylinderGeometry(HR + .015, HR + .015, .05, 24, 1); q.translate(0, -.025, 0); return lidUV(q); });
    const capG = G('capG', () => { const q = new TT.CircleGeometry(HR + .015, 24); q.rotateX(-Math.PI / 2); return lidUV(q); });
    const lk = 'lid' + look;
    const lidM = own[lk] || (own[lk] = look === 'fair' ? X.M({ map: velvet(), color: 0xffffff, roughness: .92, sheen: new TT.Color(0x4a4aa0) })
      : look === 'farm' ? X.M({ map: soil(), color: 0xffffff, roughness: 1, bumpScale: .01 })
      : X.M({ map: X.felt('mrFelt', '#3f9a46'), color: 0xffffff, roughness: 1, sheen: new TT.Color(0x1d4a22) }));
    const lids = inst(lidG, lidM), caps = inst(capG, lidM); lids.castShadow = true; lids.receiveShadow = caps.receiveShadow = true;
    const lidK = new Float32Array(64), Mx = new TT.Matrix4(), Mr = new TT.Matrix4();
    const sync = () => {
      let nc = 0, no = 0;
      for (const sq of holes) {
        const k = lidK[sq], [x, z] = cellL(sq);
        if (!k) { Mx.makeTranslation(x, FY + .001, z); caps.setMatrixAt(nc++, Mx); continue; }
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        Mx.makeTranslation(x, FY + .001 + e * .02, z - HR); Mr.makeRotationX(-e * 1.75); Mx.multiply(Mr); Mr.makeTranslation(0, 0, HR); Mx.multiply(Mr);
        lids.setMatrixAt(no, Mx); Mx.makeTranslation(x, 0, z); tubes.setMatrixAt(no, Mx); bots.setMatrixAt(no, Mx); no++;
      }
      caps.count = nc; lids.count = tubes.count = bots.count = no;
      for (const m of [caps, lids, tubes, bots]) m.instanceMatrix.needsUpdate = true;
    };
    const lid = (sq, k) => { lidK[sq] = Math.max(0, Math.min(1, k)); sync(); };
    sync();
    g.userData.lid = lid; g.userData.lidK = lidK;
    // 畑: the scarecrows on their squares, and two pumpkins on the bezel
    if (look === 'farm') {
      let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (const sq of block) { if (!L.on(sq)) continue; const c = scarecrow(), [x, z] = cellL(sq); c.position.set(x, FY, z); c.rotation.y = (rnd() - .5) * .6; g.add(c); }
      const p1 = pumpkin(1.2); p1.position.set(-O + .3, FY + .1, -O + .3); p1.rotation.y = .7; g.add(p1);
      const p2 = pumpkin(.95); p2.position.set(O - .3, FY + .1, O - .32); p2.rotation.y = -.4; g.add(p2);
      const p3 = pumpkin(.7); p3.position.set(O - .3, FY + .1, -O + .3); g.add(p3);
    }
    // a brass name plate on the front with a mole and a hammer (no words: every language)
    const plq = X.canvasTex('mrPlaque', 512, 128, (c, W, Hh) => {
      const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#f3d58a'); gr.addColorStop(.5, '#c9973e'); gr.addColorStop(1, '#8e6420'); c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
      c.strokeStyle = 'rgba(90,60,10,.8)'; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, Hh - 16);
      c.fillStyle = '#5a3a12'; const cx = W / 2;
      c.beginPath(); c.arc(cx - 30, 74, 30, Math.PI, 0); c.fill(); c.fillRect(cx - 60, 74, 60, 30);   // a mole
      c.fillStyle = '#f3d58a'; c.beginPath(); c.arc(cx - 40, 68, 4, 0, 7); c.arc(cx - 20, 68, 4, 0, 7); c.fill();
      c.fillStyle = '#5a3a12'; c.save(); c.translate(cx + 40, 60); c.rotate(-.5); c.fillRect(-6, 0, 12, 52); c.fillRect(-26, -18, 52, 26); c.restore();   // a hammer
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(70 + i * 22, 64, 8, 0, 7); c.fillStyle = i % 2 ? '#f5f1e6' : '#20201f'; c.fill(); c.beginPath(); c.arc(W - 70 - i * 22, 64, 8, 0, 7); c.fillStyle = i % 2 ? '#20201f' : '#f5f1e6'; c.fill(); }
    });
    const plm = own.plm || (own.plm = X.M({ map: plq, metalness: .7, roughness: .3 }));
    const pl = X.mesh(G('plq', () => new TT.PlaneGeometry(2.4, .6)), plm, 0, FY * .5, O + .075); g.add(pl);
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
    const furG = G('fur', () => { const s = new TT.SphereGeometry(.3, 22, 15); return s; });
    const b = X.mesh(furG, m.fur, 0, .3, 0); b.scale.set(1, 1.42, .95); body.add(b);
    const bel = X.mesh(G('bel', () => new TT.SphereGeometry(.2, 14, 10)), m.belly, 0, .22, .17); bel.scale.set(1, 1.3, .55); body.add(bel);
    // the face (on the round head, nothing flat): eyes, highlights, a pink nose on a little snout, blush
    const snout = X.mesh(G('snout', () => new TT.SphereGeometry(.11, 12, 8)), m.belly, 0, .43, .25); snout.scale.set(1.1, .8, .9); body.add(snout);
    const nose = X.mesh(G('nose', () => new TT.SphereGeometry(.055, 10, 7)), m.pink, 0, .46, .345); body.add(nose);
    const eyes = new TT.Group(); body.add(eyes);
    for (const sx of [-1, 1]) {
      const e = X.mesh(G('eye', () => new TT.SphereGeometry(.042, 10, 7)), m.eye, sx * .1, .55, .255); e.scale.set(1, 1.2, .7); eyes.add(e);
      const h = new TT.Mesh(G('shine', () => new TT.SphereGeometry(.013, 6, 4)), m.shine); h.position.set(sx * .1 + .012, .567, .283); eyes.add(h);
      const bl = new TT.Mesh(G('blush', () => new TT.CircleGeometry(.045, 12)), m.blush); bl.position.set(sx * .175, .45, .238); bl.rotation.y = sx * .55; body.add(bl);
    }
    // ×_× eyes for a bonk (two crossed bars, shown instead of the eyes)
    const xx = new TT.Group(); xx.visible = false; body.add(xx);
    for (const sx of [-1, 1]) for (const a of [.8, -.8]) { const bar = new TT.Mesh(G('xbar', () => new TT.BoxGeometry(.075, .016, .012)), m.eye); bar.position.set(sx * .1, .55, .268); bar.rotation.z = a; xx.add(bar); }
    // paws resting on the rim of the hole
    for (const sx of [-1, 1]) { const p = X.mesh(G('paw', () => new TT.SphereGeometry(.07, 10, 7)), m.paw, sx * .19, .1, .27); p.scale.set(1.15, .6, 1); body.add(p); }
    // the helmet: a shiny dome with a brim and a little lamp; black, white, or split (left black, right white)
    const helm = new TT.Group(); helm.position.set(0, .62, -.01); body.add(helm);
    const halfG = G('dome', () => new TT.SphereGeometry(.245, 16, 8, 0, Math.PI, 0, Math.PI / 2));
    const hl = new TT.Mesh(halfG, m.hB), hr = new TT.Mesh(halfG, m.hW); hl.rotation.y = Math.PI / 2; hr.rotation.y = -Math.PI / 2;   // (two halves: −x and +x)
    hl.castShadow = hr.castShadow = true; helm.add(hl, hr);
    const brimG = G('brim', () => { const t = new TT.TorusGeometry(.245, .03, 6, 32); t.rotateX(Math.PI / 2); return t; });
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
