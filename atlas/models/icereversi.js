/* =====================================================================
   カーリングリバーシ (Curling Reversi) on the 3D table — a slab of ice, 8 × 8 cells, floating in a basin of water.
   The flicked discs glide on the ice; a disc pushed over the edge drops into the water and is gone (icereversi/engine.js).
   Four boards (Table3D.BOARDS.icereversi, chosen in the portal's 盤 row), each the 2D page's slab (../icereversi/img/bd-*.webp,
   its field cropped) in a basin of its own:
   · 'rink'    (the default) a white-lacquered indoor basin with a blue cap rail, navy water; matte reversi discs
   · 'lake'    a night lake: the dark clear ice with its cracks and bubbles, a snowy shore round black water; discs of polished
               granite (pale and charcoal, speckled)
   · 'glacier' the turquoise glacier ice, banks of blue-white ice round teal water; glossy glass-like discs
   · 'frost'   the green felt frosted at its edges (an othello board left out in the cold), a walnut box round dark green
               water; frosted satin discs
   The house (the curling rings: 3 / 2 / 1 points) is painted on the ice. The wall (an option): a low kerb of packed ice round
   the slab (the flicked disc starts on top of it) and the four corner cells cut out of the slab, open water below.
   Registers into Table3D:
     Table3D.MODELS.icereversi(live, look, o)   o.wall: the kerb and the corner holes
     Table3D.icereversi = { board(look, o), LOOKS, K }
     userData: { top, K, look, wall, S (slab side, world), WY (the water's surface), KH (the kerb's height above the ice),
                 xz(x, y) (cells → world), piece(c 1 black | 2 white) → Group (inner .userData.disc: flip it round x),
                 dot(c) → css colour, water (the water mesh) }
   Units: K world units per cell (1.05: the disc matches Table3D.rvDisc, the 8.4-wide reversi board).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const HERE = (document.currentScript && document.currentScript.src) || location.href;
  const N = 8, K = 1.05, S = N * K, R = .397 * K;
  const TOP = .46, SLAB = .3, WY = TOP - .1, KH = .075, KW = .44 * K;   // the ice's top, its thickness, the water, the kerb
  const MW = 1.55, RIM = .5, RIMH = TOP + .1;   // the water round the slab (world), the basin's rim (width, top)
  const LOOKS = ['rink', 'lake', 'glacier', 'frost'];
  const lookNow = () => X.BOARDS && X.BOARDS.icereversi ? X.BOARDS.icereversi.get() : 'rink';
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, share = g => { if (X.share) X.share(g); return g; }, geo = (k, f) => geos[k] || (geos[k] = share(f()));
  const LK = {
    rink: { water: ['#0d2f4d', '#06192b'], fleck: 'rgba(150,200,235,.16)', side: '#d4ecf8', kerb: '#e9f4fb', kerbEdge: '#9cc6e0', dots: ['#1c1d20', '#f3f1ea'] },
    lake: { water: ['#0b1820', '#03080c'], fleck: 'rgba(170,200,225,.10)', side: '#5b7d96', kerb: '#cfdbe4', kerbEdge: '#7a95aa', dots: ['#2a2c30', '#dcdad4'] },
    glacier: { water: ['#0b5260', '#032c35'], fleck: 'rgba(170,240,240,.14)', side: '#bff0f6', kerb: '#d9f6fa', kerbEdge: '#7fcfdc', dots: ['#0f2a3e', '#eefbff'] },
    frost: { water: ['#0f2b26', '#06130f'], fleck: 'rgba(170,220,200,.10)', side: '#cfe6dc', kerb: '#e6efe9', kerbEdge: '#94b8a8', dots: ['#16211d', '#eef3ee'] },
  };

  /* ---------- the ice's top: the 2D slab's field (loaded) with the house painted on ---------- */
  const FIELD0 = 88 / 1024, FIELD1 = 936 / 1024;   // where the 8 × 8 field lies in the 2D slab picture
  function house(g, W) {   // the curling house, as the 2D page paints it (render.js paintRules), in a W-pixel square of 8 cells
    const C = W / N, mid = W / 2, r2 = 2.14 * C, r1 = 1.1 * C;
    g.save();
    g.beginPath(); g.arc(mid, mid, r2, 0, Math.PI * 2); g.moveTo(mid + r1, mid); g.arc(mid, mid, r1, 0, Math.PI * 2); g.fillStyle = 'rgba(40,110,215,.24)'; g.fill('evenodd');
    g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.fillStyle = 'rgba(225,60,55,.32)'; g.fill();
    g.lineWidth = Math.max(2, C * .035);
    g.strokeStyle = 'rgba(30,90,190,.8)'; g.beginPath(); g.arc(mid, mid, r2, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(200,45,45,.85)'; g.beginPath(); g.arc(mid, mid, r1, 0, 7); g.stroke();
    g.beginPath(); g.arc(mid, mid, C * .07, 0, 7); g.fillStyle = 'rgba(200,45,45,.9)'; g.fill();
    g.font = `800 ${Math.round(C * .22)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lab = (x, y, s, col) => { g.lineWidth = C * .06; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
    lab(mid, mid - C * .5, '3', 'rgba(170,30,30,.95)'); lab(mid, mid - C * 1.62, '2', 'rgba(20,70,165,.95)'); lab(mid, mid - C * 2.6, '1', 'rgba(40,60,80,.85)');
    g.restore();
  }
  const texs = {};
  function iceTex(look) {
    const key = look + SZ(1024); if (texs[key]) return texs[key];
    const TT = T(), W = SZ(1024), c = document.createElement('canvas'); c.width = c.height = W;
    const g = c.getContext('2d'), L = LK[look];
    g.fillStyle = L.side; g.fillRect(0, 0, W, W); house(g, W);   // (until the picture comes)
    const t = new TT.CanvasTexture(c); t.encoding = TT.sRGBEncoding; t.anisotropy = 8;
    const img = new Image(); img.decoding = 'async';
    img.onload = () => {
      const a = FIELD0 * img.width, w = (FIELD1 - FIELD0) * img.width;
      g.clearRect(0, 0, W, W); g.drawImage(img, a, a, w, w, 0, 0, W, W); house(g, W);
      t.needsUpdate = true; if (X.kick) X.kick(300);
    };
    img.src = new URL('../../icereversi/img/bd-' + look + '.webp?v=1', HERE).href;
    return (texs[key] = t);
  }
  // the water: deep colour, darker away from the light, a few flecks of ice drifting (as the 2D page's water)
  function waterTex(look) {
    return X.canvasTex('irWater' + look + SZ(512), SZ(512), SZ(512), (g, W) => {
      const L = LK[look], gr = g.createRadialGradient(W * .45, W * .4, W * .05, W / 2, W / 2, W * .75);
      gr.addColorStop(0, L.water[0]); gr.addColorStop(1, L.water[1]); g.fillStyle = gr; g.fillRect(0, 0, W, W);
      const nz = X.makeNoise(look.length * 37 + 5), img = g.getImageData(0, 0, W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = (nz(x / W * 6, y / W * 6, 3) - .5) * 26, i = (y * W + x) * 4; d[i] += v; d[i + 1] += v; d[i + 2] += v * 1.2; }
      g.putImageData(img, 0, 0);
      let s = look.length * 977 + 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.fillStyle = L.fleck;
      for (let k = 0; k < 220; k++) { g.save(); g.translate(rnd() * W, rnd() * W); g.rotate(-.6 + rnd() * .3); g.beginPath(); g.ellipse(0, 0, W * (.004 + rnd() * .005), W * .0022, 0, 0, 7); g.fill(); g.restore(); }
    });
  }

  /* ---------- materials ---------- */
  function lookMats(look) {
    return mat('irM' + look, () => {
      const TT = T(), L = LK[look], M = X.M;
      const top = new TT.MeshPhysicalMaterial({ map: iceTex(look), roughness: look === 'frost' ? .85 : .16, metalness: 0, clearcoat: look === 'frost' ? 0 : .7, clearcoatRoughness: .12, envMapIntensity: .55 });
      if (X.lite) { top.clearcoat = 0; }
      const side = new TT.MeshPhysicalMaterial({ color: lin(L.side), roughness: .12, metalness: 0, transparent: true, opacity: .82, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .1, envMapIntensity: .9 });
      const water = new TT.MeshPhysicalMaterial({ map: waterTex(look), roughness: .08, metalness: .05, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .04, envMapIntensity: 1.1 });
      const floor = new TT.MeshStandardMaterial({ color: lin(L.water[1]), roughness: 1 });
      const kerb = new TT.MeshPhysicalMaterial({ color: lin(L.kerb), roughness: .35, clearcoat: X.lite ? 0 : .6, clearcoatRoughness: .2, envMapIntensity: .7 });
      const kerbEdge = new TT.MeshStandardMaterial({ color: lin(L.kerbEdge), roughness: .4 });
      let rim, cap = null;
      if (look === 'rink') { rim = M({ color: 0xf4f6f8, roughness: .22, clearcoat: .8, clearcoatRoughness: .15 }); cap = M({ color: 0x1f5fae, roughness: .35, clearcoat: .5 }); }
      else if (look === 'lake') rim = M({ map: snowTex(), roughness: .8, bumpScale: .02, color: 0xffffff });
      else if (look === 'glacier') rim = new TT.MeshPhysicalMaterial({ color: lin('#c8eef4'), roughness: .1, clearcoat: X.lite ? 0 : 1, clearcoatRoughness: .08, envMapIntensity: 1, transparent: true, opacity: .93 });
      else { rim = M({ map: X.wood('irWal', '#6a3a1e', '#2a1309', SZ(1024), SZ(1024), 1.1), roughness: .3, clearcoat: .9, clearcoatRoughness: .18, bumpScale: .004 }); }
      return { top, side, water, floor, kerb, kerbEdge, rim, cap };
    });
  }
  function snowTex() {
    return X.canvasTex('irSnow' + SZ(512), SZ(512), SZ(512), (g, W) => {
      const nz = X.makeNoise(71), img = g.createImageData(W, W), d = img.data;
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = nz(x / W * 9, y / W * 9, 4), s = Math.random() < .004 ? 30 : 0, i = (y * W + x) * 4; d[i] = 214 + v * 34 + s; d[i + 1] = 224 + v * 26 + s; d[i + 2] = 238 + v * 16 + s; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    });
  }
  // the discs: two-tone like an othello disc (white half over black half), each board its own finish
  function discMats(look) {
    return mat('irD' + look, () => {
      const M = X.M;
      if (look === 'lake') {   // polished granite, speckled
        const sp = (k, a, b) => X.canvasTex('irGr' + k, 256, 256, (g, W) => { g.fillStyle = a; g.fillRect(0, 0, W, W); let s = k.length * 131 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1600; i++) { g.fillStyle = r() < .5 ? b : 'rgba(255,255,255,.18)'; g.fillRect(r() * W, r() * W, 1 + r() * 2.4, 1 + r() * 2.4); } });
        return { W: M({ map: sp('w', '#dcdad4', 'rgba(90,90,96,.55)'), roughness: .3, clearcoat: .8, clearcoatRoughness: .2, bumpScale: .001 }), B: M({ map: sp('b', '#2a2c30', 'rgba(150,150,160,.45)'), roughness: .3, clearcoat: .8, clearcoatRoughness: .2, bumpScale: .001 }) };
      }
      if (look === 'glacier') return { W: M({ color: 0xeefbff, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 }), B: M({ color: 0x0f2a3e, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.1 }) };
      if (look === 'frost') return { W: M({ color: 0xeef3ee, roughness: .5, sheen: 1, clearcoat: .25, clearcoatRoughness: .5 }), B: M({ color: 0x16211d, roughness: .45, clearcoat: .3, clearcoatRoughness: .45 }) };
      return X.rvMats();
    });
  }
  function piece(look, c) {   // c 1 black, 2 white: the disc in a group, its contact shadow beside it
    const TT = T(), g = new TT.Group(), d = X.rvDisc(discMats(look));
    d.scale.setScalar(R / X.rvDisc.R); d.position.y = X.rvDisc.H / 2 * (R / X.rvDisc.R);
    if (c === 1) d.rotation.x = Math.PI;
    d.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    g.add(d);
    const sh = X.contact(R * 1.08, .5); sh.position.y = .003; g.add(sh);
    g.userData = { disc: d, shadow: sh, c, H: X.rvDisc.H * (R / X.rvDisc.R) };
    return g;
  }

  /* ---------- the slab, the kerb, the basin ---------- */
  // the slab as a shape in 0..1 (the corner cells notched out with the wall), extruded; the caps' UVs are the shape's own
  function slabGeo(wall) {
    return geo('irSlab' + (wall ? 'W' : ''), () => {
      const TT = T(), sh = new TT.Shape(), e = 1 / N;
      if (!wall) { sh.moveTo(0, 0); sh.lineTo(1, 0); sh.lineTo(1, 1); sh.lineTo(0, 1); sh.closePath(); }
      else { const P = [[e, 0], [1 - e, 0], [1 - e, e], [1, e], [1, 1 - e], [1 - e, 1 - e], [1 - e, 1], [e, 1], [e, 1 - e], [0, 1 - e], [0, e], [e, e]]; sh.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) sh.lineTo(P[i][0], P[i][1]); sh.closePath(); }
      const q = new TT.ExtrudeGeometry(sh, { depth: SLAB / S, bevelEnabled: false, curveSegments: 1 });
      q.rotateX(-Math.PI / 2); q.scale(S, S, S); q.translate(-S / 2, TOP - SLAB, S / 2);
      return q;
    });
  }
  // a rounded-rectangle ring (outer half-size o, inner half-size i, corner radius r), h high, its top at y
  function ringGeo(key, o, i, r, h, y, ri) {
    return geo(key, () => {
      const TT = T(), sh = new TT.Shape(), rr = (p, a, b) => { p.moveTo(-a + b, -a); p.lineTo(a - b, -a); p.quadraticCurveTo(a, -a, a, -a + b); p.lineTo(a, a - b); p.quadraticCurveTo(a, a, a - b, a); p.lineTo(-a + b, a); p.quadraticCurveTo(-a, a, -a, a - b); p.lineTo(-a, -a + b); p.quadraticCurveTo(-a, -a, -a + b, -a); };
      rr(sh, o, r); const hole = new TT.Path(); rr(hole, i, ri == null ? Math.max(.02, r - (o - i)) : ri); sh.holes.push(hole);
      const bv = Math.min(.08, (o - i) * .3), q = new TT.ExtrudeGeometry(sh, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelSegments: 3, curveSegments: 8 });
      q.rotateX(-Math.PI / 2); q.translate(0, y - h + bv, 0);
      const P = q.attributes.position, UV = q.attributes.uv; for (let k = 0; k < UV.count; k++) UV.setXY(k, (P.getX(k) + o) / (2 * o) + P.getY(k) * .1, (P.getZ(k) + o) / (2 * o));
      return q;
    });
  }
  function board(look, o) {
    look = LOOKS.includes(look) ? look : lookNow(); o = o || {};
    const TT = T(), g = new TT.Group(), BM = lookMats(look), wall = !!o.wall;
    // the ice: its top textured, its sides clear ice
    const slab = new TT.Mesh(slabGeo(wall), [BM.top, BM.side]); slab.receiveShadow = true; slab.castShadow = true; slab.renderOrder = 2; g.add(slab);
    // the water: a plane round (and under) the slab, the basin's floor below it
    const WW = S + 2 * MW;
    const water = new TT.Mesh(geo('irWaterP', () => { const q = new TT.PlaneGeometry(WW + .1, WW + .1); q.rotateX(-Math.PI / 2); return q; }), BM.water); water.position.y = WY; water.receiveShadow = true; g.add(water);
    const floor = new TT.Mesh(geo('irFloor', () => new TT.BoxGeometry(WW + .2, .06, WW + .2)), BM.floor); floor.position.y = .03; g.add(floor);
    // the basin's rim (rink: white boards with a blue cap; lake: a snowy shore; glacier: banks of ice; frost: a walnut box)
    const O = WW / 2 + RIM, I = WW / 2;
    const rim = new TT.Mesh(ringGeo('irRim', O, I, .5, RIMH, RIMH, .12), BM.rim); rim.castShadow = rim.receiveShadow = true; g.add(rim);
    if (BM.cap) { const cap = new TT.Mesh(ringGeo('irCap', O + .02, O - .16, .52, .06, RIMH + .045), BM.cap); cap.castShadow = true; g.add(cap); }
    // the wall: a low kerb of packed ice round the slab (inside face on the board's edge), the corner cells are holes
    if (wall) {
      const kerb = new TT.Mesh(ringGeo('irKerb', S / 2 + KW, S / 2, .14, KH + .16, TOP + KH, .01), BM.kerb); kerb.castShadow = kerb.receiveShadow = true; g.add(kerb);
      // a dark lip inside each hole (the ice's broken edge going down into the water)
      const lipG = geo('irLip', () => { const q = new TT.BoxGeometry(K * .98, .012, K * .98); return q; });
      for (const [cx, cz] of [[0, 0], [7, 0], [0, 7], [7, 7]]) {
        const [a, b] = [(cx + .5 - N / 2) * K, (cz + .5 - N / 2) * K];
        const hole = new TT.Mesh(lipG, mat('irHoleM', () => new TT.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })));
        hole.position.set(a, WY + .006, b); g.add(hole);
      }
    }
    const U = g.userData;
    U.top = TOP; U.K = K; U.look = look; U.wall = wall; U.S = S; U.WY = WY; U.KH = KH; U.R = R; U.water = water; U.mats = BM;
    U.xz = (x, y) => [(x - N / 2) * K, (y - N / 2) * K];
    U.piece = c => piece(look, c);
    U.dot = c => LK[look].dots[c === 1 ? 0 : 1];
    U._rb = O; U._s = 2 * O;
    return g;
  }

  X.MODELS.icereversi = function (live, look, o) {
    const g = board(look, o);
    if (live) return g;
    // the showcase: a game under way — discs round the house, one gliding in from the near side, one sinking off the far edge
    const U = g.userData, put = (c, x, y, h) => { const m = U.piece(c), [a, b] = U.xz(x, y); m.position.set(a, TOP + (h || 0), b); g.add(m); return m; };
    const B = [[3, 3, 2], [4, 3, 1], [3, 4, 1], [4, 4, 2], [2, 3, 1], [5, 4, 1], [4, 2, 2], [3, 5, 2], [2, 2, 2], [5, 5, 1], [6, 3, 2], [1, 5, 1]];
    B.forEach(([c, r, p]) => put(p, c + .5, r + .5));
    put(1, 4.62, 8 + .397);   // the disc waiting at the near edge
    const s = put(2, 6.9, -.25, -.12); s.rotation.x = .5; s.rotation.z = .25; s.userData.shadow.visible = false;   // tipping into the water
    return g;
  };
  X.MODELS.icereversi.LOOKS = LOOKS;
  X.icereversi = { board, LOOKS, K, N, TOP };
})();
