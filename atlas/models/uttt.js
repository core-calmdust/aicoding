/* =====================================================================
   Ultimate Tic-Tac-Toe on the 3D table (2026-12-05) — six boards (Table3D.BOARDS.uttt, 'atlas-uttt-look') and four sets of marks
   (Table3D.PIECES.uttt, 'atlas-uttt-pc3'), all the 2D page's own art (board/uttt/img, rendered by board/uttt/tools/gen_art.py):
     boards: slate 学校の石板 (the default, a school slate in its oak frame, the grid in chalk) · walnut くるみと真鍮 · washi 和紙と墨 ·
             parchment 古紙とインク · marble 大理石と金 · cherry 桜材と黒檀 — bd-<look>.webp as the top of a raised slab, framed
             (a mitred wooden frame drawn here: the grain runs along each side)
     marks:  chalk チョーク (the default: white ×, soft pink ○ — drawn on the board) · token 漆と象牙のトークン (3D: a vermilion lacquer
             ×, an ivory ○, standing on the board) · brush 墨と朱の筆 · ink ペンとインク (drawn)
   Geometry = board/uttt/tools/gen_art.py: margin M, gap G between the small boards, small board S = (1 − 2M − 2G) / 3 of the board image.
   Registers into Table3D:
     Table3D.MODELS.uttt(live)   the board (+ a game in progress unless live)
     Table3D.uttt = { board(look), mark(p, set, k), big(p, set, k), line(p, set), LOOKS, SETS, F, CELL }
     userData: { top, W, H, look, F, cell(m) → [x, z] (m = board × 9 + cell, engine order), boardAt(b) → [x, z, size], pick(x, z) → m | −1 }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const F = 10, BW = .62, TH = .42, RAD = .3;   // the board image is F units across; the frame band BW
  const M = .05, G = .035, S = (1 - 2 * M - 2 * G) / 3, CELL = S * F / 3;
  const LOOKS = ['slate', 'walnut', 'washi', 'parchment', 'marble', 'cherry'];
  const SETS = ['chalk', 'token', 'brush', 'ink'];
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../board/uttt/img/', s).href; } catch (e) {} return '../board/uttt/img/'; })();
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function phys(o) {
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined) p.color = lin(p.color);
    if (X.lite) { delete p.clearcoat; delete p.clearcoatRoughness; delete p.sheen; return new TT.MeshStandardMaterial(p); }
    return new TT[p.clearcoat !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p);
  }
  const loadImg = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  // the frame of each board: [base, dark grain, light grain] — oak round the school slate, walnut, hinoki round the paper, a dark
  // wenge under the old paper, green-black marble, ebony round the cherry
  const FR = { slate: ['#b98c58', '#7a5328', '#e2c08a'], walnut: ['#4a2a16', '#24120a', '#7a5434'], washi: ['#d9bf8e', '#a8844e', '#f2dcae'],
    parchment: ['#3a2416', '#1a0e08', '#6a4a30'], marble: ['#1e2420', '#0a0d0b', '#4a5650'], cherry: ['#1c1210', '#0a0605', '#3e2a22'] };
  const ROUGH = { slate: .82, walnut: .5, washi: .9, parchment: .78, marble: .22, cherry: .45 };
  let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  /* ---------- the top: a mitred wooden frame (grain along each side) round the 2D board image ---------- */
  const tops = {};
  function topTex(look) {
    if (tops[look]) return tops[look];
    const TT = T(), W = F + 2 * BW, ppu = SZ(LO() ? 72 : 102), Wp = Math.round(W * ppu), o = BW * ppu;
    const c = document.createElement('canvas'); c.width = c.height = Wp;
    const map = new TT.CanvasTexture(c); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    // (2026-12-11) drawn only when atlas/tools/tex-ktx2.js has not baked a GPU-compressed copy (Table3D.ktxOr)
    return (tops[look] = X.ktxOr ? X.ktxOr('utTop' + look, map, draw) : (draw(), map));
    function draw() {
    const g = c.getContext('2d');
    const [base, dark, light] = FR[look]; sd = look.length * 131;
    // four trapezoids meeting at the corners; each one's grain runs along its side
    const side = (pts, horiz) => {
      g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
      g.fillStyle = base; g.fillRect(0, 0, Wp, Wp);
      if (look === 'marble') { for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(150,170,160,${.06 + rnd() * .14})`; g.lineWidth = .6 + rnd() * 1.6; g.beginPath(); let x = rnd() * Wp, y = rnd() * Wp; g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (rnd() - .3) * 70; y += (rnd() - .5) * 70; g.lineTo(x, y); } g.stroke(); } }
      else {
        const L = Wp; for (let k = 0; k < L; k += 1) { const w = Math.sin(k * .19 + Math.sin(k * .023 + look.length) * 3.4) * .5 + .5; g.fillStyle = w > .72 ? dark : light; g.globalAlpha = Math.pow(Math.abs(w - .5) * 2, 2.2) * .32; horiz ? g.fillRect(0, k, Wp, 1) : g.fillRect(k, 0, 1, Wp); }
        g.globalAlpha = 1;
        for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${.04 + rnd() * .07})`; const a = rnd() * Wp, b = rnd() * Wp; horiz ? g.fillRect(a, b, 4 + rnd() * 26, 1) : g.fillRect(a, b, 1, 4 + rnd() * 26); }
      }
      // light from the upper left: the top / left bands a little brighter, the bottom / right a little darker
      g.restore();
    };
    side([[0, 0], [Wp, 0], [Wp - o, o], [o, o]], true); side([[0, Wp], [Wp, Wp], [Wp - o, Wp - o], [o, Wp - o]], true);
    side([[0, 0], [o, o], [o, Wp - o], [0, Wp]], false); side([[Wp, 0], [Wp, Wp], [Wp - o, Wp - o], [Wp - o, o]], false);
    const shade = (pts, a) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = a; g.fill(); };
    shade([[0, 0], [Wp, 0], [Wp - o, o], [o, o]], 'rgba(255,255,255,.07)'); shade([[0, 0], [o, o], [o, Wp - o], [0, Wp]], 'rgba(255,255,255,.04)');
    shade([[0, Wp], [Wp, Wp], [Wp - o, Wp - o], [o, Wp - o]], 'rgba(0,0,0,.12)'); shade([[Wp, 0], [Wp, Wp], [Wp - o, Wp - o], [Wp - o, o]], 'rgba(0,0,0,.08)');
    // the mitre joints, and a groove where the frame meets the board
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, ppu * .012); [[0, 0, o, o], [Wp, 0, Wp - o, o], [0, Wp, o, Wp - o], [Wp, Wp, Wp - o, Wp - o]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
    g.fillStyle = look === 'slate' ? '#26302b' : '#3a2a1c'; g.fillRect(o, o, Wp - 2 * o, Wp - 2 * o); map.needsUpdate = true;
    loadImg(IMG + 'bd-' + look + '.webp').then(im => {
      if (im) g.drawImage(im, o, o, Wp - 2 * o, Wp - 2 * o);
      // a soft inner shadow where the frame stands above the board
      const sh = ppu * .14; [[o, o, Wp - 2 * o, sh, 0, 1], [o, o, sh, Wp - 2 * o, 1, 0]].forEach(([x, y, w, h, vx, vy]) => { const gr = g.createLinearGradient(x, y, x + vx * sh, y + vy * sh); gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); });
      map.needsUpdate = true; if (X.kick) X.kick(300);
    });
    }
  }
  function sideTex(look) {
    return mat('sideT' + look, () => X.canvasTex('ut-side-' + look, 256, 64, (g, W, H) => {
      const [base, dark] = FR[look]; g.fillStyle = base; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x++) { const w = Math.sin(x * .27 + Math.sin(x * .03) * 4) * .5 + .5; g.fillStyle = dark; g.globalAlpha = w * .28; g.fillRect(x, 0, 1, H); }
      g.globalAlpha = 1;
    }));
  }

  /* ---------- the slab ---------- */
  let slabG = null;
  function slabGeo() {
    if (slabG) return slabG;
    const TT = T(), W = F + 2 * BW, a = W / 2 - RAD, sh = new TT.Shape();
    sh.moveTo(-a, -W / 2); sh.lineTo(a, -W / 2); sh.absarc(a, -a, RAD, -Math.PI / 2, 0, false); sh.lineTo(W / 2, a); sh.absarc(a, a, RAD, 0, Math.PI / 2, false);
    sh.lineTo(-a, W / 2); sh.absarc(-a, a, RAD, Math.PI / 2, Math.PI, false); sh.lineTo(-W / 2, -a); sh.absarc(-a, -a, RAD, Math.PI, Math.PI * 1.5, false);
    const bv = .07, g = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .01, bevelSegments: LO() ? 3 : 5, curveSegments: LO() ? 6 : 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, bv, 0);
    const k = (W - .02) / (W + 2 * (bv - .01)); g.scale(k, 1, k);
    const P = g.attributes.position, UV = g.attributes.uv, side = new Uint8Array(P.count);
    g.groups.forEach(q => { if (q.materialIndex === 1) for (let i = q.start; i < q.start + q.count; i++) side[i] = 1; });
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (side[i]) UV.setXY(i, (x + z) / 2.4, y / TH * .3); else UV.setXY(i, x / W + .5, .5 - z / W); }
    g.computeVertexNormals(); g.computeBoundingSphere();
    return (slabG = g);
  }
  // the centre of cell m (engine order: board b = m / 9, cell c = m % 9, both row by row from the top left)
  const cellXZ = m => { const b = (m / 9) | 0, c = m % 9, bx = b % 3, by = (b / 3) | 0, cx = c % 3, cy = (c / 3) | 0;
    return [-F / 2 + (M + bx * (S + G)) * F + (cx + .5) * CELL, -F / 2 + (M + by * (S + G)) * F + (cy + .5) * CELL]; };
  const boardXZ = b => { const bx = b % 3, by = (b / 3) | 0; return [-F / 2 + (M + bx * (S + G) + S / 2) * F, -F / 2 + (M + by * (S + G) + S / 2) * F, S * F]; };
  // the cell under a point of the top (x, z), or −1 (between the small boards, outside)
  function pickCell(x, z) {
    const u = (x + F / 2) / F, v = (z + F / 2) / F;
    const one = t => { for (let k = 0; k < 3; k++) { const o = M + k * (S + G); if (t >= o - G * .4 && t < o + S + G * .4) return [k, Math.max(0, Math.min(2, Math.floor((t - o) / (S / 3))))]; } return null; };
    const a = one(u), b = one(v); if (!a || !b) return -1;
    return (b[0] * 3 + a[0]) * 9 + b[1] * 3 + a[1];
  }
  function board(look) {
    look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.uttt ? X.BOARDS.uttt.get() : 'slate');
    const TT = T(), g = new TT.Group(), W = F + 2 * BW;
    const topM = mat('top' + look, () => phys(Object.assign({ map: topTex(look), color: '#ffffff', roughness: ROUGH[look], metalness: 0, envMapIntensity: look === 'marble' ? 1 : .6 }, look === 'marble' ? { clearcoat: .6, clearcoatRoughness: .14 } : look === 'walnut' || look === 'cherry' ? { clearcoat: .3, clearcoatRoughness: .3 } : {})));
    const sideM = mat('side' + look, () => phys({ map: sideTex(look), color: '#ffffff', roughness: .55, envMapIntensity: .8 }));
    const slab = new TT.Mesh(slabGeo(), [topM, sideM]); slab.castShadow = slab.receiveShadow = true; g.add(slab);
    Object.assign(g.userData, { top: TH + .002, W, H: W, look, F, CELL, cell: cellXZ, boardAt: boardXZ, pick: pickCell });
    return g;
  }

  /* ---------- the marks ---------- */
  const texs = {};
  const tex = name => texs[name] || (texs[name] = (() => { const t = new (T().TextureLoader)().load(IMG + name + '.webp?v=1', () => X.kick && X.kick(200)); t.encoding = T().sRGBEncoding; t.anisotropy = 4; return t; })());
  const planeG = {}; const plane = (w, h) => { const k = w + 'x' + h; if (planeG[k]) return planeG[k]; const q = new (T().PlaneGeometry)(w, h); q.rotateX(-Math.PI / 2); return (planeG[k] = q); };
  // a drawn mark (chalk, brush, ink): the 2D page's own drawing laid on the board; transparent, a hair above the surface
  function decal(name, w, h) {
    const TT = T(), m = new TT.Mesh(plane(w, h), mat('dc' + name, () => new TT.MeshStandardMaterial({ map: tex(name), transparent: true, roughness: .95, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
    m.renderOrder = 1; m.receiveShadow = true; return m;
  }
  // a lacquer / ivory token (3D): × = two crossed rounded bars, ○ = a ring
  const tokG = {};
  function tokenGeo(p) {
    if (tokG[p]) return tokG[p];
    const TT = T();
    if (p === 2) { const q = new TT.TorusGeometry(.27, .085, LO() ? 10 : 16, LO() ? 28 : 44); q.rotateX(Math.PI / 2); q.scale(1, .9, 1); q.translate(0, .075, 0); return (tokG[p] = q); }
    const bar = () => { const sh = new TT.Shape(), w = .78, h = .17, r = .085; sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-w / 2 + r, h / 2); sh.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      const e = new TT.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 3, curveSegments: 10 }); e.rotateX(-Math.PI / 2); e.translate(0, .035, 0); return e; };
    const a = bar(), b = bar(); a.rotateY(Math.PI / 4); b.rotateY(-Math.PI / 4); b.translate(0, .002, 0);
    const merge = (X.mergeGeos || (TT.BufferGeometryUtils && TT.BufferGeometryUtils.mergeBufferGeometries));
    if (merge) { const m = merge([a.toNonIndexed ? a.toNonIndexed() : a, b.toNonIndexed ? b.toNonIndexed() : b]); if (m) { m.computeVertexNormals(); return (tokG[p] = m); } }
    tokG[p] = [a, b]; return tokG[p];
  }
  const tokM = p => mat('tok' + p, () => phys(p === 1 ? { color: '#b8321f', roughness: .22, clearcoat: 1, clearcoatRoughness: .08 } : { map: X.canvasTex('ut-ivory', 128, 128, (g, W) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, W, W); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(170,140,90,.12)' : 'rgba(255,255,250,.2)'; g.fillRect(Math.random() * W, Math.random() * W, 1 + Math.random() * 3, 1); } }), color: '#ffffff', roughness: .3, clearcoat: .6, clearcoatRoughness: .2 }));
  function token(p, sc) {
    const TT = T(), g = new TT.Group(), geo = tokenGeo(p), m = tokM(p);
    (Array.isArray(geo) ? geo : [geo]).forEach(q => { const o = new TT.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); });
    g.scale.set(CELL * sc, CELL * sc * (sc > 1.5 ? .55 : 1), CELL * sc); return g;
  }
  const setOf = s => SETS.includes(s) ? s : (X.PIECES && X.PIECES.uttt ? X.PIECES.uttt.get() : 'chalk');
  // a mark in a cell: p 1 = ×, 2 = ○; k = the hand-drawn variant (0..5)
  function mark(p, set, k) {
    set = setOf(set); const TT = T(), g = new TT.Group();
    if (set === 'token') g.add(token(p, 1)); else g.add(decal(`mk-${set}-${p === 1 ? 'x' : 'o'}-${(k | 0) % 6}`, CELL * .96, CELL * .96));
    g.userData = { p, set, h: set === 'token' ? .2 : 0 }; return g;
  }
  // the large mark over a small board that was won (k: 0..2)
  function big(p, set, k) {
    set = setOf(set); const TT = T(), g = new TT.Group(), s = S * F;
    if (set === 'token') g.add(token(p, 2.7)); else g.add(decal(`bg-${set}-${p === 1 ? 'x' : 'o'}-${(k | 0) % 3}`, s * .98, s * .98));
    g.userData = { p, set }; return g;
  }
  // the stroke through the winning line of the big board (length in units, laid along +x)
  function line(p, set, len) { set = setOf(set); return decal(`ln-${set}-${p === 1 ? 'x' : 'o'}`, len, len / 8); }

  X.MODELS.uttt = function (live) {
    const g = board(), U = g.userData, Y = U.top;
    if (live) return g;
    // a game in progress: × has the top-left and the centre boards, ○ the right one; the next move goes to the bottom left
    const S0 = '.x.oxo.x.' + '.o.......' + 'oo.x.x...' + '..o.x....' + 'x.ox.o.xx' + '.o.oxo...' + 'x...o....' + '...o.x...' + '.x.......';
    const setM = (X.PIECES && X.PIECES.uttt) ? X.PIECES.uttt.get() : 'chalk';
    // a small board with three in a row is won: its big mark over a dimmed board, as in play (tokens: the big token alone)
    const LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const won = b => LN.some(l => l.every(c => S0[b * 9 + c] === 'x')) || LN.some(l => l.every(c => S0[b * 9 + c] === 'o'));
    for (let i = 0; i < 81; i++) { const ch = S0[i]; if (ch === '.' || (setM === 'token' && won((i / 9) | 0))) continue; const m = mark(ch === 'x' ? 1 : 2, setM, i), [x, z] = cellXZ(i); m.position.set(x, Y + .004, z); g.add(m); }
    for (let b = 0; b < 9; b++) for (const p of ['x', 'o']) if (LN.some(l => l.every(c => S0[b * 9 + c] === p))) {
      const [x, z, sz] = boardXZ(b), TT = T(), v = new TT.Mesh(plane(sz * 1.02, sz * 1.02), mat('veil', () => new TT.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })));
      v.position.set(x, Y + .006, z); v.renderOrder = 1; g.add(v); const o = big(p === 'x' ? 1 : 2, setM, b); o.position.set(x, Y + (setM === 'token' ? .004 : .01), z); g.add(o); }
    return g;
  };
  X.uttt = { board, mark, big, line, LOOKS, SETS, F, CELL, S: S * F, cell: cellXZ };
})();
