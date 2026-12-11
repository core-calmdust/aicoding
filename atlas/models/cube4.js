/* =====================================================================
   立体四目並べ (cube4) on the 3D table — the game of the 16 posts (remade 2026-11-30): a square base with 4×4 upright posts;
   beads with a hole are dropped down a post and rest on the one below (4 a post). Built for reading: the posts stand wide apart
   (S 1.2) and the beads are small (r .25), so that from the play view's height (pitch .75) and its turns (.42 + k·45°) every
   bead of a full cube shows at least ~85% of itself (tools: board/cube4/tools/occlusion.js).
   Six boards, each with its own beads (Table3D.BOARDS.cube4 = 'atlas-cube4-look'):
     plywood  合板と木の玉     — a birch plywood base (the layered edge), birch dowels; black-painted and plain white-wood beads (the default)
     walnut   胡桃と真鍮       — a walnut base, brass posts with finials; ivory and crimson lacquer beads
     acrylic  クリアアクリル   — a clear acrylic base on a white plinth, chrome posts; ruby and sapphire glass beads
     marble   大理石と金       — a white marble base, gold posts; jade and black onyx beads
     neon     ネオン           — a black glass base, posts lit at the foot; glowing cyan and magenta beads
     candy    キャンディ       — a pastel base, striped posts; strawberry and mint beads
   Registers into Table3D:
     Table3D.MODELS.cube4(live)        the showcase (a game in progress) / an empty board for a game (live)
     Table3D.cube4 = { board(cfg, look), piece(p, look), LOOKS, COL, PR, GEO }
     userData: { n, look, S, V, W, Y0, layers, COL, pos(c) → the bead's centre (board frame), put(c, p) → the bead, take(c), piece(c),
       clear(), layer(z) → Group (its y = the floor of level z), place(kind, k) ('stack' the posts · 'row' the levels side by side ·
       'grid' 2×2), size(kind), postTop(col) / postFoot(col) → the ends of a post (board frame), BH (a bead's half height) }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const LOOKS = ['plywood', 'walnut', 'acrylic', 'marble', 'neon', 'candy'];
  const S = 1.2, PR = .25, BH = .27, V = .58, POST = .055, HOLE = .07;   // post spacing, bead radius / half height, level pitch, post radius
  const GEO = { S, PR, BH, V, POST };
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, geo = (k, f) => geos[k + (LO() ? 'l' : 'h')] || (geos[k + (LO() ? 'l' : 'h')] = (g => { if (X.share) X.share(g); return g; })(f()));
  const lookNow = k => LOOKS.includes(k) ? k : (X.BOARDS && X.BOARDS.cube4 ? X.BOARDS.cube4.get() : 'plywood');
  // the two players' colours per board (the HUD's pills and the mini map: Atlas3D.cube4 reads COL)
  const COL = {
    plywood: ['#1d1b1a', '#f8f0e0'], walnut: ['#f4ead2', '#b3142f'], acrylic: ['#e8304a', '#2f72f0'],
    marble: ['#18a676', '#17171f'], neon: ['#2ef3ff', '#ff3fd2'], candy: ['#ff4f74', '#2fc4a0'],
  };
  const NAME = {
    plywood: '合板と木の玉', walnut: '胡桃と真鍮', acrylic: 'クリアアクリル', marble: '大理石と金', neon: 'ネオン', candy: 'キャンディ',
  };

  /* ---------- textures ---------- */
  const plyEdge = () => X.canvasTex('c4ply', 256, 64, (c, W, H) => { H = H || 64; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#c99c62' : '#ead1a4'; c.fillRect(0, i * H / 9, W, H / 9 + 1); } c.globalAlpha = .25; for (let k = 0; k < 40; k++) { c.fillStyle = '#7a5530'; c.fillRect(Math.random() * W, Math.random() * H, 6, 1); } });
  const marbleTex = () => X.canvasTex('c4mbl', 512, 512, (c, W) => {
    c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, W, W); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 26; k++) { c.strokeStyle = `rgba(${120 + r() * 40},${120 + r() * 40},${130 + r() * 40},${.12 + r() * .3})`; c.lineWidth = .6 + r() * 2.4; c.beginPath(); let x = r() * W, y = 0; c.moveTo(x, y); while (y < W) { x += (r() - .5) * 60; y += 20 + r() * 30; c.lineTo(x, y); } c.stroke(); }
  });
  const candyTex = () => X.canvasTex('c4cdy', 64, 256, (c, W, H) => { H = H || 256; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff8fb0'; for (let y = -W; y < H + W; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + W * .7); c.lineTo(W, y + W * .7 + 14); c.lineTo(0, y + 14); c.fill(); } });
  const lacq = (k, col, o) => mat(k, () => X.M(Object.assign({ color: col, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 }, o || {})));
  const baseMat = look => mat('c4b' + look, () => ({
    plywood: () => X.M({ map: X.wood('c4birch2', '#cf9f62', '#a8743e'), roughness: .5, clearcoat: .25, clearcoatRoughness: .5 }),
    walnut: () => X.M({ map: X.wood('c4wal2', '#6e4226', '#3a1e0e'), roughness: .35, clearcoat: .8, clearcoatRoughness: .18 }),
    acrylic: () => X.M({ color: '#dff0ff', roughness: .04, clearcoat: 1, transparent: true, opacity: .55, envMapIntensity: 1.8 }),
    marble: () => X.M({ map: marbleTex(), roughness: .18, clearcoat: .9, clearcoatRoughness: .1 }),
    neon: () => X.M({ color: '#0b0a14', roughness: .12, metalness: .3, clearcoat: 1, clearcoatRoughness: .05 }),
    candy: () => X.M({ color: '#ffd6e4', roughness: .45, clearcoat: .5 }),
  })[look]());
  const edgeMat = look => mat('c4e' + look, () => ({
    plywood: () => X.M({ map: plyEdge(), roughness: .6 }),
    walnut: () => X.M({ map: X.wood('c4wal2', '#6e4226', '#3a1e0e'), roughness: .35, clearcoat: .8 }),
    acrylic: () => X.M({ color: '#f6f8fb', roughness: .3, clearcoat: .8 }),
    marble: () => X.M({ color: '#d8b25a', roughness: .22, metalness: 1 }),
    neon: () => { const m = X.M({ color: '#141026', roughness: .25, emissive: '#7a2cff', emissiveIntensity: .7 }); return m; },
    candy: () => X.M({ color: '#ffffff', roughness: .4, clearcoat: .6 }),
  })[look]());
  const postMat = look => mat('c4p' + look, () => ({
    plywood: () => X.M({ map: X.wood('c4dowel', '#efd6a6', '#cfa66c', 128, 512), roughness: .5, clearcoat: .2 }),
    walnut: () => X.M({ color: '#d4a548', roughness: .22, metalness: 1 }),
    acrylic: () => X.M({ color: '#eef1f6', roughness: .1, metalness: 1 }),
    marble: () => X.M({ color: '#e2b956', roughness: .18, metalness: 1 }),
    neon: () => X.M({ color: '#1a1630', roughness: .3, metalness: .5, emissive: '#5a3cff', emissiveIntensity: .45 }),
    candy: () => X.M({ map: candyTex(), roughness: .35, clearcoat: .6 }),
  })[look]());
  function beadMat(look, p) {
    return mat('c4bd' + look + p, () => {
      const col = COL[look][p - 1];
      if (look === 'plywood') return p === 1 ? X.M({ map: X.wood('c4blk', '#2a2624', '#121010'), roughness: .3, clearcoat: .9, clearcoatRoughness: .12 }) : X.M({ map: X.wood('c4wht2', '#fffaf0', '#efe2c8'), roughness: .45, clearcoat: .3 });
      if (look === 'walnut') return lacq('c4wl' + p, col, { roughness: p === 1 ? .3 : .18 });
      if (look === 'acrylic') { const m = X.M({ color: col, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .9, envMapIntensity: 1.9, emissive: col, emissiveIntensity: .18 }); m.emissive.convertSRGBToLinear(); return m; }
      if (look === 'marble') return p === 1 ? X.M({ color: col, roughness: .12, clearcoat: 1, transparent: true, opacity: .94, envMapIntensity: 1.6, emissive: '#0a5a40', emissiveIntensity: .25 }) : X.M({ color: '#1a1a22', roughness: .1, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.8 });
      if (look === 'neon') { const m = X.M({ color: col, roughness: .3, emissive: col, emissiveIntensity: 1.2 }); m.emissive.convertSRGBToLinear(); return m; }
      return lacq('c4cd' + p, col, { roughness: .28 });
    });
  }

  /* ---------- the bead: a rounded body with a hole through it (one shared geometry) ---------- */
  function beadGeo() {
    return geo('c4bead', () => {
      const TT = T(), pts = [], seg = LO() ? 7 : 10;
      pts.push(new TT.Vector2(HOLE, -BH * .92));
      for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg; pts.push(new TT.Vector2(HOLE + .01 + (PR - HOLE - .01) * Math.pow(Math.cos(a), .8), Math.sin(a) * BH * .98)); }
      pts.push(new TT.Vector2(HOLE, BH * .92));
      const g = new TT.LatheGeometry(pts, LO() ? 16 : 22); g.computeVertexNormals(); return g;
    });
  }
  function piece(p, look) {
    look = lookNow(look);
    const TT = T(), g = new TT.Group(), m = X.mesh(beadGeo(), beadMat(look, p)); g.add(m);
    g.userData.p = p; return g;
  }

  /* ---------- the board ---------- */
  function board(cfg, look0) {
    const TT = T(), n = 4, look = lookNow(look0);
    const g = new TT.Group(), half = (n - 1) / 2, W = n * S + .5, BASE = .36, Y0 = BASE;   // Y0: the floor of level 1 (the base's top)
    const layers = [], pcs = new Map();
    const cellX = i => (i - half) * S, cellZ = j => (j - half) * S;
    // the base: a rounded slab (plywood: the layered edge shows)
    const slab = X.mesh(geo('c4slab', () => { const s = new TT.Shape(), w = W, r = .28, h = w / 2 - r; s.moveTo(-h, -w / 2); s.lineTo(h, -w / 2); s.quadraticCurveTo(w / 2, -w / 2, w / 2, -h); s.lineTo(w / 2, h); s.quadraticCurveTo(w / 2, w / 2, h, w / 2); s.lineTo(-h, w / 2); s.quadraticCurveTo(-w / 2, w / 2, -w / 2, h); s.lineTo(-w / 2, -h); s.quadraticCurveTo(-w / 2, -w / 2, -h, -w / 2); const e = new TT.ExtrudeGeometry(s, { depth: BASE - .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1, curveSegments: 4 }); e.rotateX(-Math.PI / 2); e.translate(0, .03, 0); return e; }), [baseMat(look), edgeMat(look)]);
    g.add(slab);
    const baseG = new TT.Group(); baseG.add(slab); g.add(baseG);
    if (look === 'acrylic') { const pl = X.mesh(geo('c4plin', () => new TT.BoxGeometry(W + .3, .12, W + .3)), edgeMat(look), 0, .06, 0); baseG.add(pl); slab.position.y = .12; }
    // the posts (one group: shown in the posts layout only), a small hole ring at each foot, the post's number at the near edge
    const posts = new TT.Group(); g.add(posts);
    const PH = n * V + .32, footY = look === 'acrylic' ? BASE + .12 : BASE;
    const postG = geo('c4post', () => new TT.CylinderGeometry(POST, POST, PH, LO() ? 8 : 12));
    for (let k = 0; k < n * n; k++) {
      const x = cellX(k % n), z = cellZ(Math.floor(k / n));
      const pm = X.mesh(postG, postMat(look), x, footY + PH / 2, z); pm.castShadow = true; posts.add(pm);
      if (look === 'walnut' || look === 'marble') { const f = X.mesh(geo('c4fin', () => new TT.SphereGeometry(.085, 10, 8)), postMat(look), x, footY + PH + .05, z); posts.add(f); }
      if (look === 'neon') { const r = X.mesh(geo('c4nfoot', () => new TT.TorusGeometry(.17, .025, 5, 22).rotateX(Math.PI / 2)), mat('c4nf', () => { const m = X.M({ color: '#7a5cff', emissive: '#7a5cff', emissiveIntensity: 2 }); return m; }), x, footY + .02, z); posts.add(r); }
      else { const r = X.mesh(geo('c4foot', () => new TT.TorusGeometry(.12, .02, 4, 18).rotateX(Math.PI / 2)), edgeMat(look === 'plywood' ? 'walnut' : look), x, footY + .01, z); r.castShadow = false; posts.add(r); }
    }
    // a corner mark (the mini map shows the same corner): a small dot by post 0
    { const d = X.mesh(geo('c4corner', () => new TT.CylinderGeometry(.14, .14, .03, 18)), mat('c4cm', () => new TT.MeshBasicMaterial({ color: '#ffb020', toneMapped: false })), cellX(0) - .4, footY + .025, cellZ(0) - .4); d.castShadow = false; posts.add(d); g.userData.corner = d; }
    // the levels: each a group whose y is the floor of that level; in the flat layouts each shows a tray with 16 short pegs
    const trayG = geo('c4tray', () => new TT.BoxGeometry(W - .1, .12, W - .1)), pegG = geo('c4peg', () => new TT.CylinderGeometry(POST, POST, BH * 2.2, 8));
    for (let zz = 0; zz < n; zz++) {
      const L = new TT.Group(); L.position.y = footY + zz * V; L.userData.z = zz; g.add(L); layers.push(L);
      const tray = new TT.Group(); tray.visible = false;
      const tm = X.mesh(trayG, baseMat(look), 0, -.06, 0); tm.castShadow = false; tray.add(tm);
      for (let k = 0; k < n * n; k++) tray.add(X.mesh(pegG, postMat(look), cellX(k % n), BH * 1.1 - .02, cellZ(Math.floor(k / n))));
      // the level's number on the tray's near edge
      const num = new TT.Mesh(geo('c4num', () => { const p = new TT.PlaneGeometry(.5, .5); p.rotateX(-Math.PI / 2); return p; }), mat('c4n' + look + zz, () => new TT.MeshBasicMaterial({ map: X.canvasTex('c4nt' + zz, 96, 96, c => { c.clearRect(0, 0, 96, 96); c.fillStyle = '#6a2c91'; c.beginPath(); c.arc(48, 48, 42, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '900 60px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(zz + 1), 48, 52); }), transparent: true, depthWrite: false, toneMapped: false })));
      num.position.set(-W / 2 - .05, .02, W / 2 + .05); tray.add(num);
      L.add(tray); L.userData.tray = tray;
    }
    const cell = c => [cellX(c % n), BH, cellZ(Math.floor(c / n) % n), Math.floor(c / (n * n))];
    const U = g.userData = Object.assign(g.userData, { n, grav: true, look, S, V, GAP: V, W, Y0: footY, BH, PR, layers, COL: COL[look], posts, base: baseG,
      pos(c) { const [x, y, zz, z] = cell(c), L = layers[z]; return [x + L.position.x, y + L.position.y, zz + L.position.z]; },
      put(c, p) { U.take(c); const [x, y, zz, z] = cell(c), m = piece(p, look); m.position.set(x, y, zz); layers[z].add(m); pcs.set(c, m); return m; },
      take(c) { const m = pcs.get(c); if (m) { m.parent.remove(m); pcs.delete(c); } },
      piece: c => pcs.get(c), clear() { for (const c of [...pcs.keys()]) U.take(c); },
      layer: z => layers[z],
      postFoot(col) { return [cellX(col % n), footY, cellZ(Math.floor(col / n))]; },
      postTop(col) { return [cellX(col % n), footY + PH, cellZ(Math.floor(col / n))]; },
      // the layouts: 'stack' (the posts), 'row' (the levels side by side, left = the bottom), 'grid' (2 × 2 on tall screens)
      place(kind, k) {
        k = k == null ? 1 : k; const from = U._from || layers.map(L => [L.position.x, L.position.y, L.position.z]);
        const to = layers.map((L, z) => kind === 'row' ? [(z - (n - 1) / 2) * (W + .5), footY, 0] : kind === 'grid' ? [((z % 2) - .5) * (W + .45), footY, (z < 2 ? 1 : -1) * (W + .45) / 2] : [0, footY + z * V, 0]);
        const e = k * k * (3 - 2 * k), flat = kind !== 'stack';
        const showPosts = !flat || k < .35; posts.visible = showPosts; baseG.visible = showPosts;
        layers.forEach((L, z) => { L.position.set(from[z][0] + (to[z][0] - from[z][0]) * e, from[z][1] + (to[z][1] - from[z][1]) * e, from[z][2] + (to[z][2] - from[z][2]) * e); L.userData.tray.visible = flat ? k > .35 : k < .65 && !!U._from; });
        if (k >= 1) { U._from = null; layers.forEach(L => { L.userData.tray.visible = flat; }); } else if (!U._from) U._from = from;
        U.layout = kind;
      },
      // the outline of the board in a layout (for the camera's framing): width, depth, height
      size(kind) { if (kind === 'row') return { w: n * (W + .5) - .5, d: W, h: footY + .7 }; if (kind === 'grid') return { w: 2 * (W + .45) - .45, d: 2 * (W + .45) - .45, h: footY + .7 }; return { w: W, d: W, h: footY + PH + .1 }; },
    });
    U.layout = 'stack';
    // another board's look: rebuilt in place (the same beads put back)
    U.setSet = function setSet(k) {
      if (!LOOKS.includes(k) || k === g.userData.look) return;
      const st = []; for (let c = 0; c < 64; c++) { const m = g.userData.piece(c); if (m) st.push([c, m.userData.p]); }
      const lay = g.userData.layout, fresh = board(cfg, k); while (g.children.length) g.remove(g.children[0]); fresh.children.slice().forEach(ch => g.add(ch));
      const keep = { gameId: g.userData.gameId }; g.userData = Object.assign(fresh.userData, keep); g.userData.setSet = setSet;
      if (lay && lay !== 'stack') g.userData.place(lay, 1);
      st.forEach(([c, p]) => g.userData.put(c, p)); if (X.kick) X.kick(300);
      if (g.userData.onSet) g.userData.onSet(k);
    };
    return g;
  }

  // the showcase: a game in progress
  X.MODELS.cube4 = function (live) {
    const g = board({}); if (live) return g;
    g.userData.layers.forEach(L => { const t = L.userData.tray; if (t && t.parent) t.parent.remove(t); });   // (the gallery merges static meshes and does not look at a hidden parent: no trays in the showcase)
    g.scale.setScalar(1.3);   // (the showcase within the gallery's frame, as the other boards: long side ~ 9.5–10.5 incl. its height)
    const mv = [5, 6, 21, 10, 9, 22, 0, 26, 15, 38, 25, 1, 12, 42, 3, 17];
    const E = window.Cube4Engine;
    if (E) { const pos = new E.Pos(); for (const c of mv) if (pos.legal(c)) { g.userData.put(c, pos.side()); pos.play(c); } }
    else { let p = 1; for (const c of mv) { g.userData.put(c, p); p = 3 - p; } }
    g.rotation.y = -.42;
    return g;
  };
  X.cube4 = { board, piece, LOOKS, COL, NAME, PR, GEO };
})();
