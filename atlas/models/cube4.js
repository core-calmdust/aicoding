/* =====================================================================
   立体四目並べ (cube4) on the 3D table — the cube of n layers (4×4×4 by default), built as a tower of see-through layers held
   apart so every layer can be seen and tapped (the play view spreads them wider still, or lays them side by side).
   Six boards, each with its own pieces (Table3D.BOARDS.cube4 = 'atlas-cube4-look'):
     acrylic  クリアアクリル   — clear acrylic plates on chrome rods; rounded acrylic cubes (ruby · sapphire)
     beads    木の柱とビーズ   — a walnut base with maple dowels running up through thin oak frames; turned wooden beads (maple · walnut)
     glass    ガラス玉         — frosted glass in brass frames; glass marbles with a swirl inside (amber · cobalt)
     neon     ネオン           — smoked glass with a glowing grid and neon edges; glowing orbs (cyan · magenta)
     ice      氷の宮殿         — slabs of frosted ice; snowballs and blue ice crystals
     orrery   天球儀           — brass frames strung with wire, finials on the rods; a golden sun and a silver moon
   Registers into Table3D:
     Table3D.MODELS.cube4(live)        the showcase (a game in progress) / an empty board for a game (live)
     Table3D.cube4 = { board(cfg, look), piece(p, look), LOOKS, layout }
     userData: { n, grav, look, S, top(c) → local [x, y, z] of a piece in cell c, put(c, p, o) → the piece, take(c), clear(),
       setLayout(kind, k) (k 0..1: 'stack' the tower · 'row' the layers side by side · 'grid' 2×2), layer(z) → Group, fitSize(kind) }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const LOOKS = ['acrylic', 'beads', 'glass', 'neon', 'ice', 'orrery'];
  const S = 1.0, PR = .3;   // cell spacing, piece radius
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, geo = (k, f) => geos[k + (LO() ? 'l' : 'h')] || (geos[k + (LO() ? 'l' : 'h')] = (g => { if (X.share) X.share(g); return g; })(f()));
  const lookNow = k => LOOKS.includes(k) ? k : (X.BOARDS && X.BOARDS.cube4 ? X.BOARDS.cube4.get() : 'acrylic');
  // the two players' colours per board (also the HUD's pills: Atlas3D.cube4 reads COL)
  const COL = {
    acrylic: ['#e8304a', '#2f72f0'], beads: ['#e9c48a', '#5a3420'], glass: ['#f0a020', '#1f4fd0'],
    neon: ['#2ef3ff', '#ff3fd2'], ice: ['#f4f8ff', '#3fa6ff'], orrery: ['#f2c14e', '#c9d2dc'],
  };
  const gapOf = n => n === 3 ? 2.4 : n === 5 ? 2.7 : 2.6;   // the tower's layer spacing (wide enough that the layers do not hide each other)

  /* ---------- plates (the face of a layer: the cells marked) ---------- */
  function plateTex(look, n) {
    const P = 128, W = n * P;
    return X.canvasTex('c4pl' + look + n, W, W, (c) => {
      c.clearRect(0, 0, W, W);
      const cell = (i, j) => [(i + .5) * P, (j + .5) * P];
      if (look === 'acrylic') {
        c.fillStyle = 'rgba(220,236,255,.16)'; c.fillRect(0, 0, W, W);
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.strokeRect(6, 6, W - 12, W - 12);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = cell(i, j); c.beginPath(); c.arc(x, y, P * .3, 0, 7); c.fillStyle = 'rgba(255,255,255,.10)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.stroke(); }
      } else if (look === 'glass') {
        const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, 'rgba(240,246,250,.42)'); g.addColorStop(1, 'rgba(214,226,236,.30)'); c.fillStyle = g; c.fillRect(0, 0, W, W);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = cell(i, j); const r = c.createRadialGradient(x, y, 2, x, y, P * .34); r.addColorStop(0, 'rgba(255,255,255,.05)'); r.addColorStop(.8, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(180,140,60,.55)'); c.fillStyle = r; c.beginPath(); c.arc(x, y, P * .34, 0, 7); c.fill(); }
      } else if (look === 'neon') {
        c.fillStyle = 'rgba(10,6,26,.62)'; c.fillRect(0, 0, W, W);
        c.shadowColor = '#3ff0ff'; c.shadowBlur = 14; c.strokeStyle = 'rgba(90,240,255,.85)'; c.lineWidth = 3;
        for (let k = 0; k <= n; k++) { c.beginPath(); c.moveTo(k * P + (k === n ? -2 : k ? 0 : 2), 0); c.lineTo(k * P + (k === n ? -2 : k ? 0 : 2), W); c.stroke(); c.beginPath(); c.moveTo(0, k * P + (k === n ? -2 : k ? 0 : 2)); c.lineTo(W, k * P + (k === n ? -2 : k ? 0 : 2)); c.stroke(); }
        c.shadowColor = '#ff4fd8'; c.fillStyle = 'rgba(255,90,220,.9)';
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = cell(i, j); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      } else if (look === 'ice') {
        let s = 11 + n; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        c.fillStyle = 'rgba(190,226,255,.6)'; c.fillRect(0, 0, W, W);
        for (let k = 0; k < 90; k++) { c.strokeStyle = `rgba(255,255,255,${.12 + r() * .3})`; c.lineWidth = .6 + r() * 1.8; c.beginPath(); let x = r() * W, y = r() * W; c.moveTo(x, y); for (let q = 0; q < 4; q++) { x += (r() - .5) * 80; y += (r() - .5) * 80; c.lineTo(x, y); } c.stroke(); }
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = cell(i, j); c.beginPath(); c.arc(x, y, P * .31, 0, 7); c.fillStyle = 'rgba(150,200,240,.28)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.stroke(); }
      } else if (look === 'orrery') {
        // a brass wire grid on a faint parchment star chart
        c.fillStyle = 'rgba(28,32,58,.32)'; c.fillRect(0, 0, W, W);
        let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(255,240,200,${.25 + r() * .5})`; c.beginPath(); c.arc(r() * W, r() * W, .8 + r() * 1.6, 0, 7); c.fill(); }
        c.strokeStyle = 'rgba(214,170,80,.9)'; c.lineWidth = 3;
        for (let k = 1; k < n; k++) { c.beginPath(); c.moveTo(k * P, 0); c.lineTo(k * P, W); c.stroke(); c.beginPath(); c.moveTo(0, k * P); c.lineTo(W, k * P); c.stroke(); }
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = cell(i, j); c.beginPath(); c.arc(x, y, P * .3, 0, 7); c.strokeStyle = 'rgba(232,192,104,.85)'; c.lineWidth = 2; c.stroke(); }
      } else {   // beads: the oak frame's lattice is 3D; only a faint guide
        c.fillStyle = 'rgba(0,0,0,0)'; c.fillRect(0, 0, W, W);
      }
    });
  }
  const plateMat = (look, n) => mat('c4pm' + look + n, () => {
    const map = plateTex(look, n);
    if (look === 'neon') { const m = X.M({ map, transparent: true, roughness: .18, metalness: .1, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .9, depthWrite: false, bump: false, envMapIntensity: .6 }); m.emissive.set(0xffffff); return m; }
    return X.M({ map, transparent: true, roughness: look === 'ice' ? .55 : look === 'glass' ? .35 : .06, metalness: 0, clearcoat: look === 'acrylic' ? 1 : .5, clearcoatRoughness: .08, depthWrite: false, bump: false, envMapIntensity: look === 'acrylic' ? 1.4 : 1 });
  });
  const edgeMat = look => mat('c4ed' + look, () => ({
    acrylic: () => X.M({ color: '#cfe6ff', roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .55, envMapIntensity: 1.6 }),
    glass: () => X.M({ color: '#c99a4a', roughness: .3, metalness: 1 }),
    neon: () => { const m = X.M({ color: '#ff5ad8', roughness: .4, emissive: '#ff3fd2', emissiveIntensity: 1.6 }); return m; },
    ice: () => X.M({ color: '#bfe0ff', roughness: .3, transparent: true, opacity: .85, clearcoat: .8 }),
    orrery: () => X.M({ color: '#d0a050', roughness: .28, metalness: 1 }),
    beads: () => X.M({ map: X.wood('c4oak', '#d4a86a', '#9a6a3a'), roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }),
  })[look]());
  const rodMat = look => mat('c4rod' + look, () => ({
    acrylic: () => X.M({ color: '#e8ecf2', roughness: .12, metalness: 1 }),
    glass: () => X.M({ color: '#b88a3c', roughness: .3, metalness: 1 }),
    neon: () => X.M({ color: '#1a1030', roughness: .3, metalness: .6, emissive: '#2ef3ff', emissiveIntensity: .35 }),
    ice: () => X.M({ color: '#dff0ff', roughness: .25, transparent: true, opacity: .75, clearcoat: 1 }),
    orrery: () => X.M({ color: '#c8963e', roughness: .25, metalness: 1 }),
    beads: () => X.M({ map: X.wood('c4maple', '#ecd2a2', '#c49a62'), roughness: .45, clearcoat: .3 }),
  })[look]());
  const baseMat = look => mat('c4base' + look, () => ({
    acrylic: () => X.M({ color: '#f4f6f8', roughness: .3, clearcoat: .8, clearcoatRoughness: .2 }),
    glass: () => X.M({ map: X.wood('c4mah', '#6a2e1c', '#3a160c'), roughness: .35, clearcoat: .8, clearcoatRoughness: .2 }),
    neon: () => X.M({ color: '#0c0a18', roughness: .2, metalness: .4, clearcoat: 1, clearcoatRoughness: .1 }),
    ice: () => X.M({ color: '#8fc0e8', roughness: .35, clearcoat: .8 }),
    orrery: () => X.M({ color: '#16224a', roughness: .35, clearcoat: 1, clearcoatRoughness: .2 }),
    beads: () => X.M({ map: X.wood('c4wal', '#7a4a2a', '#3e2212'), roughness: .45, clearcoat: .5, clearcoatRoughness: .3 }),
  })[look]());
  const trimMat = look => mat('c4trim' + look, () => ({
    acrylic: () => X.M({ color: '#e9eef5', roughness: .25, clearcoat: .8 }),
    glass: () => X.M({ color: '#caa056', roughness: .25, metalness: 1 }),
    neon: () => { const m = X.M({ color: '#141026', roughness: .25, emissive: '#2ef3ff', emissiveIntensity: .12 }); return m; },
    ice: () => X.M({ color: '#ffffff', roughness: .35, transparent: true, opacity: .9 }),
    orrery: () => X.M({ color: '#e0b25c', roughness: .2, metalness: 1 }),
    beads: () => X.M({ color: '#c9a35a', roughness: .3, metalness: 1 }),
  })[look]());

  /* ---------- pieces (shared geometry and materials per board and player) ---------- */
  function roundedBox(w, r, seg) {
    const TT = T(), sh = new TT.Shape(), h = w / 2 - r;
    sh.moveTo(-h, -w / 2); sh.lineTo(h, -w / 2); sh.quadraticCurveTo(w / 2, -w / 2, w / 2, -h); sh.lineTo(w / 2, h); sh.quadraticCurveTo(w / 2, w / 2, h, w / 2);
    sh.lineTo(-h, w / 2); sh.quadraticCurveTo(-w / 2, w / 2, -w / 2, h); sh.lineTo(-w / 2, -h); sh.quadraticCurveTo(-w / 2, -w / 2, -h, -w / 2);
    const g = new TT.ExtrudeGeometry(sh, { depth: w - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * .98, bevelSegments: seg, curveSegments: seg });
    g.translate(0, 0, -(w - r * 2) / 2); g.computeVertexNormals(); return g;
  }
  function pieceGeo(look) {
    const TT = T(), lo = LO();
    if (look === 'acrylic') return geo('c4pcA', () => roundedBox(PR * 1.75, .08, lo ? 2 : 3));
    if (look === 'beads') return geo('c4pcB', () => { const pts = []; const R0 = PR * 1.02, hole = .07, H = PR * .88; for (let i = 0; i <= (lo ? 7 : 9); i++) { const a = -Math.PI / 2 + Math.PI * i / (lo ? 7 : 9); pts.push(new TT.Vector2(hole + (R0 - hole) * Math.cos(a) * .98 + .001, Math.sin(a) * H)); } pts.unshift(new TT.Vector2(hole, -H)); pts.push(new TT.Vector2(hole, H)); return new TT.LatheGeometry(pts, lo ? 14 : 18); });
    if (look === 'ice') return geo('c4pcI', () => new TT.SphereGeometry(PR * .98, lo ? 14 : 20, lo ? 10 : 14));
    if (look === 'neon') return geo('c4pcN', () => new TT.SphereGeometry(PR * .86, lo ? 12 : 18, lo ? 8 : 12));
    return geo('c4pcS', () => new TT.SphereGeometry(PR, lo ? 14 : 20, lo ? 10 : 14));
  }
  const crystalGeo = () => geo('c4pcX', () => { const g = new (T().OctahedronGeometry)(PR * 1.12, 0); g.scale(.9, 1.15, .9); g.computeVertexNormals(); return g; });
  function swirlTex(p) {   // a glass marble: deep colour, a lighter cat's-eye ribbon and fine bubbles
    return X.canvasTex('c4sw2' + p, 256, 128, (c, W, H) => {
      H = H || 128; const base = p === 1 ? ['#ffd27a', '#e08a12', '#9a4a00'] : ['#8fb4ff', '#2a58d8', '#0e2a80'];
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, base[0]); g.addColorStop(.5, base[1]); g.addColorStop(1, base[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalAlpha = .5; c.strokeStyle = p === 1 ? '#fff4d0' : '#e0ecff'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); for (let x = 0; x <= W; x += 4) { const y = H / 2 + Math.sin(x / W * Math.PI * 2) * H * .18; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
      c.globalAlpha = .35; let s = 3 + p; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 14; k++) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(r() * W, H * (.25 + r() * .5), 1 + r() * 2, 0, 7); c.fill(); }
    });
  }
  function sunTex() { return X.canvasTex('c4sun', 256, 128, (c, W, H) => { H = H || 128; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe7a0'); g.addColorStop(.5, '#e8b440'); g.addColorStop(1, '#a8741a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(120,70,10,.45)'; c.lineWidth = 2; for (let k = 0; k < 24; k++) { const x = k / 24 * W; c.beginPath(); c.moveTo(x, H * .5); c.lineTo(x + 6, H * .2); c.lineTo(x + 12, H * .5); c.lineTo(x + 6, H * .8); c.closePath(); c.stroke(); } }); }
  function moonTex() { return X.canvasTex('c4moon', 256, 128, (c, W, H) => { H = H || 128; c.fillStyle = '#d6dde6'; c.fillRect(0, 0, W, H); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 40; k++) { const x = r() * W, y = H * (.15 + r() * .7), rr = 3 + r() * 10; const g = c.createRadialGradient(x - rr * .3, y - rr * .3, 1, x, y, rr); g.addColorStop(0, 'rgba(120,130,145,.55)'); g.addColorStop(1, 'rgba(250,252,255,.0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } }); }
  function pieceMat(look, p) {
    const k = 'c4p' + look + p;
    return mat(k, () => {
      const col = COL[look][p - 1];
      if (look === 'acrylic') { const m = X.M({ color: col, roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .88, envMapIntensity: 1.8, emissive: col, emissiveIntensity: .16 }); m.emissive.convertSRGBToLinear(); return m; }
      if (look === 'beads') return X.M({ map: p === 1 ? X.wood('c4bm', '#f0d2a0', '#c99a5e') : X.wood('c4bw', '#6a3e24', '#2e1608'), roughness: .38, clearcoat: .7, clearcoatRoughness: .25 });
      if (look === 'glass') { const t = swirlTex(p); return X.M({ map: t, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12, bump: false }); }
      if (look === 'neon') { const m = X.M({ color: col, roughness: .3, emissive: col, emissiveIntensity: 1.25 }); m.emissive.convertSRGBToLinear(); return m; }
      if (look === 'ice') return p === 1 ? X.M({ color: '#f6f9ff', roughness: .85, bumpScale: .04, map: X.canvasTex('c4snow', 128, 64, (c, W, H) => { c.fillStyle = '#f4f8ff'; c.fillRect(0, 0, W, H || 64); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${200 + r() * 55},${215 + r() * 40},255,${r() * .6})`; c.fillRect(r() * W, r() * (H || 64), 1.5, 1.5); } }) })
        : (() => { const m = X.M({ color: '#5ab8ff', roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .86, envMapIntensity: 2.2, emissive: '#3fa6ff', emissiveIntensity: .22, flatShading: true }); m.emissive.convertSRGBToLinear(); return m; })();
      if (look === 'orrery') return p === 1 ? X.M({ map: sunTex(), roughness: .25, metalness: .85, emissive: '#ffb030', emissiveIntensity: .18, bump: false }) : X.M({ map: moonTex(), roughness: .6, metalness: .15, bumpScale: .02 });
      return X.M({ color: col });
    });
  }
  // one piece (a Group: the body + its extras), resting so that its centre is at y = 0
  function piece(p, look) {
    const TT = T(), g = new TT.Group();
    if (look === 'ice' && p === 2) { const m = X.mesh(crystalGeo(), pieceMat(look, p)); g.add(m); }
    else { const m = X.mesh(pieceGeo(look), pieceMat(look, p)); if (look === 'acrylic') m.rotation.y = Math.PI / 4; g.add(m); }
    if (look === 'neon') {   // a bright ring round the orb
      const ring = X.mesh(geo('c4nring', () => new TT.TorusGeometry(PR * 1.02, .035, 5, LO() ? 20 : 28)), mat('c4nr' + p, () => { const c = COL.neon[p - 1], m = X.M({ color: c, emissive: c, emissiveIntensity: 2.2, roughness: .5 }); m.emissive.convertSRGBToLinear(); return m; }));
      ring.rotation.x = Math.PI / 2; ring.castShadow = false; g.add(ring);
    }
    if (look === 'orrery' && p === 1) { const halo = X.mesh(geo('c4halo', () => new TT.TorusGeometry(PR * 1.18, .022, 4, 24)), trimMat('orrery')); halo.rotation.x = Math.PI / 2.4; g.add(halo); }
    g.userData.p = p;
    return g;
  }

  /* ---------- the board ---------- */
  function board(cfg, look0) {
    const TT = T(), n = (cfg && cfg.n) || 4, grav = !!(cfg && cfg.grav), look = lookNow(look0), GAP = (cfg && cfg.gap) || gapOf(n);
    const g = new TT.Group(), half = (n - 1) / 2, W = n * S + .5, BASE = .42, Y0 = BASE + .55;
    const layers = [], pcs = new Map(); let baseM = null, trimM = null;
    const plateG = geo('c4plg' + n, () => { const p = new TT.BoxGeometry(W, .07, W); return p; });
    const faceG = geo('c4pf' + n, () => { const p = new TT.PlaneGeometry(n * S + .1, n * S + .1); p.rotateX(-Math.PI / 2); return p; });
    const rodG = geo('c4rodg', () => new TT.CylinderGeometry(.06, .06, 1, LO() ? 8 : 12));
    // the plinth
    { const b = X.mesh(geo('c4bs' + n, () => { const s = new TT.Shape(), w = W + .5, r = .35, h = w / 2 - r; s.moveTo(-h, -w / 2); s.lineTo(h, -w / 2); s.quadraticCurveTo(w / 2, -w / 2, w / 2, -h); s.lineTo(w / 2, h); s.quadraticCurveTo(w / 2, w / 2, h, w / 2); s.lineTo(-h, w / 2); s.quadraticCurveTo(-w / 2, w / 2, -w / 2, h); s.lineTo(-w / 2, -h); s.quadraticCurveTo(-w / 2, -w / 2, -h, -w / 2); const e = new TT.ExtrudeGeometry(s, { depth: BASE - .08, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 2, curveSegments: 6 }); e.rotateX(-Math.PI / 2); return e; }), baseMat(look));
      g.add(b); g.userData.base = b; baseM = b;
      const tr = X.mesh(geo('c4bt' + n, () => { const t = new TT.BoxGeometry(W + .34, .04, W + .34); return t; }), trimMat(look), 0, BASE + .02, 0); tr.castShadow = false; g.add(tr); g.userData.trim = tr; trimM = tr; }
    const cellX = i => (i - half) * S, cellZ = j => (j - half) * S;
    for (let z = 0; z < n; z++) {
      const L = new TT.Group(); L.position.y = Y0 + z * GAP; L.userData.z = z; g.add(L); layers.push(L);
      if (look !== 'beads') {
        const pl = X.mesh(plateG, plateMat(look, n)); pl.castShadow = false; pl.renderOrder = 2; pl.material = pl.material; L.add(pl);
        // the plate's top is transparent picture; its edge a thin frame
        const fr = new TT.Group();
        for (const [w, d, x, zz] of [[W, .07, 0, W / 2], [W, .07, 0, -W / 2], [.07, W, W / 2, 0], [.07, W, -W / 2, 0]]) { const e = X.mesh(geo('c4fr' + n + w.toFixed(2) + d.toFixed(2), () => new TT.BoxGeometry(w, .09, d)), edgeMat(look), x, 0, zz); e.castShadow = false; fr.add(e); }
        L.add(fr);
      } else {
        // oak frame + lattice slats (the dowels go through the crossings)
        for (const [w, d, x, zz] of [[W, .12, 0, W / 2], [W, .12, 0, -W / 2], [.12, W, W / 2, 0], [.12, W, -W / 2, 0]]) L.add(X.mesh(geo('c4ok' + n + w.toFixed(2) + d.toFixed(2), () => new TT.BoxGeometry(w, .1, d)), edgeMat(look), x, 0, zz));
        for (let i = 0; i < n; i++) { L.add(X.mesh(geo('c4sl' + n, () => new TT.BoxGeometry(W - .1, .05, .05)), edgeMat(look), 0, -.02, cellZ(i))); L.add(X.mesh(geo('c4sl2' + n, () => new TT.BoxGeometry(.05, .05, W - .1)), edgeMat(look), cellX(i), -.02, 0)); }
      }
      const face = new TT.Mesh(faceG, plateMat(look, n)); face.position.y = .037; face.renderOrder = 3; if (look !== 'beads') L.add(face);
      // the number of the layer on the plate's near edge (helps the lessons: 1 = the bottom)
      const num = new TT.Mesh(geo('c4num', () => { const p = new TT.PlaneGeometry(.42, .42); p.rotateX(-Math.PI / 2); return p; }), mat('c4n' + look + z, () => new TT.MeshBasicMaterial({ map: X.canvasTex('c4nt' + look + z, 96, 96, c => { c.clearRect(0, 0, 96, 96); c.fillStyle = look === 'neon' ? '#2ef3ff' : look === 'orrery' ? '#e8c070' : look === 'ice' ? '#ffffff' : look === 'beads' ? '#5a3420' : '#ffffff'; c.beginPath(); c.arc(48, 48, 42, 0, 7); c.globalAlpha = .9; c.fill(); c.globalAlpha = 1; c.fillStyle = look === 'neon' || look === 'orrery' ? '#0c0a20' : look === 'beads' ? '#f6e6c8' : '#20304a'; c.font = '900 60px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(z + 1), 48, 52); }), transparent: true, depthWrite: false, toneMapped: false })));
      num.position.set(-W / 2 - .08, .06, W / 2 + .12); num.renderOrder = 4; L.add(num); L.userData.num = num;
      // rods / dowels: each layer carries the piece of rod below it (in the tower they join into one rod)
      const segH = z === 0 ? Y0 - BASE : GAP;
      const rods = look === 'beads' ? [...Array(n * n).keys()].map(k => [cellX(k % n), cellZ(Math.floor(k / n))]) : [[-W / 2 + .14, -W / 2 + .14], [W / 2 - .14, -W / 2 + .14], [-W / 2 + .14, W / 2 - .14], [W / 2 - .14, W / 2 - .14]];
      const rg = new TT.Group(); rg.userData.rods = 1;
      for (const [x, zz] of rods) { const r = X.mesh(rodG, rodMat(look), x, -segH / 2, zz); r.scale.set(look === 'beads' ? .55 : 1, segH, look === 'beads' ? .55 : 1); r.castShadow = look !== 'beads'; rg.add(r); }
      L.add(rg); L.userData.rods = rg;
      if (look === 'orrery' && z === n - 1) for (const [x, zz] of rods) { const f = X.mesh(geo('c4fin', () => new TT.SphereGeometry(.13, 12, 8)), trimMat(look), x, .16, zz); L.add(f); }
    }
    if (look === 'beads' && n) { const top = layers[n - 1]; for (let k = 0; k < n * n; k++) { const cap = X.mesh(geo('c4cap', () => new TT.SphereGeometry(.07, 8, 6)), rodMat(look), cellX(k % n), .45, cellZ(Math.floor(k / n))); top.add(cap); const st = X.mesh(rodG, rodMat(look), cellX(k % n), .22, cellZ(Math.floor(k / n))); st.scale.set(.55, .45, .55); top.add(st); } }
    const lift = look === 'beads' ? PR * .9 + .06 : look === 'acrylic' ? PR * .9 + .05 : PR + .05;
    const top = c => { const x = c % n, y = Math.floor(c / n) % n, z = Math.floor(c / (n * n)); return [cellX(x), lift, cellZ(y), z]; };
    let layout = 'stack', lk = 0;
    const U = g.userData = Object.assign(g.userData, { n, grav, look, S, GAP, W, Y0, BASE, layers, COL: COL[look], base: baseM, trim: trimM,
      // a cell's local position (on its layer, in the board's frame, for the current layout)
      pos(c) { const [x, y, zz, z] = top(c), L = layers[z]; return [x + L.position.x, y + L.position.y, zz + L.position.z]; },
      put(c, p) { U.take(c); const [x, y, zz, z] = top(c), m = piece(p, look); m.position.set(x, y, zz); layers[z].add(m); pcs.set(c, m); return m; },
      take(c) { const m = pcs.get(c); if (m) { m.parent.remove(m); pcs.delete(c); } },
      piece: c => pcs.get(c), clear() { for (const c of [...pcs.keys()]) U.take(c); },
      layer: z => layers[z],
      // the layouts: 'stack' (the tower), 'row' (the layers side by side, left = the bottom), 'grid' (2 × 2 on tall screens)
      place(kind, k) {
        k = k == null ? 1 : k; const from = U._from || layers.map(L => [L.position.x, L.position.y, L.position.z]);
        const to = layers.map((L, z) => kind === 'row' ? [(z - (n - 1) / 2) * (W + .55), Y0 - .1, 0] : kind === 'grid' ? [((z % 2) - .5) * (W + .5), Y0 - .1, (z < 2 ? 1 : -1) * (W + .5) / 2] : [0, Y0 + z * GAP, 0]);
        if (kind === 'grid' && n !== 4) to.forEach((p, z) => { const cols = n === 3 ? 3 : 3, r = Math.floor(z / cols), cc = z % cols, rows = Math.ceil(n / cols); p[0] = (cc - (cols - 1) / 2) * (W + .5); p[2] = ((rows - 1) / 2 - r) * (W + .5) * -1; });
        const e = k * k * (3 - 2 * k);
        if (U.base) { const show = kind === 'stack' || k < .35; U.base.visible = show; if (U.trim) U.trim.visible = show; }
        layers.forEach((L, z) => { L.position.set(from[z][0] + (to[z][0] - from[z][0]) * e, from[z][1] + (to[z][1] - from[z][1]) * e, from[z][2] + (to[z][2] - from[z][2]) * e); L.userData.rods.visible = kind === 'stack' || k < .5; L.userData.rods.scale.y = kind === 'stack' ? 1 : Math.max(.001, 1 - e); });
        if (k >= 1) { U._from = null; layout = kind; } else if (!U._from) U._from = from;
        U.layout = kind; lk = k;
      },
      // the outline of the board in a layout (for the camera's framing): width, depth, height
      size(kind) { if (kind === 'row') return { w: n * (W + .55) - .55, d: W, h: Y0 + .5 }; if (kind === 'grid') { const cols = n === 4 ? 2 : 3, rows = Math.ceil(n / cols); return { w: cols * (W + .5) - .5, d: rows * (W + .5) - .5, h: Y0 + .5 }; } return { w: W + .9, d: W + .9, h: Y0 + (n - 1) * GAP + .6 }; },
    });
    U.layout = 'stack';
    // another board's look: rebuilt in place (the same pieces put back)
    U.setSet = function setSet(k) {
      if (!LOOKS.includes(k) || k === g.userData.look) return;
      const st = []; for (let c = 0; c < n * n * n; c++) { const m = g.userData.piece(c); if (m) st.push([c, m.userData.p]); }
      const lay = g.userData.layout, fresh = board(cfg, k); while (g.children.length) g.remove(g.children[0]); fresh.children.slice().forEach(ch => g.add(ch));
      const keep = { gameId: g.userData.gameId }; g.userData = Object.assign(fresh.userData, keep); g.userData.setSet = setSet;
      if (lay && lay !== 'stack') g.userData.place(lay, 1);
      st.forEach(([c, p]) => g.userData.put(c, p)); if (X.kick) X.kick(300);
    };
    return g;
  }

  // the showcase: a game in progress on the standard cube
  X.MODELS.cube4 = function (live) {
    const g = board(live ? { n: 4, grav: false } : { n: 4, grav: false, gap: 1.05 }); if (live) return g;
    g.scale.setScalar(.82);   // (the showcase: the tower kept within the gallery's frame, as the other boards — 2026-11-07 規定 9.5–10.5 long side incl. its height)
    const E = window.Cube4Engine; const mv = [0, 21, 63, 42, 3, 22, 60, 12, 48, 25, 15, 5];
    let p = 1; for (const c of mv) { g.userData.put(c, p); p = 3 - p; }
    g.rotation.y = -.35;
    return g;
  };
  X.cube4 = { board, piece, LOOKS, COL, PR, gapOf };
})();
