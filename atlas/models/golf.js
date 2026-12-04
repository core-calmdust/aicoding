/* =====================================================================
   Flick Links on the 3D table — a hole built of hexagonal tiles (flat-top), as a board game laid out on the table:
   each tile a thick card with a bevelled top and its edge showing, stacked one level per 2.4 cm (the sides show the seams of
   the stacked layers), ramps tilting up to the next level, craters dished in. The surfaces are painted for the touch of the
   real thing: fairways mown in a checked pattern with blades of grass, a longer rough with a few layers of fuzz, close-cut
   greens, raked sand, water, roads with lane marks, steel plate, regolith …; props stand on their tiles (trees, cacti,
   buildings, machines, domes, bumpers, warp hatches, conveyor rollers), slope arrows are printed as on the cardboard original.
   Six courses (Table3D.BOARDS.golf — the 盤 row picks the course): hills · links · canyon · city · factory · moon.
   Registers: Table3D.MODELS.golf(live, look) (the showcase: the course's first hole), Table3D.golf = { build(h), THEME, ball, … }
   userData of a built hole: { K, base, xz(x, y) → [wx, wz], wy(z) → world y, cx, cy (the board's middle, cm), hole }
   Units: cm on the table (golf/engine.js); K world units per cm (chosen per hole so the long side stays on the table).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const E = () => window.GolfEngine;
  const LO = () => !!(X.coarse || X.lite);
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const BASE = 1.1;        // the bottom card's thickness (cm): the ground of level 0 is this far above the table
  const GAP = .18;         // the seam between tiles
  const TS = 26;           // a top texture spans this many cm
  const LOOKS = ['hills', 'links', 'canyon', 'city', 'factory', 'moon'];
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const share = g => { if (X.share) X.share(g); return g; };
  const R0 = s => { let a = s >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };

  /* ---------- the themes: colours of each surface (top), the sides, the props ---------- */
  const THEME = {
    hills: { F: ['#5aa936', '#6abb43'], T: ['#5aa936', '#6abb43'], R: ['#3d8a2a', '#2f7422'], G: ['#86cc56', '#94d662'], B: ['#ead3a0'], W: ['#3b8fd6', '#1f5fae'], X: ['#3d8a2a', '#2f7422'], V: ['#2a1d14'], side: ['#7a5536', '#5f3f26'], lip: '#4f9a31', sky: ['#9fd2ff', '#e9f6ff'], ground: '#5d9b3c', flag: '#e8323a' },
    links: { F: ['#78a848', '#86b653'], T: ['#78a848', '#86b653'], N: ['#c9b26a', '#b39a52'], R: ['#c9b26a', '#b39a52'], G: ['#95d066', '#a3d873'], B: ['#e8d29c'], W: ['#2b6fae', '#174c84'], X: ['#5c8a3a', '#4a7430'], V: ['#2a1d14'], side: ['#b08c5c', '#8d6c43'], lip: '#7aa046', sky: ['#a9c9e6', '#eef4f8'], ground: '#c4b27a', flag: '#f2c230' },
    canyon: { F: ['#a9a653', '#b7b15e'], T: ['#a9a653', '#b7b15e'], R: ['#b58a55', '#a27645'], Y: ['#c46a3e', '#a8532f'], G: ['#8ccc5a', '#9ad566'], B: ['#e8be82'], W: ['#3a8fc0', '#1f6390'], X: ['#b58a55', '#a27645'], V: ['#1d120c'], side: ['#c0633a', '#8e4024'], lip: '#9a8a48', sky: ['#7fb6e8', '#ffe3bd'], ground: '#c27a4a', flag: '#2a7de1' },
    city: { A: ['#43474e', '#383b41'], S: ['#bdb6aa', '#a9a296'], F: ['#62ad43', '#6fbb4c'], T: ['#62ad43', '#6fbb4c'], G: ['#8ad05a', '#97d866'], B: ['#e6cf9e'], W: ['#49a6e6', '#2a7cc4'], H: ['#8a8f98'], R: ['#4f8f35', '#447d2d'], V: ['#14161a'], side: ['#8d8a84', '#74716b'], lip: '#9a958c', sky: ['#8fc4f2', '#f3f7fb'], ground: '#77777a', flag: '#ff5b2e' },
    factory: { M: ['#8b9299', '#727980'], C: ['#2e3236', '#23262a'], K: ['#8b9299', '#727980'], P: ['#8b9299', '#727980'], L: ['#7dff3c', '#3fd11a'], G: ['#3fbf5a', '#36ad4e'], T: ['#3fbf5a', '#36ad4e'], H: ['#5c6269'], F: ['#3fbf5a', '#36ad4e'], R: ['#4b8a3a', '#3f7a30'], B: ['#d9c08a'], V: ['#0e0f11'], W: ['#3aa0d0', '#1f6f9a'], side: ['#545a61', '#3d4247'], lip: '#9aa1a8', sky: ['#3a3f47', '#6c737c'], ground: '#4a4f55', flag: '#ffcc00' },
    moon: { D: ['#aeadaa', '#9b9a97'], N: ['#7f7e7b', '#6f6e6b'], O: ['#a3a29f', '#8f8e8b'], E: ['#aeadaa'], G: ['#5ad7a8', '#49c495'], T: ['#5ad7a8', '#49c495'], V: ['#07070a'], F: ['#aeadaa', '#9b9a97'], R: ['#7f7e7b', '#6f6e6b'], B: ['#d8d2c2'], W: ['#3a6fd0', '#2a4fa0'], side: ['#77767a', '#5b5a5e'], lip: '#8e8d8a', sky: ['#04050c', '#0d1230'], ground: '#46464b', flag: '#ffd23f' },
  };
  const themeOf = h => THEME[h.th] || THEME.hills;

  /* ---------- textures ---------- */
  const hex = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function noisePx(c, W, H, amp, seed) {
    const d = c.getImageData(0, 0, W, H), p = d.data, R = R0(seed);
    for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * amp; p[i] += n; p[i + 1] += n; p[i + 2] += n * .8; }
    c.putImageData(d, 0, 0);
  }
  function blades(c, W, n, cols, len, seed, ang) {
    const R = R0(seed); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = R() * W, y = R() * W, a = (ang || -Math.PI / 2) + (R() - .5) * 1.1, l = len * (.5 + R()); c.strokeStyle = cols[(R() * cols.length) | 0]; c.globalAlpha = .35 + R() * .5; c.lineWidth = .8 + R() * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.globalAlpha = 1;
  }
  // felt (2026-12-04 ユーザー：芝のテクスチャが荒い → フェルト感): soft mottling (wrapped, so it tiles) and a dense nap of tiny fibres,
  // all low in contrast — read as a fine cloth from any distance instead of scratchy blades
  function felt(c, W, a, b, seed, coarse) {
    const R = R0(seed), blob = (x, y, r, col) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const X = x + ox, Y = y + oy; if (X + r < 0 || X - r > W || Y + r < 0 || Y - r > W) continue; const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2); } };
    for (let i = 0; i < 70; i++) blob(R() * W, R() * W, W * (.05 + R() * .14), R() < .5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.05)');
    noisePx(c, W, W, coarse ? 9 : 6, seed + 1);
    const cols = [hex(a, .9), hex(a, 1.08), hex(b, 1.1), hex(b, .94)], n = W * W / (coarse ? 26 : 34), len = W / (coarse ? 150 : 210);
    c.lineCap = 'round'; c.lineWidth = Math.max(.6, W / 900);
    for (let i = 0; i < n; i++) { const x = R() * W, y = R() * W, ang = R() * 6.283, l = len * (.4 + R()); c.globalAlpha = .1 + R() * .14; c.strokeStyle = cols[(R() * 4) | 0]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke(); }
    c.globalAlpha = 1;
  }
  // a top surface's picture for a code in a theme (world mapped: TS cm per repeat)
  function topTex(th, code) {
    const P = THEME[th] || THEME.hills, col = P[code] || P.F || ['#6a6a6a'], W = SZ(LO() ? 256 : 512);
    return X.canvasTex('gf-' + th + '-' + code + '-' + W, W, W, (c) => {
      const a = col[0], b = col[1] || col[0];
      c.fillStyle = a; c.fillRect(0, 0, W, W);
      const grass = 'FTRGNX'.includes(code) && !(th === 'moon' && 'FRN'.includes(code)) && !(th === 'canyon' && code === 'Y');
      if (code === 'F' || code === 'T') {   // a checked mowing pattern (soft-edged squares, as on the printed tiles), then blades
        // (2026-12-04 ユーザー：芝のタイルに謎の四角形 — the world-mapped mowing checks cut across the hexes: gone; a plain felt in two tones)
        const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, a); g.addColorStop(.5, hex(b, 1.02)); g.addColorStop(1, a); c.globalAlpha = .5; c.fillStyle = g; c.fillRect(0, 0, W, W); c.globalAlpha = 1;
      } else if (code === 'G') {   // close-cut: faint stripes

      }
      if (grass) {
        felt(c, W, a, b, 7 + code.charCodeAt(0), code === 'R' || code === 'N' || code === 'X');
        if (code === 'N') { c.globalAlpha = .5; blades(c, W, W * 2, ['#d9c785', '#b49a58'], W / 60, 3); c.globalAlpha = 1; }
      } else if (code === 'B') {   // sand, raked
        noisePx(c, W, W, 34, 5); c.strokeStyle = 'rgba(120,90,50,.16)'; c.lineWidth = W / 220;
        for (let i = -W; i < W * 2; i += W / 22) { c.beginPath(); for (let x = 0; x <= W; x += W / 32) { const y = i + Math.sin(x / W * 6.283 * 2) * W / 40; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      } else if (code === 'W' || code === 'L') {   // water / acid: depth, ripples, glints
        const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, W);
        // (2026-12-04 ユーザー：水流を感じられるように) long current lines and broken ripples along one direction (v); flow() scrolls them
        const R = R0(9), lc = code === 'L' ? 'rgba(230,255,180,' : 'rgba(255,255,255,';
        for (let i = 0; i < 26; i++) { const x0 = R() * W, l = W * (.15 + R() * .35), y0 = R() * W, wv = W / 60 * (R() + .3); c.strokeStyle = lc + (.12 + R() * .2) + ')'; c.lineWidth = W / 400 + R() * W / 300;
          for (const oy of [-W, 0]) { c.beginPath(); for (let k = 0; k <= 16; k++) { const y = y0 + oy + l * k / 16, x = x0 + Math.sin(y / W * 6.283 * 3 + i) * wv; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
        for (let i = 0; i < 70; i++) { const x = R() * W, y = R() * W, r = W / 60 + R() * W / 22; c.strokeStyle = lc + (.15 + R() * .2) + ')'; c.lineWidth = W / 320; c.beginPath(); c.ellipse(x, y, r * .35, r, 0, Math.PI * .6, Math.PI * 1.4); c.stroke(); }
        if (code === 'L') { for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * W; c.fillStyle = 'rgba(220,255,160,.5)'; c.beginPath(); c.arc(x, y, W / 160 + R() * W / 90, 0, 7); c.fill(); } }
      } else if (code === 'A') {   // asphalt: aggregate
        noisePx(c, W, W, 30, 11); const R = R0(4); for (let i = 0; i < W * 3; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; c.fillRect(R() * W, R() * W, 1.5, 1.5); }
      } else if (code === 'S') {   // pavers
        noisePx(c, W, W, 16, 12); c.strokeStyle = 'rgba(60,55,50,.45)'; c.lineWidth = W / 256; const u = W / 8;
        for (let j = 0; j < 8; j++) { c.beginPath(); c.moveTo(0, j * u); c.lineTo(W, j * u); c.stroke(); for (let i = 0; i < 8; i++) { const x = i * u + (j & 1) * u / 2; c.beginPath(); c.moveTo(x, j * u); c.lineTo(x, j * u + u); c.stroke(); } }
      } else if ('MKPH'.includes(code) && th === 'factory') {   // steel diamond plate
        noisePx(c, W, W, 14, 13); const u = W / 16; c.fillStyle = 'rgba(255,255,255,.2)';
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = i * u + (j & 1) * u / 2, y = j * u; c.save(); c.translate(x + u / 2, y + u / 2); c.rotate(((i + j) & 1) ? .8 : -.8); c.fillRect(-u * .32, -u * .07, u * .64, u * .14); c.restore(); }
      } else if (code === 'C') {   // a belt
        noisePx(c, W, W, 18, 14); c.fillStyle = 'rgba(0,0,0,.25)'; for (let j = 0; j < 32; j++) c.fillRect(0, j * W / 32, W, W / 96);
      } else if ('DNOE'.includes(code) || (th === 'moon' && 'FR'.includes(code))) {   // regolith: grain, small craters, footprints of rovers
        noisePx(c, W, W, 40, 15); const R = R0(6);
        for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, r = W / 80 + R() * W / 26; const g = c.createRadialGradient(x - r * .2, y - r * .2, r * .2, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(.75, 'rgba(0,0,0,.05)'); g.addColorStop(.9, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      } else if (code === 'Y') {   // sandstone: strata and cracks
        noisePx(c, W, W, 26, 16); c.globalAlpha = .18; for (let j = 0; j < 14; j++) { c.fillStyle = j & 1 ? hex(a, 1.2) : hex(a, .8); c.fillRect(0, j * W / 14 + Math.sin(j) * 4, W, W / 28); } c.globalAlpha = 1;
        c.strokeStyle = 'rgba(60,20,10,.35)'; c.lineWidth = W / 260; const R = R0(8); for (let i = 0; i < 14; i++) { let x = R() * W, y = R() * W; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * W / 10; y += (R() - .5) * W / 10; c.lineTo(x, y); } c.stroke(); }
      } else noisePx(c, W, W, 20, 17);
    }, 1);
  }
  // the sides: the layers of stacked tiles (a seam every level), the card's grain; one repeat = one level high
  function sideTex(th) {
    const P = THEME[th] || THEME.hills, W = SZ(LO() ? 128 : 256);
    return X.canvasTex('gfs-' + th + '-' + W, W, W, c => {
      const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, P.side[0]); g.addColorStop(1, P.side[1]); c.fillStyle = g; c.fillRect(0, 0, W, W);
      noisePx(c, W, W, 26, 19);
      c.globalAlpha = .25; for (let j = 0; j < 7; j++) { c.fillStyle = j & 1 ? '#000' : '#fff'; c.fillRect(0, (j + .5) * W / 7, W, W / 60); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, W - W / 28, W, W / 28);   // the seam under each layer
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, W, W / 40);
    }, 1);
  }
  const STD = (k, o) => mat(k, () => { const m = new (T().MeshStandardMaterial)(o); return m; });
  function topMat(th, code) {
    const shiny = code === 'W' || code === 'L', metal = th === 'factory' && 'MKPCH'.includes(code);
    const mt = STD('gt-' + th + '-' + code, { map: topTex(th, code), roughness: shiny ? .12 : metal ? .45 : code === 'G' ? .82 : code === 'A' ? .9 : .95, metalness: metal ? .55 : 0,
      emissive: code === 'L' ? lin('#3dbf10') : undefined, emissiveIntensity: code === 'L' ? .45 : undefined, transparent: false });
    if ((code === 'W' || code === 'L') && !FLOW.includes(mt)) FLOW.push(mt);
    return mt;
  }
  // the moving water: every pond / acid pool's picture drifts along its current (atlas/games/golf.js calls flow(t) on a gentle frame loop)
  const FLOW = [];
  function flow(t) { FLOW.forEach(m => { if (m.map) { m.map.offset.y = -(t * .05) % 1; m.map.offset.x = Math.sin(t * .4) * .015; } }); return FLOW.length > 0; }
  const sideMat = th => STD('gs-' + th, { map: sideTex(th), roughness: .9, metalness: th === 'factory' ? .3 : 0 });
  // the fuzz over long grass: alpha-tested blades in a few shells
  function fuzzMat(th, code, k) {
    const P = THEME[th] || THEME.hills, col = P[code] || P.R, W = SZ(256);
    const tex = X.canvasTex('gff-' + th + '-' + code + '-' + W, W, W, c => {
      c.clearRect(0, 0, W, W); const R = R0(21 + code.charCodeAt(0));
      for (let i = 0; i < W * 9; i++) { const x = R() * W, y = R() * W; c.fillStyle = [hex(col[0], .93), hex(col[0], 1.07), hex(col[1] || col[0], 1.12), code === 'N' ? '#cfc07e' : hex(col[0], 1.02)][(R() * 4) | 0]; c.fillRect(x, y, 1.1, 1.1); }   // (felt: a fine, low-contrast nap)
    }, 1);
    return mat('gfz-' + th + '-' + code + '-' + k, () => new (T().MeshStandardMaterial)({ map: tex, alphaMap: null, transparent: false, alphaTest: .5, roughness: 1, color: new (T().Color)(1, 1, 1).multiplyScalar(.9 + k * .08) }));
  }

  /* ---------- the tiles' geometry (one merged mesh per material) ---------- */
  function Buf() { return { p: [], n: [], u: [] }; }
  function tri(b, A, B, C, uv) {   // A, B, C: [x, y, z] in world; uv: [[u,v]…] or null (world-mapped)
    const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    [A, B, C].forEach((P, i) => { b.p.push(P[0], P[1], P[2]); b.n.push(nx, ny, nz); b.u.push(uv ? uv[i][0] : P[3], uv ? uv[i][1] : P[4]); });
  }
  function geoOf(b) {
    const TT = T(), g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(b.u, 2));
    return g;
  }

  // build the hole: h = a hole of golf/holes.js
  function build(h, o) {
    o = o || {};
    const TT = T(), Eg = E(); Eg.prep(h);
    const th = h.th || 'hills', P = themeOf(h), B = h._b;
    const len = Math.max(B.x1 - B.x0, B.y1 - B.y0);
    const K = Math.min(.07, 12.5 / len);
    const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
    const g = new TT.Group();
    const U = g.userData;
    U.K = K; U.base = BASE; U.cx = cx; U.cy = cy; U.hole = h; U.th = th;
    U.xz = (x, y) => [(x - cx) * K, (y - cy) * K];
    U.wy = z => (BASE + z) * K;
    const W3 = (x, y, z) => { const [a, b] = U.xz(x, y); return [a, U.wy(z), b]; };
    const tops = {}, sides = Buf(), fuzz = {}, rims = Buf();
    const topB = c => tops[c] || (tops[c] = Buf());
    const Rv = Eg.S - GAP;
    const corner = (o2, k, r) => [o2.x + Math.cos(k * Math.PI / 3) * r, o2.y + Math.sin(k * Math.PI / 3) * r];
    const UV = (x, y) => [x / TS, -y / TS];
    const visTop = t => t.s.bld ? t.lv * Eg.H : t.s.void ? t.lv * Eg.H - .8 : null;   // buildings stand on their base tile (the block is a prop)
    h._list.forEach(t => {
      const zf = (x, y) => { const v = visTop(t); return v != null ? v : Eg.groundOf(t, x, y); };
      // the top: a fan (craters: rings)
      const code = t.s.void ? 'V' : t.c, tb = topB(code === 'T' ? 'T' : code);
      const pt = (x, y, dz) => { const z = zf(x, y) + (dz || 0); const w = W3(x, y, z); const [u, v] = UV(x, y); return [w[0], w[1], w[2], u, v]; };
      const Ri = Rv - .35;   // inside the bevel
      if (t.s.crater) {
        const NR = LO() ? 3 : 5;
        for (let ring = 0; ring < NR; ring++) for (let k = 0; k < 6; k++) for (let s = 0; s < 2; s++) {
          const a0 = (k + s / 2) * Math.PI / 3, a1 = (k + (s + 1) / 2) * Math.PI / 3, r0 = Ri * ring / NR, r1 = Ri * (ring + 1) / NR;
          const P00 = pt(t.x + Math.cos(a0) * r0, t.y + Math.sin(a0) * r0), P01 = pt(t.x + Math.cos(a1) * r0, t.y + Math.sin(a1) * r0), P10 = pt(t.x + Math.cos(a0) * r1, t.y + Math.sin(a0) * r1), P11 = pt(t.x + Math.cos(a1) * r1, t.y + Math.sin(a1) * r1);
          tri(tb, P00, P11, P10); if (ring) tri(tb, P00, P01, P11);
        }
      } else {
        const C = pt(t.x, t.y);
        for (let k = 0; k < 6; k++) { const [x0, y0] = corner(t, k, Ri), [x1, y1] = corner(t, k + 1, Ri); tri(tb, C, pt(x1, y1), pt(x0, y0)); }
      }
      // the bevel (the top's edge rounded down) and the sides to the table
      for (let k = 0; k < 6; k++) {
        const [ix0, iy0] = corner(t, k, Ri), [ix1, iy1] = corner(t, k + 1, Ri), [ox0, oy0] = corner(t, k, Rv), [ox1, oy1] = corner(t, k + 1, Rv);
        const zi0 = zf(ix0, iy0), zi1 = zf(ix1, iy1), zo0 = zf(ox0, oy0) - .3, zo1 = zf(ox1, oy1) - .3;
        const I0 = W3(ix0, iy0, zi0), I1 = W3(ix1, iy1, zi1), O0 = W3(ox0, oy0, zo0), O1 = W3(ox1, oy1, zo1);
        const [u0, v0] = UV(ix0, iy0), [u1, v1] = UV(ix1, iy1);
        tri(rims, I0, O1, O0, [[u0, v0], [u1, v1 + .01], [u0, v0 + .01]]); tri(rims, I0, I1, O1, [[u0, v0], [u1, v1], [u1, v1 + .01]]);
        const B0 = W3(ox0, oy0, -BASE), B1 = W3(ox1, oy1, -BASE), s0 = k * Rv, s1 = (k + 1) * Rv, hv = z => (z + BASE) / Eg.H;
        tri(sides, O0, O1, B1, [[s0 / 12, hv(zo0)], [s1 / 12, hv(zo1)], [s1 / 12, 0]]); tri(sides, O0, B1, B0, [[s0 / 12, hv(zo0)], [s1 / 12, 0], [s0 / 12, 0]]);
      }
      // fuzz over long grass
      if ((code === 'R' || code === 'N' || code === 'X') && th !== 'moon' && !(th === 'canyon' && code !== 'R')) {
        const nS = LO() ? 1 : 3;
        for (let s = 1; s <= nS; s++) { const fb = fuzz[code + s] || (fuzz[code + s] = { b: Buf(), code, s }); const C = pt(t.x, t.y, s * .13);
          for (let k = 0; k < 6; k++) { const [x0, y0] = corner(t, k, Ri), [x1, y1] = corner(t, k + 1, Ri); tri(fb.b, C, pt(x1, y1, s * .13), pt(x0, y0, s * .13)); } }
      }
    });
    const add = (geo, m, shadow) => { const me = new TT.Mesh(geo, m); me.receiveShadow = true; me.castShadow = !!shadow; g.add(me); return me; };
    Object.keys(tops).forEach(c => add(geoOf(tops[c]), topMat(th, c), true));
    add(geoOf(rims), STD('gr-' + th, { color: lin(P.lip), roughness: .85 }));
    add(geoOf(sides), sideMat(th), true);
    Object.values(fuzz).forEach(f => add(geoOf(f.b), fuzzMat(th, f.code, f.s)));
    props(g, h, th, P, W3, K);
    return g;
  }

  /* ---------- props on the tiles ---------- */
  const geo1 = {}, G1 = (k, f) => geo1[k] || (geo1[k] = share(f()));
  function props(g, h, th, P, W3, K) {
    const TT = T(), Eg = E(), R = R0(h.seed || 3);
    const put = (m, x, y, z) => { const w = W3(x, y, z); m.position.set(w[0], w[1], w[2]); m.scale.multiplyScalar(K); g.add(m); return m; };
    const M = (k, o) => STD(k, o);
    h._list.forEach(t => {
      const z0 = t.lv * Eg.H;
      if (t.s.tree) {
        if (th === 'canyon') {   // saguaro cacti
          const n = 1 + (R() * 2 | 0);
          for (let i = 0; i < n; i++) { const c = cactus(R); c.rotation.y = R() * 6; put(c, t.x + (R() - .5) * 7, t.y + (R() - .5) * 7, z0); }
        } else {
          const n = LO() ? 2 : 3 + (R() * 2 | 0);
          for (let i = 0; i < n; i++) { const tr = tree(R, th); tr.rotation.y = R() * 6; const a = R() * 6.28, r = R() * 3.6; put(tr, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, z0); }
        }
      } else if (t.s.bld) {
        const b = th === 'factory' ? machine(R) : th === 'moon' || t.s.dome ? dome(R) : th === 'city' ? house(R) : building(R, Eg.BLDG * Eg.H);
        put(b, t.x, t.y, z0);
      } else if (t.s.bump) {
        const b = new TT.Group();
        const post = new TT.Mesh(G1('bp', () => new TT.CylinderGeometry(2.6, 2.6, 3.2, 28)), M('gbp', { color: lin('#ff3d6e'), roughness: .25, emissive: lin('#ff1f55'), emissiveIntensity: .35 })); post.position.y = 1.6; post.castShadow = true; b.add(post);
        const cap = new TT.Mesh(G1('bpc', () => new TT.CylinderGeometry(1.8, 2.4, .6, 28)), M('gbpc', { color: lin('#f4f4f6'), roughness: .2, metalness: .6 })); cap.position.y = 3.5; b.add(cap);
        const ring = new TT.Mesh(G1('bpr', () => new TT.TorusGeometry(2.7, .25, 8, 32)), M('gbpr', { color: lin('#ffe26a'), emissive: lin('#ffcc00'), emissiveIntensity: .6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.1; b.add(ring);
        put(b, t.x, t.y, z0);
      } else if (t.s.warp) {
        const b = new TT.Group();
        const rim = new TT.Mesh(G1('wr', () => new TT.TorusGeometry(2.5, .55, 12, 32)), M('gwr', { color: lin('#cfd5dc'), roughness: .25, metalness: .85 })); rim.rotation.x = Math.PI / 2; rim.position.y = .35; b.add(rim);
        const hole = new TT.Mesh(G1('wh', () => new TT.CircleGeometry(2.1, 32)), M('gwh', { color: lin('#2a0b4a'), emissive: lin('#7b2cff'), emissiveIntensity: .8, roughness: .6 })); hole.rotation.x = -Math.PI / 2; hole.position.y = .12; b.add(hole);
        const sw = new TT.Mesh(G1('ws', () => new TT.TorusGeometry(1.2, .14, 6, 24, 4.4)), M('gws', { color: lin('#d7b8ff'), emissive: lin('#b27bff'), emissiveIntensity: 1 })); sw.rotation.x = Math.PI / 2; sw.position.y = .2; b.add(sw);
        put(b, t.x, t.y, z0);
      }
      if (t.c === 'C' && t.dir >= 0) {   // rollers at the belt's ends and chevrons pointing the way
        const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]);
        const ch = new TT.Mesh(G1('chev', () => { const s = new TT.Shape(); s.moveTo(-1.4, -2); s.lineTo(1.2, 0); s.lineTo(-1.4, 2); s.lineTo(-.4, 2); s.lineTo(2.2, 0); s.lineTo(-.4, -2); s.closePath(); const q = new TT.ShapeGeometry(s); q.rotateX(-Math.PI / 2); return q; }), M('gchev', { color: lin('#ffcf2e'), emissive: lin('#ffb000'), emissiveIntensity: .25, roughness: .5 }));
        for (const o of [-3, 1.4]) { const c2 = ch.clone(); c2.rotation.y = -ang; put(c2, t.x + d[0] * o, t.y + d[1] * o, z0 + .05); }
      }
      if (t.ex && t.ex.a && t.dir >= 0) {   // a slope arrow, dashed, as printed on the original tiles
        const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]);
        const ar = new TT.Mesh(G1('sar', () => { const q = new TT.BufferGeometry(), sh = new TT.Shape(); sh.moveTo(2.6, 0); sh.lineTo(.8, -1.6); sh.lineTo(.8, -.55); sh.lineTo(-2.8, -.55); sh.lineTo(-2.8, .55); sh.lineTo(.8, .55); sh.lineTo(.8, 1.6); sh.closePath(); const s2 = new TT.ShapeGeometry(sh); s2.rotateX(-Math.PI / 2); void q; return s2; }), M('gsar', { color: lin('#1f7a2a'), transparent: true, opacity: .72, roughness: .9, depthWrite: false }));
        ar.rotation.y = -ang; put(ar, t.x, t.y, Eg.groundOf(t, t.x, t.y) + .06);
      }
      if (t.c === 'A' && !(t.ex && t.ex.u)) {   // a dashed centre line along the street
        const ln = new TT.Mesh(G1('lane', () => { const q = new TT.PlaneGeometry(.5, 3.2); q.rotateX(-Math.PI / 2); return q; }), M('glane', { color: lin('#f3e8c8'), roughness: .7 }));
        for (const o of [-3, 3]) { const l2 = ln.clone(); put(l2, t.x, t.y + o, z0 + .04); }
      }
      if (t.ex && t.ex.u && th === 'city') {   // a parking ramp: yellow stripes
        const st = new TT.Mesh(G1('rst', () => { const q = new TT.PlaneGeometry(6, .5); q.rotateX(-Math.PI / 2); return q; }), M('grst', { color: lin('#ffcf2e'), roughness: .6 }));
        for (const o of [-3, 0, 3]) { const s2 = st.clone(); put(s2, t.x, t.y + o, Eg.groundOf(t, t.x, t.y + o) + .05); }
      }
    });
    // the tee markers
    const tt = h._m.get(h.tee[0] + ',' + h.tee[1]);
    if (tt) { [-1, 1].forEach(s => { const m = new TT.Mesh(G1('tm', () => new TT.SphereGeometry(.8, 16, 12)), M('gtm-' + th, { color: lin(P.flag), roughness: .35 })); m.castShadow = true; put(m, tt.x + s * 4.6, tt.y - 1.5, tt.lv * Eg.H + .55); }); }
    // the cup and the flag
    const [cx, cy] = h.cup, cz = Eg.ground(h, cx, cy);
    const cup = new TT.Mesh(G1('cup', () => { const q = new TT.CircleGeometry(Eg.CUPR, 32); q.rotateX(-Math.PI / 2); return q; }), M('gcup', { color: lin('#050505'), roughness: 1 })); put(cup, cx, cy, cz + .03);
    const rim = new TT.Mesh(G1('cupr', () => { const q = new TT.RingGeometry(Eg.CUPR, Eg.CUPR + .22, 32); q.rotateX(-Math.PI / 2); return q; }), M('gcupr', { color: lin('#f2f2f2'), roughness: .4 })); put(rim, cx, cy, cz + .035);
    const flag = new TT.Group();
    const pole = new TT.Mesh(G1('pole', () => new TT.CylinderGeometry(.16, .16, 16, 10)), M('gpole', { color: lin('#f6f6f0'), roughness: .35 })); pole.position.y = 8; pole.castShadow = true; flag.add(pole);
    const cloth = new TT.Mesh(G1('flag', () => { const q = new TT.PlaneGeometry(5, 3.2, 10, 1); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin((x + 2.5) * 1.2) * .35 * (x + 2.5) / 5); } q.translate(2.5, 0, 0); q.computeVertexNormals(); return q; }), M('gflag-' + th, { color: lin(P.flag), roughness: .7, side: TT.DoubleSide }));
    cloth.position.y = 14.3; cloth.castShadow = true; flag.add(cloth);
    put(flag, cx, cy, cz); flag.userData.flag = true; g.userData.flag = flag;
  }
  function tree(R, th) {
    const TT = T(), g = new TT.Group();
    const tk = new TT.Mesh(G1('trk', () => new TT.CylinderGeometry(.45, .7, 4.2, 7)), STD('gtrk', { color: lin('#6b4a2e'), roughness: .9 })); tk.position.y = 2.1; tk.castShadow = true; g.add(tk);
    const cols = th === 'links' ? ['#5c8a3a', '#4b7a30', '#6f9c44'] : ['#3f9a35', '#5bb33e', '#2f7d2a', '#79c247'];
    const n = 3 + (R() * 2 | 0), s0 = .8 + R() * .5;
    for (let i = 0; i < n; i++) {
      const c = cols[(R() * cols.length) | 0];
      const b = new TT.Mesh(G1('blob', () => new TT.IcosahedronGeometry(2.4, 1)), STD('gblob-' + c, { color: lin(c), roughness: .85, flatShading: true }));
      const a = R() * 6.28, r = i ? 1.3 + R() * .8 : 0; b.position.set(Math.cos(a) * r, 5.6 + (i ? R() * 2.4 - .6 : 1.2), Math.sin(a) * r); b.scale.setScalar((i ? .75 + R() * .3 : 1.05) * s0); b.castShadow = true; g.add(b);
    }
    return g;
  }
  function cactus(R) {
    const TT = T(), g = new TT.Group(), m = STD('gcac', { color: lin('#5f8f3a'), roughness: .7 });
    const body = new TT.Mesh(G1('cac', () => TT.CapsuleGeometry ? new TT.CapsuleGeometry(.9, 7, 4, 10) : new TT.CylinderGeometry(.9, .9, 8, 10)), m); body.position.y = 4.2; body.castShadow = true; g.add(body);
    [[-1, 3.4], [1, 4.6]].forEach(([s, y]) => { if (R() < .25) return; const a = new TT.Mesh(G1('caa', () => TT.CapsuleGeometry ? new TT.CapsuleGeometry(.6, 2.6, 4, 8) : new TT.CylinderGeometry(.6, .6, 3.4, 8)), m); a.position.set(s * 1.9, y + 1.3, 0); a.castShadow = true; g.add(a); const b = new TT.Mesh(G1('cab', () => new TT.CylinderGeometry(.55, .55, 1.6, 8)), m); b.rotation.z = Math.PI / 2; b.position.set(s * 1.2, y, 0); g.add(b); });
    return g;
  }
  function building(R, hmin) {
    const TT = T(), g = new TT.Group(), hgt = hmin + .4 + R() * 3.6, w = 8.2 + R() * 1.2;
    const hue = ['#c9c2b4', '#a9b4c2', '#d6b89a', '#8e9aa6', '#bfa58c', '#e2ddd2'][(R() * 6) | 0];
    const W = SZ(128), tex = X.canvasTex('gbw-' + hue + W, W, W * 2, c => {
      c.fillStyle = hue; c.fillRect(0, 0, W, W * 2); const r = R0(hue.length * 7);
      for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { c.fillStyle = r() < .3 ? '#ffe6a8' : r() < .5 ? '#5d7fa3' : '#3f5670'; c.fillRect(8 + i * (W - 16) / 4 + 3, 10 + j * (W * 2 - 20) / 6 + 6, (W - 16) / 4 - 6, (W * 2 - 20) / 6 - 18); }
    });
    const m = new TT.Mesh(G1('bld', () => new TT.BoxGeometry(1, 1, 1)), [STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbr', { color: lin('#5a5c60'), roughness: .9 }), STD('gbr', { color: lin('#5a5c60'), roughness: .9 }), STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbs-' + hue, { map: tex, roughness: .7 })]);
    m.scale.set(w, hgt, w); m.position.y = hgt / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    if (R() < .6) { const ac = new TT.Mesh(G1('bac', () => new TT.BoxGeometry(2.2, 1.2, 2.2)), STD('gbac', { color: lin('#d9dade'), roughness: .5, metalness: .4 })); ac.position.set((R() - .5) * 4, hgt + .6, (R() - .5) * 4); g.add(ac); }
    return g;
  }
  // (2026-12-04 ユーザー：ダウンタウンのビルが見づらい、家の方がスケール感的にいい) a model-village house on its tile: walls with windows and
  // a door, a pitched roof in one of a few tile colours, sometimes a chimney — low enough to see the course past it
  function house(R) {
    const TT = T(), g = new TT.Group(), w = 9.4 + R() * 1.4, d = 7.4 + R() * 1, hw = 4.6 + R() * 1.4, rh = 3.6 + R() * 1;
    const wall = ['#f3ead8', '#e8d6bd', '#dfe6ea', '#f1dfd0', '#e6e0cf', '#d9e2cf'][(R() * 6) | 0], roof = ['#b8483a', '#3f6f9a', '#6b4a35', '#4f7a4a', '#8a5a9a', '#c9772e'][(R() * 6) | 0];
    const W = SZ(128), tex = X.canvasTex('ghw-' + wall + W, W * 2, W, c => {
      c.fillStyle = wall; c.fillRect(0, 0, W * 2, W); c.fillStyle = 'rgba(0,0,0,.06)'; for (let j = 0; j < W; j += 6) c.fillRect(0, j, W * 2, 1);
      for (let i = 0; i < 3; i++) { const x = W * .2 + i * W * .6, y = W * .3; c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 3, W * .3 + 6, W * .32 + 6); c.fillStyle = '#7fa6c4'; c.fillRect(x, y, W * .3, W * .32); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 2, y + 2, W * .1, W * .12); c.fillStyle = '#ffffff'; c.fillRect(x + W * .14, y, 3, W * .32); }
      c.fillStyle = '#8a5a3a'; c.fillRect(W * 1.42, W * .42, W * .22, W * .58); c.fillStyle = '#e0b04a'; c.beginPath(); c.arc(W * 1.6, W * .72, 3, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, W - 6, W * 2, 6);
    });
    const wm = STD('ghw-' + wall, { map: tex, roughness: .85 }), body = new TT.Mesh(G1('hsb', () => new TT.BoxGeometry(1, 1, 1)), wm);
    body.scale.set(w, hw, d); body.position.y = hw / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const rg = G1('hsr', () => { const q = new TT.CylinderGeometry(1, 1, 1, 3, 1); q.rotateZ(Math.PI / 2); q.rotateX(-Math.PI / 2); q.translate(0, .5, 0); return q; });   // a triangular prism, ridge along x, apex up
    const rf = new TT.Mesh(rg, STD('ghr-' + roof, { color: lin(roof), roughness: .6 }));
    rf.scale.set(w + 1.2, rh / 1.5, (d + 1.4) / 1.732); rf.position.y = hw; rf.castShadow = true; g.add(rf);
    if (R() < .55) { const ch = new TT.Mesh(G1('hsc', () => new TT.BoxGeometry(1.2, 2.6, 1.2)), STD('ghc', { color: lin('#8c6e5c'), roughness: .8 })); ch.position.set((R() - .5) * w * .5, hw + rh * .7, d * .18); ch.castShadow = true; g.add(ch); }
    g.rotation.y = R() < .5 ? 0 : Math.PI / 3 * ((R() * 3) | 0);
    return g;
  }
  function machine(R) {
    const TT = T(), g = new TT.Group(), hgt = 7.6 + R() * 2.2;
    const body = new TT.Mesh(G1('mch', () => new TT.BoxGeometry(9, 1, 9)), STD('gmch', { color: lin(['#5c6873', '#6d5a3c', '#3f5f73'][(R() * 3) | 0]), roughness: .5, metalness: .5 }));
    body.scale.y = hgt; body.position.y = hgt / 2; body.castShadow = true; g.add(body);
    const W = SZ(128), stripe = X.canvasTex('ghz' + W, W, W / 4, c => { for (let i = -2; i < 10; i++) { c.fillStyle = i & 1 ? '#1b1b1b' : '#ffc20e'; c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo((i + 1) * W / 8, 0); c.lineTo((i + 2) * W / 8, W / 4); c.lineTo((i + 1) * W / 8, W / 4); c.fill(); } });
    const band = new TT.Mesh(G1('mband', () => new TT.BoxGeometry(9.1, 1.2, 9.1)), STD('gmband', { map: stripe, roughness: .6 })); band.position.y = 1.4; g.add(band);
    const pipe = new TT.Mesh(G1('mpipe', () => new TT.CylinderGeometry(.7, .7, 3.2, 12)), STD('gmpipe', { color: lin('#c0c6cc'), roughness: .3, metalness: .8 })); pipe.position.set(2.5, hgt + 1.6, -2); pipe.castShadow = true; g.add(pipe);
    const lamp = new TT.Mesh(G1('mlamp', () => new TT.SphereGeometry(.7, 12, 8)), STD('gmlamp', { color: lin('#ff4b2b'), emissive: lin('#ff3010'), emissiveIntensity: .9 })); lamp.position.set(-2.8, hgt + .7, 2.8); g.add(lamp);
    return g;
  }
  function dome(R) {
    const TT = T(), g = new TT.Group();
    const ring = new TT.Mesh(G1('dr', () => new TT.CylinderGeometry(5.2, 5.6, 2.2, 32)), STD('gdr', { color: lin('#d8d8dc'), roughness: .45, metalness: .5 })); ring.position.y = 1.1; ring.castShadow = true; g.add(ring);
    const glass = new TT.Mesh(G1('dg', () => new TT.SphereGeometry(5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)), mat('gdg', () => new (T().MeshStandardMaterial)({ color: lin('#9fd8ff'), roughness: .08, metalness: .1, transparent: true, opacity: .42, emissive: lin('#2a6fb0'), emissiveIntensity: .25 })));
    glass.position.y = 2.2; glass.scale.y = 1.15; g.add(glass);
    const core = new TT.Mesh(G1('dc', () => new TT.CylinderGeometry(1.2, 1.6, 4, 12)), STD('gdc', { color: lin('#f2f2f2'), emissive: lin('#8ff0ff'), emissiveIntensity: .5 })); core.position.y = 4; g.add(core);
    return g;
  }

  /* ---------- the ball, the items ---------- */
  const BALLC = ['#ffffff', '#ffcf2e', '#ff6f91', '#4fd1ff'];
  function ball(p) {
    const TT = T(), Eg = E();
    const W = SZ(256), dimples = X.canvasTex('gbd' + W, W, W / 2, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, W / 2); const n = 28; for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) { const x = (i + (j & 1) * .5) * W / n, y = (j + .5) * W / n; const g = c.createRadialGradient(x, y, 0, x, y, W / n * .45); g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, W / n * .45, 0, 7); c.fill(); } });
    const m = new TT.Mesh(G1('ball', () => new TT.SphereGeometry(Eg.BR, 24, 16)), STD('gball-' + p, { color: lin(BALLC[p % 4]), map: dimples, roughness: .32, emissive: lin(BALLC[p % 4]), emissiveIntensity: .06 }));
    m.castShadow = true;
    const g = new TT.Group(); m.position.y = Eg.BR; g.add(m); g.userData.mesh = m;
    return g;
  }
  const SKC = { power: '#ff5a3c', spin: '#3cb4ff', calm: '#7fe0c0', magnet: '#c64bff', ghost: '#cfd6ff', float: '#2fd1ff', guide: '#ffd23f' };
  function item(kind) {
    const TT = T(), g = new TT.Group(), c = SKC[kind] || '#ffffff';
    const orb = new TT.Mesh(G1('orb', () => new TT.IcosahedronGeometry(1.5, 2)), STD('gorb-' + kind, { color: lin(c), emissive: lin(c), emissiveIntensity: .55, roughness: .15, metalness: .1, transparent: true, opacity: .9 }));
    orb.position.y = 3; orb.castShadow = true; g.add(orb);
    const ring = new TT.Mesh(G1('orr', () => new TT.TorusGeometry(2.1, .14, 6, 36)), STD('gorr', { color: lin('#ffffff'), emissive: lin('#ffffff'), emissiveIntensity: .7 })); ring.position.y = 3; ring.rotation.x = 1.2; g.add(ring);
    const pad = new TT.Mesh(G1('orp', () => { const q = new TT.CircleGeometry(2.2, 28); q.rotateX(-Math.PI / 2); return q; }), mat('gorp-' + kind, () => new (T().MeshBasicMaterial)({ color: lin(c), transparent: true, opacity: .35, depthWrite: false }))); pad.position.y = .07; g.add(pad);
    g.userData.orb = orb; g.userData.ring = ring;
    return g;
  }

  /* ---------- the course scenery (the golf's own place instead of the room) ---------- */
  // a sky dome, the ground the tiles stand on, a horizon: built round the board (world units), the game shows / hides it
  function scenery(th, K, w, d) {
    const TT = T(), P = THEME[th] || THEME.hills, g = new TT.Group();
    const W = SZ(512), sky = X.canvasTex('gsky-' + th, 8, W, (c) => { const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, P.sky[0]); gr.addColorStop(.55, P.sky[1]); gr.addColorStop(1, P.sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 8, W); });
    const dome = new TT.Mesh(new TT.SphereGeometry(320, 32, 16, 0, Math.PI * 2, 0, Math.PI / 1.9), new TT.MeshBasicMaterial({ map: sky, side: TT.BackSide, depthWrite: false, fog: false }));
    dome.renderOrder = -5; g.add(dome);
    if (th === 'moon') {   // stars and the Earth
      const n = 700, p = new Float32Array(n * 3), R = R0(5); for (let i = 0; i < n; i++) { const a = R() * 6.28, b = R() * 1.2 + .15, r = 300; p[i * 3] = Math.cos(a) * Math.cos(b) * r; p[i * 3 + 1] = Math.sin(b) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; }
      const sg = new TT.BufferGeometry(); sg.setAttribute('position', new TT.BufferAttribute(p, 3)); g.add(new TT.Points(sg, new TT.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
      const et = X.canvasTex('gearth', 256, 256, c => { const gr = c.createRadialGradient(100, 100, 10, 128, 128, 120); gr.addColorStop(0, '#9fd3ff'); gr.addColorStop(.7, '#2f6fc0'); gr.addColorStop(1, '#0b2a5a'); c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.fillStyle = 'rgba(90,170,80,.85)'; [[90, 110, 30], [150, 90, 22], [140, 160, 28]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r, r * .6, .5, 0, 7); c.fill(); }); c.fillStyle = 'rgba(255,255,255,.55)'; [[70, 80], [170, 140], [120, 190]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 34, 7, -.3, 0, 7); c.fill(); }); });
      const earth = new TT.Mesh(new TT.CircleGeometry(22, 48), new TT.MeshBasicMaterial({ map: et, transparent: true, fog: false })); earth.position.set(-120, 150, -220); earth.lookAt(0, 0, 0); g.add(earth);
    }
    const gt = X.canvasTex('ggr-' + th, SZ(512), SZ(512), c => { const s = SZ(512); c.fillStyle = P.ground; c.fillRect(0, 0, s, s); if (th === 'hills' || th === 'links') felt(c, s, P.ground, hex(P.ground, 1.06), 23, true); else noisePx(c, s, s, 30, 23); if (th === 'city') { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 3; for (let i = 0; i < s; i += s / 8) { c.strokeRect(i, i % (s / 4), s / 8, s / 8); } } }, 1);
    gt.repeat.set(40, 40);
    const ground = new TT.Mesh(new TT.CircleGeometry(300, 64), new TT.MeshStandardMaterial({ map: gt, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.002; ground.receiveShadow = true; g.add(ground);
    // the horizon: hills / dunes / mesas / a skyline / factory walls / far craters, as a ring of silhouettes
    const R = R0(th.length * 13), ring = new TT.Group(), hc = { hills: '#4f8f3a', links: '#b8a46c', canyon: '#b55c34', city: '#7d8794', factory: '#3a3f46', moon: '#6a6a6c' }[th];
    for (let i = 0; i < (LO() ? 24 : 44); i++) {
      const a = i / 44 * 6.28 + R() * .1, r = 130 + R() * 60;
      let m;
      if (th === 'city' || th === 'factory') { const hh = 10 + R() * (th === 'city' ? 50 : 22); m = new TT.Mesh(G1('hb', () => new TT.BoxGeometry(1, 1, 1)), STD('ghb-' + th, { color: lin(hc), roughness: .9 })); m.scale.set(10 + R() * 12, hh, 10 + R() * 12); m.position.set(Math.cos(a) * r, hh / 2, Math.sin(a) * r); }
      else { const hh = (th === 'canyon' ? 18 : th === 'moon' ? 6 : 10) + R() * 18; m = new TT.Mesh(G1('hs', () => new TT.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), STD('ghs-' + th, { color: lin(hc), roughness: 1, flatShading: true })); m.scale.set(18 + R() * 20, hh, 18 + R() * 20); if (th === 'canyon') m.scale.y *= 1.4; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); }
      ring.add(m);
    }
    g.add(ring);
    if (th === 'hills' || th === 'links') { const R2 = R0(8); for (let i = 0; i < (LO() ? 10 : 26); i++) { const tr = tree(R2, th); const a = R2() * 6.28, r = Math.max(w, d) * .6 + 8 + R2() * 40; tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); tr.scale.setScalar(.55 + R2() * .5); g.add(tr); } }
    void K;
    return g;
  }

  /* ---------- the showcase (the portal's table): the chosen course's first hole, a ball on the fairway ---------- */
  const lookNow = () => X.BOARDS && X.BOARDS.golf ? X.BOARDS.golf.get() : 'hills';
  X.MODELS.golf = function (live, look) {
    const H = window.GolfHoles, Eg = E(); look = LOOKS.includes(look) ? look : lookNow();
    if (!H || !Eg) return new (T().Group)();
    const c = (H.courses || []).find(x => x.id === look) || H.courses[0], h = H.holes[c.holes.find(id => H.holes[id] && H.holes[id].par === 3) || c.holes[0]];   // (a par 3: compact on the table)
    const g = build(h);
    if (!live) {
      const U = g.userData, b = ball(0), [tx, ty] = Eg.prep(h)._tee; const x = tx * .5 + h.cup[0] * .5, y = ty * .55 + h.cup[1] * .45, z = Eg.ground(h, x, y);
      const w = U.xz(x, y); b.position.set(w[0], U.wy(z > -1e8 ? z : 0), w[1]); b.scale.setScalar(U.K); g.add(b);
    }
    return g;
  };
  X.golf = { build, ball, item, scenery, flow, THEME, LOOKS, BASE, BALLC, SKC };
})();
