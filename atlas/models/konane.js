/* =====================================================================
   Kōnane on the 3D table — two boards (Table3D.BOARDS.konane, chosen in the portal's 盤 row and the full game's design tab):
   · 'quilt'  an artistic board after the 2D page's Hawaiian quilt: an oiled koa-wood tray (board/konane/img/fr-koa.webp)
              holding a kapa kuiki — the teal ʻulu appliqué with its echo quilting (board/konane/img/bd-quilt.webp) — a soft hollow
              stitched into the cloth on every square;
   · 'papamu' (the default, as in the Historia) the primitive papamū of old: one rough slab of weathered basalt (board/konane/img/bd-stone.webp / fr-stone.webp), its
              edges hand-dressed and uneven, a cup pecked on every square.
   The stones are smooth pebbles as in old Hawaiʻi: black basalt and white coral (after board/konane/img/pc-stone-b/w).
   Registers into Table3D:
     Table3D.MODELS.konane(live)   board (+ a game in progress unless live)
     Table3D.konane = { board(n, look), piece, W(n), H(n), R, LOOKS }
     userData: { S, top, W, H, look, sink, pt(x, y) → [x, z] (x: column left → right, y: row far → near), piece(col 1 black | 2 white) → Group }
   Units: one square is 1.0; the slab is (n + .9) × (n + 1.6) (the 2D page's frame: the count plates sit on the far / near bands).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const BX = .45, BZ = .8, TH = .5, RAD = .5, R = .36, PH = .22, CUP = .4, DEPTH = .07;   // side bands (x) / the bands with the count plates (z)
  const WOf = n => n + 2 * BX, HOf = n => n + 2 * BZ;
  const LOOKS = ['papamu', 'quilt', 'alii', 'horizon', 'surf', 'heirloom'];
  const IMG = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('../../board/konane/img/', s).href; } catch (e) {} return '../board/konane/img/'; })();
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  function phys(o) {   // lite: the standard shader (no clearcoat)
    const TT = T(), p = Object.assign({}, o);
    if (p.color !== undefined) p.color = lin(p.color);
    if (p.emissive !== undefined) p.emissive = lin(p.emissive);
    if (p.sheenColor !== undefined) p.sheenColor = lin(p.sheenColor);
    if (X.lite) { ['clearcoat', 'clearcoatRoughness', 'clearcoatMap', 'sheen', 'sheenColor', 'sheenRoughness'].forEach(k => delete p[k]); return new TT.MeshStandardMaterial(p); }
    return new TT[p.clearcoat !== undefined || p.sheen !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p);
  }
  const loadImg = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  // a small deterministic noise (value noise, two octaves) for the rock relief
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y) => vnoise(x, y) * .65 + vnoise(x * 2.3 + 5, y * 2.3 + 9) * .35;

  /* ---------- the top: colour (the design + the band), relief (the cups) ---------- */
  const tops = {};
  function topTex(n, look) {
    const key = look + n; if (tops[key]) return tops[key];
    const Q = look === 'quilt';
    const TT = T(), W = WOf(n), H = HOf(n), ppu = SZ(LO() ? 96 : 132), Wp = Math.round(W * ppu), Hp = Math.round(H * ppu), ox = BX * ppu, oz = BZ * ppu, F = n * ppu;
    const c = document.createElement('canvas'); c.width = Wp; c.height = Hp; const g = c.getContext('2d');
    const cupsPaint = () => {   // each cup: a soft shadow in the cloth (quilt) / a dark, worn bowl in the rock (papamū)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const cx = ox + (x + .5) * ppu, cy = oz + (y + .5) * ppu, r = CUP * ppu;
        const gr = g.createRadialGradient(cx, cy + r * .14, r * .1, cx, cy, r);
        if (Q) { gr.addColorStop(0, 'rgba(70,56,36,.32)'); gr.addColorStop(.7, 'rgba(70,56,36,.18)'); gr.addColorStop(1, 'rgba(70,56,36,0)'); }
        else { gr.addColorStop(0, 'rgba(40,34,28,.55)'); gr.addColorStop(.6, 'rgba(48,42,34,.4)'); gr.addColorStop(.92, 'rgba(40,34,28,.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
        if (Q) { g.setLineDash([ppu * .05, ppu * .035]); g.strokeStyle = 'rgba(13,95,91,.55)'; g.lineWidth = ppu * .02; g.beginPath(); g.arc(cx, cy, r * 1.02, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }   // the stitched ring
      }
    };
    const base = () => {
      g.fillStyle = Q ? '#6e3818' : '#7a7368'; g.fillRect(0, 0, Wp, Hp);
      g.fillStyle = Q ? '#f2ead8' : '#8a8276'; g.fillRect(ox, oz, F, F);
    };
    base(); cupsPaint();
    const map = new TT.CanvasTexture(c); map.encoding = TT.sRGBEncoding; map.anisotropy = 8;
    Promise.all([loadImg(IMG + (Q ? 'fr-koa.webp' : 'fr-stone.webp')), loadImg(IMG + (Q ? 'bd-quilt.webp' : 'bd-stone.webp'))]).then(([fr, bd]) => {
      base();
      if (fr) {   // the band: the koa tray / the same rock
        const tile = ppu * (Q ? 3.6 : 3.2);
        for (let y = 0; y < Hp; y += tile) for (let x = 0; x < Wp; x += tile) g.drawImage(fr, x, y, tile, tile);
      }
      if (bd) {
        if (Q) { g.drawImage(bd, ox, oz, F, F); g.strokeStyle = 'rgba(30,14,4,.55)'; g.lineWidth = ppu * .05; g.strokeRect(ox - ppu * .02, oz - ppu * .02, F + ppu * .04, F + ppu * .04); }
        else {   // the rock: one picture over the middle, fading into the band so there is no seam
          const m = document.createElement('canvas'); m.width = Math.round(F + ppu * .9); m.height = m.width; const gm = m.getContext('2d');
          gm.drawImage(bd, 0, 0, m.width, m.height);
          gm.globalCompositeOperation = 'destination-in';
          const gr = gm.createRadialGradient(m.width / 2, m.height / 2, m.width * .38, m.width / 2, m.height / 2, m.width * .55); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          gm.fillStyle = gr; gm.fillRect(0, 0, m.width, m.height);
          g.drawImage(m, ox - ppu * .45, oz - ppu * .45);
        }
      }
      if (!Q) { g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(66,61,54,1)'; g.fillRect(0, 0, Wp, Hp); g.globalCompositeOperation = 'source-over'; }   // weathered pale on top, so the black stones read
      cupsPaint();
      map.needsUpdate = true; if (X.kick) X.kick(300);
    });
    // the relief: a hollow in every square (a spherical bowl), ropy ridges on the field, rough rock on the band
    const ns = SZ(LO() ? 40 : 56), nW = Math.round(W * ns), nH = Math.round(H * ns), nm = document.createElement('canvas'); nm.width = nW; nm.height = nH;
    const ng = nm.getContext('2d'), img = ng.createImageData(nW, nH), d = img.data, hh = new Float32Array(nW * nH);
    const hAt = (x, z) => {   // board units from the slab corner
      const u = x - BX, v = z - BZ;
      const rough = Q ? 0 : (fbm(x * 3, z * 3) - .5) * .03 + (fbm(x * 9, z * 9) - .5) * .012;
      if (u > 0 && u < n && v > 0 && v < n) {
        const cx = Math.floor(u) + .5, cz = Math.floor(v) + .5, r = Math.hypot(u - cx, v - cz);
        const R0 = Q ? CUP : CUP * (1 + (fbm(u * 4 + 7, v * 4 + 3) - .5) * .18);   // pecked by hand: not quite round
        const puff = Q ? .006 * Math.cos(Math.min(1, Math.max(0, r - CUP) / .5) * Math.PI / 2) : 0;   // the batting puffs up round the stitched hollow
        if (r < R0) { const k = r / R0; return -DEPTH * Math.sqrt(Math.max(0, 1 - k * k)) + rough * (Q ? 0 : .6); }
        return rough + puff;
      }
      return Q ? 0 : rough;
    };
    for (let y = 0; y < nH; y++) for (let x = 0; x < nW; x++) hh[y * nW + x] = hAt((x + .5) / ns, (y + .5) / ns);
    for (let y = 0; y < nH; y++) for (let x = 0; x < nW; x++) {
      const L = hh[y * nW + Math.max(0, x - 1)], Rr = hh[y * nW + Math.min(nW - 1, x + 1)], U = hh[Math.max(0, y - 1) * nW + x], D = hh[Math.min(nH - 1, y + 1) * nW + x];
      const dx = -(Rr - L) * ns / 2, dz = -(D - U) * ns / 2, l = Math.hypot(dx, 1, dz), i = (y * nW + x) * 4;
      d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (-dz / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
    }
    ng.putImageData(img, 0, 0);
    const nmT = new TT.CanvasTexture(nm); nmT.anisotropy = 4;
    return (tops[key] = { map, nm: nmT });
  }

  /* ---------- the slab: a rounded basalt block, its sides roughened ---------- */
  const slabs = {};
  function slabGeo(n, look) {
    const key = look + n; if (slabs[key]) return slabs[key]; const Q = look === 'quilt';
    const TT = T(), W = WOf(n), H = HOf(n), sh = new TT.Shape(), a = W / 2 - RAD, b = H / 2 - RAD;
    if (Q) {
      sh.moveTo(-a, -H / 2); sh.lineTo(a, -H / 2); sh.absarc(a, -b, RAD, -Math.PI / 2, 0, false); sh.lineTo(W / 2, b); sh.absarc(a, b, RAD, 0, Math.PI / 2, false);
      sh.lineTo(-a, H / 2); sh.absarc(-a, b, RAD, Math.PI / 2, Math.PI, false); sh.lineTo(-W / 2, -b); sh.absarc(-a, -b, RAD, Math.PI, Math.PI * 1.5, false);
    } else {   // the papamū: an uneven outline, as a boulder split and dressed by hand (the cups stay clear of it)
      const ra = RAD * 1.5, A = W / 2 - ra, B = H / 2 - ra, r0 = new TT.Shape();
      r0.moveTo(-A, -H / 2); r0.lineTo(A, -H / 2); r0.absarc(A, -B, ra, -Math.PI / 2, 0, false); r0.lineTo(W / 2, B); r0.absarc(A, B, ra, 0, Math.PI / 2, false);
      r0.lineTo(-A, H / 2); r0.absarc(-A, B, ra, Math.PI / 2, Math.PI, false); r0.lineTo(-W / 2, -B); r0.absarc(-A, -B, ra, Math.PI, Math.PI * 1.5, false);
      const pts = r0.getSpacedPoints(96); pts.pop();
      pts.forEach((p, i) => {
        const l = Math.hypot(p.x, p.y), d = (fbm(p.x * .55 + 11, p.y * .55 + 4) - .5) * .5 - .1;   // in / out along the line from the middle
        const q = [p.x + p.x / l * d, p.y + p.y / l * d]; i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]);
      });
    }
    const bv = Q ? .08 : .07, g = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .01, bevelSegments: LO() ? 3 : 5, curveSegments: LO() ? 8 : 14, steps: Q ? 1 : 3 });
    g.rotateX(-Math.PI / 2); g.translate(0, bv, 0);
    g.scale((W - .02) / (W + 2 * (bv - .01)), 1, (H - .02) / (H + 2 * (bv - .01)));
    const P = g.attributes.position, UV = g.attributes.uv, side = new Uint8Array(P.count);
    g.groups.forEach(q => { if (q.materialIndex === 1) for (let i = q.start; i < q.start + q.count; i++) side[i] = 1; });
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (!Q && y < TH - .03) { const k = 1 + (fbm(x * 1.7 + y * 3, z * 1.7 - y * 2) - .5) * .045; P.setX(i, x * k); P.setZ(i, z * k); if (y < TH * .6) P.setY(i, y * (1 + (fbm(x * 2.3, z * 2.3) - .5) * .25)); }   // the papamū's sides: rough, hand-dressed stone
      if (side[i]) UV.setXY(i, (x + z) / 2.6, P.getY(i) / TH * .35); else UV.setXY(i, x / W + .5, .5 - z / H);   // the sides: the grain runs round the slab
    }
    g.computeVertexNormals(); g.computeBoundingSphere();
    return (slabs[key] = g);
  }
  function sideTex(look) {   // the slab's sides: oiled koa / the rock
    return mat('sideT' + look, () => { const t = new (T().TextureLoader)().load(IMG + (look === 'quilt' ? 'fr-koa.webp' : 'fr-stone.webp'), () => X.kick && X.kick(200)); t.encoding = T().sRGBEncoding; t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(3, 1); return t; });
  }
  function board(n, look) {
    n = n || 8; look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.konane ? X.BOARDS.konane.get() : 'papamu');
    if (SPEC[look]) return board2(n, look);
    const Q = look === 'quilt', TT = T(), g = new TT.Group(), tx = topTex(n, look), W = WOf(n), H = HOf(n);
    const topM = mat('top' + look + n, () => Q
      ? phys({ map: tx.map, normalMap: tx.nm, normalScale: new TT.Vector2(1, 1), color: '#ffffff', roughness: .82, metalness: 0, envMapIntensity: .75 })
      : phys({ map: tx.map, normalMap: tx.nm, normalScale: new TT.Vector2(1.2, 1.2), color: '#ffffff', roughness: .86, metalness: 0, envMapIntensity: .6 }));
    const sideM = mat('side' + look, () => Q
      ? phys({ map: sideTex(look), color: '#ffffff', roughness: .38, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: 1 })
      : phys({ map: sideTex(look), color: '#e6e0d6', roughness: .92, envMapIntensity: .5 }));
    const slab = new TT.Mesh(slabGeo(n, look), [topM, sideM]); slab.castShadow = slab.receiveShadow = true; g.add(slab);
    g.userData.S = n; g.userData.top = TH + .002; g.userData.W = W; g.userData.H = H;
    g.userData.pt = (x, y) => [-n / 2 + x + .5, -n / 2 + y + .5];
    g.userData.piece = col => piece(col, curSet(look)); g.userData.sink = DEPTH * .55; g.userData.look = look;   // a stone rests a little down in its cup
    return g;
  }

  /* ---------- four boards baked whole (2026-12-11): board/konane/tools/gen_konane3d.py → board/konane/img/3d-<look>-<n>-c|n|r.webp (the
     stand-ins, half size) and board/konane/tools/bake_konane_ktx2.js → board/konane/img/k/<look>-<n>-c|n|r.ktx2 (GPU-compressed: 2048 high on
     PCs, 1024 (-h) on phones); the sides 3d-<look>-s|sn|sr.webp. The r map: R clearcoat, G roughness, B metalness ---------- */
  // TH: the slab; bv: its bevel; cr: corner radius; set: the stones that come with it; top / side: the finish;
  // plinth: a recessed black base (a shadow gap) / feet: ball feet
  const SPEC = {
    alii: { TH: .42, bv: .035, cr: .12, set: 'moon', top: { ns: .6, cc: 1, ccr: .05, env: 1 }, side: { ns: .5, cc: 1, ccr: .05, env: 1 } },   // the star compass (the key from the first design)
    horizon: { TH: .3, bv: .018, cr: .04, set: 'ceramic', top: { ns: 1, env: .8 }, side: { ns: .6, env: .7 }, plinth: { h: .16, inset: .22, color: '#121212', rough: .6 } },
    surf: { TH: .4, bv: .13, cr: .55, set: 'cowrie', top: { ns: .8, cc: 1, ccr: .03, env: 1.05 }, side: { ns: .5, cc: 1, ccr: .03, env: 1.05 } },
    heirloom: { TH: .4, bv: .05, cr: .16, set: 'pearl', top: { ns: .6, cc: 1, ccr: .03, env: 1.1 }, side: { ns: .6, cc: 1, ccr: .04, env: 1.1 },
      feet: { h: .14, r: .15, inset: .5, color: '#d9dde0' } },
  };
  const KV = 6, PV = 6;   // the KTX2 files' / the WebP pictures' version (?v=)
  const KTX = { alii: [6, 8, 10], horizon: [6, 8, 10], surf: [6, 8, 10], heirloom: [6, 8, 10] };
  const tops2 = {};
  function topMat2(n, look) {
    const key = look + n; if (tops2[key]) return tops2[key];
    const TT = T(), P = SPEC[look], m = P.top;
    const stand = (f, i) => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 4, 4); const t = new TT.CanvasTexture(c); if (i === 0) t.encoding = TT.sRGBEncoding; return t; };
    const tx = [P.ground || '#8a7a66', '#8080ff', '#00c000'].map(stand);
    const M0 = phys(Object.assign({ map: tx[0], normalMap: tx[1], normalScale: new TT.Vector2(m.ns, m.ns), roughnessMap: tx[2], metalnessMap: tx[2], roughness: 1, metalness: 1, color: '#ffffff', envMapIntensity: m.env },
      m.cc ? { clearcoat: m.cc, clearcoatRoughness: m.ccr, clearcoatMap: tx[2] } : {}));
    const use = t => { let an = 8; try { an = Math.min(16, X.renderer().capabilities.getMaxAnisotropy()) || 8; } catch (e) {} t.forEach(x => { x.anisotropy = an; });   // (all the GPU gives, up to 16: the board is seen at a slant)
      M0.map = t[0]; M0.normalMap = t[1]; M0.roughnessMap = M0.metalnessMap = t[2]; if (M0.clearcoatMap !== undefined && m.cc) M0.clearcoatMap = t[2]; M0.needsUpdate = true; if (X.kick) X.kick(400); };
    const webp = () => { const L = new TT.TextureLoader(); let k = 0; const t = ['c', 'n', 'r'].map((s, i) => { const x = L.load(IMG + `3d-${look}-${n}-${s}.webp?v=${PV}`, () => { if (++k === 3) use(t); }); if (i === 0) x.encoding = TT.sRGBEncoding; return x; }); };
    if ((KTX[look] || []).includes(n) && X.ktx2) Promise.all(['c', 'n', 'r'].map(s => X.ktx2(IMG + `k/${look}-${n}-${s}${LO() ? '-h' : ''}.ktx2?v=${KV}`))).then(kt => {
      if (kt.every(Boolean)) { use(kt); return; }
      kt.forEach(t => t && t.dispose()); webp();
    });
    else webp();
    return (tops2[key] = M0);
  }
  function sideMat2(look) {
    return mat('side2-' + look, () => {
      const TT = T(), L = new TT.TextureLoader(), done = () => { if (X.kick) X.kick(300); }, P = SPEC[look].side;
      const ld = (k, srgb) => { const t = L.load(IMG + `3d-${look}-${k}.webp?v=${PV}`, done); if (srgb) t.encoding = TT.sRGBEncoding; t.wrapS = TT.RepeatWrapping; t.anisotropy = 8; return t; };
      const r = ld('sr');
      return phys(Object.assign({ map: ld('s', true), normalMap: ld('sn'), normalScale: new TT.Vector2(P.ns || 1, P.ns || 1), roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, color: '#ffffff', envMapIntensity: P.env || 1 },
        P.cc ? { clearcoat: P.cc, clearcoatRoughness: P.ccr, clearcoatMap: r } : {}));
    });
  }
  function outline(w, h, cr) {
    const TT = T(), sh = new TT.Shape(), a = w / 2 - cr, b = h / 2 - cr;
    sh.moveTo(-a, -h / 2); sh.lineTo(a, -h / 2); sh.absarc(a, -b, cr, -Math.PI / 2, 0, false); sh.lineTo(w / 2, b); sh.absarc(a, b, cr, 0, Math.PI / 2, false);
    sh.lineTo(-a, h / 2); sh.absarc(-a, b, cr, Math.PI / 2, Math.PI, false); sh.lineTo(-w / 2, -b); sh.absarc(-a, -b, cr, Math.PI, Math.PI * 1.5, false);
    return sh;
  }
  function smoothN(g, cosMin) {   // smooth the normals across the bevel's facets (not across the sharp turn onto the top)
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, map = new Map(), key = i => Math.round(P[i * 3] * 2e3) + ',' + Math.round(P[i * 3 + 1] * 2e3) + ',' + Math.round(P[i * 3 + 2] * 2e3);
    for (let i = 0; i < n; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = []); a.push(i); }
    const out = new Float32Array(N.length);
    for (let i = 0; i < n; i++) {
      const a = map.get(key(i)), nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let sx = 0, sy = 0, sz = 0;
      for (const j of a) { const mx = N[j * 3], my = N[j * 3 + 1], mz = N[j * 3 + 2]; if (mx * nx + my * ny + mz * nz >= cosMin) { sx += mx; sy += my; sz += mz; } }
      const l = Math.hypot(sx, sy, sz) || 1; out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l;
    }
    N.set(out); g.attributes.normal.needsUpdate = true;
  }
  const geos2 = {}, gk = k => k + (LO() ? '-lo' : '');
  function slab2(n, look) {   // the slab: the top (the flat face and the upper part of the bevel, mapped over W × H) and the sides apart
    const key = gk(look + n); if (geos2[key]) return geos2[key];
    const TT = T(), P = SPEC[look], W = WOf(n), H = HOf(n), TH0 = P.TH, bv = P.bv;
    const g0 = new TT.ExtrudeGeometry(outline(W, H, P.cr), { depth: TH0 - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv - .004, bevelSegments: LO() ? 3 : 6, curveSegments: LO() ? 5 : 10, steps: 1 });
    g0.rotateX(-Math.PI / 2); g0.translate(0, bv, 0);
    g0.scale((W - .004) / (W + 2 * (bv - .004)), 1, (H - .004) / (H + 2 * (bv - .004)));
    const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); smoothN(g, .5);
    const Pp = g.attributes.position, N = g.attributes.normal, nt = Pp.count / 3, top = [], side = [];
    for (let t = 0; t < nt; t++) { let ny = 0, yy = 0; for (let j = 0; j < 3; j++) { ny += N.getY(t * 3 + j); yy += Pp.getY(t * 3 + j); } (ny / 3 > .5 && yy / 3 > TH0 * .5 ? top : side).push(t); }
    const build = (tris, uvf) => {
      const gg = new TT.BufferGeometry(), p = new Float32Array(tris.length * 9), nn = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
      tris.forEach((t, i) => { for (let j = 0; j < 3; j++) { const s = t * 3 + j, o = i * 3 + j; p.set([Pp.getX(s), Pp.getY(s), Pp.getZ(s)], o * 3); nn.set([N.getX(s), N.getY(s), N.getZ(s)], o * 3); const [u, v] = uvf(Pp.getX(s), Pp.getY(s), Pp.getZ(s), N.getX(s), N.getZ(s)); uv[o * 2] = u; uv[o * 2 + 1] = v; } });
      gg.setAttribute('position', new TT.BufferAttribute(p, 3)); gg.setAttribute('normal', new TT.BufferAttribute(nn, 3)); gg.setAttribute('uv', new TT.BufferAttribute(uv, 2));
      gg.computeBoundingSphere(); if (X.share) X.share(gg); return gg;
    };
    const topG = build(top, (x, y, z) => [x / W + .5, .5 - z / H]);
    const per = 2 * (W + H);
    const split = P.side.split;   // (split: the picture's upper part the long edges, its lower part the ends — the end grain; 256 + 16 px each of 544)
    const sideG = build(side, (x, y, z, nx, nz) => { const ends = Math.abs(nx) <= Math.abs(nz), along = !ends ? (nx > 0 ? W + (z + H / 2) : 2 * W + H + (H / 2 - z)) : (nz > 0 ? W + H + (W / 2 - x) : x + W / 2);
      const t = Math.min(1, Math.max(0, y / TH0)); return [along / per * Math.round(per / 2.4), !split ? t : ends ? t * 256 / 544 : 1 - (1 - t) * 256 / 544]; });
    g0.dispose(); if (g !== g0) g.dispose();
    return (geos2[key] = { topG, sideG });
  }
  function board2(n, look) {
    const TT = T(), P = SPEC[look], g = new TT.Group(), W = WOf(n), H = HOf(n);
    const { topG, sideG } = slab2(n, look), base = P.plinth ? P.plinth.h : P.feet ? P.feet.h : 0;
    const top = new TT.Mesh(topG, topMat2(n, look)), side = new TT.Mesh(sideG, sideMat2(look));
    top.castShadow = top.receiveShadow = side.castShadow = side.receiveShadow = true;
    top.position.y = side.position.y = base; g.add(top, side);
    if (P.plinth) {
      const q = P.plinth, key = gk('plinth-' + look + n);
      const pg = geos2[key] || (geos2[key] = (() => { const e = new TT.ExtrudeGeometry(outline(W - 2 * q.inset, H - 2 * q.inset, Math.max(.02, P.cr)), { depth: q.h - .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 6 }); e.rotateX(-Math.PI / 2); e.translate(0, .01, 0); if (X.share) X.share(e); return e; })());
      const pl = new TT.Mesh(pg, mat('plinth-' + look, () => phys({ color: q.color, roughness: q.rough, metalness: 0, envMapIntensity: .8 }))); pl.castShadow = pl.receiveShadow = true; g.add(pl);
    }
    if (P.feet) {   // ball feet under the corners
      const q = P.feet, key = gk('feet-' + look), fg = geos2[key] || (geos2[key] = (() => { const e = new TT.SphereGeometry(q.r, LO() ? 14 : 22, LO() ? 10 : 14); e.translate(0, q.r * .93, 0); if (X.share) X.share(e); return e; })());
      const fm = mat('feet-' + look, () => phys({ color: q.color, roughness: .22, metalness: 1, envMapIntensity: 1.3 }));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const f = new TT.Mesh(fg, fm); f.position.set(x * (W / 2 - q.inset), 0, z * (H / 2 - q.inset)); f.castShadow = true; g.add(f); }
    }
    g.userData.S = n; g.userData.top = base + P.TH + .002; g.userData.W = W; g.userData.H = H;
    g.userData.pt = (x, y) => [-n / 2 + x + .5, -n / 2 + y + .5];
    g.userData.piece = col => piece(col, curSet(look)); g.userData.sink = DEPTH * .55; g.userData.look = look;
    return g;
  }

  /* ---------- the stones: smooth white coral and black basalt pebbles ---------- */
  const geos = {};
  // v: 0 the smooth pebble (quilt board); 1..4 rough beach stones for the papamū — each a different, uneven shape
  function pebbleGeo(v = 0) {
    const k = (LO() ? 'lo' : 'hi') + v; if (geos[k]) return geos[k];
    const TT = T(), st = LO() ? 6 : 8, pts = [], rough = v > 0, o = v * 17.3;
    for (let i = 0; i <= st; i++) { const a = -Math.PI / 2 + Math.PI * i / st, r = Math.cos(a), y = Math.sin(a); pts.push(new TT.Vector2(Math.max(0, r * R * (1 + .05 * Math.cos(a * 2))), (y * .5 + .5) * PH * (rough ? .9 : 1))); }
    const g = new TT.LatheGeometry(pts, LO() ? 12 : 16);   // (64 pebbles ≈ 16k triangles + the slab ≈ 3k; was 22 × 12)
    const P = g.attributes.position;   // a pebble, not a lathe: a lumpy wobble (strong and uneven on the papamū's stones)
    const A = rough ? .3 : .09, B = rough ? .35 : .08, F = rough ? 3.2 : 5;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const w = 1 + (fbm(x * F + 3 + o, z * F + y * 4 - o) - .5) * A + (rough ? (fbm(x * 11 + o, z * 11 + y * 9) - .5) * .06 : 0);
      P.setX(i, x * w * (rough ? 1 + .12 * Math.cos(v) : 1)); P.setZ(i, z * w * (rough ? 1 - .1 * Math.cos(v) : 1));
      P.setY(i, y * (1 + (fbm(z * 4 + o, x * 4) - .5) * B) + (rough ? (fbm(x * 6 - o, z * 6) - .5) * .03 * (y / PH) : 0));
    }
    g.computeVertexNormals(); if (X.share) X.share(g); return (geos[k] = g);
  }
  // a faint unevenness on each pebble's skin (a normal map, a canvas)
  function poreTex(kind) {
    const t = X.canvasTex('knPore' + kind, SZ(256), SZ(256), (g2, Wd) => {
      const id = g2.createImageData(Wd, Wd), d = id.data, h = new Float32Array(Wd * Wd);
      for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) {
        let v = fbm(x / Wd * 10, y / Wd * 10) * .5;
        const cell = hash(Math.floor(x / Wd * 26), Math.floor(y / Wd * 26)); if (cell > .97) { const fx = (x / Wd * 26) % 1 - .5, fy = (y / Wd * 26) % 1 - .5; v -= Math.max(0, .3 - Math.hypot(fx, fy)) * (kind === 'w' ? 2.4 : 1); }
        h[y * Wd + x] = v;
      }
      for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) {
        const L = h[y * Wd + (x + Wd - 1) % Wd], Rr = h[y * Wd + (x + 1) % Wd], U = h[((y + Wd - 1) % Wd) * Wd + x], D = h[((y + 1) % Wd) * Wd + x];
        const s = kind === 'w' ? 2 : 2.5, dx = -(Rr - L) * s, dz = -(D - U) * s, l = Math.hypot(dx, 1, dz), i = (y * Wd + x) * 4;
        d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (-dz / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
      }
      g2.putImageData(id, 0, 0);
    }, 1);
    t.encoding = T().LinearEncoding;   // (a normal map: no colour space)
    return t;
  }
  function pieceMat(col, rough) {
    const TT = T();
    if (rough) return col === 2   // the papamū: weathered coral and dull basalt, as they come off the beach
      ? mat('pw2', () => { const t = poreTex('w'); return phys({ color: '#e7dfcd', roughness: .92, normalMap: t, normalScale: new TT.Vector2(.9, .9), envMapIntensity: .6 }); })
      : mat('pb2', () => { const t = poreTex('b'); return phys({ color: '#22201d', roughness: .78, normalMap: t, normalScale: new TT.Vector2(.8, .8), envMapIntensity: .7 }); });
    return col === 2
      ? mat('pw', () => { const t = poreTex('w'); return phys({ color: '#f1ece2', roughness: .7, normalMap: t, normalScale: new TT.Vector2(.3, .3), envMapIntensity: .9 }); })
      : mat('pb', () => { const t = poreTex('b'); return phys({ color: '#181716', roughness: .34, normalMap: t, normalScale: new TT.Vector2(.25, .25), clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: 1.3 }); });
  }
  /* ---------- the six sets of stones (2026-12-11; Table3D.PIECES.konane, 'atlas-konane-pc3'; never picked → the board's own) ----------
     pebble   smooth coral and basalt pebbles (the quilt's)          beach    rough beach stones (the papamū's)
     moon     gold-flecked obsidian and moonstone cabochons (the star compass's; the kukui nuts before it: a saved 'kukui' reads as moon)
     ceramic  lenses of matte black and glossy white porcelain with a brass pin (the horizon's)
     cowrie   cowrie shells: the dark humpback cowrie and the gold-ringed cowrie, glossy as porcelain (the surfboard's)
     pearl    Tahitian black pearls and South Sea white pearls (the lagoon's) */
  const SETS = ['beach', 'pebble', 'moon', 'ceramic', 'cowrie', 'pearl'];
  const SET_OF = { papamu: 'beach', quilt: 'pebble', alii: 'moon', horizon: 'ceramic', surf: 'cowrie', heirloom: 'pearl' };
  function curSet(look) {
    try { const P = X.PIECES && X.PIECES.konane; if (P) { const v = P.get(); if (SETS.includes(v)) return v; } } catch (e) {}
    return SET_OF[look] || 'pebble';
  }
  const nzTex = (key, W, f, kind) => {   // a normal map from a height function h(u, v) on a W × W canvas (u, v 0..1, wrapping)
    const t = X.canvasTex(key, W, W, (g2, Wd) => {
      const id = g2.createImageData(Wd, Wd), d = id.data, h = new Float32Array(Wd * Wd);
      for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) h[y * Wd + x] = f(x / Wd, y / Wd);
      for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) {
        const L = h[y * Wd + (x + Wd - 1) % Wd], Rr = h[y * Wd + (x + 1) % Wd], U = h[((y + Wd - 1) % Wd) * Wd + x], D = h[((y + 1) % Wd) * Wd + x];
        const dx = -(Rr - L) * Wd / 2, dz = -(D - U) * Wd / 2, l = Math.hypot(dx, 1, dz), i = (y * Wd + x) * 4;
        d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (-dz / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
      }
      g2.putImageData(id, 0, 0);
    }, 1);
    t.encoding = T().LinearEncoding; t.wrapS = t.wrapT = T().RepeatWrapping; return t;
  };
  const pgeo = {};
  // a deformed sphere (its own base flattened so it rests): f(x, y, z) → [x, y, z] on the unit sphere's points; then lifted to sit on y = 0
  function blob(key, seg, f) {
    const k = gk(key); if (pgeo[k]) return pgeo[k];
    const TT = T(), g = new TT.SphereGeometry(1, LO() ? seg[0] * .7 | 0 : seg[0], LO() ? seg[1] * .7 | 0 : seg[1]), P = g.attributes.position;
    let y0 = 1e9;
    for (let i = 0; i < P.count; i++) { const q = f(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, q[0], q[1], q[2]); y0 = Math.min(y0, q[1]); }
    g.translate(0, -y0, 0); g.computeVertexNormals(); g.computeBoundingSphere(); if (X.share) X.share(g); return (pgeo[k] = g);
  }
  const SETS_IMPL = {
    // moon: polished cabochons for the star compass — black obsidian strewn with gold stardust (the flecks glint as metal),
    // white moonstone with its blue glow (adularescence) and faint veils; mapped from above, so nothing gathers at the crown
    moon(col) {
      const TT = T(), k = gk('moonG');
      const geo = pgeo[k] || (pgeo[k] = (() => {
        const pts = [[0, 0], [R * .92, 0], [R * .99, .02], [R, .05], [R * .965, .1], [R * .85, .148], [R * .64, .188], [R * .34, .212], [0, .219]];
        const g = new TT.LatheGeometry((X.lp || (a => a))(pts.map(([a, b]) => new TT.Vector2(a, b)), .002), LO() ? 20 : 32);
        const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / (2 * R) + .5, P.getZ(i) / (2 * R) + .5);
        if (X.share) X.share(g); return g; })());
      let m;
      if (col === 1) {
        const W = SZ(512), fl = [];
        for (let i = 0; i < 520; i++) { const a = hash(i, 3) * Math.PI * 2, r = Math.sqrt(hash(i, 7)) * .5; fl.push([.5 + r * Math.cos(a), .5 + r * Math.sin(a), .5 + Math.pow(hash(i, 11), 3) * 1.6, .45 + hash(i, 13) * .55]); }
        const dots = (g2, Wd, fill) => { for (const [x, y, r, b] of fl) { g2.globalAlpha = b; g2.fillStyle = fill; g2.beginPath(); g2.arc(x * Wd, y * Wd, r * Wd / 512, 0, Math.PI * 2); g2.fill(); } g2.globalAlpha = 1; };
        const map = X.canvasTex('knMoonB', W, W, (g2, Wd) => {
          const gr = g2.createRadialGradient(Wd * .42, Wd * .4, 0, Wd * .5, Wd * .5, Wd * .55); gr.addColorStop(0, '#1a1c2a'); gr.addColorStop(1, '#0b0b10');
          g2.fillStyle = gr; g2.fillRect(0, 0, Wd, Wd); dots(g2, Wd, '#f0c868');
        }, 1);
        map.encoding = TT.sRGBEncoding;
        const mr = X.canvasTex('knMoonBmr', W, W, (g2, Wd) => { g2.fillStyle = 'rgb(0,30,0)'; g2.fillRect(0, 0, Wd, Wd); dots(g2, Wd, 'rgb(0,70,255)'); }, 1);   // (G roughness, B metal: the flecks are gold)
        m = mat('moon1', () => phys({ map, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1, color: '#ffffff', clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.35 }));
      } else {
        const map = X.canvasTex('knMoonW2', SZ(256), SZ(256), (g2, Wd) => {
          const id = g2.createImageData(Wd, Wd), d = id.data;
          for (let y = 0; y < Wd; y++) for (let x = 0; x < Wd; x++) {
            const u = x / Wd, v = y / Wd, veil = fbm(u * 5 + v * 2 + 3, v * 9 + 1), c = Math.hypot(u - .5, v - .5);
            const k = Math.max(0, veil - .42) * 1.6, gl = Math.exp(-Math.pow(Math.hypot(u - .44, v - .42) / .2, 2)) * (.7 + .6 * (fbm(u * 7 + 1, v * 7 + 5) - .5)), e = Math.min(1, c / .5);
            // (milky veils; a soft blue glow floating off the middle — the moonstone's adularescence; greyer, clearer towards the rim)
            let r = 224 - 14 * k, g = 228 - 8 * k, bl = 234;
            r += (140 - r) * gl * .72; g += (184 - g) * gl * .72; bl += (255 - bl) * gl * .72;
            r -= 26 * e * e; g -= 20 * e * e; bl -= 10 * e * e;
            const i = (y * Wd + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = bl; d[i + 3] = 255;
          }
          g2.putImageData(id, 0, 0);
        }, 1);
        map.encoding = TT.sRGBEncoding;
        m = mat('moon2', () => phys(Object.assign({ map, color: '#ffffff', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.2,
          sheen: 1, sheenColor: '#8fc0ff', sheenRoughness: .3 }, X.lite ? {} : { iridescence: .6, iridescenceIOR: 1.45, iridescenceThicknessMinimum: 240, iridescenceThicknessMaximum: 420 })));
      }
      return [new TT.Mesh(geo, m)];
    },
    // ceramic: a low porcelain lens, a brass pin set in its crown
    ceramic(col) {
      const TT = T(), k = gk('cer');
      const geo = pgeo[k] || (pgeo[k] = (() => { const pts = [[0, 0], [R * .9, 0], [R * .97, .012], [R, .04], [R * .985, .075], [R * .92, .11], [R * .76, .145], [R * .5, .167], [R * .2, .176], [0, .178]]; const g = new TT.LatheGeometry((X.lp || (a => a))(pts.map(([a, b]) => new TT.Vector2(a, b)), .002), LO() ? 18 : 28); if (X.share) X.share(g); return g; })());
      const pk = gk('cerPin'), pin = pgeo[pk] || (pgeo[pk] = (() => { const g = new TT.CylinderGeometry(.034, .034, .012, LO() ? 10 : 16); g.translate(0, .176, 0); if (X.share) X.share(g); return g; })());
      const m = col === 1
        ? mat('ce1', () => phys({ color: '#1a1918', roughness: .58, envMapIntensity: .8 }))
        : mat('ce2', () => phys({ color: '#f3f1eb', roughness: .14, clearcoat: .7, clearcoatRoughness: .08, envMapIntensity: 1.1 }));
      const brass = mat('ceB', () => phys({ color: '#d0aa5c', roughness: .26, metalness: 1, envMapIntensity: 1.3 }));
      return [new TT.Mesh(geo, m), new TT.Mesh(pin, brass)];
    },
    // cowrie: an egg-shaped dome, glossy; dark mottled brown with a pale line down the back / ivory with its golden ring
    cowrie(col) {
      const TT = T();
      const geo = blob('cw', [20, 12], (x, y, z) => [x * R * 1.04, y * (y > 0 ? .25 : .05) * (1 + .1 * Math.max(0, -x)), z * R * .74 * (1 - .08 * x)]);
      const map = col === 1
        ? X.canvasTex('knCowrieB', SZ(256), SZ(128), (g2, W, H) => {   // u round the shell, v from the crown (0) to the base (1)
          const id = g2.createImageData(W, H), d = id.data;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const u = x / W, v = y / H, a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), st = Math.max(.08, Math.sin(v * Math.PI / 2));   // (round u without a seam)
            const sp = fbm(ca * 3 + 5, sa * 3 + v * 4), side = Math.min(1, Math.max(0, (v - .5) / .4));
            let dots = 0; { const gx = ca * 9 * st + 40, gy = sa * 9 * st + v * 7 + 40, ix = Math.floor(gx), iy = Math.floor(gy);   // round pale spots, one at most per cell, jittered
              const cx = ix + .25 + hash(ix, iy) * .5, cy = iy + .25 + hash(iy + 7, ix + 3) * .5, rr = .12 + hash(ix + 11, iy + 5) * .14;
              if (hash(ix + 2, iy + 9) > .45) { const d = Math.hypot(gx - cx, gy - cy); if (d < rr) dots = Math.min(1, (rr - d) / .05); } }
            let r = 52 + sp * 26, gg = 28 + sp * 14, b = 14 + sp * 6;   // the humpback cowrie: deep chestnut, darker to the sides, a sprinkle of pale spots
            if (dots > 0 && side < .7) { const k = dots * .85; r += (176 - r) * k; gg += (140 - gg) * k; b += (100 - b) * k; }
            r *= 1 - side * .55; gg *= 1 - side * .55; b *= 1 - side * .5;
            const ml = Math.abs(sa) * st;   // the mantle line: along the length over the back (sa = 0 there)
            if (ml < .022 && v < .9) { const k = 1 - ml / .022; r += (150 - r) * k * .8; gg += (124 - gg) * k * .8; b += (94 - b) * k * .8; }
            const i = (y * W + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
          }
          g2.putImageData(id, 0, 0);
        }, 1)
        : X.canvasTex('knCowrieW', SZ(256), SZ(128), (g2, W, H) => {
          const id = g2.createImageData(W, H), d = id.data;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const u = x / W, v = y / H, a = u * Math.PI * 2, n0 = fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + v * 6) - .5, ring = Math.exp(-Math.pow((v - .3 - n0 * .03) / .02, 2));
            let r = 240 + n0 * 14, gg = 232 + n0 * 14, b = 214 + n0 * 10; r = r * (1 - ring) + 228 * ring; gg = gg * (1 - ring) + 156 * ring; b = b * (1 - ring) + 40 * ring;
            const i = (y * W + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
          }
          g2.putImageData(id, 0, 0);
        }, 1);
      map.encoding = TT.sRGBEncoding;
      const m = mat('cw' + col, () => phys({ map, color: '#ffffff', roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 }));
      return [new TT.Mesh(geo, m)];
    },
    // pearl: a sphere sitting in the cup, the colours of the lagoon in its orient — black (Tahitian: peacock green, aubergine,
    // steel blue overtones) and white (South Sea: silver-white with an aqua or a rosé orient); three of each, picked by the stone's seed
    pearl(col, sd) {
      const TT = T(), k = gk('prl'), r = .265, v = (sd >> 3) % 3;
      const geo = pgeo[k] || (pgeo[k] = (() => { const g = new TT.SphereGeometry(r, LO() ? 18 : 32, LO() ? 12 : 22); g.translate(0, r * .86, 0); if (X.share) X.share(g); return g; })());
      // the nacre: faint growth rings and a few tiny pits (u round the pearl without a seam)
      // (a point on the sphere from (u, w): the noise is taken in 3D so nothing gathers at the poles)
      const sph = (u, w) => { const a = u * Math.PI * 2, t = w * Math.PI; return [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; };
      const n3 = (p, k, o) => (fbm(p[0] * k + p[2] * .7 + o, p[1] * k + 3) + fbm(p[2] * k + 9 + o, p[1] * k - p[0] * .6)) * .5;
      const nm = nzTex('knPearlN3', SZ(256), (u, w) => { const p = sph(u, w), q = Math.sin(w * Math.PI);
        return (n3(p, 2.4, 1) - .5) * .003 * q + Math.sin(p[1] * 46 + n3(p, 1.5, 4) * 5) * .00012 * q * q; });
      const P = col === 1
        ? [['#24302c', '#2f6b5c', '#7a4a7a', 300, 620], ['#2b2630', '#6b3f6e', '#2f6a6e', 340, 560], ['#232a33', '#3f6290', '#5d7a4a', 260, 520]][v]
        : [['#cfcbc3', '#8fd2ca', '#eaa9a2', 380, 560], ['#d4cbc3', '#eca69c', '#a0cfd6', 420, 600], ['#cbcfce', '#a6c8ea', '#e6b5a6', 360, 520]][v];
      // the orient: soft patches of the overtone colours across the body
      const map = X.canvasTex('knPearlC' + col + v, SZ(256), SZ(128), (g2, W, H) => {
        const id = g2.createImageData(W, H), d = id.data, c0 = new TT.Color(P[0]), c1 = new TT.Color(P[1]), c2 = new TT.Color(P[2]), o = new TT.Color();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const p = sph(x / W, y / H);
          const f1 = Math.max(0, n3(p, 1.5, v * 3) - .45) * 2.2, f2 = Math.max(0, n3(p, 1.8, 11 + v) - .5) * 2;
          o.copy(c0).lerp(c1, Math.min(.55, f1 * .6)).lerp(c2, Math.min(.4, f2 * .5));
          const i = (y * W + x) * 4; d[i] = o.r * 255; d[i + 1] = o.g * 255; d[i + 2] = o.b * 255; d[i + 3] = 255;
        }
        g2.putImageData(id, 0, 0);
      }, 1);
      map.encoding = TT.sRGBEncoding;
      const iri = X.lite ? {} : { iridescence: 1, iridescenceIOR: col === 1 ? 1.42 : 1.5, iridescenceThicknessMinimum: P[3], iridescenceThicknessMaximum: P[4] };
      const m = mat('prl' + col + v, () => phys(Object.assign({ map, color: '#ffffff', roughness: col === 1 ? .1 : .09, normalMap: nm, normalScale: new TT.Vector2(.8, .8),
        clearcoat: 1, clearcoatRoughness: .025, envMapIntensity: col === 1 ? 1.6 : 1.6, sheen: 1, sheenColor: P[1], sheenRoughness: .28 }, iri)));
      return [new TT.Mesh(geo, m)];
    },
  };
  // col 1 black / 2 white; each stone turned a little differently
  let seed = 1;
  function piece(col, set) {
    if (set === 'kukui') set = 'moon';
    if (!SETS.includes(set)) set = set === 'papamu' ? 'beach' : SET_OF[set] || 'pebble';   // (an old caller passing the look)
    const TT = T(), g = new TT.Group();
    seed = (seed * 16807) % 2147483647;
    const parts = SETS_IMPL[set] ? SETS_IMPL[set](col, seed) : [new TT.Mesh(pebbleGeo(set === 'beach' ? 1 + seed % 4 : 0), pieceMat(col, set === 'beach'))];
    const rot = seed / 2147483647 * Math.PI * 2;
    parts.forEach(b => { b.castShadow = b.receiveShadow = true; b.rotation.y = rot; g.add(b); });
    g.userData = { col, h: PH, set };
    return g;
  }

  X.MODELS.konane = function (live) {
    const g = board(8), U = g.userData, Y = U.top - U.sink;
    if (live) return g;
    // a game in progress: the full board after a few jumps (Black = col 1 at a1)
    const empty = new Set(['3,4', '4,4', '3,2', '5,4', '2,4', '3,6', '5,2', '6,4', '1,4']);
    const put = (x, y, col) => { const p = U.piece(col), [px, pz] = U.pt(x, y); p.position.set(px, Y, pz); g.add(p); const sh = X.contact(R * .9, .45); sh.position.set(px, Y + .001, pz); g.add(sh); };
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { if (empty.has(x + ',' + y)) continue; const r = 7 - y; put(x, y, (x + r) % 2 === 0 ? 1 : 2); }
    g.scale.setScalar(1);   // (the showcase: ≈ 9.7 across, as tafl)
    return g;
  };
  X.konane = { board, piece, W: WOf, H: HOf, R, LOOKS, SETS, SET_OF, SPEC };
})();
